# 測試報告

## Node 自動化

Node v24.24.0 執行 `node --test`，20 項通過。範圍包含五種資料結構、六種搜尋、權重、負環影響、不可達、無效資料與固定種子。

## Chrome 自動操作

Chrome 實際載入本機 HTTP，測試七頁導覽、網格畫障礙、單步與停止、自由圖形負邊成本、比較、實驗歷史、主題與 390px 版面。未偵測到未處理例外或 console.error。可用一次性 Chrome 設定檔啟用 9227 遠端除錯，再執行 `node scripts/browser-check.mjs`。截圖存於 assets/screenshots。

以 PowerShell 設定 `$env:PATHLAB_TEST_URL='https://stxrduzz404.github.io/pathlab-shortest-path-visualizer/'` 可對公開站執行相同的瀏覽器測試。已驗證首頁、JavaScript 與 CSS 入口回應 HTTP 200、`#grid` 重新整理、七頁導覽與各項操作，無未處理例外。

## 人工測試與限制

實體手機觸控、完整人工操作及下載後再匯入尚未驗證。瀏覽器的實際計時受執行環境影響，不可由單次結果推論一般效能。
