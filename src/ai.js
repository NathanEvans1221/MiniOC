const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');

function executable() {
    if (process.env.OPENCODE_BIN) return process.env.OPENCODE_BIN;
    if (process.platform !== 'win32') return 'opencode';
    // npm 的 cmd 包裝器需要 Shell。直接找原生執行檔，避免把訊息當成命令。
    for (const dir of process.env.PATH.split(path.delimiter)) {
        if (!path.isAbsolute(dir)) continue;
        for (const file of ['opencode.exe', 'node_modules/@opencode/cli/bin/opencode.exe']) {
            const bin = path.join(dir, file);
            if (fs.existsSync(bin)) return bin;
        }
    }
    return 'opencode.exe';
}

function parseResult(stdout, session) {
    const events = stdout.trim().split(/\r?\n/).map(line => JSON.parse(line));
    const id = events.find(event => event.sessionID)?.sessionID;
    if (events.some(event => event.type === 'error')) throw Error('model');
    if (!id || (session && session !== id) ||
        events.some(event => /tool|permission/.test(event.type))) {
        throw Error('agent');
    }
    const html = events.filter(event => event.type === 'text')
        .map(event => event.part.text).join('').trim()
        .replace(/^```html\s*/i, '').replace(/\s*```$/, '').trim();
    if (!/^<!doctype html>\s*<html\b[\s\S]*<body\b[\s\S]*<\/body>\s*<\/html>$/i.test(html) ||
        html.length > 16000 || /<(script|iframe|object|embed|form|base)\b|http-equiv/i.test(html)) {
        throw Error('html');
    }
    return { html, session: id };
}

async function generate(current, request, session) {
    const prompt = [
        'Only output a full static HTML page, no tools, no commands, no Markdown.',
        'Start with <!doctype html><html>, include head, UTF-8, inline CSS and explicit body.',
        'Close body and html. No scripts, forms, links or external resources. Fit 1000x620.',
        'Apply only the visual changes requested. Preserve all other details.',
        'Current HTML:', current, 'Design request:', request,
    ].join('\n');
    const args = ['run', '--standalone', '--format', 'json'];
    if (session) args.push('--session', session);
    args.push(prompt);
    const env = { ...process.env };
    for (const key of Object.keys(env)) {
        if (/^(TELEGRAM_|MINIOC_|OPENCODE_CONFIG$|OPENCODE_CONFIG_CONTENT$)/i.test(key)) {
            delete env[key];
        }
    }
    const run = promisify(execFile)(executable(), args, {
        cwd: path.join(__dirname, '../demo'),
        timeout: 150000, maxBuffer: 2000000, windowsHide: true, env,
    });
    run.child.stdin.end();
    let stdout;
    try {
        ({ stdout } = await run);
    } catch (error) {
        // execFile 的錯誤會包含完整提示詞，不可轉傳或寫入日誌。
        throw Error(error.killed ? 'timeout' : 'model');
    }
    return parseResult(stdout, session);
}

module.exports = { generate, parseResult };
