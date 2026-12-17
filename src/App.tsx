import { useCallback, useEffect, useRef, useState } from 'react'
import { db, loadSettings, saveSettings } from './core/db'
import type { ConflictInfo, ConflictResolution, DiaryEntry, GitHubSettings, SyncState, ViewId } from './core/types'
import { todayStr } from './core/date'
import { applyConflictResolutions, pullOnly, pushOnly, syncNow, SyncStepError } from './core/sync/engine'
import { friendlyGitHubError } from './core/github/api'
import { checkLatestRelease, isNewer, RELEASES_URL, type ReleaseInfo } from './core/update'
import { isCnyPeriod } from './core/lunar'
import { isNativeApp, getLegacyDataPath } from './core/platform'
import { applyFonts, loadFonts, saveFonts, type FontConfig } from './core/fonts'
import { applyZoom, loadZoom, nextZoom, saveZoom, ZOOM_DEFAULT } from './core/zoom'
import { t, useLang } from './core/i18n'
import { version } from '../package.json'
import { LiquidBackground } from './ui/components/LiquidBackground'
import { TopBar, BottomNav } from './ui/components/TopBar'
import { LoginDialog } from './ui/components/LoginDialog'
import { DisclaimerDialog } from './ui/components/DisclaimerDialog'
import { UpdateDialog } from './ui/components/UpdateDialog'
import { LegacyDataNotice } from './ui/components/LegacyDataNotice'
import { ConflictDialog } from './ui/components/ConflictDialog'
import { CalendarView } from './ui/views/CalendarView'
import { EditorView } from './ui/views/EditorView'
import { TimelineView } from './ui/views/TimelineView'
import { SettingsView } from './ui/views/SettingsView'

