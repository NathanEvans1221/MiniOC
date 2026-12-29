const { chromium } = require('playwright');

async function capture(browser, html) {
    const page = await browser.newPage({
        viewport: { width: 1000, height: 620 },
        javaScriptEnabled: false,
        serviceWorkers: 'block',
    });
    page.setDefaultTimeout(10000);
    await page.route('**/*', route => route.abort());
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.locator('body').innerText()).trim()) throw Error('blank');
    const image = await page.screenshot({ animations: 'disabled', timeout: 10000 });
    // 畫面可能有文字，卻因為同色或超出視窗而呈現單色。
    const visible = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(bytes),
            c => c.charCodeAt(0))]));
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
        const pixels = new Uint32Array(imageData.data.buffer);
        return pixels.some(p => p !== pixels[0]);
    }, image.toString('base64'));
    if (!visible) throw Error('blank');
    return image;
}

async function preview(current, candidate) {
    const browser = await chromium.launch({ timeout: 15000 });
    try {
        const before = await capture(browser, current);
        if (candidate === undefined) return [before];
        const after = await capture(browser, candidate);
        if (after.equals(before)) throw Error('unchanged');
        return [before, after];
    } finally {
        await browser.close();
    }
}

module.exports = { preview };
