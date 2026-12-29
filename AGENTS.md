# AGENTS.md - MiniOC 專案指南

## 1. 專案概述

MiniOC 用 Telegram 私聊修改一個內建靜態頁並比較截圖。Node.js 24、CommonJS、OpenCode CLI、Playwright 和 node-telegram-bot-api。以實際程式為準，修改時同步文件。

## 2. 安裝與執行

執行 `npm ci`、`npx playwright install chromium --only-shell`。按 README 設定後用 `npm start` 或 `npm run dev`。不得在測試中啟動真實 Telegram 輪詢。

## 3. 環境變數

必填 TELEGRAM_BOT_TOKEN、TELEGRAM_CHAT_ID。選填 OPENCODE_BIN、MAX_MESSAGE_LENGTH（4000）、RATE_LIMIT_WINDOW_MS（60000）、RATE_LIMIT_MAX_REQUESTS（10）。新增設定時同步本節、README 和 .env.example。不得提交 .env。

## 4. 專案結構

- src/index.js 管理訊號與鎖檔，src/bot.js 依序拉取及處理更新。
- src/ai.js 呼叫 OpenCode，src/preview.js 產生圖片。
- demo/index.html 為唯讀初始頁，demo/opencode.json 限制工具。工作副本在 data/index.html。
- src/db.js 和 db.test.js 保留舊版資料存取與測試。預覽服務不初始化、不遷移、不清除舊庫。

## 5. 測試

專案使用 **Jest**，測試檔以 `*.test.js` 置於專案根目錄。

```bash
npm test              # 執行全部測試（--silent --forceExit）
npm run test:watch    # 監聽模式
npx jest db.test.js           # 單一測試檔
npx jest db.test.js -t "名稱"  # 單一測試
```

撰寫測試時請注意：

- 修改函式簽名或行為時，**必須**同步更新對應測試。
- 避免「名稱暗示某行為、斷言卻不檢查該行為」的空洞測試。例如命名為「應該包含歷史」的測試，就必須斷言歷史內容是否真的出現在輸出中。
- 涉及檔案系統的測試請使用 `os.tmpdir()` 下的臨時目錄，並在 `afterEach` 清理。

## 6. 程式碼風格

### 語言與模組

- JavaScript，使用 CommonJS `require()`
- 匯入順序：內建 → 外部 → 本地

### 格式

- 4 個空格縮排（不使用 Tab）
- 使用分號、尾隨逗號，每行最大 100 字元
- 檔案命名為小寫單詞（`bot.js`、`db.js`、`ratelimit.js`）

### 命名

- 函式：`camelCase`
- 常數：`UPPER_SNAKE_CASE`
- 類別：`PascalCase`

### 錯誤處理

- 非同步操作以 `async/await` 搭配 `try/catch`
- 使用 `logger` 模組（`logger.info` / `success` / `warn` / `error` / `debug`），不要直接使用 `console.log`
- 對外（Telegram 使用者）只回覆通用錯誤訊息，詳細錯誤寫入日誌

### 資料庫

- 一律使用 prepared statements
- 呼叫 `src/db.js` 的函式前，資料庫必須已初始化；未初始化時會拋出明確錯誤

## 7. 架構要點（修改前務必先讀）

### 生命週期只有一個擁有者

只有 src/index.js 註冊訊號處理器。收到訊號時讓進行中的工作完成，停止輪詢後釋放鎖檔。不可用 PID 強制終止其他行程，PID 可能被回收。

### 模型與 Telegram

一個 Token 只能有一個輪詢者。先檢查指定私聊與傳送者。不可拼接 Shell、全域自動核准，或把模型輸出作為指令。不要記錄 Token、私聊內容或 CLI 原始例外。只傳送固定短訊和圖片，兩張圖送出後才保存。截圖時阻擋外部請求及頁面腳本。

## 8. 舊版資料庫架構

```sql
CREATE TABLE conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL,        -- 'user' 或 'assistant'
    content TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_id ON conversations(user_id);
CREATE INDEX idx_timestamp ON conversations(timestamp);
```

## 9. 新增功能

1. 在 `src/` 中建立新模組，以 `module.exports` 匯出
2. 在 `*.test.js` 中補上對應測試
3. 如需新的環境變數，同步更新 `.env.example` 與本文件的環境變數表
4. 更新 `README.md` 的專案結構與 `CHANGELOG.md`

## 10. Git 約定

- 提交訊息應清晰且有描述性
- 不要提交 `.env`、`node_modules/` 或 `data/`
- 提交前執行 `git status` 與 `npm test`

## 11. 已知限制

- 不支援 TypeScript
- 不支援 Docker（相關設定已移除）
- 未使用連接池，單一 SQLite 檔案
- 速率限制與模型對話識別碼為純記憶體實作，行程重啟即歸零
