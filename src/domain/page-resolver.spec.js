import { PAGE_NAME } from './page-name.js';
import PageResolver from './page-resolver.js';
import { describe, expect, it } from 'vitest';
import SiteLogo from '../components/site-logo.js';
import PageTemplate from '../components/page-template.js';
import HomepageTemplate from '../components/homepage-template.js';

const allPageNames = Object.values(PAGE_NAME);

describe('page-resolver', () => {

  describe('getPageComponentInfo', () => {

    allPageNames.forEach(pageName => {
      describe(`when called for page '${pageName}'`, () => {
        it('resolves the components', async () => {
          const sut = new PageResolver();

          const {
            PageComponent,
            HomePageTemplateComponent,
            SiteLogoComponent
          } = await sut.getPageComponentInfo(pageName);

          expect(PageComponent).toBeInstanceOf(Function);
          expect(HomePageTemplateComponent).toBeInstanceOf(Function);
          expect(SiteLogoComponent).toBeInstanceOf(Function);
        });
      });
    });

    describe('when called for the index page', () => {
      it('resolves the templates and the site logo of the application', async () => {
        const sut = new PageResolver();

        const {
          PageTemplateComponent,
          HomePageTemplateComponent,
          SiteLogoComponent
        } = await sut.getPageComponentInfo(PAGE_NAME.index);

        expect(PageTemplateComponent).toBe(PageTemplate);
        expect(HomePageTemplateComponent).toBe(HomepageTemplate);
        expect(SiteLogoComponent).toBe(SiteLogo);
      });
    });

  });

  describe('getCachedPageComponentInfo', () => {

    describe('when called without prefilling the cache upfront', () => {
      it('throws an error', () => {
        const sut = new PageResolver();
        expect(() => sut.getCachedPageComponentInfo(PAGE_NAME.index)).toThrow();
      });
    });

    allPageNames.forEach(pageName => {
      describe(`when called for page '${pageName}'`, () => {
        it('resolves the components', async () => {
          const sut = new PageResolver();
          await sut.ensureAllPagesAreCached();

          const {
            PageComponent,
            HomePageTemplateComponent,
            SiteLogoComponent
          } = sut.getCachedPageComponentInfo(pageName);

          expect(PageComponent).toBeInstanceOf(Function);
          expect(HomePageTemplateComponent).toBeInstanceOf(Function);
          expect(SiteLogoComponent).toBeInstanceOf(Function);
        });
      });
    });

    describe('when called for the index page', () => {
      it('resolves the templates and the site logo of the application', async () => {
        const sut = new PageResolver();
        await sut.ensureAllPagesAreCached();

        const {
          PageTemplateComponent,
          HomePageTemplateComponent,
          SiteLogoComponent
        } = sut.getCachedPageComponentInfo(PAGE_NAME.index);

        expect(PageTemplateComponent).toBe(PageTemplate);
        expect(HomePageTemplateComponent).toBe(HomepageTemplate);
        expect(SiteLogoComponent).toBe(SiteLogo);
      });
    });

  });

});
