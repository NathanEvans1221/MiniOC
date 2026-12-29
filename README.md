# MiniOC

**在 Telegram 說出想改的地方，直接看網頁修改前後的截圖。**

人在外面，電腦上的 AI 改好了首頁，卻只給你一個手機打不開的 `localhost` 網址。MiniOC 想解決的就是這一步。讓電腦上的瀏覽器把畫面截下來，傳回同一個聊天室，你看完就能接著改。

> [!IMPORTANT]
> **網頁預覽已在 Windows 獨立原型驗證，尚未整合到此儲存庫。** 目前下載 `main` 可執行 [MiniMax 對話機器人](#chat)。下方是原型的實測畫面。

## 在手機上看一次修改

> 把首頁換成深藍色背景，文字改成白色，按鈕和右邊的圖案改成淡紫色。

| 修改前 | 修改後 |
| :---: | :---: |
| [![米白底、橘色按鈕與圓形圖案](docs/preview/before.png)](docs/preview/before.png) | [![相同版面改成深藍底、白字與淡紫色點綴](docs/preview/after.png)](docs/preview/after.png) |

點圖可看原尺寸。看完想再調整，直接回覆「保留配色，把按鈕改成膠囊形」。

原型由 OpenCode 產生單頁 HTML 和 CSS，Playwright 用相同視窗擷取前後畫面，再由 Telegram Bot 傳回兩張圖。手機收到的是截圖，網站不必對外開放。開發電腦需要保持連線，修改需求與頁面內容會交給設定的模型處理。

## 預覽功能的開發進度

第一版只處理一個內建示範頁。預覽功能整合後，MiniOC 將移除 MiniMax 直連聊天，統一使用 OpenCode 已設定的供應商與模型。想換模型時，在 OpenCode 裡調整即可，無須在 MiniOC 另填模型金鑰。

| 工作 | 完成時可以驗證什麼 |
| --- | --- |
| [#12 接續修改](https://github.com/chiisen/MiniOC/issues/12) | 第二次只改按鈕，第一次選的配色仍在。 |
| [#13 畫面對照](https://github.com/chiisen/MiniOC/issues/13) | 截圖尺寸一致，空白頁或畫面沒變時會提示。 |
| [#14 Telegram 私聊](https://github.com/chiisen/MiniOC/issues/14) | 同一個聊天室能交辦、看圖、追問，失敗時保留上一版。 |
| [#15 跨平台驗證](https://github.com/chiisen/MiniOC/issues/15) | 公開 Windows、macOS、Linux 各自的安裝與實測結果。 |

<a id="chat"></a>

## 目前可執行的 MiniMax 對話機器人

以下指令與環境變數僅適用於目前的對話版本。

準備 Node.js 24、[@BotFather](https://t.me/BotFather) 核發的 Telegram Bot Token，以及 MiniMax API 金鑰。此版本直接呼叫 MiniMax，不需要 OpenCode、Playwright 或 Docker。

1. 在專案根目錄執行 `npm ci`。若 Windows 的 SQLite 原生模組載入失敗，可試 `npm rebuild better-sqlite3`。
2. 複製 [`.env.example`](.env.example) 為 `.env`，填入 `TELEGRAM_BOT_TOKEN` 與 `MINIOC_API_KEY`。已有設定時請保留原檔。
3. 確認沒有其他程式使用同一個 Token 輪詢，執行 `npm start`，再私訊你的 Bot。

> [!CAUTION]
> 主程式以使用者 ID 保存對話，私聊與群組可能共用上下文。日誌也可能含訊息片段。請用私人測試 Bot，避免傳送機密。若獨立原型正在使用同一個 Token，請先停止其中一方。

<details>
<summary>環境變數與對話記錄</summary>

| 變數 | 預設值 | 用途 |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | 必填 | Telegram Bot 憑證 |
| `MINIOC_API_KEY` | 必填 | MiniMax API 金鑰 |
| `MINIOC_BASE_URL` | `https://api.minimax.io` | 可指定代理，保留協定、連接埠和路徑前綴 |
| `MINIOC_MODEL` | `MiniMax-M3` | 推論模型 |
| `CLEAR_HISTORY_ON_START` | `false` | 設成 `true` 會在啟動時清空所有人的對話 |
| `MAX_MESSAGE_LENGTH` | `4000` | 單則訊息長度上限 |
| `RATE_LIMIT_WINDOW_MS` | `60000` | 滑動視窗長度，單位為毫秒 |
| `RATE_LIMIT_MAX_REQUESTS` | `10` | 每位使用者在視窗內的請求上限 |

對話保存在 `data/conversation.db`。每次請求會帶入最近 20 筆歷史訊息。端點已包含 `/v1/text/chatcompletion_v2` 時不再重複附加。

</details>

<details>
<summary>開發、測試與連線排查</summary>

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 監聽檔案變更並重啟 Bot |
| `node src/chat.js "你好"` | 不啟動 Telegram，實際呼叫 MiniMax，會使用模型額度 |
| `npm test` | 執行 Jest 測試 |
| `npm run test:watch` | 監聽測試變更 |

`src/index.js` 管理啟動與關閉，`src/bot.js` 處理 Telegram 訊息，`src/ai.js` 呼叫 MiniMax，`src/db.js` 管理 SQLite。完整結構見 [開發指南](AGENTS.md)。

`/reset` 會重啟輪詢並處理待收更新，不會清空對話。`/test409` 會觸發連線復原測試。兩者都會干擾收訊，只適合在測試 Bot 排障時使用。

</details>

[Telegram 排障](TELEGRAM_VERIFY.md) · [安全檢查](SECURITY_TODO.md) · [變更紀錄](CHANGELOG.md) · [MIT 授權](LICENSE)
