# MiniOC 網頁預覽

讓手機使用者在 Telegram 私聊描述修改、收到對照圖並繼續調整。第一版只處理一份內建 HTML 與內嵌 CSS。

1. `src/bot.js` 檢查私聊身分，逐筆處理新訊息。初始頁為 `demo/index.html`，之後使用 `data/index.html`。
2. `src/ai.js` 呼叫 OpenCode。模型與供應商認證由 OpenCode 管理，成功後沿用 Session。失敗時回到已保存的頁面重新開始。
3. `src/preview.js` 在 1000 × 620 的獨立瀏覽器環境擷取前後畫面，拒絕空白或無變化的結果。
4. Bot 收到兩張圖片的送出確認後，以暫存檔替換工作副本。若此時磁碟寫入失敗，使用者可能已收到圖片，請用 `/preview` 核對保存版本。

[驗收流程](TELEGRAM_VERIFY.md) · [使用限制](SECURITY_TODO.md) · [#12](https://github.com/chiisen/MiniOC/issues/12) · [#13](https://github.com/chiisen/MiniOC/issues/13) · [#14](https://github.com/chiisen/MiniOC/issues/14) · [#15](https://github.com/chiisen/MiniOC/issues/15)
