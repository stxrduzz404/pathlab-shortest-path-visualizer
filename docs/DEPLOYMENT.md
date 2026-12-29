# GitHub Pages 發布

登入預定帳號，先確認目標儲存庫是否已存在。新建公開儲存庫時保持空白，然後從本機專案新增 origin 並執行 `git push -u origin main`。若遠端已有提交，先擷取並比較歷史，整合後再推送。

在 GitHub 選該儲存庫 → Settings → Pages → Deploy from a branch → main → / (root) → Save。等待 Pages 工作流程完成，實際開啟首頁與 #grid，重新整理並確認資源可載入。參照 [GitHub Pages 官方發布說明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

[公開儲存庫](https://github.com/stxrduzz404/pathlab-shortest-path-visualizer)已從 `main` 根目錄發布至 [GitHub Pages](https://stxrduzz404.github.io/pathlab-shortest-path-visualizer/)。首頁與 JavaScript、CSS 入口均回傳 HTTP 200。Chrome 已驗證子路徑下的七頁導覽、網格實驗室重新整理與實際搜尋。正式 PDF 與交付 ZIP 在本機相鄰資料夾。
