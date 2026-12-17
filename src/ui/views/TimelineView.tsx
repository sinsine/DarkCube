import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DiaryEntry } from '../../core/types'
import { firstSentence } from '../../core/markdown'
import { metaBy, MOOD_OPTIONS, WEATHER_OPTIONS } from '../../core/meta'
import { formatWeekday, getLang, t } from '../../core/i18n'
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog'

interface TimelineViewProps {
  entries: DiaryEntry[]
  conflictCount?: number
  onOpen: (date: string) => void
  /** 删除日记（本地 + 云端） */
  onDelete: (date: string) => void
}

function excerpt(body: string): string {
  const plain = body.replace(/[#>*_`~\-[\]]/g, ' ').replace(/\s+/g, ' ').trim()
  return plain.length > 90 ? `${plain.slice(0, 90)}…` : plain
}

/** YYYY-MM-DD → 语言化的「月 日」 */
function dayLabel(date: string): string {
  const [, m, d] = date.split('-').map(Number)
  const lang = getLang()
  if (lang === 'en') {
    return new Date(Number(date.slice(0, 4)), m - 1, d).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    })
  }
  if (lang === 'ja') return `${m}月${d}日`
  return `${m} 月 ${d} 日`
}

interface YearGroup {
  year: string
  items: DiaryEntry[]
}

const SWIPE_WIDTH = 80

interface TimelineItemProps {
  entry: DiaryEntry
  /** 当前语言：语言切换时需要重渲染条目文案（memo 依赖） */
  lang: string
  swiped: boolean
  animDelay: number
  /** 退出动画进行中（确认删除后到真正移除前的 200ms） */
  exiting: boolean
  onSwipeOpen: (date: string) => void
  onSwipeClose: () => void
  onNavigate: (date: string) => void
  /** 请求打开删除确认弹窗 */
  onRequestDelete: (date: string) => void
}

/** 单条时间线卡片：左滑露出删除按钮（纵向滚动不会误触发） */
const TimelineItem = memo(function TimelineItem({
  entry: e,
  lang,
  swiped,
  animDelay,
  exiting,
  onSwipeOpen,
  onSwipeClose,
  onNavigate,
  onRequestDelete
}: TimelineItemProps) {
  const itemRef = useRef<HTMLButtonElement | null>(null)
  const startX = useRef<number | null>(null)
  const startY = useRef<number | null>(null)
  const draggingRef = useRef(false)
  const pendingX = useRef(0)
  const rafRef = useRef<number | undefined>(undefined)
  const suppressClick = useRef(false)
  const [dragging, setDragging] = useState(false)

  const w = metaBy(WEATHER_OPTIONS, e.weather)
  const m = metaBy(MOOD_OPTIONS, e.mood)

  const title = useMemo(() => {
    void lang // 语言变化时重算
    return e.body ? firstSentence(e.body) || t('timeline.untitled') : e.title || t('timeline.untitled')
  }, [e.body, e.title, lang])
  const ex = useMemo(() => (e.body ? excerpt(e.body) : ''), [e.body])
  const day = useMemo(() => dayLabel(e.date), [e.date, lang])
  const week = useMemo(() => formatWeekday(e.date), [e.date, lang])

  function setTranslate(x: number) {
    const el = itemRef.current
    if (el) el.style.transform = `translateX(${x}px)`
  }

  // 非拖动状态下，让位置跟随 swiped 状态（带过渡动画）
  useEffect(() => {
    if (dragging) return
    setTranslate(swiped ? -SWIPE_WIDTH : 0)
  }, [swiped, dragging])

  useEffect(() => {
    return () => {
      if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  function cancelDrag() {
    if (rafRef.current !== undefined) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = undefined
    }
    if (draggingRef.current) {
      draggingRef.current = false
      setDragging(false)
    }
  }

  function onPointerDown(ev: React.PointerEvent) {
    if (swiped) return
    startX.current = ev.clientX
    startY.current = ev.clientY
    suppressClick.current = false
    // 捕获指针：拖动过程中光标移出卡片也不中断（鼠标左滑可完整拉出删除按钮）
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId)
    } catch {
      /* 某些环境不支持，忽略 */
    }
  }

  function onPointerMove(ev: React.PointerEvent) {
    if (startX.current === null || startY.current === null) return
    const dxNow = ev.clientX - startX.current
    const dyNow = ev.clientY - startY.current
    // 纵向位移占优 → 判定为滚动，取消滑动（修复上下滑动误触发左滑删除）
    if (Math.abs(dyNow) > Math.abs(dxNow) * 1.2) {
      startX.current = null
      startY.current = null
      cancelDrag()
      setTranslate(0)
      return
    }
    if (dxNow < -4) {
      if (!draggingRef.current) {
        draggingRef.current = true
        setDragging(true)
      }
      pendingX.current = Math.max(-SWIPE_WIDTH, dxNow)
      if (rafRef.current === undefined) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = undefined
          setTranslate(pendingX.current)
        })
      }
    }
  }

  function onPointerUp(ev: React.PointerEvent) {
    if (startX.current === null) return
    const d = ev.clientX - startX.current
    startX.current = null
    startY.current = null
    if (rafRef.current !== undefined) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = undefined
    }
    const wasDragging = draggingRef.current
    draggingRef.current = false
    if (wasDragging) {
      // 拖动结束后浏览器还会补发一次 click，避免误触发“打开/关闭”
      suppressClick.current = true
      window.setTimeout(() => {
        suppressClick.current = false
      }, 0)
      setDragging(false)
      if (d < -40) onSwipeOpen(e.date)
      else onSwipeClose()
    }
    try {
      ev.currentTarget.releasePointerCapture(ev.pointerId)
    } catch {
      /* ignore */
    }
  }

  function onPointerCancel() {
    startX.current = null
    startY.current = null
    cancelDrag()
  }

  function handleClick() {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    if (swiped) {
      onSwipeClose()
    } else {
      onNavigate(e.date)
    }
  }

  return (
    <div className={`timeline-item-swipe${exiting ? ' timeline-item-swipe--exiting' : ''}`}>
      <button
        className={`swipe-delete${swiped ? ' swipe-delete--open' : ''}`}
        onClick={() => onRequestDelete(e.date)}
        aria-label={t('timeline.delete')}
      >
        {t('timeline.delete')}
      </button>
      <button
        ref={itemRef}
        className={`timeline-item glass-panel--flat${swiped ? ' timeline-item--swiped' : ''}${
          dragging ? ' timeline-item--dragging' : ''
        }`}
        style={{ animationDelay: `${animDelay}ms` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={() => {
          if (startX.current !== null) {
            startX.current = null
            startY.current = null
            cancelDrag()
          }
        }}
        onClick={handleClick}
        draggable={false}
      >
        <div className="timeline-item__date">
          <div className="timeline-item__day">{day}</div>
          <div className="timeline-item__week">{week}</div>
        </div>
        <div className="timeline-item__content">
          {(w || m) && (
            <div className="timeline-item__meta">
              {w && (
                <span>
                  {w.icon} {t(`weather.${w.id}`)}
                </span>
              )}
              {m && (
                <span>
                  {m.icon} {t(`mood.${m.id}`)}
                </span>
              )}
            </div>
          )}
          <div className="timeline-item__title">{title}</div>
          {ex && <div className="timeline-item__excerpt">{ex}</div>}
        </div>
      </button>
    </div>
  )
})

