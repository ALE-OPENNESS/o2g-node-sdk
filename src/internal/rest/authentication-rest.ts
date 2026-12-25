/*
 * Copyright 2021 ALE International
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

import { O2GAuthenticateResult } from '../types/common/common-types';
import { IHttpClient } from '../util/IHttpClient';
import { RestService } from './rest-service';

/**
 * Thrown when the O2G server refuses the credentials.
 * @internal
 */
export class CredentialsRejectedError extends Error {
    constructor(httpStatus: number) {
        super(`Credentials rejected by the O2G server (HTTP ${httpStatus})`);
        this.name = 'CredentialsRejectedError';
    }
}

/** @internal */
export default class AuthenticationRest extends RestService {
    constructor(uri: string, httpClient: IHttpClient) {
        super(uri, httpClient);
    }

    async authenticate(login: string, password: string): Promise<O2GAuthenticateResult | null> {
        const basicAuth = Buffer.from(login + ':' + password).toString('base64');

        let additionalHeaders: Record<string, string> = {};
        additionalHeaders['Authorization'] = `Basic ${basicAuth}`;

        const httpResponse = await this._httpClient.get(this._uri, 'json', additionalHeaders);
        if (httpResponse.code === 401 || httpResponse.code === 403) {
            throw new CredentialsRejectedError(httpResponse.code);
        }

        return this.getResult<O2GAuthenticateResult>(httpResponse);
    }
}
