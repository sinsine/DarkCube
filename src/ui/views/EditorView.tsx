import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { DiaryEntry } from '../../core/types'
import { formatDateDot, pad2 } from '../../core/date'
import { countWords, deriveTitle, renderMarkdown, transformMarkdown, type MdOp } from '../../core/markdown'
import { db } from '../../core/db'
import { serializeContent } from '../../core/sync/frontmatter'
import { MOOD_OPTIONS, WEATHER_OPTIONS, metaBy } from '../../core/meta'
import { formatDate, t } from '../../core/i18n'
import { isNativeApp } from '../../core/platform'
import { MarkdownToolbar } from '../components/MarkdownToolbar'
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog'
import { IconCalendar } from '../icons'

interface EditorViewProps {
  date: string
  entry: DiaryEntry | null
  /** 打开时的初始模式（时间线进入为 preview） */
  initialMode?: 'edit' | 'preview'
  onChangeDate: (date: string) => void
  /** 保存完成后通知上层刷新条目列表 */
  onEntrySaved: () => void
  /** 写完自动上传的状态（未登录或已关闭时为空） */
  cloudStatus?: 'idle' | 'busy' | 'ok' | 'fail'
  /** 删除当前日期日记（本地 + 云端） */
  onDelete: (date: string) => void
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
type Mode = 'edit' | 'preview'

const SAVE_DELAY = 600
/** 撤销栈上限与同一次输入合并窗口 */
const UNDO_LIMIT = 200
const COALESCE_MS = 500

interface Snapshot {
  text: string
  sel: number
}

export function EditorView({
  date,
  entry,
  initialMode,
  onChangeDate,
  onEntrySaved,
  cloudStatus = 'idle',
  onDelete
}: EditorViewProps) {
  const [text, setText] = useState(entry?.body ?? '')
  const [mode, setMode] = useState<Mode>(initialMode ?? 'edit')
  const [status, setStatus] = useState<SaveStatus>(entry ? 'saved' : 'idle')
  const [dateJumpOpen, setDateJumpOpen] = useState(false)
  // 预览模式删除确认弹窗
  const [deleteOpen, setDeleteOpen] = useState(false)
  // App 模式：预览时点击正文可直接进入编辑
  const appMode = isNativeApp()
  // 竖屏默认折叠 Markdown 工具栏
  const [mdToolbarOpen, setMdToolbarOpen] = useState(
    () => !(typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches)
  )
  const timer = useRef<number | undefined>(undefined)
  const textRef = useRef(text)
  const taRef = useRef<HTMLTextAreaElement | null>(null)
  textRef.current = text
  // 撤销 / 重做历史：记录文本与光标位置
  const histRef = useRef<{ stack: Snapshot[]; index: number }>({
    stack: [{ text: entry?.body ?? '', sel: 0 }],
    index: 0
  })
  const lastEditRef = useRef(0)

  // 日期变化：先立即落盘旧日期的未保存内容
  useEffect(() => {
    return () => {
      if (timer.current !== undefined) {
        clearTimeout(timer.current)
        void doSave(date, textRef.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

  // 载入新日期的内容
  useEffect(() => {
    const body = entry?.body ?? ''
    setText(body)
    setStatus(entry ? 'saved' : 'idle')
    setMode(initialMode ?? 'edit')
    setDateJumpOpen(false)
    // 切日期时清空撤销历史
    histRef.current = { stack: [{ text: body, sel: 0 }], index: 0 }
    lastEditRef.current = 0
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

  /** 写入一条历史快照；连续输入在 500ms 内合并为一次，Ctrl+Z 时按「一轮输入」回退 */
  function recordHistory(next: string, sel: number, force = false) {
    const h = histRef.current
    const now = Date.now()
    const current = h.stack[h.index]
    if (current && current.text === next) return
    if (!force && now - lastEditRef.current < COALESCE_MS && h.index > 0) {
      h.stack[h.index] = { text: next, sel }
    } else {
      // 有新输入时丢弃重做分支
      h.stack = h.stack.slice(0, h.index + 1)
      h.stack.push({ text: next, sel })
      if (h.stack.length > UNDO_LIMIT) h.stack.shift()
      h.index = h.stack.length - 1
    }
    lastEditRef.current = now
  }

  /** 把历史快照写回编辑器（含光标恢复与自动保存） */
  function restoreSnapshot(snap: Snapshot) {
    setText(snap.text)
    setStatus('saving')
    if (timer.current !== undefined) clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void doSave(date, snap.text), SAVE_DELAY)
    requestAnimationFrame(() => {
      const ta = taRef.current
      if (!ta) return
      const pos = Math.min(Math.max(snap.sel, 0), snap.text.length)
      ta.focus()
      ta.setSelectionRange(pos, pos)
    })
  }

  function undo(): boolean {
    const h = histRef.current
    if (h.index <= 0) return false
    h.index -= 1
    restoreSnapshot(h.stack[h.index])
    lastEditRef.current = 0
    return true
  }

  function redo(): boolean {
    const h = histRef.current
    if (h.index >= h.stack.length - 1) return false
    h.index += 1
    restoreSnapshot(h.stack[h.index])
    lastEditRef.current = 0
    return true
  }

  function handleChange(v: string) {
    recordHistory(v, taRef.current?.selectionStart ?? v.length)
    setText(v)
    setStatus('saving')
    if (timer.current !== undefined) clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void doSave(date, v), SAVE_DELAY)
  }

  /** 图形化工具栏：对当前选区应用 Markdown 操作并保留焦点 */
  function applyMd(op: MdOp) {
    const ta = taRef.current
    if (!ta) return
    const { value, start, end } = transformMarkdown(text, ta.selectionStart, ta.selectionEnd, op)
    recordHistory(value, start, true)
    setText(value)
    setStatus('saving')
    if (timer.current !== undefined) clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void doSave(date, value), SAVE_DELAY)
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(start, end)
    })
  }

  /** 设置天气 / 心情（随正文同步：序列化为 front matter 上传） */
  async function setMeta(field: 'weather' | 'mood', value: string | undefined) {
    // 以数据库最新记录为基准，避免用可能过期的 entry prop 覆盖字段；
    // 正文以编辑器当前文本为准（text 始终是最新内容）
    const existing = await db.entries.get(date)
    const base: DiaryEntry = existing ??
      entry ?? {
        date,
        title: deriveTitle(text),
        body: text,
        updatedAt: Date.now()
      }
    const next: DiaryEntry = {
      ...base,
      date,
      title: deriveTitle(text),
      body: text,
      updatedAt: Date.now(),
      dirty: true
    }
    if (field === 'weather') next.weather = value
    else next.mood = value
    await db.entries.put(next)
    onEntrySaved()
  }

  async function doSave(saveDate: string, body: string) {
    timer.current = undefined
    try {
      if (body.trim() === '') {
        const exists = await db.entries.get(saveDate)
        if (exists) {
          // 若该日记曾同步过，记墓碑防止远端文件被重新拉回
          if (exists.blobSha) {
            const st = await db.syncState.get(1)
            const deleted = [...(st?.deleted ?? []).filter((d) => d !== saveDate), saveDate]
            await db.syncState.put({ ...(st ?? { id: 1 }), deleted })
          }
          await db.entries.delete(saveDate)
        }
      } else {
        // 合并写入：保留原有天气 / 心情 / blobSha，避免仅编辑正文时丢失这些字段
        const existing = await db.entries.get(saveDate)
        await db.entries.put({
          ...(existing ?? { date: saveDate }),
          date: saveDate,
          title: deriveTitle(body),
          body,
          updatedAt: Date.now(),
          dirty: true
        })
      }
      setStatus('saved')
      onEntrySaved()
    } catch (e) {
      // 保存失败必须提示，不能静默当作成功（否则用户以为已保存）
      console.error('[DarkCube] save failed:', e)
      setStatus('error')
    }
  }

  /** 预览模式：导出当前日记为 .md 文件（含 front matter，与仓库格式一致） */
  function exportMd() {
    const content = serializeContent(text, { weather: entry?.weather, mood: entry?.mood })
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${date}.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function shift(delta: number) {
    const [y, m, d] = date.split('-').map(Number)
    const dt = new Date(y, m - 1, d + delta)
    onChangeDate(`${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`)
  }

  const deferredText = useDeferredValue(text)
  const words = useMemo(() => countWords(deferredText), [deferredText])
  const previewHtml = useMemo(
    () => (mode === 'preview' ? renderMarkdown(text) : ''),
    [mode, text]
  )
  const statusLabel =
    status === 'saving'
      ? t('editor.saving')
      : status === 'saved'
        ? t('editor.saved')
        : status === 'error'
          ? t('editor.saveFailed')
          : ''
  const w = metaBy(WEATHER_OPTIONS, entry?.weather)
  const m = metaBy(MOOD_OPTIONS, entry?.mood)

  return (
    <div className="view">
      <div className="glass-panel editor-wrap">
        <div className="editor__date">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label={t('editor.prevDay')}>
            ‹
          </button>
          <span className="editor__date-text">{formatDate(date)}</span>
          <span className="editor__date-short">{formatDateDot(date)}</span>
          <button className="icon-btn" onClick={() => shift(1)} aria-label={t('editor.nextDay')}>
            ›
          </button>
          <button
            className="icon-btn"
            onClick={() => setDateJumpOpen((v) => !v)}
            title={t('editor.jumpDate')}
            aria-label={t('editor.jumpDate')}
          >
            <IconCalendar />
          </button>
          <span style={{ flex: 1 }} />
          {entry ? (
            <span className="chip editor__status-chip">
              <span className="chip__dot chip__dot--on" />
              {t('editor.hasEntry')}
            </span>
          ) : (
            <span className="chip editor__status-chip">
              <span className="chip__dot" />
              {t('editor.newEntry')}
            </span>
          )}
        </div>

        {dateJumpOpen && (
          <div className="editor__jump-row collapse-in">
            <input
              type="date"
              className="input"
              value={date}
              onChange={(e) => {
                if (e.target.value) onChangeDate(e.target.value)
                setDateJumpOpen(false)
              }}
              aria-label={t('editor.jumpDate')}
            />
          </div>
        )}

        {mode === 'edit' ? (
          <div className="editor__meta-row">
            <div className="meta-group">
              <span className="meta-group__label">{t('editor.weather')}</span>
              <div className="meta-group__scroll">
                {WEATHER_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    className={`meta-chip${entry?.weather === o.id ? ' meta-chip--active' : ''}`}
                    onClick={() => void setMeta('weather', entry?.weather === o.id ? undefined : o.id)}
                    title={t(`weather.${o.id}`)}
                    aria-pressed={entry?.weather === o.id}
                  >
                    <span aria-hidden="true">{o.icon}</span>
                    <span className="meta-chip__label">{t(`weather.${o.id}`)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="meta-group">
              <span className="meta-group__label">{t('editor.mood')}</span>
              <div className="meta-group__scroll">
                {MOOD_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    className={`meta-chip${entry?.mood === o.id ? ' meta-chip--active' : ''}`}
                    onClick={() => void setMeta('mood', entry?.mood === o.id ? undefined : o.id)}
                    title={t(`mood.${o.id}`)}
                    aria-pressed={entry?.mood === o.id}
                  >
                    <span aria-hidden="true">{o.icon}</span>
                    <span className="meta-chip__label">{t(`mood.${o.id}`)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : entry?.weather || entry?.mood ? (
          // 预览模式：只读展示已选中的天气/心情；未选择则整行隐藏
          <div className="editor__meta-readonly">
            {w && (
              <span className="meta-readonly-chip">
                {w.icon} {t(`weather.${w.id}`)}
              </span>
            )}
            {m && (
              <span className="meta-readonly-chip">
                {m.icon} {t(`mood.${m.id}`)}
              </span>
            )}
          </div>
        ) : null}

        <div className="editor__toolbar">
          <div className="seg" role="tablist" aria-label={t('editor.edit')}>
            <button
              className={`seg__item${mode === 'edit' ? ' seg__item--active' : ''}`}
              onClick={() => setMode('edit')}
            >
              {t('editor.edit')}
            </button>
            <button
              className={`seg__item${mode === 'preview' ? ' seg__item--active' : ''}`}
              onClick={() => setMode('preview')}
            >
              {t('editor.preview')}
            </button>
          </div>
          <span style={{ flex: 1 }} />
          {mode === 'preview' && text.trim() !== '' && (
            <>
              <button className="btn btn--sm editor__export-btn" onClick={exportMd} title={t('editor.exportMd')}>
                {t('editor.exportMd')}
              </button>
              <button
                className="btn btn--sm btn--danger editor__delete-btn"
                onClick={() => setDeleteOpen(true)}
                title={t('dialog.deleteTitle')}
              >
                {t('dialog.delete')}
              </button>
            </>
          )}
          {words > 0 && <span className="editor__meta">{t('editor.words', { n: words })}</span>}
          {cloudStatus === 'busy' && (
            <span className="editor__status editor__status--busy">{t('editor.uploading')}</span>
          )}
          {cloudStatus === 'ok' && (
            <span className="editor__status editor__status--cloud">{t('editor.uploaded')}</span>
          )}
          {cloudStatus === 'fail' && (
            <span className="editor__status editor__status--error">{t('editor.uploadFailed')}</span>
          )}
          {statusLabel && (
            <span
              className={`editor__status${status === 'saving' ? ' editor__status--busy' : ''}${
                status === 'error' ? ' editor__status--error' : ''
              }`}
            >
              {statusLabel}
            </span>
          )}
        </div>

        {mode === 'edit' && (
          <div className="md-toolbar-wrap">
            <button
              className="md-toolbar-toggle"
              onClick={() => setMdToolbarOpen((v) => !v)}
              aria-expanded={mdToolbarOpen}
            >
              {mdToolbarOpen ? t('editor.collapseToolbar') : t('editor.expandToolbar')}
            </button>
            {mdToolbarOpen && (
              <div className="collapse-in">
                <MarkdownToolbar onApply={applyMd} />
              </div>
            )}
          </div>
        )}

        {mode === 'edit' ? (
          <textarea
            ref={taRef}
            className="editor__body"
            value={text}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={(e) => {
              // Ctrl/Cmd+Z 撤销，Shift+Ctrl/Cmd+Z（或 Ctrl+Y）重做
              if (!e.ctrlKey && !e.metaKey) return
              const key = e.key.toLowerCase()
              if (key === 'z') {
                if (e.shiftKey ? redo() : undo()) e.preventDefault()
              } else if (key === 'y' && !e.shiftKey) {
                if (redo()) e.preventDefault()
              }
            }}
            placeholder={t('editor.placeholder')}
            spellCheck={false}
          />
        ) : (
          <div
            className={`editor__preview md-body${appMode ? ' editor__preview--tap' : ''}`}
            onClick={appMode ? () => setMode('edit') : undefined}
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        )}

        {text.trim() === '' && <div className="note">{t('editor.note')}</div>}
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        date={date}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false)
          onDelete(date)
          // 删除后清空编辑内容，回到「新日记」状态
          setText('')
          setStatus('idle')
        }}
      />
    </div>
  )
}
