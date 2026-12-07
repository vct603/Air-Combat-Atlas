# 決策紀錄 Decision log

重大設計決策與待決事項。格式：背景 → 決定 → 後果。狀態：**已決定**、**暫定**（可改，需討論）、**待決**（需要專案負責人決定）。

## 待決 Open (spec §16)

| # | 事項 | 現況 | 需要誰決定 |
| --- | --- | --- | --- |
| D-001 | 正式名稱與 Organization | 暫用「Air Combat Atlas」，repository 位於個人帳號；規格建議第一天就用可移轉的 Organization | 專案負責人 |
| D-002 | 託管平台與網域 | 工作流程部署到 GitHub Pages；可移到任何靜態主機 | 專案負責人 |
| D-003 | 內容授權 | 文字 CC BY-SA 4.0、模型與動畫 CC BY 4.0（建議值，尚未確認相容性與貢獻者同意） | 專案負責人＋法律意見 |
| D-004 | 素材來源 | 目前只用程式產生的示意機與動畫；外部模型政策待定 | 維護者 |
| D-005 | 接任者 | 尚無 | 專案負責人 |
| D-006 | 安全登入與自動 PR | 未實作；採「匯出＋GitHub 網頁提交」替代流程並標示限制 | 維護者（需後端或 GitHub App） |
| D-007 | 名稱與 Logo 政策 | 未訂 | 專案負責人 |
| D-008 | 一戰史的分類 | 分類只有「二戰航空史」「冷戰航空史」；一戰相關候選（例如 Dicta Boelcke、Fokker Scourge）暫無分類 | 內容審核者 |
| D-009 | 行為準則回報管道 | 目前透過 GitHub 私下聯絡維護者；尚無專用信箱 | 專案負責人 |

## 已決定與暫定 Decided / provisional

### A-001 靜態網站，內容在建置時打包（已決定）
規格要求不依賴帳號、資料庫或付費 API。內容以 Vite 虛擬模組 `virtual:aca-content` 打包，正式建置只含 `published`。後果：發布內容需要重新建置（由 CI 自動完成）；正式網站不可能意外顯示草稿。

### A-002 預覽模式顯示草稿（已決定）
`npm run dev` 與 `npm run build:preview` 包含 `draft`／`review`，每頁顯示警示橫幅並在圖卡標示狀態，方便審核者看到實際呈現。預覽建置不應公開部署為正式網站。

### A-003 動畫以運動學配方離線產生（已決定）
規格要求「預先定義的示意動畫」，不是即時模擬。配方（滾轉／俯仰／偏航速率與速度）離線積分成關鍵影格，網站只播放。後果：新增機動不需改引擎；配方與產物由 CI 比對。

### A-004 程序化低面數示意機（暫定）
在素材來源（D-004）確定前，使用程式產生的噴射機、螺旋槳機、教練機示意模型（MIT）。glTF 模型已支援，載入失敗會退回程序化模型。

### A-005 示意比例（已決定）
真實比例下飛機在數百公尺的軌跡中幾乎看不見，因此模型、箭頭與標籤依場景大小等比放大（約場景最大尺寸 9%），但不讓編隊成員重疊。頁面聲明動畫不代表真實尺寸與性能。

### A-006 Atlas Studio 不使用登入或金鑰（已決定）
規格禁止前端存放私密 Token 或 OAuth 密鑰。初版採本機草稿＋匯出＋GitHub 網頁提交（預填新檔案頁面或複製貼上），並提供 Issue 替代路徑與匿名 PR 狀態查詢。

### A-007 oxlint 取代 typescript-eslint（暫定）
專案使用 TypeScript 7；建置當時 typescript-eslint 尚未支援。改用 oxlint（含 React、jsx-a11y、import 規則）。`jsx-a11y/prefer-tag-over-role` 已關閉（`role="group"`、`role="status"` 等是合法 ARIA 用法）；`ManeuverViewer.tsx` 的可聚焦 3D 區域使用 `role="application"` 以支援快捷鍵，對該檔案關閉兩條互動元素規則。

### A-008 React 19.3（暫定）
React Three Fiber 9 的 peer 範圍為 React < 19.4，因此鎖定 `~19.3.1`。升級 React 前先確認 R3F 支援。

### A-009 每個路由產生 index.html（已決定）
為了讓任何靜態主機都能開啟深層連結（不需改寫規則），建置後為每個路由與已發布條目產生帶有標題與描述的 `index.html`，並以 `404.html` 作為備援。

### A-011 Repository 使用 SHA-256 物件格式（已決定，限制）
GitHub 上的 repository 以 SHA-256 建立，無法改回 SHA-1。`actions/checkout@v5` 無法取出 SHA-256 commit（錯誤：`couldn't find remote ref`），因此工作流程使用 `actions/checkout@v7`。本機需要支援 SHA-256 的較新版 Git；部分第三方整合工具可能尚不支援 SHA-256 repository。

### A-010 示範內容一律為草稿（已決定）
本次建置的 12 個條目與 12 個名詞由 AI 協助起草，來源不完整，未經人工審核，因此全部維持 `draft`、`aiAssisted: true`，並在 `reviewNotes` 註明待辦。依規格，AI 文字不能取代來源，也不得把未完成事項標記為完成。
