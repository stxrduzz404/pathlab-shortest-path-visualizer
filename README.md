# PathLab 最短路徑演算法視覺化系統

導航、網路與配送要在地形、障礙、方向及成本限制下找路徑。PathLab 讓使用者在同一張地圖觀察搜尋順序，並用可重現實驗回答「最少步數是否等於最低成本」。

![案例研究室實際畫面](assets/screenshots/cases.png)

[首頁截圖](assets/screenshots/home.png) · [網格實驗室截圖](assets/screenshots/grid.png) · [負環案例截圖](assets/screenshots/case-cycle.png) · [自由圖形截圖](assets/screenshots/graph.png) · [效能比較截圖](assets/screenshots/compare.png)

| 演算法 | 選擇規則 | 最佳解 |
|---|---|---|
| BFS | Queue FIFO | 等權重時最短 |
| DFS | Stack LIFO | 無保證 |
| Dijkstra | Min Heap，累計成本 | 非負權重 |
| A* | Min Heap，累計成本加估計 | 本專題採一致啟發式 |
| Greedy Best-First | Min Heap，僅估計 | 無保證 |
| Bellman-Ford | 逐輪掃描鄰接邊 | 終點不受可達負環影響 |

Graph 以 Adjacency List 儲存鄰居。Set 管理拜訪狀態，距離與父節點以 Map 儲存。Priority Queue 以自寫二元 Min Heap 實作。

```mermaid
flowchart LR
  A[HTML 與 CSS] --> B[雜湊導覽]
  B --> C[網格與自由圖形]
  C --> D[圖與鄰接串列]
  D --> E[六種搜尋演算法]
  E --> F[動畫與資料結構面板]
  E --> G[比較與統計]
  F --> H[本機歷史紀錄]
```

```mermaid
flowchart TD
  A[選地圖與演算法] --> B[驗證條件]
  B --> C[搜尋與記錄事件]
  C --> D[回溯路徑或標示無解]
  D --> E[播放與匯出]
```

## 啟動與測試

從專案根目錄執行 `node scripts/serve.mjs`（或 `npm start`），開啟 [本機網站](http://localhost:8080/)。若連接埠被佔用，在 PowerShell 執行 `$env:PORT=8081` 後重開伺服器。可執行 `node --test` 與 `node scripts/validate.mjs`。

新版 1.2.0 提供[六個案例研究](https://stxrduzz404.github.io/pathlab-shortest-path-visualizer/#cases)，可將真實搜尋結果並排。選擇場景並執行搜尋，在右側查看最小堆樹與其他資料結構。用時間軸前後跳轉，或在比較頁切換五種指標與檢視計時樣本摘要。用效能比較選至少兩種演算法，使用相同輸入與多次計時。操作細節見[使用指南](docs/USER_GUIDE.md)，測試與限制見[測試報告](docs/TEST_REPORT.md)。

```text
index.html
css/                   版面、元件與主題
js/
  algorithms/          六種演算法
  structures/          Queue、Stack、Heap、Graph
  core/                網格、驗證、動畫、比較、儲存
  data/                場景與教學資料
  ui/                  網格與 SVG 顯示
assets/screenshots/    Chrome 實際畫面
tests/                 Node 單元與整合測試
scripts/               本機伺服器與驗證
docs/                  技術與操作文件
```

29 項 Node 測試通過，涵蓋 18 個場景、最大網格與固定種子對照。Chrome 實際驗證七頁、端點拖曳、鍵盤、JSON 往返、CSV 下載及 390px 版面。未記錄未處理的 JavaScript 錯誤。詳見[驗收清單](docs/ACCEPTANCE.md)。比較實驗見[原始 CSV](docs/experiment-results.csv)，可執行 `node scripts/experiment.mjs` 重測。

[開啟 GitHub Pages](https://stxrduzz404.github.io/pathlab-shortest-path-visualizer/)。已在 Chrome 驗證公開頁面、七頁導覽及網格實驗室重新整理。發布方法見[部署文件](docs/DEPLOYMENT.md)。

自由圖形預設 h=0。Bellman-Ford 網格上限為 500 個可通行格。動畫最多保留 2,499 筆中間事件及一筆完整結果。保留最近 12 筆比較。未來可加入 Web Worker、完整事件增量回放與更完整的鍵盤圖形編輯。

參考資料見[文獻與技術文件](docs/REFERENCES.md)。
