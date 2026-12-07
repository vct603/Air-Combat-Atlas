# 架構 Architecture

本文說明 Air Combat Atlas 的系統架構。規格依據為《Air Combat Atlas 規格書 v2.0》；重大決策記錄於 [DECISIONS.md](DECISIONS.md)。

## 總覽 Overview

```
src/data/*.json ──► scripts/lib/content.ts ──► Vite plugin (virtual:aca-content) ──► React app
public/animations ─┘   schema + filter by       published | preview bundle             │
                       content mode                                                     ├─ / catalogue (Fuse.js search, filters)
scripts/validate-content.ts ◄── src/schema/rules.ts ──► Atlas Studio (same rules)       ├─ /maneuver/:slug → 3D viewer (three.js)
                                                                                        └─ /studio → drafts → JSON → GitHub PR
```

- **純靜態網站**：建置時把內容打包進 JavaScript；執行時只會額外下載動畫 JSON、縮圖與（將來的）模型。沒有後端、帳號或資料庫。
- **內容模式**：`published`（正式建置預設）只打包 `status: published` 的條目與名詞，並移除 `reviewNotes`；`preview`（`npm run dev`、`npm run build:preview`）額外包含 `draft` 與 `review`，每頁顯示警示橫幅。`archived` 永遠不打包。
- **投稿與瀏覽解耦**：Atlas Studio 是獨立路由，只在使用者瀏覽器中運作；關閉或故障不影響公開頁面（`VITE_ACA_STUDIO_ENABLED=false` 可關閉投稿入口）。

## 技術選型 Stack

React 19、TypeScript 7、Vite 8、Tailwind CSS 4、three.js + React Three Fiber + Drei、React Router 8、Zustand 5、i18next、Zod 4、Fuse.js、Vitest、Playwright、oxlint。相依版本由 `package-lock.json` 鎖定。

Node.js 22.18+ 直接執行 `.ts` 腳本（type stripping），因此所有相對匯入都寫出 `.ts` 副檔名、不使用路徑別名，也不使用需要編譯的 TypeScript 語法（`erasableSyntaxOnly`）。

## 目錄 Directories

| 路徑 | 職責 |
| --- | --- |
| `src/app` | 路由（`router.tsx`，頁面延遲載入）與版面（`RootLayout.tsx`：跳至主內容、預覽橫幅、捲動還原） |
| `src/pages` | 每個路由一個頁面元件 |
| `src/components` | 共用 UI：頁首、頁尾、設定選單、圖示、Markdown（安全渲染）、錯誤邊界 |
| `src/features/catalog` | 搜尋索引、篩選、圖卡、懸停預覽（同時最多一個 WebGL 預覽） |
| `src/features/viewer` | 3D 展示：`ManeuverViewer`（控制與狀態）、`ViewerCanvas`（場景，延遲載入）、`scene/*`、`controls/*` |
| `src/features/studio` | Atlas Studio：草稿、表單、驗證、預覽、送出 |
| `src/engine` | 與 React 無關的通用引擎（可單元測試） |
| `src/schema` | Zod schema 與共用內容規則（網站、CI、Studio 共用） |
| `src/data` | 條目、名詞、模型定義、分類、候選索引、專案貢獻者 |
| `src/locales` | 介面文字（`common.json`）與關於頁（`about.md`） |
| `src/stores` | 使用者偏好（語言、主題、動態效果、懸停預覽），存於 `localStorage` |
| `public/` | 動畫、縮圖、示意圖、模型、favicon |
| `scripts/` | 內容載入與驗證、動畫產生、縮圖產生、部署後處理、規則套用 |
| `tests/unit` | 引擎、搜尋、規則、Studio、元件測試（jsdom） |
| `tests/node` | 內容管線與腳本測試（Node） |
| `tests/e2e` | Playwright 瀏覽器測試（預覽建置，桌面與手機 Chromium） |

## 資料模型 Data model

Schema 定義在 `src/schema/`，版本號 `schemaVersion: 1`。所有物件為 strict（不接受未知欄位）。

條目（`src/data/entries/<id>.json`，檔名必須等於 `id`）：

| 欄位 | 說明 |
| --- | --- |
| `id`、`slug` | 小寫 kebab-case；`slug` 用於網址 |
| `name` | `{ "zh-TW", "en" }` |
| `aliases`、`tags` | 搜尋用別名、縮寫、標籤 |
| `eras`、`categories` | 對應 `taxonomy.json`，可複選 |
| `description`、`history`、`principles` | 雙語 Markdown（安全子集） |
| `thumbnail` | `{ src, alt }`，`src` 位於 `thumbnails/` 或 `illustrations/` |
| `animation` | `{ id, thumbnailTime? }` 或 `null`（靜態圖解條目） |
| `aircraft` | 可切換的展示模型 id（只改外觀，不改動作） |
| `annotations` | 解說：時間區間＋錨點（`follow` 跟隨軌跡、`path` 軌跡上某時刻、`world` 固定位置） |
| `related`、`glossaryTerms` | 相關條目與名詞 |
| `references` | 作者、標題、年份、網址或出版資訊、存取日期、**支持的主張** |
| `licenses` | 每項素材（`text`、`thumbnail`、`animation`…）的授權、作者、來源、署名 |
| `contributors` | 姓名、GitHub 帳號、角色 |
| `status` | `draft` → `review` → `published` → `archived` |
| `aiAssisted`、`reviewNotes` | AI 協作標記；審核備註（正式建置會移除） |
| `updatedAt`、`schemaVersion` | |

