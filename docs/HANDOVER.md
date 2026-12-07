# 交接手冊 Handover

本文件讓任何接手的人在不依賴創辦人的情況下部署、回復、發布與停止維護本專案。每次變更部署方式、權限或帳號時都要更新本文件。

## 1. 資產清單 Inventory

| 項目 | 目前狀態 | 備註 |
| --- | --- | --- |
| 原始碼 | GitHub `vct603/Air-Combat-Atlas` | 規格建議改用可移轉的 GitHub Organization（待決，見 DECISIONS D-001） |
| 託管 | GitHub Pages（`.github/workflows/deploy.yml`） | 也可部署到任何靜態主機（Cloudflare Pages、Netlify、自有主機） |
| 網域 | 尚未設定（使用 `*.github.io`） | 設定後在此記錄註冊商、到期日、DNS 設定與付款人 |
| 帳務 | 無付費服務 | 若日後產生費用，記錄付款方式與負責人 |
| 密鑰 | 無。部署使用 GitHub 內建的 OIDC 權杖 | 前端不存放任何金鑰 |
| 素材 | 全部在 repository 中（`public/`） | 無外部 CDN；Git LFS 未使用 |
| 備份 | Git 歷史、每次部署的 `site-<sha>` artifact（90 天）、GitHub Releases 的站點壓縮檔 | |

## 2. 本機建置 Local build

```bash
npm ci
```

```bash
npm run check
```

```bash
npm run build
```

產物在 `dist/`，可直接放到任何靜態主機。部署到子路徑時設定 `ACA_BASE_PATH`，例如：

```bash
ACA_BASE_PATH=/Air-Combat-Atlas/ npm run build
```

## 3. 部署 Deployment

### GitHub Pages（目前方式）

1. Repository **Settings → Pages → Source** 選 **GitHub Actions**（只需設定一次）。
2. 合併到 `main` 後，`Deploy` 工作流程自動建置（只含 `published` 內容）並部署。
3. 工作流程頁面會顯示網址；每次部署也保留 `site-<內容模式>-<commit>` artifact 90 天。

### 預覽部署（含草稿）

正式部署只包含 `published` 條目。在條目通過審核之前，若想讓大家在網路上看到草稿：

- **單次**：Actions → `Deploy` → **Run workflow**，`content` 選 `preview`。
- **每次合併都部署預覽版**：在 Repository **Settings → Secrets and variables → Actions → Variables** 新增 `ACA_DEPLOY_CONTENT=preview`；刪除這個變數即恢復正式部署。

預覽版每一頁都有「草稿、請勿引用」橫幅，並加上 `noindex` 讓搜尋引擎不收錄，但網址仍然公開，任何人都能看到未審核的內容。之後只要有條目發布，就應改回正式部署（決策紀錄 A-015）。

### 其他靜態主機

建置指令 `npm run build`，輸出目錄 `dist`，Node 版本見 `.nvmrc`。每個路由都有 `index.html`，不需要改寫規則；`404.html` 是未知路徑的備援。

## 4. 回復 Rollback

任選其一：

1. **重新部署舊版本**：Actions → `Deploy` → **Run workflow**，在 `ref` 填入要回復的 commit SHA 或版本標籤（`content` 依需要選 `published` 或 `preview`）。
2. **使用保留的產物**：下載該次部署的 `site-<內容模式>-<sha>` artifact 或 Release 中的站點壓縮檔，上傳到主機。
3. **回復程式**：對有問題的合併建立 revert PR，合併後自動重新部署。

回復後在 Issue 中記錄原因與處理經過。

## 5. 發布 Release

1. 更新 `CHANGELOG.md`（把 `[Unreleased]` 改為版本號與日期）、`package.json` 與 `src/config/site.ts` 的版本。
2. 合併後在 `main` 上建立標籤：`git tag v0.2.0`，推送標籤：`git push origin v0.2.0`。
3. `Release` 工作流程會建置並建立 GitHub Release，附上站點壓縮檔（以網域根目錄 `/` 建置）、SHA-256 校驗檔與內容驗證報告。

## 6. 權限 Permissions

- `main` 保護規則存於 `.github/rulesets/main-protection.json`，由 admin 執行 `GH_REPO=owner/name scripts/apply-ruleset.sh` 套用。CI 不會自動套用。
- CODEOWNERS 目前只有 @vct603；建立 Organization 團隊後改用檔案中註解的團隊設定。
- Repository Settings 建議：啟用 Private vulnerability reporting、Discussions、Dependabot alerts；Actions 預設權限設為唯讀；外部 fork 的工作流程需要核准才能執行。

## 7. 疑難排解 Troubleshooting

| 症狀 | 可能原因與處理 |
| --- | --- |
| CI 在 checkout 步驟失敗：`couldn't find remote ref` | repository 是 SHA-256 格式，`actions/checkout` 需 v7 以上（DECISIONS A-011） |
| CI 的內容驗證失敗 | 看 job summary 中的報告；`npm run validate` 在本機重現 |
| `generate:animations --check` 失敗 | 配方變了但沒重新產生：`npm run generate:animations` 後提交 |
| 縮圖產生失敗 | 需要 Playwright Chromium：`npx playwright install chromium`；沒有 GPU 時使用軟體 WebGL（腳本已設定） |
| 部署後頁面空白或資源 404 | `ACA_BASE_PATH` 與實際子路徑不符（GitHub Pages 專案站為 `/<repo>/`） |
| 正式網站沒有任何條目 | 正常：目前沒有 `published` 條目；預覽請用 `npm run build:preview` |
| 3D 顯示「WebGL 不可用」 | 瀏覽器或裝置停用了硬體加速；頁面會改顯示靜態替代內容 |

## 8. 交接程序 Handover procedure

1. 接任者閱讀本文件、[ARCHITECTURE.md](ARCHITECTURE.md)、[GOVERNANCE.md](GOVERNANCE.md)。
2. 接任者 **獨立** 完成一次部署與一次回復演練（第 3、4 節），並在 Issue 中記錄結果。
3. 確認接任者同意後，移轉 Organization／repository 管理權與網域。
4. 撤銷創辦人不再需要的權限；若有任何密鑰或權杖，全部輪替。
5. 更新 [MAINTAINERS.md](MAINTAINERS.md)、CODEOWNERS 與本文件。

## 9. 停止維護 End of maintenance

若無人接手：

1. 發布最後一個穩定版本（第 5 節），確認 Release 中有完整站點壓縮檔。
2. 在 Repository **Settings → Secrets and variables → Actions → Variables** 新增 `ACA_STUDIO_ENABLED=false`，重新執行 `Deploy`，關閉無人審核的投稿入口（本機建置則設定 `VITE_ACA_STUDIO_ENABLED=false`）。
3. 在 README 頂端標示「已停止維護」，關閉或標記未處理的 PR。
4. 將 repository 設為 Archived。公開網站仍可瀏覽；任何人都可從原始碼或 Release 壓縮檔重新部署。

免費託管與網域不是永久保證，因此每個版本都必須提供可下載的完整靜態產物與原始碼。
