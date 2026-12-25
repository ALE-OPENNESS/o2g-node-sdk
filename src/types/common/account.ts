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

/**
 * Represents the account used to open the current O2G session.
 * <p>
 * Available via `O2G.account` once logged in.
 */
export class Account {
    #loginName: string;
    #o2gUserLoginName: string;
    #goingToExpire: boolean;

    /**
     * @internal
     */
    constructor(loginName: string, o2gUserLoginName?: string, goingToExpire?: boolean) {
        this.#loginName = loginName;
        this.#o2gUserLoginName = o2gUserLoginName || loginName;
        this.#goingToExpire = goingToExpire ?? false;
    }

    /**
     * The login name used for authentication, as passed to `O2G.login`.
     */
    get loginName(): string {
        return this.#loginName;
    }

    /**
     * The O2G user login corresponding to {@link loginName}. It has the form
     * `oxeXXXXX`, where `XXXXX` is the OXE subscriber directory number. Equal to
     * {@link loginName} if the server does not provide it.
     */
    get o2gUserLoginName(): string {
        return this.#o2gUserLoginName;
    }

    /**
     * Whether the password used to authenticate this account is about to expire.
     */
    get goingToExpire(): boolean {
        return this.#goingToExpire;
    }
}
