# MiniOC

**在 Telegram 說出想改的地方，直接看網頁修改前後的截圖。**

人在外面，電腦上的 AI 改好了首頁，卻只給你一個手機打不開的 `localhost` 網址。MiniOC 想解決的就是這一步。讓電腦上的瀏覽器把畫面截下來，傳回同一個聊天室，你看完就能接著改。

## 在手機上看一次修改

> 把首頁換成深藍色背景，文字改成白色，按鈕和右邊的圖案改成淡紫色。

| 修改前 | 修改後 |
| :---: | :---: |
| [![米白底、橘色按鈕與圓形圖案](docs/preview/before.png)](docs/preview/before.png) | [![相同版面改成深藍底、白字與淡紫色點綴](docs/preview/after.png)](docs/preview/after.png) |

點圖可看原尺寸。看完想再調整，直接回覆「保留配色，把按鈕改成膠囊形」。

原型由 OpenCode 產生單頁 HTML 和 CSS，Playwright 用相同視窗擷取前後畫面，再由 Telegram Bot 傳回兩張圖。手機收到的是截圖，網站不必對外開放。開發電腦需要保持連線，修改需求與頁面內容會交給設定的模型處理。

## 快速開始

需要 Node.js 24、已登入供應商的 OpenCode CLI、專用的 Telegram Bot，以及可執行 Chromium 的電腦。不需要對外開放連接埠。

1. 在 [OpenCode](https://opencode.ai/docs/) 中設定供應商與模型，在終端機確認 `opencode --version`。此版本以 OpenCode 2.6.7 驗證。
2. 在專案根目錄執行以下指令。Linux 如果缺少系統套件，可在安裝指令加上 `--with-deps`。

```sh
npm ci
npx playwright install chromium --only-shell
```

3. 複製 [`.env.example`](.env.example) 為 `.env`。保留已有的 Token，填入以下兩欄。模型金鑰只在 OpenCode 設定。
4. 執行 `npm start`，等一秒後私訊 Bot 傳送 `/preview`。試著說「把背景改成墨綠色」，看圖後接著說「保留顏色，按鈕改成開始探索」。

| 設定 | 用途 |
| --- | --- |
| TELEGRAM_BOT_TOKEN | 必填。從 [BotFather](https://t.me/BotFather) 取得。 |
| TELEGRAM_CHAT_ID | 必填。只接受這個私人聊天室的正整數 ID，非使用者名稱。 |
| OPENCODE_BIN | 選填。找不到 OpenCode 時填執行檔完整路徑。Windows 請指定原生 opencode.exe。 |
| MAX_MESSAGE_LENGTH | 修改需求的長度上限，預設 4000。 |
| RATE_LIMIT_WINDOW_MS / RATE_LIMIT_MAX_REQUESTS | 預設在 60000 毫秒內最多接受 10 次操作。 |

第一次取得 ID 時，先停止使用這個 Bot 的所有輪詢服務，私訊 Bot 後使用 [getUpdates](https://core.telegram.org/bots/api#getupdates) 核對自己的 `message.chat.id`。不要公開回應或含 Token 的網址。

## 使用限制

- 一個 Bot、一個私人聊天室、一份示範頁。請先停止使用相同 Token 的其他服務。啟動當秒與更早的訊息會略過。
- `/preview` 看目前畫面，`/stop` 在先前工作完成後停止整個服務。重新啟動保留頁面，模型對話重新開始。
- [初始頁](demo/index.html) 只用 HTML 和內嵌 CSS。截圖視窗為 1000 × 620，禁用網頁腳本與外部請求。送出兩張圖後保存到 `data/index.html`。舊聊天資料庫不會被讀寫。
- 修改需求與頁面內容會送到模型，可能產生費用。只用示範資料，詳見 [使用範圍](SECURITY_TODO.md)。

## 測試與架構

執行 `npm test`。測試模擬 Telegram 和模型，使用真正的 Chromium，不需要憑證。

| 平台 | 驗證範圍 |
| --- | --- |
| Windows | Node.js 24.23.0、OpenCode 2.6.7、Playwright 1.66.1、Chromium 161.0.8219.4。模擬私聊完成換色、改按鈕、預覽及停止。 |
| macOS 26.7.3 arm64 | Node.js 24.24.0、Chromium 161.0.8219.4。乾淨安裝、瀏覽器和模擬流程通過。 |
| Ubuntu 26.04.1 LTS | Node.js 24.24.0、Chromium 161.0.8219.4。乾淨安裝、瀏覽器和模擬流程通過。 |

[三平台 CI 紀錄](https://github.com/chiisen/MiniOC/actions/workflows/preview.yml) 使用模擬的 Telegram 與模型。macOS 和 Linux 尚未實測真實 OpenCode。

`src/index.js` 管理程序，`src/bot.js` 管理私聊與工作副本，`src/ai.js` 呼叫 OpenCode，`src/preview.js` 負責截圖。

[操作與排障](TELEGRAM_VERIFY.md) · [流程](AI_MVP_BLUEPRINT.md) · [開發指南](AGENTS.md) · [變更紀錄](CHANGELOG.md) · [MIT 授權](LICENSE)
