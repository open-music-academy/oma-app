import type { Request, Response, Router } from 'express';
import PageRenderer from './page-renderer.tsx';
import { PAGE_NAME } from '../domain/page-name.ts';
import SettingService from '../services/setting-service.ts';
import DocumentService from '../services/document-service.ts';
import MediaLibraryService from '../services/media-library-service.ts';

class IndexController {
  static dependencies = [SettingService, DocumentService, MediaLibraryService, PageRenderer];

  settingService: SettingService;
  documentService: DocumentService;
  mediaLibraryService: MediaLibraryService;
  pageRenderer: PageRenderer;

  constructor(
    settingService: SettingService,
    documentService: DocumentService,
    mediaLibraryService: MediaLibraryService,
    pageRenderer: PageRenderer
  ) {
    this.settingService = settingService;
    this.documentService = documentService;
    this.mediaLibraryService = mediaLibraryService;
    this.pageRenderer = pageRenderer;
  }

  async handleGetIndexPage(req: Request, res: Response) {
    const settings = await this.settingService.getAllSettings();
    const [tags, documentsCount, mediaItemsCount] = await Promise.all([
      (settings.homepageTags as string[] | undefined)?.length
        ? settings.homepageTags
        : this.documentService.getTopDocumentTags({ maxCount: 5 }),
      this.documentService.getSearchableDocumentsCount(),
      this.mediaLibraryService.getMediaLibraryItemsCount()
    ]);

    return this.pageRenderer.sendPage(req, res, PAGE_NAME.index, { tags, documentsCount, mediaItemsCount });
  }

  registerPages(router: Router) {
    router.get('/', (req, res) => this.handleGetIndexPage(req, res));
  }
}

export default IndexController;