規則（`src/schema/rules.ts`）在 schema 之外檢查交叉參照、時間範圍、授權允許清單、文字安全、翻譯完整度、重複名稱與別名。`review`／`published` 條目缺少來源、貢獻者、翻譯或授權時為 **錯誤**；`draft` 只是 **提醒**。

## 3D 引擎 Engine modules

引擎核心在 `src/engine`（純 TypeScript），React 綁定在 `src/features/viewer/scene`。新增條目只需動畫資料與條目 JSON，不需修改引擎。

| 規格模組 | 核心 | React 綁定 |
| --- | --- | --- |
| Scene Manager | `scene.ts`（色盤、燈光） | `ViewerCanvas.tsx`（模式：viewer／preview／thumbnail；按需渲染 `frameloop="demand"`；WebGL 遺失處理） |
| Model Renderer | `aircraft.ts`（程序化低面數示意機、外部模型正規化） | `scene/AircraftModel.tsx`（glTF 失敗時退回程序化模型） |
| Animation Controller | `animation.ts`（關鍵影格→型別陣列；位置線性插值、姿態四元數 slerp，半球對齊） | `scene/Track.tsx` |
| Camera Controller | `camera.ts`（依路徑點貼合的視角預設：預設、俯視、側視、前視） | `scene/CameraRig.tsx`（Drei CameraControls；減少動態時無過場） |
| Trajectory Renderer | `trajectory.ts`（路徑點、進度、方向標記） | `scene/Trajectory.tsx`（Line2 以 `instanceCount` 顯示進度；實例化箭頭） |
| Timeline | `timeline.ts`（單一時鐘、速度、循環、逐格、最大影格差 0.1 秒） | `scene/TimelineDriver.tsx`、`useTimeline.ts` |
| Annotation System | `annotations.ts`（啟用中的解說、錨點解析） | `scene/Annotations.tsx`、`AnnotationCaptions.tsx`（螢幕閱讀器可讀） |
| Thumbnail Generator | `thumbnail.ts`（640×480、WebP、固定視角與色盤） | `pages/ThumbnailPage.tsx`（僅開發模式）＋ `scripts/generate-thumbnails.ts` |
| GPU 清理 | `resources.ts`（釋放幾何、材質、貼圖） | 各元件卸載時呼叫 |

**不漂移**：每一影格都以「絕對時間」重新取樣姿態（`sampleTrack(track, t)`），不累加增量，因此暫停、拖曳、變速、循環後位置完全一致（有單元測試）。

**比例**：示意機會依場景大小等比放大（`displayScale`，約佔場景最大尺寸 9%），但不會大到讓編隊成員重疊。這是示意比例，不代表真實尺寸。

### 動畫資源 Animation resources

`public/animations/<id>.json`：`fps`、`duration`、`tracks[{ id, label?, keyframes: [t, x, y, z, qx, qy, qz, qw][] }]`、`source`、`license`。座標系：機頭 −Z、機背 +Y、右翼 +X；地面為 y = 0。

動畫由 `scripts/animation-recipes/*.json`（運動學配方：分段的滾轉、俯仰、偏航速率、速度、運動方向與目標姿態，見該資料夾 README）經 `scripts/generate-animations.ts` 離線積分產生，每段 8 個子步、以 30 fps 重新取樣。CI 會用 `--check` 確認產物與配方一致。網站本身從不執行模擬。

## 路由與部署 Routing and hosting

- React Router（`createBrowserRouter`），`basename` 取自建置時的 `ACA_BASE_PATH`。
- `scripts/postbuild.ts` 為每個路由與每個已發布條目寫出 `index.html`（含該頁標題與描述），另寫出 `404.html`、`.nojekyll`，設定 `ACA_SITE_URL` 時再寫 `sitemap.xml`。因此任何靜態主機都能直接開啟深層連結，不需伺服器改寫規則。
- 首頁的搜尋與篩選存在網址參數（`?q=&era=&cat=`），返回時由路由還原；捲動位置由 `ScrollRestoration` 依「路徑＋參數」還原。

## 效能 Performance

- three.js 與 3D 元件延遲載入（首頁不下載）；首頁只顯示預先產生的縮圖。
- 懸停預覽只在可懸停的裝置、停留 400 ms 後載入，全站同時最多一個。
- `frameloop="demand"`：暫停時不重繪。
- 目標：桌面 60 FPS、一般手機 30 FPS（測試目標而非保證，實測紀錄見 [TESTING.md](TESTING.md)）。

## 建置變數 Build-time variables

| 變數 | 用途 | 預設 |
| --- | --- | --- |
| `ACA_CONTENT_MODE` | `published` 或 `preview` | build：`published`；dev：`preview` |
| `ACA_BASE_PATH` | 部署子路徑，例如 `/Air-Combat-Atlas/` | `/` |
| `ACA_SITE_URL` | 產生 sitemap 用的完整網址 | 無 |
| `ACA_REPOSITORY` | GitHub `owner/name`（編輯、回報連結） | `GITHUB_REPOSITORY` 或 `vct603/Air-Combat-Atlas` |
| `ACA_COMMIT` | 頁尾顯示的版本 commit | `GITHUB_SHA` 或 `local` |
| `VITE_ACA_STUDIO_ENABLED` | `false` 時關閉投稿入口（部署時由 repository 變數 `ACA_STUDIO_ENABLED` 設定） | 開啟 |