/** 保存落盘后延迟多久再上传（合并连续保存，避免频繁提交） */
const AUTO_UPLOAD_DELAY = 2000

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function App() {
  useLang() // 语言切换时全局重渲染
  const [view, setView] = useState<ViewId>('calendar')
  const [selectedDate, setSelectedDate] = useState(todayStr)
  const [entries, setEntries] = useState<DiaryEntry[]>([])
  const [settings, setSettings] = useState<GitHubSettings | null>(null)
  const [loginOpen, setLoginOpen] = useState(false)
  const [syncState, setSyncState] = useState<SyncState | undefined>()
  const [conflictCount, setConflictCount] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const [lastSyncMsg, setLastSyncMsg] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null)
  const [disclaimerOpen, setDisclaimerOpen] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('darkcube-theme') === 'dark' ? 'dark' : 'light'
  )
  // 彩蛋皮肤开关（本地持久化，默认开启）
  const [easterEgg, setEasterEgg] = useState(() => localStorage.getItem('darkcube-easter-egg') !== '0')
  // 字体与界面缩放（渲染前已在 main.tsx 应用，这里负责后续变更持久化）
  const [fonts, setFonts] = useState<FontConfig>(() => loadFonts())
  const [zoom, setZoomState] = useState<number>(() => loadZoom())

  // 启动：检查更新（新版本优先于免责声明；首次启动且有更新时，免责声明在更新弹窗关闭后出现）
  const updatePendingDisclaimer = useRef(false)
  const [updateInfo, setUpdateInfo] = useState<ReleaseInfo | null>(null)
  const [updateOpen, setUpdateOpen] = useState(false)

  useEffect(() => {
    const DISCLAIMER_KEY = 'darkcube-disclaimer-seen'
    const DISMISS_KEY = 'darkcube-update-dismissed'
    const firstLaunch = !localStorage.getItem(DISCLAIMER_KEY)
    let alive = true
    void checkLatestRelease().then((r) => {
      if (!alive) return
      if (r && isNewer(r.tag_name, version)) {
        const dismissed = localStorage.getItem(DISMISS_KEY)
        if (dismissed === r.tag_name) {
          // 该版本已选择「不再提醒」
          if (firstLaunch) {
            localStorage.setItem(DISCLAIMER_KEY, '1')
            setDisclaimerOpen(true)
          }
          return
        }
        setUpdateInfo(r)
        setUpdateOpen(true)
        updatePendingDisclaimer.current = firstLaunch
        return
      }
      if (firstLaunch) {
        localStorage.setItem(DISCLAIMER_KEY, '1')
        setDisclaimerOpen(true)
      }
    })
    return () => {
      alive = false
    }
  }, [])

  /** 更新弹窗关闭后的收尾：若首次启动，接着弹免责声明 */
  const closeUpdate = useCallback(() => {
    setUpdateOpen(false)
    if (updatePendingDisclaimer.current) {
      updatePendingDisclaimer.current = false
      localStorage.setItem('darkcube-disclaimer-seen', '1')
      setDisclaimerOpen(true)
    }
  }, [])

  const handleUpdateGo = useCallback(() => {
    window.open(RELEASES_URL, '_blank', 'noopener')
    closeUpdate()
  }, [closeUpdate])

  const handleUpdateDismiss = useCallback(() => {
    if (updateInfo) localStorage.setItem('darkcube-update-dismissed', updateInfo.tag_name)
    closeUpdate()
  }, [updateInfo, closeUpdate])

  const syncStateRef = useRef<SyncState | undefined>(undefined)
  syncStateRef.current = syncState

  useEffect(() => {
    void loadSettings().then((s) => setSettings(s ?? null))
    void db.entries.toArray().then(setEntries)
    void db.syncState.get(1).then(setSyncState)
    void db.conflicts.count().then(setConflictCount)
  }, [])

  // 桌面版：本地无日记但检测到旧版本数据时，提示迁移（避免误以为数据丢失）
  const [legacyPath, setLegacyPath] = useState('')
  const legacyChecked = useRef(false)
  useEffect(() => {
    if (legacyChecked.current || entries.length > 0) return
    legacyChecked.current = true
    void getLegacyDataPath().then((p) => {
      if (p) setLegacyPath(p)
    })
  }, [entries.length])

  const loggedIn = Boolean(settings?.token && settings?.userLogin)

  const refreshEntries = useCallback(() => {
    void db.entries.toArray().then(setEntries)
  }, [])

  const refreshSyncState = useCallback(() => {
    void db.syncState.get(1).then(setSyncState)
    void db.conflicts.count().then(setConflictCount)
  }, [])

  // ---- 冲突裁决 ----
  const [pendingConflicts, setPendingConflicts] = useState<ConflictInfo[]>([])
  // 待裁决冲突数量：>0 时禁止推送（否则会用本地内容静默覆盖远端）
  const conflictGuard = useRef(0)
  // 自动上传：防抖定时器、串行标记、编辑器内的状态反馈
  const autoUploadTimer = useRef<number | undefined>(undefined)
  const autoUploadBusy = useRef(false)
  const autoUploadQueued = useRef(false)
  const cloudStatusTimer = useRef<number | undefined>(undefined)
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'busy' | 'ok' | 'fail'>('idle')
  // 供自动上传判断是否有手动同步在进行（state 在回调里会是旧值）
  const syncingRef = useRef(false)

  const doSync = useCallback(async () => {
    if (!settings?.token || !settings.userLogin) return
    setSyncing(true)
    setLastSyncMsg(t('settings.syncDoing'))
    try {
      // 从数据库读取最新状态（墓碑可能刚被删除操作写入，React 状态未同步）
      const latest = await db.syncState.get(1)
      const result = await syncNow(settings, latest)
      if (result.conflicts.length > 0) {
        // 有冲突：同步暂停，等用户在弹窗里决定保留哪一边
        conflictGuard.current = result.conflicts.length
        setPendingConflicts(result.conflicts)
        setLastSyncMsg(t('syncConflictPaused', { n: result.conflicts.length }))
      } else {
        conflictGuard.current = 0
        setLastSyncMsg(t('settings.syncDone', { a: result.pulled, b: result.pushed }))
      }
    } catch (e) {
      setLastSyncMsg(
        e instanceof SyncStepError
          ? t('settings.syncFail', { step: t(e.step), msg: e.message })
          : t('settings.syncFailPlain', { msg: friendlyGitHubError(e) })
      )
    } finally {
      setSyncing(false)
      refreshSyncState()
      refreshEntries() // 拉取的新内容立即刷新到界面，无需重启
    }
  }, [settings, refreshSyncState, refreshEntries])

  /** 仅上传：本地 → 云端 */
  const doPush = useCallback(async () => {
    if (!settings?.token || !settings.userLogin) return
    // 未裁决的冲突必须先解决，否则会把本地内容覆盖到远端
    if (conflictGuard.current > 0) {
      setLastSyncMsg(t('syncConflictPaused', { n: conflictGuard.current }))
      return
    }
    setSyncing(true)
    setLastSyncMsg(t('settings.pushDoing'))
    try {
      const latest = await db.syncState.get(1)
      const r = await pushOnly(settings, latest)
      setLastSyncMsg(t('settings.pushDone', { n: r.pushed }))
    } catch (e) {
      setLastSyncMsg(
        e instanceof SyncStepError
          ? t('settings.pushFail', { step: t(e.step), msg: e.message })
          : t('settings.pushFailPlain', { msg: friendlyGitHubError(e) })
      )
    } finally {
      setSyncing(false)
      refreshSyncState()
      refreshEntries()
    }
  }, [settings, refreshSyncState, refreshEntries])

  /**
   * 写完即上传：本地保存落盘后自动把改动推到云端。
   * 2 秒防抖 + 串行执行，失败不打断写作（只在设置页与编辑器给出轻提示）。
   */
  const runAutoUpload = useCallback(async () => {
    autoUploadTimer.current = undefined
    if (!settings?.token || !settings.userLogin) return
    if (conflictGuard.current > 0) return
    // 正在手动同步时不并发推送（两者都会写同步状态）
    if (syncingRef.current) {
      autoUploadTimer.current = window.setTimeout(() => void runAutoUpload(), AUTO_UPLOAD_DELAY)
      return
    }
    if (autoUploadBusy.current) {
      autoUploadQueued.current = true
      return
    }
    autoUploadBusy.current = true
    setCloudStatus('busy')
    let ok = false
    try {
      const latest = await db.syncState.get(1)
      const r = await pushOnly(settings, latest)
      ok = true
      if (r.pushed > 0) setLastSyncMsg(t('settings.autoUploadDone', { n: r.pushed }))
      refreshSyncState()
      refreshEntries()
    } catch (e) {
      setLastSyncMsg(
        e instanceof SyncStepError
          ? t('settings.autoUploadFail', { msg: `${t(e.step)}: ${e.message}` })
          : t('settings.autoUploadFail', { msg: friendlyGitHubError(e) })
      )
      console.warn('[DarkCube] auto upload failed:', e)
    } finally {
      autoUploadBusy.current = false
      setCloudStatus(ok ? 'ok' : 'fail')
      if (cloudStatusTimer.current !== undefined) clearTimeout(cloudStatusTimer.current)
      cloudStatusTimer.current = window.setTimeout(
        () => {
          // 若期间又开始了新一轮上传，不要把它误清成空闲
          if (!autoUploadBusy.current) setCloudStatus('idle')
        },
        ok ? 3000 : 8000
      )
      if (autoUploadQueued.current) {
        autoUploadQueued.current = false
        autoUploadTimer.current = window.setTimeout(() => void runAutoUpload(), AUTO_UPLOAD_DELAY)
      }
    }
  }, [settings, refreshSyncState, refreshEntries])

  /** 保存完成后安排一次自动上传（未登录 / 已关闭 / 有未裁决冲突时跳过） */
  const scheduleAutoUpload = useCallback(() => {
    if (!settings?.token || !settings.userLogin) return
    if (settings.autoUpload === false) return
    if (conflictGuard.current > 0) return
    if (autoUploadTimer.current !== undefined) clearTimeout(autoUploadTimer.current)
    autoUploadTimer.current = window.setTimeout(() => void runAutoUpload(), AUTO_UPLOAD_DELAY)
  }, [settings, runAutoUpload])

  /** 日记已落盘：刷新列表并触发自动上传 */
  const handleEntrySaved = useCallback(() => {
    refreshEntries()
    scheduleAutoUpload()
  }, [refreshEntries, scheduleAutoUpload])

  /** 仅下载：云端 → 本地 */
  const doPull = useCallback(async () => {
    if (!settings?.token || !settings.userLogin) return
    setSyncing(true)
    setLastSyncMsg(t('settings.pullDoing'))
    try {
      const latest = await db.syncState.get(1)
      const r = await pullOnly(settings, latest)
      if (r.conflicts.length > 0) {
        conflictGuard.current = r.conflicts.length
        setPendingConflicts(r.conflicts)
        setLastSyncMsg(t('syncConflictPaused', { n: r.conflicts.length }))
      } else {
        conflictGuard.current = 0
        setLastSyncMsg(t('settings.pullDone', { n: r.pulled }))
      }
    } catch (e) {
      setLastSyncMsg(
        e instanceof SyncStepError
          ? t('settings.pullFail', { step: t(e.step), msg: e.message })
          : t('settings.pullFailPlain', { msg: friendlyGitHubError(e) })
      )
    } finally {
      setSyncing(false)
      refreshSyncState()
      refreshEntries()
    }
  }, [settings, refreshSyncState, refreshEntries])

  /** 用户完成冲突裁决：应用结果并立即推送 */
  const handleResolveConflicts = useCallback(
    async (resolutions: ConflictResolution[]) => {
      const list = pendingConflicts
      setPendingConflicts([])
      conflictGuard.current = 0
      if (list.length === 0) return
      await applyConflictResolutions(list, resolutions)
      refreshEntries()
      setLastSyncMsg(t('conflictResolved', { n: list.length }))
      await doPush()
    },
    [pendingConflicts, refreshEntries, doPush]
  )

  /** 删除日记：本地删除 + 记墓碑 + 立即推送删除到云端 */
  const handleDeleteEntry = useCallback(
    async (date: string) => {
      const entry = await db.entries.get(date)
      if (!entry) return
      if (entry.blobSha) {
        const st = await db.syncState.get(1)
        const deleted = [...(st?.deleted ?? []).filter((d) => d !== date), date]
        await db.syncState.put({ ...(st ?? { id: 1 }), deleted })
      }
      await db.entries.delete(date)
      refreshEntries()
      void doPush()
    },
    [refreshEntries, doPush]
  )

  // 主题：日间 / 夜间
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('darkcube-theme', theme)
    // 移动端状态栏 / PWA 标题栏颜色跟随主题
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0a0a0a' : '#f4f4f4')
  }, [theme])

  // 同步进行中标记的 ref 镜像（供防抖回调读取最新值）
  useEffect(() => {
    syncingRef.current = syncing
  }, [syncing])

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }, [])

  // 彩蛋皮肤开关：持久化到本地
  useEffect(() => {
    localStorage.setItem('darkcube-easter-egg', easterEgg ? '1' : '0')
  }, [easterEgg])

  // 字体：变更即应用并持久化
  useEffect(() => {
    applyFonts(fonts)
    saveFonts(fonts)
  }, [fonts])

  // 界面缩放：变更即应用并持久化
  useEffect(() => {
    applyZoom(zoom)
    saveZoom(zoom)
  }, [zoom])

  // Ctrl + 滚轮缩放界面（触控板双指捏合同样会带 ctrlKey），Ctrl+0 复位
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      setZoomState((z) => nextZoom(z, e.deltaY < 0 ? 1 : -1))
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault()
        setZoomState(ZOOM_DEFAULT)
      }
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  // 中国新年彩蛋皮肤：开关开启且日期处于农历除夕～正月初七时激活
  useEffect(() => {
    const apply = () => {
      const active = easterEgg && isCnyPeriod()
      if (active) document.documentElement.dataset.cny = '1'
      else delete document.documentElement.dataset.cny
    }
    apply()
    // 跨天时自动刷新（每小时检查一次）
    const id = window.setInterval(apply, 60 * 60 * 1000)
    return () => {
      clearInterval(id)
      delete document.documentElement.dataset.cny
    }
  }, [easterEgg])

  // 网络状态
  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  // App 模式（Android）：系统返回键先切回首页（日历），而不是直接退出应用
  const viewRef = useRef<ViewId>(view)
  viewRef.current = view
  useEffect(() => {
    if (!isNativeApp()) return
    const onPop = () => {
      if (viewRef.current !== 'calendar') {
        setView('calendar')
        // 补一条历史记录，避免从深层页面返回时直接退出应用
        window.history.pushState({ dc: 'calendar' }, '')
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // 离开首页时压入一条历史记录，使系统返回键可被拦截
  useEffect(() => {
    if (!isNativeApp()) return
    if (view !== 'calendar') window.history.pushState({ dc: view }, '')
  }, [view])

  // PWA 安装提示
  useEffect(() => {
    const onBIP = (e: Event) => {
      e.preventDefault()
      setInstallEvt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setInstallEvt(null)
    window.addEventListener('beforeinstallprompt', onBIP)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBIP)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstall = useCallback(async () => {
    if (!installEvt) return
    await installEvt.prompt()
    await installEvt.userChoice
    setInstallEvt(null)
  }, [installEvt])

  // 自动同步：打开应用时 + 恢复联网时（用 ref 防重入，避免 syncing 变化触发循环）
  const autoSyncBusy = useRef(false)
  useEffect(() => {
    const maybeAutoSync = () => {
      if (loggedIn && settings?.autoSync && !autoSyncBusy.current) {
        autoSyncBusy.current = true
        void doSync().finally(() => {
          autoSyncBusy.current = false
        })
      }
    }
    maybeAutoSync()
    window.addEventListener('online', maybeAutoSync)
    return () => window.removeEventListener('online', maybeAutoSync)
  }, [loggedIn, settings, doSync])

  const handleSaved = useCallback(async (s: GitHubSettings) => {
    await saveSettings(s)
    setSettings(s)
  }, [])

  const handleLogout = useCallback(async () => {
    if (!settings) return
    const next: GitHubSettings = {
      ...settings,
      token: undefined,
      userLogin: undefined,
      userAvatar: undefined,
      autoSync: false
    }
    await saveSettings(next)
    setSettings(next)
  }, [settings])

  const handleToggleAutoSync = useCallback(async () => {
    if (!settings) return
    const next: GitHubSettings = { ...settings, autoSync: !settings.autoSync }
    await saveSettings(next)
    setSettings(next)
  }, [settings])

  /** 「写完自动上传」开关（undefined 视为开启，首次切换即为关闭） */
  const handleToggleAutoUpload = useCallback(async () => {
    if (!settings) return
    const next: GitHubSettings = { ...settings, autoUpload: settings.autoUpload === false }
    await saveSettings(next)
    setSettings(next)
  }, [settings])

  /** 云端混淆存储：v1.4.1 起强制开启（无开关）。老用户升级后自动迁移：
   *  置 obfuscate=true 并标脏全部日记，下一次推送统一重编码为 .enc 并清理旧明文 .md */
  const obfMigrated = useRef(false)
  useEffect(() => {
    if (!settings || obfMigrated.current) return
    if (settings.obfuscate !== true) {
      obfMigrated.current = true
      const next: GitHubSettings = { ...settings, obfuscate: true }
      void saveSettings(next)
      setSettings(next)
      void db.entries.toCollection().modify({ dirty: true }).then(() => refreshEntries())
    }
  }, [settings, refreshEntries])

  const [editorInitialMode, setEditorInitialMode] = useState<'edit' | 'preview'>('edit')

  const openEditor = useCallback((date: string, mode: 'edit' | 'preview' = 'edit') => {
    setSelectedDate(date)
    setEditorInitialMode(mode)
    setView('editor')
  }, [])

  // 稳定引用：避免 App 每次刷新都让时间线条目重新渲染
  const handleOpenPreview = useCallback(
    (date: string) => openEditor(date, 'preview'),
    [openEditor]
  )
  const handleDeleteDate = useCallback(
    (date: string) => {
      void handleDeleteEntry(date)
    },
    [handleDeleteEntry]
  )

  const entry = entries.find((e) => e.date === selectedDate) ?? null

  return (
    <div className="app">
      <LiquidBackground />
      <div className="app-shell">
        {!online && (
          <div className="offline-banner">离线中 · 日记已保存在本机，联网后自动同步</div>
        )}
        <TopBar
          view={view}
          onNavigate={setView}
          onWrite={() => openEditor(todayStr())}
          settings={settings}
          loggedIn={loggedIn}
          onOpenLogin={() => setLoginOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="app-main">
          {view === 'calendar' && (
            <CalendarView
              entries={entries}
              selectedDate={selectedDate}
              onPickDate={openEditor}
              onOpenPreview={handleOpenPreview}
            />
          )}
          {view === 'editor' && (
            <EditorView
              date={selectedDate}
              entry={entry}
              initialMode={editorInitialMode}
              onChangeDate={setSelectedDate}
              onEntrySaved={handleEntrySaved}
              cloudStatus={loggedIn && settings?.autoUpload !== false ? cloudStatus : 'idle'}
              onDelete={handleDeleteDate}
            />
          )}
          {view === 'timeline' && (
            <TimelineView
              entries={entries}
              conflictCount={conflictCount}
              onOpen={handleOpenPreview}
              onDelete={handleDeleteDate}
            />
          )}
          {view === 'settings' && (
            <SettingsView
              settings={settings}
              loggedIn={loggedIn}
              onOpenLogin={() => setLoginOpen(true)}
              onLogout={handleLogout}
              syncState={syncState}
              syncing={syncing}
              lastSyncMsg={lastSyncMsg}
              onPush={() => void doPush()}
              onPull={() => void doPull()}
              onToggleAutoSync={() => void handleToggleAutoSync()}
              autoUpload={settings?.autoUpload !== false}
              onToggleAutoUpload={() => void handleToggleAutoUpload()}
              canInstall={installEvt !== null}
              onInstall={() => void handleInstall()}
              theme={theme}
              onToggleTheme={toggleTheme}
              easterEgg={easterEgg}
              onToggleEasterEgg={() => setEasterEgg((v) => !v)}
              fonts={fonts}
              onChangeFonts={setFonts}
              zoom={zoom}
              onChangeZoom={setZoomState}
              onEntriesChanged={refreshEntries}
              onShowDisclaimer={() => setDisclaimerOpen(true)}
            />
          )}
        </main>

        <BottomNav view={view} onNavigate={setView} onWrite={() => openEditor(todayStr())} />
      </div>

      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        initial={settings}
        onSaved={handleSaved}
      />
      <DisclaimerDialog open={disclaimerOpen} onClose={() => setDisclaimerOpen(false)} />
      <UpdateDialog
        open={updateOpen}
        version={updateInfo?.tag_name ?? ''}
        onGo={handleUpdateGo}
        onLater={closeUpdate}
        onDismiss={handleUpdateDismiss}
      />
      <LegacyDataNotice
        open={legacyPath !== ''}
        path={legacyPath}
        onClose={() => setLegacyPath('')}
      />
      <ConflictDialog
        open={pendingConflicts.length > 0}
        conflicts={pendingConflicts}
        onResolve={(r) => void handleResolveConflicts(r)}
        onClose={() => setPendingConflicts([])}
      />
    </div>
  )
}
