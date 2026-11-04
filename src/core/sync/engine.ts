/** 同步引擎：拉取 / 推送分离，可单独执行；同一日期两端都改过时暂停并交给用户裁决 */

import { db } from '../db'
import type { ConflictInfo, ConflictResolution, GitHubSettings, SyncResult, SyncState } from '../types'
import { deriveTitle } from '../markdown'
import { friendlyGitHubError, GitHubError, getRepo } from '../github/api'
import { parseContent, serializeContent } from './frontmatter'
import { deobfuscate, obfuscate } from './obfuscate'
import { t } from '../i18n'
import {
  createBlob,
  createCommit,
  createTree,
  getBranchRef,
  getCommit,
  getRawFile,
  getTreeRecursive,
  putContent,
  updateBranchRef,
  type TreeItem
} from '../github/git'

/** 首次初始化时写入仓库的说明文件 */
const README_CONTENT = `# 墨辰DarkCube

本仓库由「墨辰DarkCube」应用自动管理，作为云存档。

- \`diary/entries/YYYY/MM/YYYY-MM-DD.md\`：每日一篇 Markdown 日记
- \`diary/entries/**/*.conflict.md\`：同步冲突时自动保留的本地旧内容

> 说明：日记文件以 \`.enc\` 后缀保存，内容为 Base64url 编码（可逆，非加密）。
`

/** 日记文件路径：diary/entries/YYYY/MM/YYYY-MM-DD.md */
export function entryPath(date: string): string {
  const [y, m] = date.split('-')
  return `diary/entries/${y}/${m}/${date}.md`
}

/** 混淆存储时的日记路径：.enc 后缀 */
export function entryPathEnc(date: string): string {
  const [y, m] = date.split('-')
  return `diary/entries/${y}/${m}/${date}.enc`
}

/** 冲突备份文件路径 */
export function conflictPath(date: string): string {
  const [y, m] = date.split('-')
  return `diary/entries/${y}/${m}/${date}.conflict.md`
}

/** 混淆存储时的冲突备份路径 */
export function conflictPathEnc(date: string): string {
  const [y, m] = date.split('-')
  return `diary/entries/${y}/${m}/${date}.conflict.enc`
}

// 兼容两种格式：旧明文 .md 与新混淆 .enc
const FILE_RE = /^diary\/entries\/\d{4}\/\d{2}\/(\d{4}-\d{2}-\d{2})(?:\.md|\.enc)$/

function parseEntryPath(path: string): string | null {
  const m = path.match(FILE_RE)
  return m ? m[1] : null
}

/** 同步失败：携带出错的具体步骤，便于定位 */
export class SyncStepError extends Error {
  step: string

  constructor(step: string, cause: unknown) {
    super(friendlyGitHubError(cause))
    this.name = 'SyncStepError'
    this.step = step
  }
}

/** 给单个 GitHub 调用标注步骤，失败时抛出带上下文的错误 */
async function step<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof GitHubError) throw new SyncStepError(label, e)
    throw e
  }
}

