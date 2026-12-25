import 'reflect-metadata';
import { Host, LogLevel, O2G, O2GServers, Subscription, SupervisedAccount } from '../../src/o2g-node-sdk';

const BASE = 'http://o2g/api/rest/1.0';

// Minimal O2G server, plugged in place of the global fetch
class FakeServer {
    authStatus = 200;
    authCount = 0;
    authResult = {};
    admin?: boolean;
    sessionLogin?: string;
    chunk: () => Response = () => new Response(null, { status: 500 });
    readonly requests: string[] = [];

    fetch = async (input: any, init?: any): Promise<Response> => {
        const url = new URL(String(input));
        this.requests.push(`${init?.method ?? 'GET'} ${url.href}`);
        const json = (body: any, status = 200) => new Response(JSON.stringify(body), { status });

        switch (url.pathname) {
            case '/api/rest':
                return json({ serverInfo: {}, versions: [{ id: '1.0', status: 'CURRENT', internalUrl: 'https://o2g/auth' }] });
            case '/auth':
                this.authCount++;
                return this.authStatus === 200
                    ? json({ internalUrl: `${BASE}/sessions`, ...this.authResult })
                    : new Response('<html>Unauthorized</html>', { status: this.authStatus });
            case '/api/rest/1.0/sessions':
                return json({
                    timeToLive: 600,
                    admin: this.admin,
                    login: this.sessionLogin,
                    privateBaseUrl: BASE,
                    services: [
                        { serviceName: 'Users', relativeUrl: '/users' },
                        { serviceName: 'Telephony', relativeUrl: '/telephony' },
                        { serviceName: 'PhoneSetProgramming', relativeUrl: '/users' },
                        { serviceName: 'Subscriptions', relativeUrl: '/subscriptions' },
                    ],
                });
            case '/api/rest/1.0/subscriptions':
                return json({ status: 'ACCEPTED', subscriptionId: '1', privatePollingUrl: 'http://o2g/poll?id=1' });
            case '/poll':
                return this.chunk();
            default:
                return json({});
        }
    };
}

const flush = () => jest.advanceTimersByTimeAsync(10);

