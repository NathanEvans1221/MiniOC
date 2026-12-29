const { parseResult } = require('./src/ai');

const html = '<!doctype html><html><body>Hello</body></html>';
const reply = (text, type = 'text') => JSON.stringify({
    sessionID: 'ses_demo', type, part: { text },
});

test('只接受本輪的完整頁面與正確 Session', () => {
    expect(parseResult(reply(html))).toEqual({ html, session: 'ses_demo' });
    expect(() => parseResult(reply(html), 'other')).toThrow('agent');
    expect(() => parseResult(reply(html, 'tool_use'))).toThrow('agent');
    expect(() => parseResult(reply(html, 'error'))).toThrow('model');
});

test.each(['', 'OK', html.replace('Hello', '<script>alert(1)</script>')])(
    '拒絕不完整或含腳本的候選頁面 %s', invalid => {
        expect(() => parseResult(reply(invalid))).toThrow('html');
    },
);
