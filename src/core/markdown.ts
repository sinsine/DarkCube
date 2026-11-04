import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { getLang } from './i18n'

marked.setOptions({ gfm: true, breaks: true })

/** Markdown → 安全 HTML（DOMPurify 消毒，防注入） */
export function renderMarkdown(src: string): string {
  const html = marked.parse(src, { async: false }) as string
  return DOMPurify.sanitize(html)
}

/** 从正文提取标题：优先首个 # 标题，否则取第一句话 */
export function deriveTitle(body: string): string {
  for (const line of body.split('\n')) {
    const m = line.match(/^#\s+(.+?)\s*$/)
    if (m) return m[1].trim()
  }
  return firstSentence(body)
}

/**
 * 正文的第一句话（语言感知）：
 * - 无论语言，回车换行都视为断句；
 * - 只要遇到标点符号就断句，包括：句号、逗号、顿号、分号、冒号、省略号、破折号、
 *   引号（「」『』“”‘’）、括号（（）【】《》〈〉）等；
 * - 若书面语言不使用空格分词（中日文），则空格也视为断句；
 * - 英语按单词间的空格保持连续，按句子标点断句。
 */
export function firstSentence(body: string): string {
  const plain = body.replace(/[#>*_`~\-[\]]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!plain) return ''
  const breakOnSpace = getLang() === 'en' ? false : true
  // 先按换行取第一行
  const firstLine = plain.split('\n')[0]?.trim() ?? ''
  if (!firstLine) return ''
  // 中日文：空格与一切标点都断句；英语：仅标点断句（保持单词连续）
  const re = breakOnSpace
    ? /[\s。！？!?；;，,、：:…—–·“”‘’「」『』（）()【】《》〈〉]/
    : /[.。!?！？;；:：,，()（）\[\]{}<>“”‘’「」『』…—–]/
  const sentence = firstLine.split(re)[0]?.trim() ?? ''
  return sentence.length > 28 ? `${sentence.slice(0, 28)}…` : sentence
}

/** 字数统计：中文按字计，英文/数字按词计 */
export function countWords(s: string): number {
  const cjk = (s.match(/[\u3400-\u9fff]/g) ?? []).length
  const words = (s.replace(/[\u3400-\u9fff]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? []).length
  return cjk + words
}

/* ---------- 编辑器图形化 Markdown 辅助 ---------- */

export type MdOp =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'link'
  | 'codeblock'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'quote'
  | 'ul'
  | 'ol'
  | 'task'
  | 'hr'

export interface MdTransform {
  value: string
  start: number
  end: number
}

/** 对选中文本应用 Markdown 操作，返回新文本与光标位置
 *  约定：返回的 start === end，即插入格式后不选中任何内容，
 *  用户点完按钮可以直接继续打字。 */
export function transformMarkdown(text: string, selStart: number, selEnd: number, op: MdOp): MdTransform {
  const sel = text.slice(selStart, selEnd)

  switch (op) {
    case 'bold':
      return wrap('**', '**')
    case 'italic':
      return wrap('*', '*')
    case 'strike':
      return wrap('~~', '~~')
    case 'code':
      return wrap('`', '`')
    case 'link': {
      if (sel) {
        const inserted = '[' + sel + '](https://)'
        const p = selStart + inserted.length
        return { value: text.slice(0, selStart) + inserted + text.slice(selEnd), start: p, end: p }
      }
      // 无选区：插入空链接模板，光标落在方括号内
      const p = selStart + 1
      return { value: text.slice(0, selStart) + '[](https://)' + text.slice(selEnd), start: p, end: p }
    }
    case 'codeblock': {
      if (sel) {
        const before = '\n```\n'
        const after = '\n```\n'
        const p = selStart + before.length + sel.length
        return {
          value: text.slice(0, selStart) + before + sel + after + text.slice(selEnd),
          start: p,
          end: p
        }
      }
      const v = text.slice(0, selStart) + '\n```\n\n```\n' + text.slice(selEnd)
      const p = selStart + '\n```\n'.length
      return { value: v, start: p, end: p }
    }
    case 'hr': {
      const insert = '\n\n---\n\n'
      const p = selStart + insert.length
      return { value: text.slice(0, selStart) + insert + text.slice(selEnd), start: p, end: p }
    }
    case 'h1':
      return toggleLines('# ')
    case 'h2':
      return toggleLines('## ')
    case 'h3':
      return toggleLines('### ')
    case 'quote':
      return toggleLines('> ')
    case 'ul':
      return toggleLines('- ')
    case 'ol':
      return toggleLines('1. ')
    case 'task':
      return toggleLines('- [ ] ')
  }

  function wrap(before: string, after: string): MdTransform {
    if (sel) {
      // 光标落在被包裹内容之后、结尾标记之前，可继续往里打字
      const p = selEnd + before.length
      return {
        value: text.slice(0, selStart) + before + sel + after + text.slice(selEnd),
        start: p,
        end: p
      }
    }
    const p = selStart + before.length
    return { value: text.slice(0, selStart) + before + after + text.slice(selEnd), start: p, end: p }
  }

  function toggleLines(prefix: string): MdTransform {
    const lineStart = text.lastIndexOf('\n', selStart - 1) + 1
    let lineEnd = text.indexOf('\n', selEnd)
    if (lineEnd === -1) lineEnd = text.length
    const block = text.slice(lineStart, lineEnd)
    const lines = block.split('\n')
    const allPrefixed = lines.length > 0 && lines.every((l) => l.startsWith(prefix))
    const newLines = lines.map((l) => (allPrefixed ? l.slice(prefix.length) : prefix + l))
    const joined = newLines.join('\n')
    // 光标落在整块末尾，不再整行选中（否则接着打字会把内容替换掉）
    const p = lineStart + joined.length
    return {
      value: text.slice(0, lineStart) + joined + text.slice(lineEnd),
      start: p,
      end: p
    }
  }
}
