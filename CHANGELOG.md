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

### 修正 Fixed

- CI 與部署改用 `actions/checkout@v7` 等新版 actions：本 repository 為 SHA-256 格式，舊版 checkout 無法取出 commit。
  Workflows use `actions/checkout@v7` (and current setup-node, upload-artifact, deploy-pages); older checkout cannot fetch SHA-256 commits.

### 已知限制 Known limitations

- 所有示範條目皆為 **AI 協作草稿**（`draft`），尚未經人工審核，不會出現在正式網站。
  Every sample entry is an **AI-assisted draft** that has not been reviewed by a person and is excluded from production.
- 參考資料尚不完整，部分條目只有一般飛行手冊來源；歷史條目尚未附上一手或專業史料。
  References are incomplete; historical entries still need primary or professional sources.
- 尚未進行跨裝置與輔助科技的人工測試。
  Manual cross-device and assistive-technology testing has not been done yet.
