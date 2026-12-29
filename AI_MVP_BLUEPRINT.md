# MiniOC 網頁預覽原型

目標是讓人在手機上看見本機網頁的修改結果，並在同一個 Telegram 私聊繼續調整。[README](README.md) 有實測截圖和整合進度。目前主程式仍使用 MiniMax 對話。

## 最小驗收情境

1. 使用者要求把內建示範頁換成深色。電腦保存原畫面，OpenCode 根據目前頁面與需求產生候選 HTML。
2. Playwright 在相同視窗呈現候選頁。停用腳本與外部請求，檢查頁面是否有內容及可見變化。
3. Bot 在同一個私聊傳回前後兩張圖。送出成功後才保存新版本。若生成、渲染或傳送失敗，保留上一版。
4. 使用者接著說「只改按鈕圓角」。第二輪必須保留第一輪配色，預覽畫面與儲存版本一致。

## 整合邊界

- OpenCode 是唯一的模型入口，負責供應商認證與模型選擇。若缺少設定，提示使用者到 OpenCode 完成設定，不自動改走其他 API。
- 在 Telegram 預覽流程接通時移除 MiniMax 直連聊天與舊 CLI 入口。更新啟動檢查、測試及文件，保留原有 SQLite 資料。
- 第一版限定一份靜態 HTML 與內嵌 CSS。模型回傳內容，由程式寫入固定的示範檔。不要把 Telegram 訊息拼進 Shell，也不要自動核准所有工具。
- 同一個 Bot Token 只使用一個輪詢服務。私聊授權、示範頁、模型對話及佇列必須對應，避免不同使用者共用工作內容。
- 本機網頁不用對外開放。截圖會傳給 Telegram，頁面與需求會送給模型。不要使用私人專案或直接搬入原型的配對資料。
- Windows 原型已驗證。macOS、Linux 的相容性待測。第一版不提供任意專案操作、網站部署或遠端終端機。

具體工作與驗收條件以 [#12](https://github.com/chiisen/MiniOC/issues/12)、[#13](https://github.com/chiisen/MiniOC/issues/13)、[#14](https://github.com/chiisen/MiniOC/issues/14)、[#15](https://github.com/chiisen/MiniOC/issues/15) 為準。
