const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: sleep } = require('node:timers/promises');

const { generate } = require('./ai');
const { preview } = require('./preview');
const { createRateLimiter } = require('./ratelimit');
const logger = require('./logger');

const START_PAGE = path.resolve(__dirname, '../demo/index.html');
const PNG = { filename: 'preview.png', contentType: 'image/png' };

function readPositiveInt(value, fallback) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function notice(error) {
    if (error.name === 'TimeoutError' || error.message === 'timeout') {
        return '產生網頁或截圖逾時，請稍後重試。';
    }
    switch (error.message) {
        case 'model': return '請先安裝 OpenCode，並在 OpenCode 設定供應商與模型。';
        case 'html':
        case 'agent': return '模型未回傳可用的靜態網頁，請換個說法。';
        case 'blank': return '預覽畫面空白，已保留上一版。';
        case 'unchanged': return '畫面沒有變化，請描述想改的顏色、文字或樣式。';
        default: return '這次操作未完成，請用 /preview 查看目前版本。';
    }
}

function createHandler(bot, owner, dir) {
    const file = path.join(dir, 'index.html');
    const limit = readPositiveInt(process.env.MAX_MESSAGE_LENGTH, 4000);
    const limiter = createRateLimiter({
        windowMs: readPositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60000),
        maxRequests: readPositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10),
    });
    const say = text => bot.sendMessage(owner, text);
    let session;
    return async function handle(msg) {
        if (msg?.chat?.type !== 'private' || msg.chat.id !== owner ||
            msg.from?.id !== owner || msg.from.is_bot) return;
        const text = msg.text?.trim();
        if (text === '/stop') {
            await say('已停止 MiniOC。').catch(() => logger.warn('無法送出停止通知。'));
            return 'stop';
        }
        try {
            if (!text || text.length > limit) {
                await say(`請輸入 ${limit} 字以內的修改需求。`);
                return;
            }
            if (!limiter.check(owner).allowed) {
                await say('操作過於頻繁，請稍後再試。');
                return;
            }
            const current = fs.readFileSync(fs.existsSync(file) ? file : START_PAGE, 'utf8');
            if (text === '/preview' || text === '/start') {
                const [image] = await preview(current);
                await bot.sendPhoto(owner, image, { caption: '目前的示範頁' }, PNG);
                return;
            }
            if (text.startsWith('/')) {
                await say('直接輸入修改需求，或用 /preview 看圖、/stop 停止服務。');
                return;
            }
            await say('正在修改示範頁，完成後會傳回兩張圖。');
            const result = await generate(current, text, session);
            const images = await preview(current, result.html);
            const sent = await bot.sendMediaGroup(owner, images.map((media, i) => ({
                type: 'photo', media, fileOptions: PNG, caption: i ? '② 修改後' : '① 修改前',
            })));
            if (sent?.length !== 2) throw Error('album');
            // 收到兩張圖片的送出確認後才替換工作副本。
            fs.writeFileSync(file + '.tmp', result.html);
            fs.renameSync(file + '.tmp', file);
            session = result.session;
        } catch (error) {
            // 失敗的候選頁可能已在模型對話中，下一輪從最後保存的頁面重建。
            session = undefined;
            await say(notice(error)).catch(() => logger.warn('無法送出錯誤通知。'));
        }
    };
}

async function runBot(bot, owner, dir, signal) {
    if (!Number.isSafeInteger(owner) || owner <= 0) throw Error('owner');
    const handle = createHandler(bot, owner, dir);
    const started = Math.floor(Date.now() / 1000);
    let offset = 0;
    while (!signal.aborted) {
        let updates;
        try {
            updates = await bot.getUpdates({ offset, timeout: 10 });
        } catch (error) {
            const status = error.response?.statusCode;
            if (status && status < 500 && status !== 429) throw error;
            const seconds = error.response?.body?.parameters?.retry_after || 4;
            logger.warn('輪詢失敗，稍後重試。');
            await sleep(seconds * 1000, undefined, { signal }).catch(() => {});
            continue;
        }
        // 一次只處理一個更新。同秒重啟時也不重跑舊指令。
        for (const update of updates) {
            if (signal.aborted) return;
            if (update.update_id < offset) continue;
            offset = update.update_id + 1;
            if (update.message?.date > started && await handle(update.message) === 'stop') return;
        }
    }
}

module.exports = { runBot, readPositiveInt };
