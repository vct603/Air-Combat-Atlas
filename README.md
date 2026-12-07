# Air Combat Atlas

互動式空戰機動百科：以 **3D 示意動畫** 認識空戰中會用到的機動，並以特技、基礎飛行與航空史作為背景資料。
An interactive encyclopedia of air combat maneuvers, built around schematic 3D animations, with aerobatics, basic flying and aviation history as background.

> **目前狀態 Status — v0.1 開發中（in development）**
> 網站架構、3D 引擎、搜尋、Atlas Studio、驗證與部署流程已建置；所有示範條目都是 **未經人工審核的 AI 協作草稿**，正式網站不會顯示它們。詳見 [ROADMAP](docs/ROADMAP.md)。
> The architecture is in place; every sample entry is an **unreviewed AI-assisted draft** and is excluded from production builds.

## 特色 Features

- 首頁圖鑑：統一縮圖＋名稱；中英文、別名、縮寫、模糊搜尋；年代 × 分類交叉篩選；返回時保留搜尋、篩選與捲動位置。
- 動作頁：可旋轉／縮放／平移的 3D 示意動畫，播放、暫停、重播、循環、拖曳時間軸、逐格、0.25–2 倍速，俯視／側視／重設／全螢幕，軌跡、方向箭頭、標籤、地面網格、解說可獨立開關；WebGL 不可用時顯示靜態替代內容。
- 通用 3D 引擎：新增條目只需資料與動畫檔，不需修改引擎。
- 名詞百科、關於、更新紀錄、貢獻者頁面；繁體中文／英文；淺色／深色；減少動態效果；鍵盤操作。
- **Atlas Studio**：不會寫程式也能新增或修改條目（表單、雙語、來源與授權、即時驗證、3D 預覽、本機草稿、匯出並以 GitHub Pull Request 提交審核；前端不存放任何金鑰）。
- 靜態部署：不需帳號、資料庫或付費 API；正式網站只讀取 `published` 內容。

## 快速開始 Quick start

需求：Node.js 22.18 以上（見 `.nvmrc`）。Requires Node.js ≥ 22.18.

```bash
npm ci
```

```bash
npm run dev
```

開發伺服器預設為 **預覽模式**（顯示草稿並標示）。The dev server runs in preview mode (drafts shown and labelled).

| 指令 Command | 說明 Purpose |
| --- | --- |
| `npm run dev` | 開發伺服器（預覽模式） |
| `npm run build` | 驗證內容並建置正式網站（只含 `published`）到 `dist/` |
| `npm run build:preview` | 建置預覽網站（含草稿，每頁顯示警示） |
| `npm run preview` | 在本機預覽 `dist/` |
| `npm run check` | lint + 型別檢查 + 單元測試 + 內容驗證 |
| `npm run test:e2e` | Playwright 瀏覽器測試（桌面與手機 Chromium） |
| `npm run validate` | 內容驗證（`--strict`、`--mode=published`、`--report=file.md`） |
| `npm run generate:animations` | 由運動學配方產生動畫檔（`-- --check` 只檢查） |
| `npm run generate:thumbnails` | 由展示場景產生統一縮圖（需 Playwright Chromium） |

## 專案結構 Layout

```
src/
  app/              路由與版面 Router and layout
  components/       共用 UI
  pages/            頁面（/、/maneuver/:slug、/glossary、/about、/changelog、/contributors、/studio）
  features/catalog  首頁搜尋與篩選
  features/viewer   3D 展示（React Three Fiber）
  features/studio   Atlas Studio 投稿工具
  engine/           通用引擎（時間軸、插值、軌跡、鏡頭、解說、縮圖規格、資源釋放）
  schema/           資料 schema（Zod）與共用驗證規則
  data/             條目、名詞、模型、分類、候選索引
  locales/          zh-TW / en 介面文字
public/
  animations/       預先定義的示意動畫（由 scripts/animation-recipes 產生）
  thumbnails/       統一縮圖
  models/           外部 3D 模型（目前使用程式產生的低面數示意機）
scripts/            驗證、動畫、縮圖、部署後處理
tests/              單元、內容管線、瀏覽器測試
docs/               架構、內容、設計、治理、交接文件
```

## 文件 Documentation

- [CONTRIBUTING](CONTRIBUTING.md) — 如何參與（含不寫程式的方式）
- [CONTENT_GUIDELINES](docs/CONTENT_GUIDELINES.md) — 內容、來源、授權與範圍
- [ARCHITECTURE](docs/ARCHITECTURE.md) — 系統架構與引擎模組
- [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) — 視覺與無障礙規範
- [GOVERNANCE](docs/GOVERNANCE.md)、[MAINTAINERS](docs/MAINTAINERS.md) — 角色、審核、決策
- [HANDOVER](docs/HANDOVER.md) — 部署、回復、交接與停止維護
- [TESTING](docs/TESTING.md) — 測試方式與跨裝置紀錄
- [ROADMAP](docs/ROADMAP.md)、[DECISIONS](docs/DECISIONS.md)、[CHANGELOG](CHANGELOG.md)
- [SECURITY](SECURITY.md)、[CODE_OF_CONDUCT](CODE_OF_CONDUCT.md)

## 範圍聲明 Scope

本站是教育用途的 **示意** 百科：只涵蓋公開歷史、一般飛行原理與非操作性教育內容；不提供飛行訓練、操作指引、實戰戰術或武器運用。3D 動畫不代表真實飛行物理或特定機型性能。
An educational, schematic encyclopedia. No flight training, operating instructions, tactics or weapons employment.

## 授權 Licence

程式碼採 [MIT](LICENSE)。原創文字擬採 CC BY-SA 4.0、原創模型與動畫擬採 CC BY 4.0（尚待確認，見 [DECISIONS](docs/DECISIONS.md)）；第三方素材依原授權，於各條目的「授權」區塊列出。
