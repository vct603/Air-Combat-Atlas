# 安全政策 Security policy

## 回報漏洞 Reporting a vulnerability

請 **不要** 在公開 Issue 回報安全問題。請使用 GitHub 的私下回報功能：
Please do **not** open a public issue. Use GitHub private vulnerability reporting:

**Security → Report a vulnerability**（`/security/advisories/new`）

請描述問題、重現步驟與可能影響。維護者會在 14 天內回覆；這是志工維護的專案，無法保證修補時程。
We aim to respond within 14 days; this is a volunteer project.

## 支援版本 Supported versions

只有 `main` 與最新發布版本會收到修補。Only `main` and the latest release receive fixes.

## 安全設計 Security model

- 公開網站是純靜態檔案：沒有帳號、資料庫或伺服器端程式。
- 投稿內容是 JSON 資料，不得包含可執行程式或 HTML。Markdown 渲染時略過原始 HTML，只允許少數元素；連結只能是站內路徑或不含帳密的 `https://` 網址，每個欄位最多 5 個外部連結；控制字元與雙向覆寫字元會被拒絕。
- SVG 素材不得含 `<script>`、`<foreignObject>`、事件屬性或外部參照；素材有大小與尺寸限制（見 `scripts/validate-content.ts`）。
- Atlas Studio 不存放任何金鑰或權杖；送出時只產生 GitHub 連結與檔案，由使用者在 GitHub 上自行操作。PR 狀態查詢使用匿名公開 API。
- 3D 模型載入不使用第三方 CDN 的解碼器（Draco／Meshopt 已停用）。
- CI 以唯讀權限執行，外部 PR 拿不到任何發布權限；部署只在 `main` 上執行。
- 相依套件以 `package-lock.json` 鎖定，Dependabot 每月提出更新建議，由維護者決定是否合併。

## 已知限制 Known limitations

- GitHub Actions 目前以主版本標籤引用（例如 `actions/checkout@v7`），尚未固定到 commit SHA。
- 尚未設定 Content Security Policy 標頭（GitHub Pages 無法自訂標頭）；若改用可設定標頭的主機，建議加入 CSP。