export function TimelineView({ entries, conflictCount, onOpen, onDelete }: TimelineViewProps) {
  const lang = getLang()
  const [swipedDate, setSwipedDate] = useState<string | null>(null)
  // 删除确认弹窗：待删除的日期
  const [confirmDate, setConfirmDate] = useState<string | null>(null)
  // 退出动画中的日期（确认后先播动画，200ms 后再真正删除）
  const [exitingDate, setExitingDate] = useState<string | null>(null)
  const exitTimer = useRef<number | undefined>(undefined)

  const groups = useMemo<YearGroup[]>(() => {
    const sorted = [...entries].sort((a, b) => (a.date < b.date ? 1 : -1))
    const result: YearGroup[] = []
    for (const e of sorted) {
      const year = e.date.slice(0, 4)
      const last = result[result.length - 1]
      if (last && last.year === year) last.items.push(e)
      else result.push({ year, items: [e] })
    }
    return result
  }, [entries])

  // 组件卸载时清理退出定时器
  useEffect(() => {
    return () => {
      if (exitTimer.current !== undefined) clearTimeout(exitTimer.current)
    }
  }, [])

  const handleSwipeOpen = useCallback((date: string) => setSwipedDate(date), [])
  const handleSwipeClose = useCallback(() => setSwipedDate(null), [])
  const handleNavigate = useCallback((date: string) => onOpen(date), [onOpen])
  const handleRequestDelete = useCallback((date: string) => setConfirmDate(date), [])

  /** 确认删除：先播退出动画，再真正删除 */
  function confirmDelete() {
    if (!confirmDate) return
    const date = confirmDate
    setConfirmDate(null)
    setExitingDate(date)
    exitTimer.current = window.setTimeout(() => {
      onDelete(date)
      setExitingDate(null)
    }, 200)
  }

  if (groups.length === 0 && !conflictCount) {
    return (
      <div className="view">
        <div className="glass-panel timeline-wrap">
          <div className="empty">
            <div className="empty__icon">墨</div>
            <div>{t('timeline.empty')}</div>
            <div style={{ fontSize: 13, color: 'var(--ink-3)' }}>{t('timeline.emptyHint')}</div>
          </div>
        </div>
      </div>
    )
  }

  let animIndex = 0

  return (
    <div className="view">
      <div className="timeline-wrap">
        {conflictCount ? (
          <div className="note">{t('timeline.conflicts', { n: conflictCount })}</div>
        ) : null}

        {groups.map((g) => (
          <section key={g.year} className="timeline-year">
            <div className="timeline-year__head">
              <span className="timeline-year__title">{t('timeline.yearLabel', { y: g.year })}</span>
              <span className="timeline-year__count">{t('timeline.count', { n: g.items.length })}</span>
            </div>

            {g.items.map((e) => {
              const delay = Math.min(animIndex * 50, 420)
              animIndex++
              return (
                <TimelineItem
                  key={e.date}
                  entry={e}
                  lang={lang}
                  swiped={swipedDate === e.date}
                  exiting={exitingDate === e.date}
                  animDelay={delay}
                  onSwipeOpen={handleSwipeOpen}
                  onSwipeClose={handleSwipeClose}
                  onNavigate={handleNavigate}
                  onRequestDelete={handleRequestDelete}
                />
              )
            })}
          </section>
        ))}
      </div>

      <DeleteConfirmDialog
        open={confirmDate !== null}
        date={confirmDate ?? undefined}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmDate(null)}
      />
    </div>
  )
}