/** 校验配置并解析远端 ref；空仓库自动初始化（写 README + 首个提交 + 默认分支） */
async function resolveBranch(
  settings: GitHubSettings
): Promise<{ branch: string; remoteRefSha: string | null }> {
  const { owner, repo, token, defaultBranch } = settings
  if (!owner || !repo || !token) throw new Error(t('errors.notLoggedIn'))
  let branch = defaultBranch || 'main'
  let remoteRefSha: string | null = null

  try {
    const ref = await step('step.readBranch', () => getBranchRef(token, owner, repo, branch))
    remoteRefSha = ref.sha
  } catch (e) {
    // 404：分支不存在；409 + "empty"：仓库还没有任何提交（GitHub 对空仓库返回 409 Conflict）
    const emptyRepo =
      e instanceof GitHubError && (e.status === 404 || (e.status === 409 && /empty/i.test(e.message)))
    if (!emptyRepo) throw e

    // 配置的分支名可能与仓库实际默认分支不一致：先探测真实默认分支
    const repoInfo = await step('step.readRepo', () => getRepo(token, owner, repo))
    const actualBranch = repoInfo.default_branch
    // 守卫后已确认存在；闭包内 TS 不保留收窄，用别名固定类型
    const ghToken = token
    const ghOwner = owner
    const ghRepoName = repo

    /** 探测默认分支是否存在；'missing' 表示确实没有分支（空仓库） */
    async function resolveRef(): Promise<'ok' | 'missing' | 'error'> {
      try {
        const ref = await step('step.probeBranch', () => getBranchRef(ghToken, ghOwner, ghRepoName, actualBranch))
        remoteRefSha = ref.sha
        branch = actualBranch
        return 'ok'
      } catch (e2) {
        const missing =
          e2 instanceof GitHubError &&
          (e2.status === 404 || (e2.status === 409 && /empty/i.test(e2.message)))
        return missing ? 'missing' : 'error'
      }
    }

    const probe = await resolveRef()
    if (probe === 'error') throw e
    if (probe === 'missing') {
      // 确实为空仓库：git database 接口全部不可用，必须用 PUT /contents 初始化
      // （一次调用即完成「创建文件 + 首个提交 + 默认分支」）
      try {
        await step('step.initRepo', () => putContent(token, owner, repo, 'README.md', README_CONTENT, 'init: 墨辰DarkCube'))
      } catch (e2) {
        // 可能刚被其他设备初始化（README 已存在 → 422）：重新确认
        if ((await resolveRef()) !== 'ok') throw e2
      }
      if ((await resolveRef()) !== 'ok') {
        throw new Error(t('errors.initFailed'))
      }
    }
  }

  return { branch, remoteRefSha }
}

/** 仅下载：从云端拉取到本地（不推送本地改动） */
export async function pullOnly(
  settings: GitHubSettings,
  prev: SyncState | undefined
): Promise<SyncResult> {
  const { owner, repo, token } = settings
  if (!owner || !repo || !token) throw new Error(t('errors.notLoggedIn'))
  const { branch, remoteRefSha } = await resolveBranch(settings)

  let pulled = 0
  const conflictList: ConflictInfo[] = []
  let remoteTreeSha = prev?.remoteTreeSha ?? ''

  // ---- 拉取（远端 ref 有变化时） ----
  const remoteEntries = new Map<string, { sha: string; path: string }>() // date → { blob sha, 远端实际路径 }
  const needPull = prev?.remoteRefSha !== remoteRefSha
  if (needPull && remoteRefSha) {
    const refSha = remoteRefSha // 闭包内 TS 不保留收窄
    const commit = await step('step.readCommit', () => getCommit(token, owner, repo, refSha))
    remoteTreeSha = commit.tree.sha
    const tree = await step('step.readTree', () => getTreeRecursive(token, owner, repo, remoteTreeSha))
    const deletedDates = new Set(prev?.deleted ?? [])

    for (const item of tree) {
      if (item.type !== 'blob' || !item.sha) continue
      const date = parseEntryPath(item.path)
      if (date && !deletedDates.has(date)) remoteEntries.set(date, { sha: item.sha, path: item.path })
    }

    for (const [date, remote] of remoteEntries) {
      const local = await db.entries.get(date)
      if (!local) {
        const raw = await step('step.download', () => getRawFile(token, owner, repo, remote.path, branch))
        const parsed = parseContent(deobfuscate(raw))
        await db.entries.put({
          date,
          title: deriveTitle(parsed.body),
          body: parsed.body,
          weather: parsed.weather,
          mood: parsed.mood,
          updatedAt: Date.now(),
          blobSha: remote.sha,
          dirty: false
        })
        pulled++
      } else if (local.blobSha !== remote.sha) {
        const raw = await step('step.download', () => getRawFile(token, owner, repo, remote.path, branch))
        const parsed = parseContent(deobfuscate(raw))
        if (local.dirty) {
          // 两端都改过 → 收集冲突交给界面裁决，先不覆盖本地（否则用户就没得选了）
          conflictList.push({
            date,
            local: {
              title: local.title,
              body: local.body,
              weather: local.weather,
              mood: local.mood,
              updatedAt: local.updatedAt
            },
            remote: {
              title: deriveTitle(parsed.body),
              body: parsed.body,
              weather: parsed.weather,
              mood: parsed.mood,
              sha: remote.sha,
              path: remote.path
            }
          })
        } else {
          await db.entries.put({
            ...local,
            title: deriveTitle(parsed.body),
            body: parsed.body,
            weather: parsed.weather,
            mood: parsed.mood,
            blobSha: remote.sha,
            dirty: false,
            updatedAt: Date.now()
          })
          pulled++
        }
      }
    }
  }

  // 记录同步状态（保留待删除墓碑，删除尚未推送）。
  // 存在未裁决冲突时**不推进** remoteRefSha：否则下次同步会认为远端已读、
  // 不再重新检测冲突，从而把本地内容静默覆盖到远端。
  if (conflictList.length === 0) {
    await db.syncState.put({
      id: 1,
      lastSyncAt: Date.now(),
      remoteRefSha: remoteRefSha ?? '',
      remoteTreeSha,
      deleted: prev?.deleted ?? []
    })
  }

  return { ok: true, pulled, pushed: 0, conflicts: conflictList }
}

