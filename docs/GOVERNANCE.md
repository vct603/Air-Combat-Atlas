# 治理章程 Governance

## 角色 Roles

| 角色 | 職責 | 權限 |
| --- | --- | --- |
| 一般使用者 Users | 瀏覽、回報問題、提案 | 開 Issue、參與 Discussions |
| 貢獻者 Contributors | 撰寫草稿、翻譯、提供素材、提交 PR | fork 與 PR（不能直接推送 `main`） |
| 內容審核者 Content reviewers | 核對史實、來源、授權與用詞；決定條目可否發布 | 對 `src/data`、`src/locales`、`public/thumbnails` 等內容 PR 提供審核 |
| 技術維護者 Technical maintainers | 程式、安全、相依更新、部署與發布 | repository write／maintain；合併 PR；觸發部署與回復 |
| Organization owners | 權限、治理文件、帳務與網域、交接 | Organization 與 repository admin |

權限依職責最小化：多數人只需要 fork 與 PR；審核者需要 triage 或 write；只有 owners 持有 admin。

## 流程 Workflow

```
投稿（PR 或 Studio 匯出）→ 自動檢查（CI）→ 人工審核 → 修正或批准 → 合併 → 自動部署
```

1. `main` 受保護（`.github/rulesets/main-protection.json`）：禁止直接推送與強制推送，必須經 PR、CI 通過、討論串已解決。
2. 每個 PR 至少需要 **一位非作者** 的核准；作者推送新提交後需重新核准。
3. 重大架構或治理變更（例如更換技術選型、修改本章程、改變授權）建議 **兩位維護者** 核准，並記錄於 [DECISIONS.md](DECISIONS.md)。
4. 內容改為 `published` 時，審核者必須親自核對來源與授權；自動化只能檢查欄位，不能取代人工判斷。
5. 涉及戰鬥史（候選索引 `extra-review`）的條目需兩位審核者。

> **目前狀況**：專案只有一位維護者，因此維護者自己的 PR 無法由他人核准。在第二位審核者加入前，維護者可在 ruleset 暫時加入自己為 bypass actor，但每次使用都要在 PR 中說明，並列入 [DECISIONS.md](DECISIONS.md)。正式版（v1.0）前必須至少有兩位維護者。

## 決策 Decision making

- 一般事項：在 Issue 或 PR 中討論，達成共識後由維護者合併。
- 無法達成共識：依來源與本章程判斷；內容爭議以「並列可靠說法」處理（見 [CONTENT_GUIDELINES.md](CONTENT_GUIDELINES.md)）。
- 仍有爭議：由維護者多數決；票數相同時維持現狀。
- 決策紀錄：重大決策寫入 [DECISIONS.md](DECISIONS.md)，包含背景、選項、決定與後果。

## 內容撤下 Takedown

侵權、嚴重錯誤或違反行為準則的內容可立即改為 `archived`（或回復 PR），並在 Issue 中留下處理紀錄：原因、處理者、日期、後續。紀錄不得公開檢舉人的個人資料。

## 維護者遴選 Becoming a maintainer

維護者由穩定貢獻者中遴選：持續參與至少三個月、熟悉本章程與內容規範、獲得現任維護者提名並經多數同意。新維護者從最小權限開始。長期不活躍（六個月）的維護者會被詢問是否轉為榮譽維護者並移除權限。

## 署名 Credit

貢獻者可在條目與「貢獻者」頁署名，依姓名排序，不以投稿數量排名或競賽。

## 行為準則 Conduct

所有參與者須遵守 [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md)。

## 修改本章程 Amendments

透過 PR 修改，需兩位維護者核准（只有一位維護者時，需公開徵求意見至少 14 天）。
