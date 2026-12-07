# 測試 Testing

## 自動化測試 Automated

| 指令 | 內容 |
| --- | --- |
| `npm run lint` | oxlint（含 React hooks、jsx-a11y 規則） |
| `npm run typecheck` | TypeScript 專案參照（app、scripts、tests） |
| `npm test` | Vitest：時間軸、動畫插值與不漂移、鏡頭貼合、文字安全、搜尋與篩選、schema 與內容規則、Studio 驗證、首頁元件、內容管線（草稿不進正式建置）、驗證腳本 |
| `npm run validate` | 全部內容的 schema、規則、素材、SVG 安全、候選索引 |
| `npm run validate:strict` | 正式建置會包含的內容，警告也視為錯誤 |
| `npm run generate:animations -- --check` | 動畫檔與配方一致 |
| `npm run test:e2e` | Playwright：首頁、搜尋、篩選與返回保留、3D 檢視器控制、靜態條目、WebGL 不可用的替代內容、404、語言與主題、Atlas Studio |

瀏覽器測試在預覽建置（含草稿）上執行，使用軟體 WebGL（SwiftShader），在沒有 GPU 的 CI 上也能測 3D。

## 人工測試紀錄 Manual test log

規格要求測試 Chrome、Edge、Firefox、Safari、iOS Safari、Android Chrome，並記錄裝置與實測結果。**以下尚未進行。** 每次測試新增一列，不要刪除舊紀錄。

| 日期 | 測試者 | 裝置／OS | 瀏覽器 | 版本（commit） | 首頁與搜尋 | 3D 播放與操作 | 觸控 | 鍵盤 | 螢幕閱讀器 | FPS（播放中） | 問題 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | | | | | |

建議檢查項目：

1. 首頁 2／3／4–6 欄排版；搜尋中文、英文、別名、錯字；篩選後進入條目再返回，搜尋、篩選、捲動位置仍在。
2. 3D：拖曳旋轉、縮放、平移（滑鼠與觸控）；俯視、側視、重設、全螢幕；播放、暫停、重播、循環、拖曳時間軸、逐格、每種速度；切換顯示開關與模型；長時間循環後位置不偏移。
3. 減少動態效果開啟時不自動播放、無過場。
4. 停用硬體加速時顯示靜態替代內容。
5. 鍵盤：Tab 順序、焦點可見、檢視器快捷鍵。
6. 螢幕閱讀器（VoiceOver、TalkBack、NVDA）：頁面標題、圖卡名稱、檢視器標籤與字幕。
7. FPS：Chrome DevTools Performance 或 `about:` 工具量測；目標桌面 60、一般手機 30（測試目標而非保證）。

## 已自動驗證的環境 Automatically verified

- Chromium（桌面 1280×720）與 Pixel 7 模擬（Chromium），Linux，軟體 WebGL。
