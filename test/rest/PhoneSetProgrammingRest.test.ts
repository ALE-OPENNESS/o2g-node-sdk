/*
* Copyright 2026 ALE International
*
* Permission is hereby granted, free of charge, to any person obtaining a copy of this 
* software and associated documentation files (the "Software"), to deal in the Software 
* without restriction, including without limitation the rights to use, copy, modify, merge, 
* publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons 
* to whom the Software is furnished to do so, subject to the following conditions:
* 
* The above copyright notice and this permission notice shall be included in all copies or 
* substantial portions of the Software.
* 
* THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING 
* BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND 
* NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, 
* DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, 
* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/

import PhoneSetProgrammingRest from "../../src/internal/rest/phone-set-prog-rest";
import { HttpContent } from "../../src/internal/util/http-content";
import { HttpResponse } from "../../src/internal/util/http-response";
import { IHttpClient } from "../../src/internal/util/IHttpClient";


describe('PhoneSetProgrammingRest', () => {
    const baseUri = 'https://example.com/users';
    let mockHttpClient: jest.Mocked<IHttpClient>;
    let service: PhoneSetProgrammingRest;

    beforeEach(() => {
        mockHttpClient = {
            get: jest.fn(),
            post: jest.fn(),
            put: jest.fn(),
            delete: jest.fn()
        } as unknown as jest.Mocked<IHttpClient>;

        service = new PhoneSetProgrammingRest(baseUri, mockHttpClient);
    });

    // ----------------------------
    // setAssociate
    // ----------------------------
    it('setAssociate should send the associate in the number field', async () => {

        mockHttpClient.put.mockResolvedValue(new HttpResponse(200, null, ''));

        const result = await service.setAssociate('john', '1234', '4321');

        expect(mockHttpClient.put).toHaveBeenCalledTimes(1);
        const [url, body] = mockHttpClient.put.mock.calls[0];
        expect(url).toBe(`${baseUri}/john/devices/1234/associate`);
        expect(JSON.parse((body as HttpContent).content)).toEqual({ number: '4321' });
        expect(result).toBe(true);
    });

    it('setAssociate should return false on an HTTP error', async () => {

        mockHttpClient.put.mockResolvedValue(new HttpResponse(400, null, ''));

        expect(await service.setAssociate('john', '1234', '4321')).toBe(false);
    });
});