/** 仅上传：将本地改动 / 冲突备份 / 墓碑推送到云端 */
export async function pushOnly(
  settings: GitHubSettings,
  prev: SyncState | undefined
): Promise<SyncResult> {
  const { owner, repo, token } = settings
  if (!owner || !repo || !token) throw new Error(t('errors.notLoggedIn'))
  const resolved = await resolveBranch(settings)
  const branch = resolved.branch
  let remoteRefSha: string | null = resolved.remoteRefSha

  let pushed = 0
  let remoteTreeSha = prev?.remoteTreeSha ?? ''

  // 确定 base tree：远端有变化或墓碑存在时，取当前提交的树
  if (remoteRefSha && (prev?.remoteRefSha !== remoteRefSha || !remoteTreeSha || (prev?.deleted?.length ?? 0) > 0)) {
    const refSha = remoteRefSha
    const commit = await step('step.readCommit', () => getCommit(token, owner, repo, refSha))
    remoteTreeSha = commit.tree.sha
  }

  // 云端混淆存储：v1.4.1 起强制开启（不可关闭），上传内容 Base64url 编码
  const useObf = true

  // 墓碑只推远端确实存在的日记文件（避免删除不存在的路径报错）；
  // 混淆模式下还需要收集各日期在远端的全部路径（删除遗留的旧 .md）
  let tombstones = prev?.deleted ?? []
  const dirtyEntries = await db.entries.filter((e) => e.dirty || !e.blobSha).toArray()
  const pendingConflicts = await db.conflicts.filter((c) => !c.synced).toArray()
  const remotePathsByDate = new Map<string, string[]>() // date → 远端存在的全部路径（含 .md / .enc）

  if (
    remoteRefSha &&
    remoteTreeSha &&
    (tombstones.length > 0 || (useObf && dirtyEntries.length > 0))
  ) {
    const tree = await step('step.readTree', () => getTreeRecursive(token, owner, repo, remoteTreeSha))
    for (const item of tree) {
      const d = item.type === 'blob' && item.sha ? parseEntryPath(item.path) : null
      if (!d) continue
      const arr = remotePathsByDate.get(d) ?? []
      arr.push(item.path)
      remotePathsByDate.set(d, arr)
    }
    tombstones = tombstones.filter((d) => remotePathsByDate.has(d))
  }

  // ---- 推送（本地改动 / 冲突备份 / 墓碑） ----
  if (dirtyEntries.length > 0 || pendingConflicts.length > 0 || tombstones.length > 0) {
    if (!remoteRefSha) {
      throw new Error(t('errors.noRef'))
    }
    const parentSha = remoteRefSha // 闭包内 TS 不保留收窄
    const items: TreeItem[] = []
    const pushedShas = new Map<string, string>()

    for (const e of dirtyEntries) {
      const content = serializeContent(e.body, { weather: e.weather, mood: e.mood })
      const blob = await step('step.upload', () =>
        createBlob(token, owner, repo, useObf ? obfuscate(content) : content)
      )
      pushedShas.set(e.date, blob.sha)
      items.push({ path: useObf ? entryPathEnc(e.date) : entryPath(e.date), mode: '100644', type: 'blob', sha: blob.sha })
      // 混淆模式：清理该日期遗留的旧明文 .md 文件（迁移）
      if (useObf) {
        for (const p of remotePathsByDate.get(e.date) ?? []) {
          if (p.endsWith('.md')) items.push({ path: p, mode: '100644', type: 'blob', sha: null })
        }
      }
    }
    for (const c of pendingConflicts) {
      const blob = await step('step.uploadConflict', () =>
        createBlob(token, owner, repo, useObf ? obfuscate(c.body) : c.body)
      )
      items.push({ path: useObf ? conflictPathEnc(c.date) : conflictPath(c.date), mode: '100644', type: 'blob', sha: blob.sha })
    }
    for (const d of tombstones) {
      // 删除该日期在远端的全部格式文件（.md / .enc）
      for (const p of remotePathsByDate.get(d) ?? []) {
        items.push({ path: p, mode: '100644', type: 'blob', sha: null })
      }
    }

    const tree = await step('step.buildTree', () => createTree(token, owner, repo, remoteTreeSha || null, items))
    const commitMsg = `sync: ${dirtyEntries.length} entries${pendingConflicts.length > 0 ? `, ${pendingConflicts.length} conflicts` : ''}`
    const commit = await step('step.createCommit', () => createCommit(token, owner, repo, commitMsg, tree.sha, [parentSha]))
    await step('step.updateBranch', () => updateBranchRef(token, owner, repo, branch, commit.sha))

    // 更新本地 blob SHA / 清除 dirty / 标记冲突已上传
    for (const [date, sha] of pushedShas) {
      const e = await db.entries.get(date)
      if (e) await db.entries.update(date, { blobSha: sha, dirty: false })
    }
    for (const c of pendingConflicts) {
      await db.conflicts.update(c.date, { synced: true })
    }
    remoteRefSha = commit.sha
    pushed = dirtyEntries.length + pendingConflicts.length
  }

  // 记录同步状态（墓碑已推送，清空）
  await db.syncState.put({
    id: 1,
    lastSyncAt: Date.now(),
    remoteRefSha: remoteRefSha ?? '',
    remoteTreeSha,
    deleted: []
  })

  return { ok: true, pulled: 0, pushed, conflicts: [] }
}

