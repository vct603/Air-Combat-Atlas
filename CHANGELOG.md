# Changelog

本檔記錄 Air Combat Atlas 的重要變更，格式參考 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.1.0/)，版本號採 [語意化版本](https://semver.org/lang/zh-TW/)。
All notable changes to this project are documented here (Keep a Changelog, Semantic Versioning).

## [Unreleased]

### 新增 Added

- 專案架構：React + TypeScript + Vite + Tailwind CSS + Three.js（React Three Fiber / Drei）+ React Router + Zustand + i18next + Zod。
  Project scaffold with the stack defined in the specification v2.0.
- 內容資料模型（Schema v1）與共用驗證規則，供網站建置、驗證腳本與 Atlas Studio 共用。
  Content schema v1 and a shared rule engine used by the build, the validator and Atlas Studio.
- 生產環境只打包 `published` 條目；預覽模式（`npm run dev`、`npm run build:preview`）會顯示草稿並明確標示。
  Production builds bundle only `published` entries; preview builds show drafts with clear labels.
- 通用 3D 引擎：時間軸、四元數插值、軌跡、方向箭頭、標籤、視角預設、GPU 資源釋放、縮圖規格。
  Generic 3D engine: timeline, quaternion interpolation, trajectories, arrows, labels, camera presets, GPU cleanup, thumbnail spec.
- 以運動學配方離線產生的示意動畫（11 個）與一個靜態示意圖條目。
  11 schematic animations generated offline from kinematic recipes, plus one static-illustration entry.
- 首頁搜尋（中文、英文、別名、縮寫、模糊比對）與年代 × 分類交叉篩選，返回時保留狀態。
  Catalogue search (zh/en/aliases/abbreviations/fuzzy) and era × category filters that survive navigation.
- 動作詳細頁：3D 檢視器（播放控制、速度、逐格、視角、全螢幕、顯示開關）、說明、歷史、原理、參考資料、授權、貢獻者。
  Maneuver page with the 3D viewer, text sections, references, licences and contributors.
- 名詞解釋、關於、更新紀錄、貢獻者頁面；繁體中文／英文介面；亮色／暗色主題；減少動態效果。
  Glossary, About, Changelog and Contributors pages; zh-TW / English UI; light / dark themes; reduced motion.
- Atlas Studio：表單編輯、雙語欄位、即時驗證、3D 預覽、本機草稿、匯出 JSON 與 GitHub 提交流程（前端不保存任何權杖）。
  Atlas Studio: form editor, live validation, 3D preview, local drafts, JSON export and a token-free GitHub submission flow.
- 內容驗證、縮圖產生、靜態部署路由腳本；單元測試與瀏覽器測試；CI、部署與發行工作流程；治理與交接文件。
  Content validation, thumbnail generation and static-route scripts; unit and browser tests; CI, deploy and release workflows; governance and handover documents.

- 第二批內容：新增 88 個條目草稿，條目總數達 100 個（58 個 3D 動畫、42 個靜態圖解），全部為 AI 協作草稿、狀態為 `draft`。
  Second content batch: 88 new draft entries, 100 in total (58 animated, 42 static illustrations), all AI-assisted drafts with status `draft`.
- 47 個新的運動學動畫配方與縮圖、41 張原創 SVG 示意圖；動畫產生器新增 `keep`／`blend`／`world` 速度方向與 `toAttitude` 目標姿態。
  47 new kinematic animation recipes and thumbnails, 41 original SVG illustrations; the generator gains `keep` / `blend` / `world` velocity modes and `toAttitude`.
- 新增分類「一戰航空史」；候選索引更新為 103 筆（100 筆已建立條目、3 筆合併）。
  New category "WWI aviation history"; the candidate index now has 103 items (100 entries, 3 merged).

### 變更 Changed

- 補齊常用的空戰機動：提前轉彎、桶滾攻擊、脫離延伸、俯衝攻擊與急升、角度戰與能量戰、夾擊、拖引；較罕見的機動（垂直滾轉剪刀、斜向轉彎、四分之一平面）列入候選索引，留給後續貢獻者。空戰機動類共 27 個條目。
  More common air combat maneuvers (lead turn, barrel roll attack, extension, boom and zoom, angles and energy fights, sandwich, drag); rarer ones are listed as candidates for future contributors. The air-combat category now has 27 entries.
- 首頁分為「空戰機動」與「背景資料」兩區，特技、基礎飛行與航空知識保留為背景資料；分類篩選也以此分組，背景條目頁面標示「背景資料」。
  The catalogue is split into "Air combat maneuvers" and "Background"; aerobatics, basic flying and aviation knowledge stay as background, grouped in the filters and labelled on their pages.
- 專案貢獻者加入 Vector（創辦人、維護者）。
  Vector (founder, maintainer) is credited as a project contributor.

- 收錄重點改為空戰機動：新增分類「空戰機動」（首頁優先列出）與 9 個條目草稿——高／低 Yo-Yo、延遲位移滾轉、急轉脫離、水平與滾轉剪刀、防禦螺旋、追擊曲線、單圈與雙圈纏鬥；Immelmann、Split-S、四指隊形、薩奇剪等既有條目一併歸入。內容以百科層次描述，不含操作程序或武器運用。
  Focus shifts to air combat maneuvers: a new featured category and 9 draft entries (high/low yo-yo, lag displacement roll, break turn, flat and rolling scissors, defensive spiral, pursuit curves, one- and two-circle fights); existing combat-related entries join it. Encyclopedic descriptions only, without procedures or weapons employment.
- 動畫產生器新增 `relative` 相對軌跡（雙機相對運動），模型縮放改以全段最近距離為上限。
  The animation generator gains `relative` tracks for two-aircraft relative motion; model scaling now respects the closest approach over the whole clip.

- 條目名稱改以英文原文為主名、中文為副名（不論介面語言），首頁依英文名稱排序。
  Entry names now lead with the English original, with Chinese underneath, in both interface languages; the catalogue sorts by English name.

- 部署流程可選擇部署預覽版（含草稿）：手動執行時選 `content: preview`，或設定變數 `ACA_DEPLOY_CONTENT=preview`；預覽版加上 `noindex` 並禁止爬取。
  The deploy workflow can publish a preview build (drafts included) via the `content` input or the `ACA_DEPLOY_CONTENT` variable; preview builds are marked noindex.

- 搜尋排序改為：完全符合的名稱或別名優先，其次是開頭符合、包含，最後才是模糊比對（例如搜尋「筋斗」時「筋斗」排第一）。
  Search ranking now puts exact name or alias matches first, then prefix and substring matches, then fuzzy matches.

### 修正 Fixed

- CI 與部署改用 `actions/checkout@v7` 等新版 actions：本 repository 為 SHA-256 格式，舊版 checkout 無法取出 commit。
  Workflows use `actions/checkout@v7` (and current setup-node, upload-artifact, deploy-pages); older checkout cannot fetch SHA-256 commits.

### 已知限制 Known limitations

- 全部 116 個條目皆為 **AI 協作草稿**（`draft`），尚未經人工審核，不會出現在正式網站。
  All 116 entries are **AI-assisted drafts** that have not been reviewed by a person and are excluded from production.
- 參考資料尚不完整：23 個條目尚無任何來源，其餘多為一般手冊或專書，引用的版本、頁次與主張都需人工核對。
  References are incomplete: 23 entries have no source yet, and the editions, pages and claims of the others must be checked by people.
- 尚未進行跨裝置與輔助科技的人工測試。
  Manual cross-device and assistive-technology testing has not been done yet.
