# Telegram 預覽驗證

## 離線驗證

安裝套件和 Chromium 後執行 `npm test`。測試以模擬 Telegram 傳入兩輪需求、`/preview`、`/stop`，不需要 Token 或模型金鑰。瀏覽器測試使用真正的 headless Chromium。請勿在測試中載入個人 .env。

## 私聊使用

1. 完成 [README](README.md) 的環境設定。同一時間只能有一個服務使用同一個 Bot Token 輪詢。先停止舊版或獨立 PoC。
2. 執行 `npm start`。啟動後等一秒，再私訊 `/preview`。為了避免重播，啟動當秒和更早的訊息都會略過。
3. 先要求換背景色，再要求只改按鈕文字。每輪應收到修改前後兩張圖，第二輪應保留第一輪配色。
4. 傳送 `/preview`，確認和最後一張圖相同。傳送 `/stop`，確認 Bot 結束並釋放鎖檔。

## 排障

| 現象 | 檢查方式 |
| --- | --- |
| 無回應 | 核對私人聊天室、數字 ID、Token 與系統時間。群組和未授權者不會收到回覆。 |
| 409 | 檢查是否仍有其他輪詢服務或 webhook。程式不會替你清除 webhook。 |
| OpenCode 未完成 | 在終端機確認 `opencode --version`、供應商登入和模型可用性。檢查是否要指定 OPENCODE_BIN。 |
| 無法產生圖片 | 執行 `npx playwright install chromium --only-shell`。Linux 若缺系統依賴，參考 README。 |
| 啟動時有鎖檔 | 先核對 PID 與目前執行中的服務。不要因鎖檔紀錄而直接終止其他行程。 |

切勿在另一個程序手動輪詢同一個 Token，亦不要把含金鑰的網址、日誌或聊天室內容貼到 Issue。
