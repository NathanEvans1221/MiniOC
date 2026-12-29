const { chromium } = require('playwright');
const { preview } = require('./src/preview');

jest.setTimeout(30000);
const page = '<body>Orbit</body>';

test('以固定尺寸產生兩張不同的 PNG', async () => {
    const images = await preview(page, '<body style="background:blue">Orbit</body>');
    expect(images).toHaveLength(2);
    expect(images[0].equals(images[1])).toBe(false);
    for (const image of images) {
        expect(image.toString('ascii', 1, 4)).toBe('PNG');
        expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1000, 620]);
    }
});

test('不執行內嵌腳本，忽略不影響畫面的修改', async () => {
    const script = '<script>document.body.innerText="changed"</script>';
    await expect(preview(page, page + script)).rejects.toThrow('unchanged');
});

test('拒絕不可見文字', async () => {
    await expect(preview('<body style="color:white">Hello</body>')).rejects.toThrow('blank');
});

test('載入逾時仍關閉瀏覽器，並攔截外部請求', async () => {
    const abort = jest.fn();
    const tab = {
        setDefaultTimeout: jest.fn(),
        route: async (_, handler) => handler({ abort }),
        setContent: async () => { throw Error('Timeout'); },
    };
    const close = jest.fn();
    const launch = jest.spyOn(chromium, 'launch').mockResolvedValue({
        newPage: async () => tab, close,
    });
    try {
        await expect(preview(page)).rejects.toThrow('Timeout');
        expect(abort).toHaveBeenCalled();
        expect(close).toHaveBeenCalled();
    } finally {
        launch.mockRestore();
    }
});
