import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { GitHubSettings } from '../../core/types'
import { ensureRepo, friendlyGitHubError, getCurrentUser } from '../../core/github/api'
import { t } from '../../core/i18n'
import { TutorialDialog } from './TutorialDialog'

interface LoginDialogProps {
  open: boolean
  onClose: () => void
  /** 预填的既有配置 */
  initial: GitHubSettings | null
  /** 登录成功回调（由上层持久化） */
  onSaved: (s: GitHubSettings) => void
}

type Status = 'idle' | 'busy' | 'error'

const DEFAULT_REPO = 'darkcube-diary'
const TOKEN_PAGE = 'https://github.com/settings/personal-access-tokens/new'

/** 判断输入的字符串像不像 GitHub Token（用于即时提示，不做严格校验） */
function looksLikeToken(v: string): boolean {
  return /^(github_pat_|ghp_|gho_|ghu_|ghs_)/.test(v.trim())
}

/** 图形化登录向导：生成 Token → 填写信息 → 完成 */
export function LoginDialog({ open, onClose, initial, onSaved }: LoginDialogProps) {
  const [step, setStep] = useState(0)
  const [token, setToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [repoName, setRepoName] = useState(DEFAULT_REPO)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [pasteMsg, setPasteMsg] = useState('')
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [saved, setSaved] = useState<GitHubSettings | null>(null)

  useEffect(() => {
    if (open) {
      setStep(0)
      setToken(initial?.token ?? '')
      setShowToken(false)
      setRepoName(initial?.repo ?? DEFAULT_REPO)
      setStatus('idle')
      setError('')
      setPasteMsg('')
      setSaved(null)
    }
  }, [open, initial])

  const steps = useMemo(() => [t('login.step1'), t('login.step2'), t('login.step3')], [])
  const tokenOk = looksLikeToken(token)

  if (!open) return null

  /** 从剪贴板粘贴：失败时给出提示而不是静默失败 */
  async function handlePaste() {
    setPasteMsg('')
    try {
      const text = await navigator.clipboard.readText()
      if (text.trim()) {
        setToken(text.trim())
      } else {
        setPasteMsg(t('login.pasteFailed'))
      }
    } catch {
      setPasteMsg(t('login.pasteFailed'))
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (status === 'busy') return
    const tk = token.trim()
    const repo = repoName.trim() || DEFAULT_REPO
    if (!tk) return
    setStatus('busy')
    setError('')
    try {
      const user = await getCurrentUser(tk)
      const repoInfo = await ensureRepo(tk, user.login, repo)
      const next: GitHubSettings = {
        id: 1,
        token: tk,
        owner: user.login,
        repo: repoInfo.name,
        defaultBranch: repoInfo.default_branch,
        userLogin: user.login,
        userAvatar: user.avatar_url,
        autoSync: initial?.autoSync ?? false
      }
      setSaved(next)
      setStatus('idle')
      setStep(2)
      onSaved(next)
    } catch (err) {
      setStatus('error')
      setError(friendlyGitHubError(err))
    }
  }

  return (
    <>
      <div className="dialog-mask" onClick={onClose} role="presentation">
        <div
          className="dialog glass-panel login-dialog"
          role="dialog"
          aria-modal="true"
          aria-label={t('login.title')}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="dialog__head">
            <div>
              <div className="dialog__title">{t('login.title')}</div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-2)', marginTop: 2 }}>
                {t('login.subtitle')}
              </div>
            </div>
            <button className="dialog__close" onClick={onClose} aria-label={t('dialog.close')}>
              ×
            </button>
          </div>

          {/* 步骤指示器 */}
          <ol className="wizard-steps">
            {steps.map((label, i) => (
              <li
                key={label}
                className={`wizard-step${i === step ? ' wizard-step--active' : ''}${
                  i < step ? ' wizard-step--done' : ''
                }`}
              >
                <span className="wizard-step__dot">{i < step ? '✓' : i + 1}</span>
                <span className="wizard-step__label">{label}</span>
              </li>
            ))}
          </ol>

          {/* 第一步：生成 Token */}
          {step === 0 && (
            <div className="wizard-body">
              <div className="wizard-title">{t('login.step1Title')}</div>
              <p className="wizard-desc">{t('login.step1Desc')}</p>

              <a className="btn btn--primary btn--block wizard-cta" href={TOKEN_PAGE} target="_blank" rel="noreferrer">
                {t('login.openTokenPage')} ↗
              </a>

              <div className="perm-list">
                <div className="perm-card">
                  <span className="perm-card__key">1</span>
                  <div className="perm-card__body">
                    <div className="perm-card__title">{t('login.permAccess')}</div>
                  </div>
                </div>
                <div className="perm-card">
                  <span className="perm-card__key">2</span>
                  <div className="perm-card__body">
                    <div className="perm-card__title">{t('login.permContents')}</div>
                  </div>
                </div>
                <div className="perm-card">
                  <span className="perm-card__key">3</span>
                  <div className="perm-card__body">
                    <div className="perm-card__title">{t('login.permAdmin')}</div>
                  </div>
                </div>
              </div>

              <div className="note wizard-note">{t('login.permNote')}</div>

              <div className="wizard-actions">
                <button type="button" className="btn btn--primary" onClick={() => setStep(1)} style={{ flex: 1 }}>
                  {t('login.next')} →
                </button>
              </div>

              <button
                type="button"
                className="btn btn--sm"
                onClick={() => setTutorialOpen(true)}
                style={{ alignSelf: 'center', marginTop: 6 }}
              >
                {t('login.tutorialBtn')}
              </button>
            </div>
          )}

          {/* 第二步：填写信息 */}
          {step === 1 && (
            <form onSubmit={handleSubmit} className="wizard-body">
              <div className="field">
                <label className="field__label" htmlFor="lg-token">
                  Personal Access Token
                </label>
                <div className="input-row">
                  <input
                    id="lg-token"
                    className="input"
                    type={showToken ? 'text' : 'password'}
                    placeholder="github_pat_…"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                    autoFocus
                  />
                  <button type="button" className="btn btn--sm" onClick={() => void handlePaste()}>
                    {t('login.paste')}
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => setShowToken((v) => !v)}
                    aria-pressed={showToken}
                  >
                    {showToken ? t('login.hide') : t('login.show')}
                  </button>
                </div>
                {tokenOk && <div className="field__hint field__hint--ok">{t('login.tokenDetected')}</div>}
                {pasteMsg && <div className="field__hint">{pasteMsg}</div>}
              </div>

              <div className="field">
                <label className="field__label" htmlFor="lg-repo">
                  {t('login.repoName')}
                </label>
                <input
                  id="lg-repo"
                  className="input"
                  placeholder={DEFAULT_REPO}
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <div className="field__hint">{t('login.repoHint')}</div>
              </div>

              {status === 'error' && <div className="note note--error">{error}</div>}

              <div className="wizard-actions">
                <button type="button" className="btn" onClick={() => setStep(0)} style={{ flex: 1 }}>
                  ← {t('login.back')}
                </button>
                <button type="submit" className="btn btn--primary" disabled={status === 'busy'} style={{ flex: 2 }}>
                  {status === 'busy' ? t('login.submitting') : t('login.submit')}
                </button>
              </div>

              <div className="note">{t('login.note')}</div>
            </form>
          )}

          {/* 第三步：完成 */}
          {step === 2 && saved && (
            <div className="wizard-body wizard-body--center">
              <div className="wizard-success">
                <span className="wizard-success__check">✓</span>
              </div>
              <div className="wizard-title">{t('login.success')}</div>
              {saved.userAvatar && (
                <img className="wizard-avatar" src={saved.userAvatar} alt="" referrerPolicy="no-referrer" />
              )}
              <div className="wizard-desc">{t('login.successDesc')}</div>
              <div className="wizard-repo">
                {saved.owner}/{saved.repo}
              </div>
              <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
                {t('login.done')}
              </button>
            </div>
          )}
        </div>
      </div>

      <TutorialDialog open={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </>
  )
}
