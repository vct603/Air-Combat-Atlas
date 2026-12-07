# 設計系統 Design system

風格：**極簡航空科技**。清楚、安靜、以內容為主。避免迷彩、密集 HUD、過度霓虹與不必要的轉場。

## 色彩 Colour tokens

定義於 `src/index.css`，以 CSS 變數切換淺色／深色，Tailwind 類別名稱為語意名稱。

| Token（Tailwind） | 淺色 | 深色 | 用途 |
| --- | --- | --- | --- |
| `canvas` | `#f6f8fa` | `#0d1117` | 頁面背景 |
| `surface` | `#ffffff` | `#151b23` | 卡片、面板 |
| `surface-2` | `#eef2f6` | `#1c2430` | 次要背景 |
| `line` | `#d4dbe2` | `#2d3846` | 邊框 |
| `ink` | `#18212b` | `#e6edf3` | 主要文字 |
| `muted` | `#4f5b69` | `#9ba8b6` | 次要文字 |
| `accent` | `#0b62bd` | `#58a6ff` | 連結、主要按鈕、選取狀態 |
| `accent-strong` | `#08498d` | `#8cc4ff` | 懸停 |
| `warning-bg` / `warning-ink` | `#fff4d6` / `#5c4300` | `#3a2e0b` / `#f5d98b` | 草稿、預覽、審核備註 |
| `danger` | `#b42318` | `#ff7b72` | 錯誤 |
| `success` | `#1a7f37` | `#3fb950` | 成功 |

所有文字與背景組合符合 WCAG 2.2 AA（一般文字 4.5:1）。新增顏色前先確認對比。

3D 場景色盤在 `src/engine/scene.ts`：淺色、深色與固定的縮圖色盤（縮圖在兩種主題下都要清楚）。多架飛機的軌跡使用 Okabe–Ito 色盲友善色序，且每架另有文字標籤——**不單靠顏色辨識**。

## 字體 Typography

系統字體堆疊，中文優先 Noto Sans TC／PingFang TC／Microsoft JhengHei。等寬字用於時間碼與欄位名稱。標題使用 `font-bold tracking-tight`；內文行高 1.7（`prose-aca`）。

## 元件 Components

共用樣式類別（`src/index.css`）：`btn`、`btn-primary`、`btn-icon`（至少 40×40 觸控區）、`chip`（`aria-pressed` 切換）、`input`、`card`、`link`、`prose-aca`。圖示為內嵌 SVG（`Icon.tsx`），具 `title` 時作為可讀標籤。

- 首頁圖卡只有縮圖與名稱：不論介面語言，都以英文原文為主名、中文為副名（`SITE.primaryNameLocale`）；預覽模式額外顯示狀態標籤。條目頁標題與排序也依英文主名。
- 篩選使用切換按鈕群組；目前結果數以 `aria-live` 宣告。
- 3D 檢視器：畫面右上為重設視角與全螢幕；下方為播放列、視角、顯示開關與模型選擇；預設只開啟軌跡與地面網格。

## 版面 Layout

- 圖卡欄數：手機 2、平板 3、桌面 4–6。
- 內容頁最大寬度約 64rem；文字欄最大 48rem。
- 4:3 縮圖比例；檢視器在手機為 4:3、桌面為 16:9。

## 動態 Motion

- 尊重 `prefers-reduced-motion`，並可在設定中覆寫（系統／減少／完整）。
- 減少動態時：3D 不自動播放、視角切換無過場、介面轉場停用（`.reduce-motion`）。

## 無障礙 Accessibility

- 鍵盤：所有控制項可用 Tab 操作；檢視器聚焦後支援空白鍵播放／暫停、方向鍵逐格、Shift+方向鍵跳 1 秒、Home 回到開頭、R 重設視角、F 全螢幕。
- 頁首有「跳至主內容」連結；頁面有正確的 `lang`；雙語文字分別標示語言。
- 3D 畫布具描述性標籤；解說同步顯示為文字字幕；WebGL 不可用時提供靜態替代圖與文字。
- 圖片皆有替代文字（縮圖的 `alt` 為雙語必填）。
