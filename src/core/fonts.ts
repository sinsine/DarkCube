/** 字体设置：界面 / 正文 / 标题 / 代码 四类可独立选择 */

export type FontCategory = 'ui' | 'body' | 'heading' | 'mono'

export interface FontConfig {
  ui: string
  body: string
  heading: string
  mono: string
}

export interface FontPreset {
  id: string
  /** i18n 词条后缀，如 font.sans */
  key: string
  stack: string
}

const SANS_CN = '"Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif'
const SERIF_CN =
  '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", Georgia, "Times New Roman", serif'

/** 预设字体族（顺序即下拉框顺序） */
export const FONT_PRESETS: FontPreset[] = [
  { id: 'default', key: 'default', stack: `system-ui, -apple-system, ${SANS_CN}` },
  { id: 'sans', key: 'sans', stack: SANS_CN },
  { id: 'serif', key: 'serif', stack: SERIF_CN },
  { id: 'hei', key: 'hei', stack: '"Microsoft YaHei", "PingFang SC", "Heiti SC", "Noto Sans SC", sans-serif' },
  { id: 'song', key: 'song', stack: '"SimSun", "Songti SC", "Noto Serif SC", "Source Han Serif SC", serif' },
  { id: 'kai', key: 'kai', stack: '"KaiTi", "STKaiti", "Kaiti SC", "TW-Kai", serif' },
  { id: 'round', key: 'round', stack: '"YouYuan", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif' },
  { id: 'mono', key: 'mono', stack: '"Cascadia Code", Consolas, "SF Mono", ui-monospace, monospace' }
]

const CUSTOM_PREFIX = 'custom:'

/** 各分类的默认字体族（与 tokens.css 的初始值一致） */
export const DEFAULT_STACKS: Record<FontCategory, string> = {
  ui: `system-ui, -apple-system, ${SANS_CN}`,
  body: SERIF_CN,
  heading: SANS_CN,
  mono: '"Cascadia Code", Consolas, "SF Mono", ui-monospace, monospace'
}

export const DEFAULT_FONTS: FontConfig = {
  ui: 'default',
  body: 'serif',
  heading: 'sans',
  mono: 'mono'
}

const STORAGE_KEY = 'darkcube-fonts'

/** 把存储值（预设 id 或 custom:<family>）解析为可用的 font-family 字符串 */
export function resolveFamily(value: string, fallback: string): string {
  if (value.startsWith(CUSTOM_PREFIX)) {
    const family = value.slice(CUSTOM_PREFIX.length).trim()
    if (!family) return fallback
    // 用户没写通用字族时补一个，避免浏览器回退到怪异字体
    const hasGeneric = /(sans-serif|serif|monospace|cursive|fantasy|system-ui)\s*$/i.test(family)
    return hasGeneric ? family : `${family}, ${fallback.includes('serif') ? 'serif' : 'sans-serif'}`
  }
  const preset = FONT_PRESETS.find((p) => p.id === value)
  return preset?.stack ?? fallback
}

export function customValue(family: string): string {
  return CUSTOM_PREFIX + family
}

export function isCustom(value: string): boolean {
  return value.startsWith(CUSTOM_PREFIX)
}

export function customFamily(value: string): string {
  return isCustom(value) ? value.slice(CUSTOM_PREFIX.length) : ''
}

/** 读取已保存的字体配置（缺失项回退默认） */
export function loadFonts(): FontConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_FONTS }
    const data = JSON.parse(raw) as Partial<FontConfig>
    return {
      ui: data.ui ?? DEFAULT_FONTS.ui,
      body: data.body ?? DEFAULT_FONTS.body,
      heading: data.heading ?? DEFAULT_FONTS.heading,
      mono: data.mono ?? DEFAULT_FONTS.mono
    }
  } catch {
    return { ...DEFAULT_FONTS }
  }
}

export function saveFonts(config: FontConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    // 存储不可用时静默忽略（仅本次会话生效）
  }
}

/** 应用字体到 CSS 变量 */
export function applyFonts(config: FontConfig): void {
  const root = document.documentElement
  root.style.setProperty('--font-ui', resolveFamily(config.ui, DEFAULT_STACKS.ui))
  root.style.setProperty('--font-body', resolveFamily(config.body, DEFAULT_STACKS.body))
  root.style.setProperty('--font-heading', resolveFamily(config.heading, DEFAULT_STACKS.heading))
  root.style.setProperty('--font-mono', resolveFamily(config.mono, DEFAULT_STACKS.mono))
}
