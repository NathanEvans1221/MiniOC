const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

jest.mock('./src/ai', () => ({ generate: jest.fn() }));
const { generate } = require('./src/ai');
const { runBot } = require('./src/bot');

let dir;
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-')); });
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

test('模擬私聊兩輪修改，使用實際 Chromium，預覽與最後傳送的畫面相同', async () => {
    const first = '<body style="background:purple"><button>Open</button></body>';
    const second = first.replace('Open', 'Close');
    generate.mockResolvedValueOnce({ session: 'ses_demo', html: first })
        .mockResolvedValueOnce({ session: 'ses_demo', html: second });
    const owner = 123;
    const updates = ['換色', '修改按鈕', '/preview', '/stop'].map((text, i) => ({
        update_id: 50 + i,
        message: {
            text, date: Math.ceil(Date.now() / 1000) + 10,
            chat: { type: 'private', id: owner }, from: { id: owner },
        },
    }));
    const bot = {
        sendMessage: jest.fn().mockResolvedValue({}),
        sendMediaGroup: jest.fn().mockResolvedValue([{}, {}]),
        sendPhoto: jest.fn(),
        getUpdates: jest.fn().mockResolvedValueOnce(updates.slice(0, 1))
            .mockResolvedValueOnce(updates.slice(1)),
    };
    await runBot(bot, owner, dir, new AbortController().signal);
    expect(bot.getUpdates).toHaveBeenLastCalledWith({ offset: 51, timeout: 10 });
    expect(generate).toHaveBeenNthCalledWith(2, first, '修改按鈕', 'ses_demo');
    expect(generate).toHaveBeenCalledTimes(2);
    expect(bot.sendMediaGroup).toHaveBeenCalledTimes(2);
    const [[chat, one], [, two]] = bot.sendMediaGroup.mock.calls;
    expect(chat).toBe(owner);
    expect(one.map(item => item.caption)).toEqual(['① 修改前', '② 修改後']);
    expect(one[1].media.equals(two[0].media)).toBe(true);
    expect(two[1].media.equals(two[0].media)).toBe(false);
    expect(bot.sendPhoto.mock.calls[0][1].equals(two[1].media)).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')).toBe(second);
}, 45000);
