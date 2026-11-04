/** 界面缩放：Ctrl + 滚轮调整，持久化到本地 */

export const ZOOM_MIN = 0.75
export const ZOOM_MAX = 1.75
export const ZOOM_STEP = 0.1
export const ZOOM_DEFAULT = 1

const STORAGE_KEY = 'darkcube-zoom'

export function clampZoom(z: number): number {
  if (!Number.isFinite(z)) return ZOOM_DEFAULT
  // 保留两位小数，避免 1.0000000000000002 这类浮点噪声
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100))
}

export function loadZoom(): number {
  try {
    return clampZoom(Number(localStorage.getItem(STORAGE_KEY) ?? ZOOM_DEFAULT))
  } catch {
    return ZOOM_DEFAULT
  }
}

export function saveZoom(z: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(clampZoom(z)))
  } catch {
    // 忽略
  }
}

/**
 * 应用缩放。使用 CSS zoom（Chromium / WebView2 / Android WebView 均支持），
 * 相比 transform: scale 不会让布局尺寸和滚动区域错位。
 */
export function applyZoom(z: number): void {
  document.documentElement.style.zoom = String(clampZoom(z))
}

/** 缩放到下一个档位（dir=1 放大，-1 缩小） */
export function nextZoom(current: number, dir: 1 | -1): number {
  return clampZoom(current + dir * ZOOM_STEP)
}
