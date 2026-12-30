import sinon from 'sinon';
import useragent from 'express-useragent';
import httpMocks from 'node-mocks-http';
import type PageRenderer from './page-renderer.tsx';
import UserAgentController from './user-agent-controller.ts';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const safariOnMac = (version: string) =>
  `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version} Safari/605.1.15`;

const testCases = [
  { browser: 'Safari 9.0', source: safariOnMac('9.0'), isSupported: false },
  { browser: 'Safari 15.6.6', source: safariOnMac('15.6.6'), isSupported: false },
  { browser: 'Safari 16.3', source: safariOnMac('16.3'), isSupported: false },
  { browser: 'Safari 16.4', source: safariOnMac('16.4'), isSupported: true },
  { browser: 'Safari 16.10.1', source: safariOnMac('16.10.1'), isSupported: true },
  { browser: 'Safari 17.0', source: safariOnMac('17.0'), isSupported: true },
  { browser: 'Safari 26.0', source: safariOnMac('26.0'), isSupported: true },
  {
    browser: 'Chrome on iOS',
    source:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1',
    isSupported: true
  },
  { browser: 'Applebot', source: `${safariOnMac('13.1.1')} (Applebot/0.1)`, isSupported: true },
  {
    browser: 'Internet Explorer 11',
    source: 'Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko',
    isSupported: false
  },
  {
    browser: 'Microsoft Office',
    source: 'Mozilla/4.0 (compatible; MSIE 7.0; Windows NT 10.0; Trident/7.0; Microsoft Office Word 16)',
    isSupported: true
  }
];

describe('user-agent-controller', () => {
  let sut: UserAgentController;

  beforeEach(() => {
    sut = new UserAgentController({ sendPage: sinon.fake() } as unknown as PageRenderer);
  });

  describe('handleDetectBrowserSupport', () => {
    testCases.forEach(({ browser, source, isSupported }) => {
      it(`${isSupported ? 'lets' : 'does not let'} ${browser} pass`, () => {
        const next = vi.fn();
        const req = httpMocks.createRequest({ url: '/docs', useragent: useragent.parse(source) });
        const res = httpMocks.createResponse();

        sut.handleDetectBrowserSupport(req, res, next);

        expect(next).toHaveBeenCalledTimes(isSupported ? 1 : 0);
        expect(res.statusCode).toBe(isSupported ? 200 : 302);
        expect(res._getRedirectUrl()).toBe(isSupported ? '' : '/browser-not-supported');
      });
    });

    it('lets every browser open the page that explains it', () => {
      const next = vi.fn();
      const req = httpMocks.createRequest({
        url: '/browser-not-supported',
        useragent: useragent.parse(safariOnMac('12.0'))
      });

      sut.handleDetectBrowserSupport(req, httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});