describe('Session lifecycle', () => {
    let server: FakeServer;
    const realFetch = global.fetch;
    const lost: string[] = [];

    // O2G is a static facade that can be initialized once per process
    let api: typeof O2G;
    beforeEach(() => {
        jest.useFakeTimers();
        jest.spyOn(console, 'info').mockImplementation(() => {});
        server = new FakeServer();
        global.fetch = server.fetch as typeof fetch;
        lost.length = 0;
        jest.isolateModules(() => {
            api = require('../../src/o2g-node-sdk').O2G;
        });
        api.initialize('test', O2GServers.Builder.primaryHost(new Host('o2g')).build());
        api.on(O2G.O2G_SESSION_LOST, ({ reason }: any) => lost.push(reason));
    });

    afterEach(async () => {
        await api.shutdown().catch(() => {});
        global.fetch = realFetch;
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    const subscribe = () => void api.subscribe(Subscription.Builder.addTelephonyEvents([]).build());

    it.each([401, 403])('login() returns false when the server answers %d', async (status) => {
        server.authStatus = status;
        await expect(api.login('user', 'pwd')).resolves.toBe(false);
        await jest.advanceTimersByTimeAsync(60_000);
        expect(server.authCount).toBe(1);

        server.authStatus = 200;
        await expect(api.login('user', 'pwd')).resolves.toBe(true);
    });

    it('login() still retries when the server is not ready', async () => {
        server.authStatus = 503;
        const login = api.login('user', 'pwd');
        await jest.advanceTimersByTimeAsync(5_100);
        expect(server.authCount).toBe(2);
        server.authStatus = 200;
        await jest.advanceTimersByTimeAsync(5_100);
        await expect(login).resolves.toBe(true);
    });

    it('only uses https URLs', async () => {
        await api.login('user', 'pwd');
        await api.users.changePassword('user', 'a', 'b');
        subscribe();
        await flush();
        expect(server.requests).toContain('PUT https://o2g/api/rest/1.0/users/user/password');
        expect(server.requests).toContain('POST https://o2g/poll?id=1');
        expect(server.requests.filter((r) => !r.includes(' https://'))).toEqual([]);
    });

    it('recovers a lost session', async () => {
        await api.login('user', 'pwd');
        subscribe();
        await flush();
        expect(lost).toEqual(['chunk-http-error']);
        await jest.advanceTimersByTimeAsync(2_100);
        expect(server.authCount).toBe(2);
    });

    it('stops the recovery when the credentials are no longer valid', async () => {
        await api.login('user', 'pwd');
        server.authStatus = 401;
        subscribe();
        await jest.advanceTimersByTimeAsync(120_000);
        expect(server.authCount).toBe(2);
        expect(lost).toEqual(['chunk-http-error', 'credentials-rejected']);
    });

    it('stops the recovery on shutdown()', async () => {
        await api.login('user', 'pwd');
        subscribe();
        await flush();
        await api.shutdown();
        await jest.advanceTimersByTimeAsync(120_000);
        expect(server.authCount).toBe(1);
        expect(jest.getTimerCount()).toBe(0);
    });

    it('does not reopen a short-lived stream immediately', async () => {
        server.chunk = () => new Response('', { status: 200 });
        await api.login('user', 'pwd');
        subscribe();
        await jest.advanceTimersByTimeAsync(3_500);
        expect(server.requests.filter((r) => r.includes('/poll')).length).toBeLessThanOrEqual(4);
    });

    it('drops the stream when an event is too large', async () => {
        const part = new Uint8Array(1024 * 1024).fill(97);
        let sent = 0;
        server.chunk = () =>
            new Response(new ReadableStream({ pull: (c) => { sent++; c.enqueue(part); } }), { status: 200 });
        await api.login('user', 'pwd');
        subscribe();
        for (let i = 0; i < 50 && lost.length === 0; i++) await flush();
        expect(lost).toEqual(['chunk-error-abort']);
        expect(sent).toBeLessThan(25);
    });

    it('exposes the account and the administrator status', async () => {
        expect(() => api.account).toThrow('Not logged in');
        expect(() => api.isAdmin).toThrow('Not logged in');

        server.authResult = { loginName: 'oxe1000', expired: true };
        server.admin = true;
        await api.login('user', 'pwd');
        expect(api.isAdmin).toBe(true);
        expect(api.account.loginName).toBe('user');
        expect(api.account.o2gUserLoginName).toBe('oxe1000');
        expect(api.account.goingToExpire).toBe(true);
    });

    it('uses default account values when the server does not provide them', async () => {
        await api.login('user', 'pwd');
        expect(api.isAdmin).toBe(false);
        expect(api.account.o2gUserLoginName).toBe('user');
        expect(api.account.goingToExpire).toBe(false);
    });

    describe('phoneSetProgramming with a null loginName', () => {
        const PREFIX = 'https://o2g/api/rest/1.0/users';

        it('uses the login of the session', async () => {
            server.authResult = { loginName: 'oxe1000' };
            server.sessionLogin = 'oxe1001';
            await api.login('user', 'pwd');
            await api.phoneSetProgramming.setAssociate(null, '1234', '4321');
            expect(server.requests).toContain(`PUT ${PREFIX}/oxe1001/devices/1234/associate`);
        });

        it('falls back to the login given by the authentication', async () => {
            server.authResult = { loginName: 'oxe1000' };
            await api.login('user', 'pwd');
            await api.phoneSetProgramming.getDevices(null);
            expect(server.requests).toContain(`GET ${PREFIX}/oxe1000/devices`);
        });

        it('keeps an explicit loginName', async () => {
            server.sessionLogin = 'oxe1000';
            await api.login('user', 'pwd');
            await api.phoneSetProgramming.lockDevice('oxe2000', '1234');
            expect(server.requests).toContain(`PUT ${PREFIX}/oxe2000/devices/1234/lock?activate=true`);
        });

        it('is rejected in an administrator session', async () => {
            server.admin = true;
            server.sessionLogin = 'admin';
            await api.login('admin', 'pwd');
            await expect(api.phoneSetProgramming.getDevices(null)).rejects.toThrow('loginName');
        });

        it('uses the supervised user, never the supervisor', async () => {
            server.admin = true;
            server.sessionLogin = 'admin';
            await api.login('admin', 'pwd', SupervisedAccount.withLoginName('oxe3000'));
            await api.phoneSetProgramming.getDevices(null);
            expect(server.requests).toContain(`GET ${PREFIX}/oxe3000/devices`);
        });

        it.each([['oxe3000', true], ['admin', false]])(
            'handles a user supervised by phone number when the session login is %s', async (login, accepted) => {
            server.sessionLogin = login;
            await api.login('admin', 'pwd', SupervisedAccount.withPhoneNumber('3000'));
            const devices = api.phoneSetProgramming.getDevices(null);
            if (accepted) {
                await devices;
                expect(server.requests).toContain(`GET ${PREFIX}/oxe3000/devices`);
            } else {
                await expect(devices).rejects.toThrow('loginName');
            }
        });
    });

    it('masks the codes of private and business calls in the logs', async () => {
        await api.login('user', 'pwd');
        const log = jest.spyOn(console, 'log').mockImplementation(() => {});
        api.setLogLevel(LogLevel.DEBUG);
        await api.telephony.makePrivateCall('1000', '2000', '4321', '9876');
        await api.telephony.makeBusinessCall('1000', '2000', '5555');
        api.setLogLevel(LogLevel.NONE);
        const output = log.mock.calls.flat().join('\n');
        expect(output).toContain('makePrivateCall request');
        expect(output).not.toMatch(/4321|9876|5555/);
    });
});
