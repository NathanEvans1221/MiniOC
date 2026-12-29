const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

jest.mock('./src/ai', () => ({ generate: jest.fn() }));
jest.mock('./src/preview', () => ({ preview: jest.fn() }));

const { generate } = require('./src/ai');
const { preview } = require('./src/preview');
const { runBot, readPositiveInt } = require('./src/bot');

let dir, bot;
const owner = 123;
const future = () => Math.ceil(Date.now() / 1000) + 5;

function update(id, text, user = owner, type = 'private') {
    return {
        update_id: id,
        message: { chat: { id: user, type }, from: { id: user }, date: future(), text },
    };
}

beforeEach(() => {
    jest.resetAllMocks();
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'minioc-'));
    bot = {
        getUpdates: jest.fn().mockRejectedValue({ response: { statusCode: 409 } }),
        sendMessage: jest.fn().mockResolvedValue({}),
        sendPhoto: jest.fn(),
        sendMediaGroup: jest.fn().mockResolvedValue([{}, {}]),
    };
    preview.mockResolvedValue([Buffer.from('old'), Buffer.from('new')]);
    generate.mockResolvedValue({ html: 'updated', session: 'ses_1' });
});

afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

function run(updates) {
    bot.getUpdates.mockResolvedValueOnce([...updates, update(99, '/stop'), update(100, 'late')]);
    return runBot(bot, owner, dir, new AbortController().signal);
}

test('只處理指定私聊的新訊息，不重複執行或在停止後繼續', async () => {
    const old = update(1, 'old');
    old.message.date = 10;
    await run([old, update(2, 'other', 777), update(3, 'group', owner, 'group'),
        update(4, 'ok'), update(4, 'duplicate')]);
    expect(generate).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledWith(expect.any(String), 'ok', undefined);
    expect(bot.getUpdates).toHaveBeenCalledTimes(1);
    expect(bot.sendMessage).toHaveBeenLastCalledWith(owner, '已停止 MiniOC。');
});

test('傳送失敗時回復最後成功版本，下一次仍能修改', async () => {
    const file = path.join(dir, 'index.html');
    fs.writeFileSync(file, 'original');
    bot.sendMediaGroup.mockImplementationOnce(async () => {
        expect(fs.readFileSync(file, 'utf8')).toBe('original');
        throw Error('sensitive');
    });
    await run([update(1, 'one'), update(2, 'two')]);
    expect(generate).toHaveBeenNthCalledWith(2, 'original', 'two', undefined);
    expect(fs.readFileSync(file, 'utf8')).toBe('updated');
    expect(JSON.stringify(bot.sendMessage.mock.calls)).not.toContain('sensitive');
});

test.each(['timeout', 'html', 'agent', 'model'])('模型錯誤 %s 不覆寫頁面', async code => {
    generate.mockRejectedValueOnce(Error(code));
    await run([update(1, 'edit')]);
    expect(bot.sendMediaGroup).not.toHaveBeenCalled();
    expect(fs.readdirSync(dir)).toEqual([]);
    expect(bot.sendMessage).toHaveBeenCalledTimes(3);
});

test('409 立即停止，不刪除 webhook 或搶佔其他輪詢', async () => {
    await expect(runBot(bot, owner, dir, new AbortController().signal))
        .rejects.toMatchObject({ response: { statusCode: 409 } });
    expect(bot.getUpdates).toHaveBeenCalledTimes(1);
});

test('拒絕無效的私聊 ID', async () => {
    await expect(runBot(bot, 0, dir, new AbortController().signal)).rejects.toThrow('owner');
    expect(bot.getUpdates).not.toHaveBeenCalled();
});

test('保留正整數設定，非法值回退預設值', () => {
    expect(readPositiveInt('25', 10)).toBe(25);
    for (const value of [undefined, '', 'abc', '0', '-5', '1.5']) {
        expect(readPositiveInt(value, 10)).toBe(10);
    }
});
