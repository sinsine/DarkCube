import { useMemo } from 'react'
import {
  FONT_PRESETS,
  customFamily,
  customValue,
  isCustom,
  type FontPreset
} from '../../core/fonts'
import { t } from '../../core/i18n'

interface FontSelectProps {
  label: string
  value: string
  onChange: (value: string) => void
  /** 预览文本用的 CSS 变量名，如 --font-body */
  previewVar: string
}

const CUSTOM_ID = '__custom__'

/** 单个字体选择器：预设下拉 + 自定义字体族输入 + 实时预览 */
export function FontSelect({ label, value, onChange, previewVar }: FontSelectProps) {
  const presets = useMemo(() => FONT_PRESETS, [])
  const custom = isCustom(value)

  return (
    <div className="font-row">
      <div className="font-row__head">
        <span className="font-row__label">{label}</span>
        <select
          className="input input--select font-row__select"
          value={custom ? CUSTOM_ID : value}
          onChange={(e) => {
            const next = e.target.value
            onChange(next === CUSTOM_ID ? customValue(customFamily(value) || 'Georgia') : next)
          }}
          aria-label={label}
        >
          {presets.map((p: FontPreset) => (
            <option key={p.id} value={p.id}>
              {t(`font.${p.key}`)}
            </option>
          ))}
          <option value={CUSTOM_ID}>{t('settings.fontCustom')}</option>
        </select>
      </div>

      {custom && (
        <input
          className="input font-row__custom"
          value={customFamily(value)}
          onChange={(e) => onChange(customValue(e.target.value))}
          placeholder={t('settings.fontCustomPlaceholder')}
          spellCheck={false}
          aria-label={t('settings.fontCustom')}
        />
      )}

      <div className="font-row__preview" style={{ fontFamily: `var(${previewVar})` }}>
        {t('settings.fontPreview')}
      </div>
    </div>
  )
}
