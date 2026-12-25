import fs from 'fs';
import os from 'os';
import path from 'path';
import { RestService } from '../../src/internal/rest/rest-service';
import { HttpResponse } from '../../src/internal/util/http-response';

const download = (disposition: string | null, text: string, filePath: string | null = null) => {
    const headers = new Headers(disposition ? { 'content-disposition': disposition } : {});
    const body = new Uint8Array(Buffer.from(text)).buffer as ArrayBuffer;
    return new RestService('https://o2g', {} as any).downloadFile(new HttpResponse(200, headers, body), filePath, '.wav');
};

describe('RestService.downloadFile', () => {
    const created: string[] = [];
    afterEach(() => created.splice(0).forEach((f) => fs.rmSync(path.dirname(f), { recursive: true })));

    it('keeps files with the same name apart', async () => {
        for (const text of ['one', 'two']) {
            created.push((await download('attachment; filename="message.wav"', text))!);
        }
        expect(created.map((f) => path.basename(f))).toEqual(['message.wav', 'message.wav']);
        expect(created.map((f) => fs.readFileSync(f, 'utf8'))).toEqual(['one', 'two']);
        if (process.platform !== 'win32') {
            expect(fs.statSync(created[0]).mode & 0o777).toBe(0o600);
        }
    });

    it.each(['attachment; filename=".."', 'attachment; filename="%zz"', null])(
        'generates a name when the header is %s',
        async (disposition) => {
            created.push((await download(disposition, 'x'))!);
            expect(created[0]).toMatch(/\.wav$/);
        }
    );

    it('replaces the file at the path chosen by the application', async () => {
        const target = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'o2g-test-')), 'a.wav');
        created.push(target);
        fs.writeFileSync(target, 'old');
        expect(await download(null, 'new', target)).toBe(target);
        expect(fs.readFileSync(target, 'utf8')).toBe('new');
    });
});
