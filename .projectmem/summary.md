# projectmem - MiniOC

_Last updated: 2026-12-29_

## Project purpose
Telegram AI Agent powered by MiniMax API

## Recent issues
- [DONE] #0001 兩個程序同時通過鎖檔檢查時，writeFileSync 會覆寫另一個程序剛建立的鎖。 [src/lockfile.js:77] (fixed)

## Decisions
- 依 #12–15 使用 OpenCode 對話產生固定示範頁，Playwright 比對後由 Telegram 私聊傳送，送出成功才保存。不再使用舊聊天資料庫，保留原檔。

## Notes
- New feature: feat(preview): 透過 OpenCode 與 Playwright 在 Telegram 驗收網頁修改 [demo/index.html]

## Key files
- `README.md`
- `.github/workflows/preview.yml`
- `src/lockfile.js`
- `lockfile.test.js`
- `SECURITY_TODO.md`
- `demo/index.html`
- `CHANGELOG.md`
- `TELEGRAM_VERIFY.md`
- `ai.test.js`
- `AGENTS.md`
- `AI_MVP_BLUEPRINT.md`
- `src/preview.js`

## Open questions
- None logged yet.
