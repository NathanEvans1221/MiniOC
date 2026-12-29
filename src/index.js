const path = require('node:path');

require('dotenv').config({ quiet: true });
const TelegramBot = require('node-telegram-bot-api');

const { runBot } = require('./bot');
const { acquireLock, releaseLock } = require('./lockfile');
const logger = require('./logger');

async function main() {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const owner = Number(process.env.TELEGRAM_CHAT_ID);
    if (!token || !Number.isSafeInteger(owner) || owner <= 0) {
        logger.error('請設定 TELEGRAM_BOT_TOKEN 與正整數 TELEGRAM_CHAT_ID。');
        process.exitCode = 1;
        return;
    }
    const dir = path.resolve(__dirname, '../data');
    const lock = path.join(dir, 'bot.lock');
    if (!acquireLock(lock)) {
        process.exitCode = 1;
        return;
    }
    const controller = new AbortController();
    const stop = () => controller.abort();
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    try {
        // 僅由 runBot 拉取更新，避免套件自動輪詢與手動輪詢競爭。
        const bot = new TelegramBot(token, {
            polling: false, filepath: false, request: { timeout: 30000 },
        });
        logger.info('MiniOC 正在等待指定私聊的訊息。');
        await runBot(bot, owner, dir, controller.signal);
    } catch (error) {
        logger.error(error.response?.statusCode === 409
            ? 'Telegram 409，請檢查其他輪詢服務與 webhook。'
            : 'Bot 已停止，請檢查 Telegram 憑證、網路與資料目錄。');
        process.exitCode = 1;
    } finally {
        releaseLock(lock);
    }
}

main();
