import UtilUri from '../../src/internal/util/util-uri';

describe('UtilUri', () => {
    it.each([
        ['http://o2g/api', 'https://o2g/api'],
        ['HTTP://o2g/api', 'https://o2g/api'],
        ['http://o2g:80/api', 'https://o2g/api'],
        ['http://o2g:8080/api', 'https://o2g:8080/api'],
        ['https://o2g/api', 'https://o2g/api'],
        ['', ''],
    ])('ensureHttps(%s) returns %s', (uri, expected) => {
        expect(UtilUri.ensureHttps(uri)).toBe(expected);
    });

    it('appendPath joins the segments', () => {
        expect(UtilUri.appendPath('https://o2g/api/', 'users', 'oxe.1000..a')).toBe('https://o2g/api/users/oxe.1000..a');
        expect(UtilUri.appendPath('https://o2g/api', 'instances', 'Subscribers/31000')).toBe(
            'https://o2g/api/instances/Subscribers/31000'
        );
    });

    it.each(['.', '..', 'a/../b', 'a\\..', '%2e%2E', '.%2e/x', '.\t.', '.. '])('appendPath rejects %j', (segment) => {
        expect(() => UtilUri.appendPath('https://o2g/api', segment)).toThrow('InvalidArgument');
    });

    it('encodeHierarchicalPath keeps the separators', () => {
        expect(UtilUri.encodeHierarchicalPath('Subscribers/31000?a#b\\c')).toBe('Subscribers/31000%3Fa%23b%5Cc');
    });
});
