import { useEffect, useState } from 'react'
import type { ConflictInfo, ConflictResolution } from '../../core/types'
import { formatDate, t } from '../../core/i18n'
import { WEATHER_OPTIONS, MOOD_OPTIONS, metaBy } from '../../core/meta'

interface ConflictDialogProps {
  open: boolean
  conflicts: ConflictInfo[]
  /** 用户完成全部选择后回调（顺序与 conflicts 一致） */
  onResolve: (resolutions: ConflictResolution[]) => void
  onClose: () => void
}

function timeLabel(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 冲突裁决窗口：并排展示本机与云端的同一篇日记，由用户选择保留哪一边 */
export function ConflictDialog({ open, conflicts, onResolve, onClose }: ConflictDialogProps) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<ConflictResolution[]>([])

  useEffect(() => {
    if (open) {
      setIndex(0)
      setAnswers([])
    }
  }, [open])

  if (!open || conflicts.length === 0) return null

  const current = conflicts[Math.min(index, conflicts.length - 1)]
  const weather = metaBy(WEATHER_OPTIONS, current.local.weather)
  const mood = metaBy(MOOD_OPTIONS, current.local.mood)
  const remoteWeather = metaBy(WEATHER_OPTIONS, current.remote.weather)
  const remoteMood = metaBy(MOOD_OPTIONS, current.remote.mood)

  function choose(choice: ConflictResolution) {
    const next = [...answers, choice]
    if (index + 1 >= conflicts.length) {
      onResolve(next)
      return
    }
    setAnswers(next)
    setIndex(index + 1)
  }

  return (
    <div className="dialog-mask" onClick={onClose} role="presentation">
      <div
        className="dialog glass-panel conflict-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={t('conflict.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog__head">
          <div>
            <div className="dialog__title">{t('conflict.title')}</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-2)', marginTop: 2 }}>
              {formatDate(current.date)} · {t('conflict.count', { i: index + 1, n: conflicts.length })}
            </div>
          </div>
          <button className="dialog__close" onClick={onClose} aria-label={t('dialog.close')}>
            ×
          </button>
        </div>

        <div className="conflict-sub">{t('conflict.subtitle')}</div>

        {conflicts.length > 1 && (
          <div className="conflict-dots" aria-hidden="true">
            {conflicts.map((c, i) => (
              <span key={c.date} className={`conflict-dot${i <= index ? ' conflict-dot--done' : ''}`} />
            ))}
          </div>
        )}

        <div className="conflict-panes">
          <section className="conflict-pane">
            <div className="conflict-pane__head">
              <span className="conflict-pane__tag">{t('conflict.local')}</span>
              <span className="conflict-pane__time">
                {t('conflict.updatedAt', { t: timeLabel(current.local.updatedAt) })}
              </span>
            </div>
            {(weather || mood) && (
              <div className="conflict-pane__meta">
                {weather && <span>{weather.icon} {t(`weather.${weather.id}`)}</span>}
                {mood && <span>{mood.icon} {t(`mood.${mood.id}`)}</span>}
              </div>
            )}
            <div className="conflict-pane__body">
              {current.local.body.trim() ? current.local.body : <span className="muted">{t('conflict.empty')}</span>}
            </div>
          </section>

          <section className="conflict-pane">
            <div className="conflict-pane__head">
              <span className="conflict-pane__tag">{t('conflict.remote')}</span>
            </div>
            {(remoteWeather || remoteMood) && (
              <div className="conflict-pane__meta">
                {remoteWeather && <span>{remoteWeather.icon} {t(`weather.${remoteWeather.id}`)}</span>}
                {remoteMood && <span>{remoteMood.icon} {t(`mood.${remoteMood.id}`)}</span>}
              </div>
            )}
            <div className="conflict-pane__body">
              {current.remote.body.trim() ? current.remote.body : <span className="muted">{t('conflict.empty')}</span>}
            </div>
          </section>
        </div>

        <div className="conflict-actions">
          <button className="conflict-choice" onClick={() => choose('local')}>
            <span className="conflict-choice__label">{t('conflict.keepLocal')}</span>
            <span className="conflict-choice__hint">{t('conflict.keepLocalHint')}</span>
          </button>
          <button className="conflict-choice" onClick={() => choose('remote')}>
            <span className="conflict-choice__label">{t('conflict.keepRemote')}</span>
            <span className="conflict-choice__hint">{t('conflict.keepRemoteHint')}</span>
          </button>
          <button className="conflict-choice" onClick={() => choose('both')}>
            <span className="conflict-choice__label">{t('conflict.keepBoth')}</span>
            <span className="conflict-choice__hint">{t('conflict.keepBothHint')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
