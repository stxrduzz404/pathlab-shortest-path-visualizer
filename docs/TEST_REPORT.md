# 測試報告

## Node 自動化

Node v24.24.0 執行 `node --test`，29 項通過。包含五種資料結構、六種搜尋、六組並排研究案例、事件時間軸、18 個預設場景、12 張固定種子的大型加權網格、最大網格回放、三種負環關係、中位數與動畫控制。

## Chrome 自動操作

Chrome 實際載入本機 HTTP，測試八頁導覽、並排案例和負環、時間軸跳轉與往回、真實堆積樹、比較圖切換、重新整理、網格畫障礙、鍵盤方向鍵、滑鼠拖曳端點、單步與停止、自由圖形節點新增及鍵盤刪除、負邊成本與不適用演算法、效能比較、歷史、主題、下載 CSV 與 JSON、JSON 重新匯入及無效 JSON、390px 版面。未偵測到未處理例外或 console.error。可用一次性 Chrome 設定檔啟用 9227 遠端除錯，再執行 `node scripts/browser-check.mjs`。截圖存於 assets/screenshots。

以 PowerShell 設定 `$env:PATHLAB_TEST_URL='https://stxrduzz404.github.io/pathlab-shortest-path-visualizer/'` 可對公開站執行相同的瀏覽器測試。已驗證首頁、JavaScript 與 CSS 入口回應 HTTP 200、`#grid` 重新整理、八頁導覽與各項操作，無未處理例外。

## 人工測試與限制

實體手機上的手勢與跨瀏覽器相容性尚未逐一驗證。Chrome 自動操作的結果與人工觸控驗收各自記錄。瀏覽器計時受執行環境影響，單次結果不足以推論一般效能。
