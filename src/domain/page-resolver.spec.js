import { PAGE_NAME } from './page-name.js';
import PageResolver from './page-resolver.js';
import { describe, expect, it } from 'vitest';
import Index from '../components/pages/index.jsx';

const allPageNames = Object.values(PAGE_NAME);

describe('page-resolver', () => {

  describe('getPageComponent', () => {

    allPageNames.forEach(pageName => {
      describe(`when called for page '${pageName}'`, () => {
        it('resolves the page component', async () => {
          const sut = new PageResolver();
          const PageComponent = await sut.getPageComponent(pageName);
          expect(PageComponent).toBeInstanceOf(Function);
        });
      });
    });

    describe('when called for the index page', () => {
      it('resolves the index page component', async () => {
        const sut = new PageResolver();
        const PageComponent = await sut.getPageComponent(PAGE_NAME.index);
        expect(PageComponent).toBe(Index);
      });
    });

    describe('when called with an unknown page name', () => {
      it('throws an error', async () => {
        const sut = new PageResolver();
        await expect(() => sut.getPageComponent('unknown')).rejects.toThrow();
      });
    });

  });

  describe('getCachedPageComponent', () => {

    describe('when called without prefilling the cache upfront', () => {
      it('throws an error', () => {
        const sut = new PageResolver();
        expect(() => sut.getCachedPageComponent(PAGE_NAME.index)).toThrow();
      });
    });

    allPageNames.forEach(pageName => {
      describe(`when called for page '${pageName}'`, () => {
        it('resolves the page component', async () => {
          const sut = new PageResolver();
          await sut.ensureAllPagesAreCached();
          const PageComponent = sut.getCachedPageComponent(pageName);
          expect(PageComponent).toBeInstanceOf(Function);
        });
      });
    });

    describe('when called for the index page', () => {
      it('resolves the index page component', async () => {
        const sut = new PageResolver();
        await sut.ensureAllPagesAreCached();
        const PageComponent = sut.getCachedPageComponent(PAGE_NAME.index);
        expect(PageComponent).toBe(Index);
      });
    });

    describe('when called with an unknown page name', () => {
      it('throws an error', async () => {
        const sut = new PageResolver();
        await sut.ensureAllPagesAreCached();
        expect(() => sut.getCachedPageComponent('unknown')).toThrow();
      });
    });

  });

});
