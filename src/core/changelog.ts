/** 历史版本更新日志（多语言） */

import type { Lang } from './i18n'

export interface ChangelogEntry {
  version: string
  tag: string
  date: string
  notes: Record<Lang, string[]>
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '2.4.0',
    tag: 'v2.4.0',
    date: '2026-12-17',
    notes: {
      'zh-CN': [
        '流畅度：日历左右滑动改为直接驱动位移动画，不再逐帧重渲染整个月历，跟手度更好',
        '流畅度：时间线条目独立缓存，长列表按视口渲染；左滑删除拖动时不再逐帧触发界面重渲染',
        '流畅度：长日记的字数统计延后更新，输入更顺；Markdown 预览结果会缓存，不再反复解析',
        '性能：去掉按钮、标签和时间线卡片上叠加的毛玻璃模糊；移动端背景光斑改为静态并降低模糊开销',
        '修正：系统开启「减少动态效果」时，动画会正确停止而不是继续循环',
        '美观：底部导航与主题切换换成统一的线性图标；标题字体设置应用到更多标题位置',
        '美观：弹窗内容过高时可以滚动；浅色模式下的选中、聚焦光效更清晰；状态栏颜色跟随主题',
        '修正：「那年今天」卡片不再在保存日记后随机跳动'
      ],
      'zh-TW': [
        '流暢度：日曆左右滑動改為直接驅動位移動畫，不再逐幀重新繪製整個月曆，手感更跟手',
        '流暢度：時間線條目獨立快取，長列表依視口渲染；左滑刪除拖曳時不再逐幀觸發介面重繪',
        '流暢度：長日記的字數統計延後更新，輸入更順；Markdown 預覽結果會快取，不再反覆解析',
        '效能：移除按鈕、標籤和時間線卡片上疊加的毛玻璃模糊；行動端背景光斑改為靜態並降低模糊開銷',
        '修正：系統開啟「減少動態效果」時，動畫會正確停止而不是繼續循環',
        '美觀：底部導覽與主題切換換成統一的線性圖示；標題字型設定套用到更多標題位置',
        '美觀：彈窗內容過高時可以捲動；淺色模式下的選取、聚焦光效更清晰；狀態列顏色跟隨主題',
        '修正：「那年今天」卡片不再在儲存日記後隨機跳動'
      ],
      en: [
        'Smoothness: calendar swiping now drives the slide animation directly instead of re-rendering the whole month every frame',
        'Smoothness: timeline items are cached individually and long lists only render near the viewport; swipe-to-delete no longer triggers per-frame React renders',
        'Smoothness: word counting for long entries is deferred so typing stays responsive; Markdown preview output is memoized',
        'Performance: removed nested backdrop blur from buttons, chips and timeline cards; the ambient blobs are static on mobile and use a lighter blur',
        'Fix: animations now stop properly when the system requests reduced motion instead of looping',
        'Polish: bottom navigation and the theme toggle use consistent line icons; the heading font setting applies to more headings',
        'Polish: tall dialogs scroll instead of clipping; selection and focus glows read better in light mode; the status bar color follows the theme',
        'Fix: the “On This Day” card no longer picks a different entry every time an entry is saved'
      ],
      ja: [
        '快適さ：カレンダーのスワイプは毎フレーム月全体を再描画せず、スライドアニメーションを直接動かすようにしました',
        '快適さ：タイムラインの各項目を個別にキャッシュし、長い一覧も表示範囲付近だけ描画。左スワイプ削除のドラッグで毎フレーム再描画しなくなりました',
        '快適さ：長文の文字数カウントは遅延更新になり入力が軽くなり、Markdown プレビューはキャッシュされます',
        '性能：ボタン・チップ・タイムラインカードに重ねていたぼかしを削減。モバイルでは背景の光を静止させ、ぼかしも軽くしました',
        '修正：システムの「動きを減らす」設定でアニメーションがきちんと止まるようになりました',
        '見た目：ボトムナビとテーマ切替を統一したラインアイコンに変更。見出しフォント設定をより多くの見出しに適用',
        '見た目：高いダイアログがスクロールできるようになり、ライトモードの選択・フォーカス光も見やすくなりました。ステータスバーの色もテーマに追従',
        '修正：「この日の過去」カードが保存のたびに別の日記へ切り替わらなくなりました'
      ]
    }
  },
  {
    version: '2.3.0',
    tag: 'v2.3.0',
    date: '2026-11-05',
    notes: {
      'zh-CN': [
        '写完日记保存后约 2 秒自动上传到云端，不用再手动点「上传」；编辑器工具栏会显示「上传中…」「已上传云端」',
        '连续输入期间不会反复上传，停顿后才合并成一次提交',
        '上传失败不影响本地保存，内容仍在本地，稍后编辑或手动上传会再次尝试',
        '设置 → 同步新增「写完自动上传」开关（默认开启，可关闭）',
        '存在未裁决的同步冲突时会自动跳过上传，避免覆盖云端内容'
      ],
      'zh-TW': [
        '寫完日記儲存後約 2 秒自動上傳到雲端，不必再手動點「上傳」；編輯器工具列會顯示「上傳中…」「已上傳雲端」',
        '連續輸入期間不會反覆上傳，停頓後才合併成一次提交',
        '上傳失敗不影響本機儲存，內容仍在本機，稍後編輯或手動上傳會再次嘗試',
        '設定 → 同步新增「寫完自動上傳」開關（預設開啟，可關閉）',
        '存在未裁決的同步衝突時會自動跳過上傳，避免覆蓋雲端內容'
      ],
      en: [
        'Entries upload to the cloud about 2 seconds after they are saved, so the upload button is rarely needed. The editor toolbar shows "Uploading…" and "Uploaded"',
        'Uploads are merged while you keep typing and only fire once you pause',
        'A failed upload never blocks the local save; the entry stays on the device and the next edit or manual push tries again',
        'Settings → Sync has a new "Upload after saving" switch (on by default)',
        'Auto-upload is skipped while an unresolved sync conflict exists, so the cloud copy is never overwritten by accident'
      ],
      ja: [
        '日記を保存して約 2 秒後に自動でクラウドへアップロードします。手動で「アップロード」を押す必要はほとんどありません。ツールバーに「アップロード中…」「アップロード済み」が表示されます',
        '入力が続いている間はアップロードをまとめ、手が止まったところで 1 回だけ送信します',
        'アップロードに失敗してもローカル保存は完了しており、次に編集したときや手動アップロードで再試行します',
        '設定 → 同期 に「保存後に自動アップロード」スイッチを追加（既定はオン）',
        '未解決の競合があるときは自動アップロードをスキップし、クラウド側を誤って上書きしません'
      ]
    }
  },
  {
    version: '2.2.0',
    tag: 'v2.2.0',
    date: '2026-11-05',
    notes: {
      'zh-CN': [
        '设置新增「字体」：界面、正文、标题、代码可以分别选择字体（系统默认 / 无衬线 / 衬线 / 黑体 / 宋体 / 楷体 / 圆体 / 等宽），也可以直接填字体族名称自定义',
        '编辑日记时支持 Ctrl+Z 撤销、Ctrl+Shift+Z（或 Ctrl+Y）重做',
        '按住 Ctrl 滚动鼠标滚轮即可缩放界面（75%–175%），Ctrl+0 复位；设置页也提供缩放按钮',
        '点击格式工具栏插入格式后，新内容不再处于选中状态，光标停在可以直接继续打字的位置'
      ],
      'zh-TW': [
        '設定新增「字型」：介面、正文、標題、程式碼可以分別選擇字型（系統預設 / 無襯線 / 襯線 / 黑體 / 宋體 / 楷體 / 圓體 / 等寬），也可以直接填字型家族名稱自訂',
        '編輯日記時支援 Ctrl+Z 復原、Ctrl+Shift+Z（或 Ctrl+Y）重做',
        '按住 Ctrl 滾動滑鼠滾輪即可縮放介面（75%–175%），Ctrl+0 復位；設定頁也提供縮放按鈕',
        '點擊格式工具列插入格式後，新內容不再處於選取狀態，游標停在可以直接繼續打字的位置'
      ],
      en: [
        'Settings now has a Fonts section: pick separate fonts for the interface, entry text, headings and code (system default / sans / serif / Hei / Song / Kai / rounded / monospace), or type any font family name',
        'Editing an entry supports Ctrl+Z to undo and Ctrl+Shift+Z (or Ctrl+Y) to redo',
        'Hold Ctrl and scroll the wheel to zoom the interface (75%–175%); Ctrl+0 resets it, and there are zoom buttons in Settings too',
        'After inserting formatting from the toolbar, the new text is no longer selected, so the caret sits where you can keep typing right away'
      ],
      ja: [
        '設定に「フォント」を追加：画面・本文・見出し・コードをそれぞれ別のフォントにできます（システム既定 / サンセリフ / セリフ / ゴシック / 明朝 / 楷書 / 丸ゴシック / 等幅）。フォントファミリー名を直接入力してカスタムも可能',
        '日記の編集中に Ctrl+Z で元に戻す、Ctrl+Shift+Z（または Ctrl+Y）でやり直しができます',
        'Ctrl を押しながらマウスホイールを回すと画面を拡大縮小できます（75%〜175%）。Ctrl+0 で元に戻り、設定画面にも拡大縮小ボタンがあります',
        '書式ツールバーで挿入したテキストは選択状態にならず、そのまま入力続行できる位置にカーソルが置かれます'
      ]
    }
  },
  {
    version: '2.1.0',
    tag: 'v2.1.0',
    date: '2026-11-04',
    notes: {
      'zh-CN': [
        'GitHub 登录改为三步图形向导：生成 Token（附权限图示）→ 填写信息（可一键粘贴、自动识别 Token 格式）→ 完成后显示账号与仓库',
        '同步冲突改为图形化裁决窗口：并排对比本机与云端同一篇日记，可逐篇选择「保留本机」「保留云端」「两者都保留」',
        '冲突未裁决前同步会暂停，不再自动用任何一边覆盖另一边',
        '选择「两者都保留」时，云端版本会自动备份为仓库中的 .conflict.md 文件'
      ],
      'zh-TW': [
        'GitHub 登入改為三步圖形精靈：產生 Token（附權限圖示）→ 填寫資訊（可一鍵貼上、自動辨識 Token 格式）→ 完成後顯示帳號與倉庫',
        '同步衝突改為圖形化裁決視窗：並排對照本機與雲端同一篇日記，可逐篇選擇「保留本機」「保留雲端」「兩者都保留」',
        '衝突未裁決前同步會暫停，不再自動用任何一邊覆蓋另一邊',
        '選擇「兩者都保留」時，雲端版本會自動備份為倉庫中的 .conflict.md 檔案'
      ],
      en: [
        'GitHub login is now a three-step visual wizard: create a token (with permission cards), fill in the details (one-tap paste, token format detected automatically), then see your account and repository',
        'Sync conflicts now open a visual chooser: the local and cloud copies of the same entry are shown side by side, and you pick "Keep this device", "Keep cloud" or "Keep both" for each one',
        'Sync pauses while a conflict is unresolved, so neither side is overwritten automatically',
        'With "Keep both", the cloud copy is backed up as a .conflict.md file in the repository'
      ],
      ja: [
        'GitHub ログインを 3 ステップのグラフィカルなウィザードに変更：トークン作成（権限の図解つき）→ 情報入力（ワンタップ貼り付け、トークン形式の自動判別）→ 完了後にアカウントとリポジトリを表示',
        '同期の競合を視覚的な選択画面に変更：同じ日記の端末版とクラウド版を並べて表示し、1 件ずつ「この端末を残す」「クラウドを残す」「両方残す」を選べます',
        '競合が未解決の間は同期を一時停止し、どちらかを自動で上書きしないようにしました',
        '「両方残す」を選ぶと、クラウド版はリポジトリ内の .conflict.md として自動バックアップされます'
      ]
    }
  },
  {
    version: '2.0.0',
    tag: 'v2.0.0',
    date: '2026-10-09',
    notes: {
      'zh-CN': ['桌面版更换为 Wails + 系统 WebView2 单一构建，安装体积由约 315MB 降至约 12MB（Electron 已彻底下线）', '桌面版新增旧版本数据检测：启动时若本机存在旧版日记且当前为空，会提示迁移步骤', '桌面版 WebView2 数据目录固定为 %APPDATA%\\DarkCube，此后修改文件名不再影响本地数据位置', '⚠️ 升级必读：旧版（Electron / 1.5.0 轻量版）本地数据无法被本版直接读取，请先用旧版「设置 → 数据 → 导出备份」，再在本版「导入备份」'],
      'zh-TW': ['桌面版更換為 Wails + 系統 WebView2 單一建置，安裝體積由約 315MB 降至約 12MB（Electron 已徹底下線）', '桌面版新增舊版本資料偵測：啟動時若本機存在舊版日記且當前為空，會提示遷移步驟', '桌面版 WebView2 資料目錄固定為 %APPDATA%\\DarkCube，此後修改檔案名稱不再影響本機資料位置', '⚠️ 升級必讀：舊版（Electron / 1.5.0 輕量版）本機資料無法被本版直接讀取，請先用舊版「設定 → 資料 → 匯出備份」，再於本版「匯入備份」'],
      en: ['Desktop is now a single Wails + system WebView2 build: installed size drops from ~315 MB to ~12 MB (Electron has been fully retired)', 'Desktop now detects older-version data: on startup, if old entries exist but the app is empty, migration steps are shown', 'The desktop WebView2 data directory is now pinned to %APPDATA%\\DarkCube, so renaming the executable no longer moves your data', '⚠️ Required for upgrades: local data from older builds (Electron / 1.5.0 lightweight) cannot be read directly — first use "Settings → Data → Export backup" in the old build, then "Import backup" here'],
      ja: ['デスクトップ版を Wails + システム WebView2 の単一ビルドに変更。インストールサイズは約 315MB から約 12MB に削減（Electron は完全に廃止）', 'デスクトップ版に旧バージョンのデータ検出を追加：起動時に旧版の日記があり本版が空の場合、移行手順を表示', 'デスクトップ版の WebView2 データディレクトリを %APPDATA%\\DarkCube に固定。今後ファイル名を変更してもデータ位置は変わりません', '⚠️ アップグレード時の必須事項：旧版（Electron / 1.5.0 軽量版）のローカルデータは本版から直接読み込めません。旧版で「設定 → データ → バックアップ書き出し」を行い、本版で「バックアップ読み込み」してください']
    }
  },
  {
    version: '1.5.0',
    tag: 'v1.5.0',
    date: '2026-10-09',
    notes: {
      'zh-CN': ['新增「轻量桌面版」（Wails + 系统 WebView2）：体积约 12MB，取代原先约 100MB 的安装包（功能与数据格式完全一致）', '注意：轻量版与标准版（Electron）的本地数据互不相通，切换外壳请先用「数据 → 导出备份」再在新版「导入备份」', '标准版（Electron）继续提供，两者共用同一份前端代码'],
      'zh-TW': ['新增「輕量桌面版」（Wails + 系統 WebView2）：體積約 12MB，取代原先約 100MB 的安裝包（功能與資料格式完全一致）', '注意：輕量版與標準版（Electron）的本機資料互不相通，切換外殼請先用「資料 → 匯出備份」再於新版「匯入備份」', '標準版（Electron）繼續提供，兩者共用同一份前端程式碼'],
      en: ['New "Lightweight desktop build" (Wails + system WebView2): about 12 MB instead of the previous ~100 MB installer (same features and data format)', 'Note: the lightweight and standard (Electron) builds keep separate local data — before switching, use "Data → Export backup" then "Import backup" in the new build', 'The standard (Electron) build remains available; both share the same frontend code'],
      ja: ['「軽量デスクトップ版」（Wails + システム WebView2）を追加：約 12MB（従来の約 100MB インストーラーを置き換え。機能とデータ形式は同一）', '注意：軽量版と標準版（Electron）のローカルデータは相互に参照できません。切り替え前に「データ → バックアップ書き出し」を行い、新版で「バックアップ読み込み」してください', '標準版（Electron）も引き続き提供。両者は同じフロントエンドコードを共有します']
    }
  },
  {
    version: '1.4.3',
    tag: 'v1.4.3',
    date: '2026-10-09',
    notes: {
      'zh-CN': ['修正历史更新日志日期（改为完整年月日，v1.4.2 实际发布于 9 月）', '安全加固：新增内容安全策略（CSP）、桌面端单实例运行、外链与权限请求拦截、导入备份日期校验（防路径穿越）', '稳定性加固：网络请求 30 秒超时、界面异常兜底页面（不再白屏）、保存失败明确提示', 'Windows 桌面版体积缩减（仅保留中英语言包、最高压缩、剔除冗余依赖）'],
      'zh-TW': ['修正歷史更新日誌日期（改為完整年月日，v1.4.2 實際發佈於 9 月）', '安全強化：新增內容安全策略（CSP）、桌面端單一實例執行、外部連結與權限請求攔截、匯入備份日期驗證（防路徑穿越）', '穩定性強化：網路請求 30 秒逾時、介面異常兜底頁面（不再白屏）、儲存失敗明確提示', 'Windows 桌面版體積縮減（僅保留中英語言包、最高壓縮、剔除冗餘依賴）'],
      en: ['Fixed historical changelog dates (now full YYYY-MM-DD; v1.4.2 actually shipped in September)', 'Security hardening: Content Security Policy (CSP), single-instance desktop app, external-link & permission blocking, date validation on backup import (path-traversal protection)', 'Stability: 30s network timeout, error boundary screen (no more blank page), explicit save-failure message', 'Smaller Windows build (only zh-CN/en-US locales, maximum compression, redundant dependencies excluded)'],
      ja: ['過去の更新履歴の日付を修正（完全な年月日表記に。v1.4.2 は実際には9月リリース）', 'セキュリティ強化：CSP（コンテンツセキュリティポリシー）、デスクトップの単一インスタンス化、外部リンクと権限要求のブロック、バックアップ読み込み時の日付検証（パストラバーサル対策）', '安定性強化：通信の30秒タイムアウト、エラー時のフォールバック画面（白画面を回避）、保存失敗の明示', 'Windows 版のサイズ削減（zh-CN/en-US のみ同梱、最大圧縮、不要な依存を除外）']
    }
  },
  {
    version: '1.4.2',
    tag: 'v1.4.2',
    date: '2026-09-17',
    notes: {
      'zh-CN': ['修复严重问题：仅编辑日记正文后，天气与心情信息会丢失', 'App 模式下系统返回键改为切回首页（日历），不再直接退出应用', 'App 模式下预览日记时，点击正文可直接进入编辑', '时间线标题超过一行时以省略号截断'],
      'zh-TW': ['修復嚴重問題：僅編輯日記正文後，天氣與心情資訊會遺失', 'App 模式下系統返回鍵改為切回首頁（日曆），不再直接結束應用程式', 'App 模式下預覽日記時，點擊正文可直接進入編輯', '時間線標題超過一行時以省略號截斷'],
      en: ['Fixed a serious issue: weather and mood were lost after editing only the entry body', 'In app mode, the system back button now returns to Home (Calendar) instead of exiting', 'In app mode, tapping the preview body switches to edit mode', 'Timeline titles are now truncated with an ellipsis when longer than one line'],
      ja: ['重大な問題を修正：本文のみを編集すると天気と気分の情報が失われる', 'アプリモードで戻るキーを押すとアプリを終了せずホーム（カレンダー）へ戻るよう変更', 'アプリモードのプレビューで本文をタップすると編集モードに切替', 'タイムラインのタイトルが1行を超える場合は省略記号で切り詰め']
    }
  },
  {
    version: '1.4.1',
    tag: 'v1.4.1',
    date: '2026-08-26',
    notes: {
      'zh-CN': ['云端混淆存储改为默认开启且不再提供关闭选项：上传前统一对日记内容编码，GitHub 仓库中不再明文直读'],
      'zh-TW': ['雲端混淆儲存改為預設開啟且不再提供關閉選項：上傳前統一對日記內容編碼，GitHub 倉庫中不再明文直讀'],
      en: ['Cloud obfuscation is now enabled by default with no opt-out: entries are always encoded before upload, so the GitHub repo is no longer plaintext-readable'],
      ja: ['クラウド難読化を既定で有効化し、無効化オプションを廃止：アップロード前に日記を常にエンコードし、GitHub リポジトリで平文のまま読めなくなります']
    }
  },
  {
    version: '1.4.0',
    tag: 'v1.4.0',
    date: '2026-08-26',
    notes: {
      'zh-CN': ['新增「云端混淆存储」：上传前对日记内容编码，GitHub 仓库中不再明文直读（可逆编码，非加密）', '兼容读取仓库中旧的明文日记文件，开启后自动迁移为混淆格式并清理旧文件', '同步引擎支持 .md / .enc 双格式路径与墓碑删除'],
      'zh-TW': ['新增「雲端混淆儲存」：上傳前對日記內容編碼，GitHub 倉庫中不再明文直讀（可逆編碼，非加密）', '相容讀取倉庫中舊的明文日記檔案，開啟後自動遷移為混淆格式並清理舊檔案', '同步引擎支援 .md / .enc 雙格式路徑與墓碑刪除'],
      en: ['New "Cloud obfuscation": entries are encoded before upload so the GitHub repo is no longer plaintext-readable (reversible encoding, not encryption)', 'Reads legacy plaintext entries from the repo; migrating to the obfuscated format and cleaning up old files automatically', 'Sync engine now supports both .md / .enc paths and tombstone deletion'],
      ja: ['「クラウド難読化」を追加：アップロード前に日記をエンコードし、GitHub リポジトリで平文のまま読めなくなります（可逆エンコード・暗号化ではありません）', 'リポジトリ内の旧平文日記も読み込み可能。難読化形式への移行と旧ファイルの削除を自動化', '同期エンジンが .md / .enc の両形式パスと墓石削除に対応']
    }
  },
  {
    version: '1.3.8',
    tag: 'v1.3.8',
    date: '2026-08-26',
    notes: {
      'zh-CN': ['修复日语模式下日历星期表头未切换为「月火水木金土日」', '横屏预览日记时字数左侧新增删除按钮', '断句优化：遇到任意标点（含冒号、引号、括号等）即断句', '设置中快速点击「自动同步」5 次可跳转到日记仓库', '彩蛋皮肤开关默认开启', '删除确认弹窗改为液态玻璃样式，按钮多语言适配'],
      'zh-TW': ['修復日語模式下日曆星期表頭未切換為「月火水木金土日」', '橫式預覽日記時字數左側新增刪除按鈕', '斷句最佳化：遇到任意標點（含冒號、引號、括號等）即斷句', '設定中快速點擊「自動同步」5 次可跳轉到日記倉庫', '彩蛋皮膚開關預設開啟', '刪除確認彈窗改為液態玻璃樣式，按鈕多語言適配'],
      en: ['Fixed Japanese calendar weekdays not switching to 月火水木金土日', 'Added a delete button left of the word count in landscape preview', 'Sentence splitting now breaks on any punctuation (colons, quotes, brackets, etc.)', 'Tap "Auto sync" 5 times quickly in Settings to open the diary repository', 'Easter egg skin toggle is now enabled by default', 'Delete confirmation now uses a liquid-glass dialog with localized buttons'],
      ja: ['日本語モードでカレンダーの曜日が「月火水木金土日」に切り替わらない問題を修正', '横画面プレビューで文字数の左に削除ボタンを追加', '句読点（コロン・引用符・括弧など）で文を区切るよう改善', '設定で「自動同期」を5回素早くタップすると日記リポジトリを開く', 'イースターエッグスキンのスイッチを初期ONに変更', '削除確認ダイアログをリキッドグラス風にし、ボタンを多言語対応']
    }
  },
  {
    version: '1.3.7',
    tag: 'v1.3.7',
    date: '2026-08-21',
    notes: {
      'zh-CN': ['移除中国新年彩蛋皮肤顶部的小字', '设置「外观与关于」拆分为「外观」（上方）与「关于」（下方）两个栏目', '英文/日文副标题与座右铭文案优化'],
      'zh-TW': ['移除中國新年彩蛋皮膚頂部的小字', '設定「外觀與關於」拆分為「外觀」（上方）與「關於」（下方）兩個欄目', '英文/日文副標題與座右銘文案最佳化'],
      en: ['Removed the small Chinese New Year skin badge at the top', 'Split "Appearance & About" into two sections: "Appearance" (top) and "About" (below)', 'Refined English/Japanese subtitle and motto wording'],
      ja: ['中国旧正月スキンの上部バッジ表示を削除', '「外観と情報」を「外観」（上）と「情報」（下）の2つの欄に分割', '英語・日本語のサブタイトルとモットーの文言を改善']
    }
  },
  {
    version: '1.3.6',
    tag: 'v1.3.6',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['修复切换语言后所选语言按钮颜色发虚的问题（悬停/触屏残留时不再变浅）', '外观与关于：日间模式改为「夜间模式」，开关反转（夜间模式开启时开关变白）', '关于页副标题改为「求求给个star吧——」'],
      'zh-TW': ['修復切換語言後所選語言按鈕顏色發虛的問題（懸停/觸屏殘留時不再變淺）', '外觀與關於：日間模式改為「夜間模式」，開關反轉（夜間模式開啟時開關變白）', '關於頁副標題改為「求求給個star吧——」'],
      en: ['Fixed selected language button looking faded after switching language (no longer washes out on hover/touch residue)', 'Appearance & About: "Light mode" changed to "Dark mode" with the switch inverted (turns white when dark mode is on)', 'About subtitle changed to "Pretty please give a star ——"'],
      ja: ['言語切替後、選択した言語ボタンの色が薄くなる問題を修正（ホバー/タッチ残像で薄くならない）', '外観と情報：「ライトモード」を「ダークモード」に変更し、スイッチを反転（ダークモードONで白くなる）', '情報ページのサブタイトルを「スターをください——」に変更']
    }
  },
  {
    version: '1.3.5',
    tag: 'v1.3.5',
    date: '2026-08-20',
    notes: {
      'zh-CN': [
        '应用图标白圈内新增黑色钢笔图案',
        '安卓应用名改为「墨辰」（英文系统显示 DarkCube）',
        '新增「彩蛋皮肤」开关：在特定日期触发主题配色',
        '中国新年彩蛋皮肤：农历除夕至正月初七切换红金传统配色，顶部显示彩蛋小字',
        '「那年今天」点击后以预览模式打开日记',
        '动效优化：日历/设置等按钮按压反馈、语言与格式栏折叠入场动画、日期跳转输入框入场动画、时间线删除退场动画'
      ],
      'zh-TW': [
        '應用程式圖示白圈內新增黑色鋼筆圖案',
        '安卓應用名稱改為「墨辰」（英文系統顯示 DarkCube）',
        '新增「彩蛋皮膚」開關：在特定日期觸發主題配色',
        '中國新年彩蛋皮膚：農曆除夕至正月初七切換紅金傳統配色，頂部顯示彩蛋小字',
        '「那年今天」點擊後以預覽模式開啟日記',
        '動效優化：日曆/設定等按鈕按壓回饋、語言與格式列摺疊入場動畫、日期跳轉輸入框入場動畫、時間線刪除退場動畫'
      ],
      en: [
        'Black pen glyph added inside the app icon\u2019s white circle',
        'Android app name changed to "墨辰" ("DarkCube" on English systems)',
        'New "Easter egg skin" toggle: triggers a special theme on certain dates',
        'Chinese New Year skin: switches to a red-and-gold palette from Lunar New Year\u2019s Eve to the 7th day, with a small badge at the top',
        '"On this day" now opens the entry in preview mode',
        'Motion polish: press feedback on calendar/settings controls, expand-in animations for language & toolbar collapse, date-jump field entry, and a timeline delete exit animation'
      ],
      ja: [
        'アプリアイコンの白い円に黒いペンの絵を追加',
        'Android アプリ名を「墨辰」に変更（英語環境では DarkCube）',
        '「イースターエッグスキン」スイッチを追加：特定の日付でテーマ配色が発動',
        '中国旧正月スキン：旧暦大晦日から1月7日まで紅・金の伝統配色に切り替え、上部にバッジ表示',
        '「この日の過去」をクリックするとプレビューモードで開く',
        'モーション改善：カレンダー・設定などの押下フィードバック、言語・ツールバーの展開アニメーション、日付ジャンプ欄の登場、タイムライン削除時の退場アニメーション'
      ]
    }
  },
  {
    version: '1.3.4',
    tag: 'v1.3.4',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['竖屏浏览日记时隐藏「导出 .md」按钮', '横屏保留日夜主题过渡（竖屏不触发）', '新增 AGENTS.md 开发约定（新版本必须更新日志）', '补全 v1.3.3 更新日志', '英语模式下标题改为 DarkCube', '修复英语模式残留汉字（日历「今」、时间线「年」等）', '日语模式 B 站改为 Bilibili', '更新日志日期颜色与正文一致'],
      'zh-TW': ['直式瀏覽日記時隱藏「匯出 .md」按鈕', '橫式保留日夜主題過渡（直式不觸發）', '新增 AGENTS.md 開發約定（新版本必須更新日誌）', '補全 v1.3.3 更新日誌', '英語模式下標題改為 DarkCube', '修復英語模式殘留漢字（日曆「今」、時間線「年」等）', '日語模式 B 站改為 Bilibili', '更新日誌日期顏色與內文一致'],
      en: ['Hide "Export .md" button in portrait preview', 'Landscape-only theme transition (not in portrait)', 'Added AGENTS.md dev rules (changelog required for every release)', 'Backfilled v1.3.3 changelog', 'Brand shows "DarkCube" in English mode', 'Fixed remaining Chinese strings in English (calendar "T", year labels)', 'Bilibili in Japanese mode', 'Changelog date color matches body text'],
      ja: ['縦画面のプレビューで「.md 書き出し」ボタンを非表示', '横画面のみテーマ遷移（縦画面では発動しない）', 'AGENTS.md を追加（新バージョンは必ず更新履歴を更新）', 'v1.3.3 の更新履歴を補完', '英語モードではタイトルを DarkCube に', '英語モードの残存漢字（カレンダー「今」、年表示など）を修正', '日本語モードで B站 を Bilibili に', '更新履歴の日付色を本文と統一']
    }
  },
  {
    version: '1.3.3',
    tag: 'v1.3.3',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['README 中英双语化', '修复安卓日夜主题切换闪烁', '鼠标左滑可完整拉出删除按钮', '日历新增「那年今天」版块', '启动检查更新弹窗（前往/稍后/不再提醒）', '语言选项每种独占一行'],
      'zh-TW': ['README 中英雙語化', '修復安卓日夜主題切換閃爍', '滑鼠左滑可完整拉出刪除按鈕', '日曆新增「那年今天」版塊', '啟動檢查更新彈窗（前往/稍後/不再提醒）', '語言選項每種獨佔一行'],
      en: ['Bilingual README', 'Fixed Android theme-switch flicker', 'Mouse drag fully reveals delete button', 'Added "On This Day" below the calendar', 'Startup update dialog (Go/Later/Dismiss)', 'One language per line'],
      ja: ['README を中英バイリンガル化', 'Android のテーマ切替のちらつきを修正', 'マウスドラッグで削除ボタンを完全表示', 'カレンダー下に「この日の過去」を追加', '起動時の更新ダイアログ（リリースへ/後で/再表示しない）', '言語オプションを1行1言語に']
    }
  },
  {
    version: '1.3.2',
    tag: 'v1.3.2',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['语言设置独立为单独栏目（数据与关于之间）并可折叠', '新增导入第三方翻译文件功能', '预览模式可导出 .md 文件', '修复更新日志未随版本更新', '移除编辑后立即自动同步'],
      'zh-TW': ['語言設定獨立為單獨欄目（資料與關於之間）並可摺疊', '新增匯入第三方翻譯檔案功能', '預覽模式可匯出 .md 檔案', '修復更新日誌未隨版本更新', '移除編輯後立即自動同步'],
      en: ['Language settings moved to a standalone collapsible section', 'Import third-party translation files', 'Export .md in preview mode', 'Fixed changelog not updated', 'Removed auto-sync right after editing'],
      ja: ['言語設定を独立した折りたたみ欄に（データと情報の間）', '第三者製翻訳ファイルの読み込みに対応', 'プレビューで .md を書き出し', '更新履歴が更新されない問題を修正', '編集直後の自動同期を削除']
    }
  },
  {
    version: '1.3.1',
    tag: 'v1.3.1',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['四语言支持（简/繁/英/日）与系统语言检测', '时间线上下滑动不再误触删除', '编辑后自动同步', '日历保持离开时的月份', '首句判断语言感知', '日期跳转'],
      'zh-TW': ['四語言支援（簡/繁/英/日）與系統語言偵測', '時間線上下滑動不再誤觸刪除', '編輯後自動同步', '日曆保持離開時的月份', '首句判斷語言感知', '日期跳轉'],
      en: ['4-language support (SC/TC/EN/JA) with system detection', 'Vertical scroll no longer triggers delete', 'Auto-sync after editing', 'Calendar keeps its month', 'Language-aware first sentence', 'Jump to date'],
      ja: ['4言語対応（簡/繁/英/日）とシステム言語検出', '縦スクロールで削除が誤発動しないよう修正', '編集後の自動同期', 'カレンダーの月を保持', '最初の一文の言語対応', '日付へ移動']
    }
  },
  {
    version: '1.3.0',
    tag: 'v1.3.0',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['天气/心情滑动限制在背景框内', '日历滑动停稳后不再重复渐显', '关于页跳转 GitHub 主页', '历史更新日志', '首次使用弹免责声明'],
      'zh-TW': ['天氣/心情滑動限制在背景框內', '日曆滑動停穩後不再重複漸顯', '關於頁跳轉 GitHub 主頁', '歷史更新日誌', '首次使用彈免責聲明'],
      en: ['Weather/mood swiping constrained to the panel', 'No repeated fade-in after calendar swipe', 'About page links to GitHub repo', 'Changelog dialog', 'Disclaimer on first launch'],
      ja: ['天気・気分のスワイプをパネル内に制限', 'カレンダー切替後のフェード再生を修正', '情報ページから GitHub へ', '更新履歴ダイアログ', '初回起動時に免責事項を表示']
    }
  },
  {
    version: '1.2.8',
    tag: 'v1.2.8',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['修复本地删除后云端同步删除', '删除按钮默认隐藏、四周圆角', '天气/心情横向滑动选择'],
      'zh-TW': ['修復本地刪除後雲端同步刪除', '刪除按鈕預設隱藏、四周圓角', '天氣/心情橫向滑動選擇'],
      en: ['Cloud deletion after local delete fixed', 'Delete button hidden by default, rounded corners', 'Weather/mood horizontal swipe select'],
      ja: ['ローカル削除後のクラウド削除を修正', '削除ボタンをデフォルト非表示にし角丸化', '天気・気分を横スワイプで選択']
    }
  },
  {
    version: '1.2.7',
    tag: 'v1.2.7',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['时间线左滑删除（本地+云端）', '滑动后取消渐显', '同步细分为上传/下载'],
      'zh-TW': ['時間線左滑刪除（本地+雲端）', '滑動後取消漸顯', '同步細分為上傳/下載'],
      en: ['Swipe-to-delete in timeline (local + cloud)', 'No fade-in after swipe', 'Sync split into push/pull'],
      ja: ['タイムラインでスワイプ削除（ローカル＋クラウド）', 'スワイプ後のフェードを停止', '同期を送信/取得に分割']
    }
  },
  {
    version: '1.2.6',
    tag: 'v1.2.6',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['时间线进入预览模式', '标题取当日第一句话', '预览模式天气/心情只读', '竖屏折叠格式栏', '导入 JSON 备份'],
      'zh-TW': ['時間線進入預覽模式', '標題取當日第一句話', '預覽模式天氣/心情唯讀', '直式摺疊格式列', '匯入 JSON 備份'],
      en: ['Timeline opens in preview', 'Title uses first sentence', 'Weather/mood read-only in preview', 'Collapsible toolbar in portrait', 'Import JSON backup'],
      ja: ['タイムラインはプレビューで開く', 'タイトルは最初の一文', 'プレビューで天気・気分は表示のみ', '縦画面でツールバーを折りたたみ', 'JSON バックアップの読み込み']
    }
  },
  {
    version: '1.2.5',
    tag: 'v1.2.5',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['同步后内容即时刷新', '竖屏隐藏滚动条、标题显示版本号', 'APK 稳定签名支持覆盖安装'],
      'zh-TW': ['同步後內容即時刷新', '直式隱藏捲軸、標題顯示版本號', 'APK 穩定簽名支援覆蓋安裝'],
      en: ['Content refreshes immediately after sync', 'Hidden scrollbar & version badge in portrait', 'Stable APK signing for in-place updates'],
      ja: ['同期後に内容を即時更新', '縦画面でスクロールバー非表示・版数表示', 'APK の安定署名で上書きインストール対応']
    }
  },
  {
    version: '1.2.4',
    tag: 'v1.2.4',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['天气/心情随正文同步', '日历左右滑动翻页动画', '竖屏底部导航加大、点击蓝框优化'],
      'zh-TW': ['天氣/心情隨正文同步', '日曆左右滑動翻頁動畫', '直式底部導覽加大、點擊藍框最佳化'],
      en: ['Weather/mood sync with entries', 'Calendar swipe animation', 'Bigger bottom nav & no blue tap highlight in portrait'],
      ja: ['天気・気分も日記と同期', 'カレンダーのスワイプアニメーション', '縦画面で下部ナビ拡大・タップ青枠を修正']
    }
  },
  {
    version: '1.2.3',
    tag: 'v1.2.3',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['竖屏全面适配', '新增免责声明'],
      'zh-TW': ['直式全面適配', '新增免責聲明'],
      en: ['Full portrait-mode adaptation', 'Disclaimer added'],
      ja: ['縦画面の全面対応', '免責事項を追加']
    }
  },
  {
    version: '1.2.2',
    tag: 'v1.2.2',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['修复时间线圆点重叠', 'Android APK 版发布'],
      'zh-TW': ['修復時間線圓點重疊', 'Android APK 版發布'],
      en: ['Timeline dot overlap fixed', 'Android APK released'],
      ja: ['タイムラインのドット重なりを修正', 'Android APK 版を公開']
    }
  },
  {
    version: '1.2.1',
    tag: 'v1.2.1',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['标题更名墨辰DarkCube', '动画优化', '日历跨年移动', '时间线按年分组', '检查更新'],
      'zh-TW': ['標題更名墨辰DarkCube', '動畫最佳化', '日曆跨年移動', '時間線按年分組', '檢查更新'],
      en: ['Renamed to 墨辰DarkCube', 'Animation polish', 'Calendar year navigation', 'Timeline grouped by year', 'Update check'],
      ja: ['墨辰DarkCube に改名', 'アニメーション最適化', 'カレンダーの年移動', 'タイムラインを年別にグループ化', '更新チェック']
    }
  },
  {
    version: '1.2.0',
    tag: 'v1.2.0',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['作者 B 站主页链接', '小白登录教程', '默认日间模式', '天气/心情记录'],
      'zh-TW': ['作者 B 站主頁連結', '新手登入教學', '預設日間模式', '天氣/心情記錄'],
      en: ['Author page link', 'Beginner login tutorial', 'Light mode by default', 'Weather/mood recording'],
      ja: ['作者のB站リンク', '初心者向けログインガイド', 'ライトモードを既定に', '天気・気分の記録']
    }
  },
  {
    version: '1.1.6',
    tag: 'v1.1.6',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['修复同步核心问题（分支引用解析）', '拉取/推送真正生效'],
      'zh-TW': ['修復同步核心問題（分支參照解析）', '拉取/推送真正生效'],
      en: ['Fixed core sync bug (branch ref parsing)', 'Pull/push actually work'],
      ja: ['同期の核心バグ（ブランチ参照解析）を修正', '取得・送信が実際に動作']
    }
  },
  {
    version: '1.1.0',
    tag: 'v1.1.0',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['图形化 Markdown 工具栏', '自动创建仓库', '日间模式'],
      'zh-TW': ['圖形化 Markdown 工具列', '自動建立倉庫', '日間模式'],
      en: ['Markdown toolbar', 'Auto-create repository', 'Light mode'],
      ja: ['Markdown ツールバー', 'リポジトリの自動作成', 'ライトモード']
    }
  },
  {
    version: '1.0.0',
    tag: 'v1.0.0',
    date: '2026-08-20',
    notes: {
      'zh-CN': ['首版：黑白液态玻璃日记应用', 'GitHub 私有仓库云存档', '电脑/安卓双端互通'],
      'zh-TW': ['首版：黑白液態玻璃日記應用程式', 'GitHub 私有倉庫雲端存檔', '電腦/安卓雙端互通'],
      en: ['First release: monochrome glass diary app', 'GitHub private repo backup', 'PC & Android cross-device sync'],
      ja: ['初版：白黒ガラス調の日記アプリ', 'GitHub プライベートリポジトリ保存', 'PC・Android 間で同期']
    }
  }
]
