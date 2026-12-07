# 參與貢獻 Contributing

感謝你願意參與 Air Combat Atlas！不會寫程式也能貢獻。Thank you for helping — no coding required.

開始前請閱讀 [行為準則](CODE_OF_CONDUCT.md) 與 [內容規範](docs/CONTENT_GUIDELINES.md)。

## 參與方式 Ways to contribute

| 你想做的事 | 方式 |
| --- | --- |
| 回報網站問題 | 開 [Bug report](../../issues/new?template=bug_report.yml) |
| 指出內容錯誤 | 條目頁底部「回報錯誤或建議修正」，或開 [Content correction](../../issues/new?template=content_correction.yml) |
| 提議新條目 | 先搜尋網站與 `src/data/candidates.json`，再開 [Entry proposal](../../issues/new?template=content_proposal.yml) |
| 撰寫或修改條目 | 使用網站上的 **Atlas Studio**（`/studio`），或直接編輯 `src/data/entries/*.json` |
| 翻譯 | 修改條目的英文／中文欄位，或 `src/locales/*/common.json` |
| 審核 | 在 Pull Request 中核對來源、授權與用詞（見 [GOVERNANCE](docs/GOVERNANCE.md)） |
| 提供素材 | 開 [Asset proposal](../../issues/new?template=asset_proposal.yml) |
| 改進程式 | 見下方「開發流程」 |

## 用 Atlas Studio 投稿 Using Atlas Studio

1. 開啟網站的「投稿」頁，選擇「新增條目」、「從既有條目開始」或「從候選索引開始」。
2. 填寫雙語名稱、簡介、來源與授權。右側「自動檢查」會即時列出錯誤與提醒。草稿只存在你的瀏覽器中。
3. 在「預覽」分頁確認圖卡、3D 動畫與文字。
4. 在「送出」分頁下載或複製 JSON，依指示在 GitHub 建立 Pull Request（需要 GitHub 帳號；系統會引導你 fork）。無法建立 PR 時，可改開 Issue 並貼上內容。
5. 審核者會在 PR 中留言。依意見修改後再次送出即可；「送出」分頁可查詢 PR 狀態。

限制：目前沒有站內登入，也不會在網頁中保存任何金鑰；3D 動畫與縮圖只能從既有素材選擇，新素材請先開 Issue。

## 開發流程 Development

```bash
npm ci
```

```bash
npm run dev
```

1. 從 `main` 建立分支，不要直接推送 `main`（已受保護）。
2. 提交前執行 `npm run check`；影響畫面或互動時另跑 `npm run test:e2e`。
3. 在 PR 描述中貼上測試結果摘要，影響畫面時附上截圖（淺色／深色、桌面／手機）。
4. 新增條目 **不得** 需要修改 `src/engine`；若確有需要，先開 Issue 討論並記錄於 [DECISIONS](docs/DECISIONS.md)。
5. 不要在程式碼中硬編碼百科內容；內容一律放在 `src/data`。

### 新增一個 3D 條目 Adding an animated entry

1. 在 `scripts/animation-recipes/<id>.json` 撰寫運動學配方（見該資料夾的 README）。
2. `npm run generate:animations -- <id>` 產生 `public/animations/<id>.json`。
3. 建立 `src/data/entries/<id>.json`（可用 Atlas Studio 匯出），`status` 為 `draft`。
4. `npm run generate:thumbnails -- <id>` 產生 `public/thumbnails/<id>.webp`。
5. `npm run validate`，然後開 PR。

### 提交訊息 Commit messages

使用祈使句簡述變更，例如 `Add split-S draft entry`、`Fix timeline loop at end of clip`。內容 PR 請在描述中列出新增或修改的來源。

## 署名 Credit

貢獻者列在條目的 `contributors` 欄位與「貢獻者」頁面，依姓名排序，不以投稿數量排名。若不希望署名，請在 PR 中說明。

## AI 協作 AI assistance

可以使用 AI 協助起草或翻譯，但：AI 文字 **不是來源**；每個主張都要人工對照可查證的來源；請將 `aiAssisted` 設為 `true`；AI 協作的條目同樣需要人工審核才能發布。