/** 完整同步：先下载再上传（自动同步使用）。发现冲突时暂停推送，等用户裁决。 */
export async function syncNow(
  settings: GitHubSettings,
  prev: SyncState | undefined
): Promise<SyncResult> {
  const pulled = await pullOnly(settings, prev)
  if (pulled.conflicts.length > 0) {
    // 有冲突待裁决：不推送，否则会把本地内容直接覆盖到远端
    return { ok: true, pulled: pulled.pulled, pushed: 0, conflicts: pulled.conflicts }
  }
  const after = await db.syncState.get(1)
  const pushed = await pushOnly(settings, after)
  return { ok: true, pulled: pulled.pulled, pushed: pushed.pushed, conflicts: [] }
}

/**
 * 应用用户对冲突的裁决结果。
 * - local：保留本地，标记为待推送（随后覆盖远端）
 * - remote：用远端内容覆盖本地
 * - both：本地作为正文推送，远端版本另存为仓库中的 .conflict 备份
 */
export async function applyConflictResolutions(
  conflicts: ConflictInfo[],
  resolutions: ConflictResolution[]
): Promise<void> {
  for (let i = 0; i < conflicts.length; i++) {
    const c = conflicts[i]
    const choice = resolutions[i] ?? 'remote'

    if (choice === 'remote') {
      await db.entries.put({
        date: c.date,
        title: c.remote.title,
        body: c.remote.body,
        weather: c.remote.weather,
        mood: c.remote.mood,
        updatedAt: Date.now(),
        blobSha: c.remote.sha,
        dirty: false
      })
      continue
    }

    // local / both：保留本地内容，记录已见过远端版本，避免下次同步再次判为冲突
    await db.entries.update(c.date, { blobSha: c.remote.sha, dirty: true })
    if (choice === 'both') {
      await db.conflicts.put({
        date: c.date,
        title: c.remote.title,
        body: serializeContent(c.remote.body, { weather: c.remote.weather, mood: c.remote.mood }),
        updatedAt: Date.now(),
        synced: false
      })
    }
  }
}
