import React from 'react'
import ReactDOM from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { ErrorBoundary } from './ui/components/ErrorBoundary'
import { applyFonts, loadFonts } from './core/fonts'
import { applyZoom, loadZoom } from './core/zoom'
import './styles/tokens.css'
import './styles/base.css'
import './styles/glass.css'
import './styles/app.css'

// 渲染前应用主题 / 字体 / 缩放，避免首屏闪烁
const initialTheme = localStorage.getItem('darkcube-theme') === 'dark' ? 'dark' : 'light'
document.documentElement.dataset.theme = initialTheme
const themeMeta = document.querySelector('meta[name="theme-color"]')
if (themeMeta) themeMeta.setAttribute('content', initialTheme === 'dark' ? '#0a0a0a' : '#f4f4f4')
applyFonts(loadFonts())
applyZoom(loadZoom())

// 全局异常兜底：避免未捕获错误静默失败（仅记录，不上报）
window.addEventListener('error', (e) => {
  console.error('[DarkCube] uncaught error:', e.error ?? e.message)
})
window.addEventListener('unhandledrejection', (e) => {
  console.error('[DarkCube] unhandled rejection:', e.reason)
})

registerSW({ immediate: true })

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
