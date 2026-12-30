import type { Request, Response, Router } from 'express';
import PageRenderer from './page-renderer.tsx';
import permissions from '../domain/permissions.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';

class ContentManagementController {
  static dependencies = [PageRenderer];

  pageRenderer: PageRenderer;

  constructor(pageRenderer: PageRenderer) {
    this.pageRenderer = pageRenderer;
  }

  handleGetContentManagementPage(req: Request, res: Response) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.contentManagement);
  }

  registerPages(router: Router) {
    router.get('/content-management', needsPermission(permissions.MANAGE_PUBLIC_CONTENT), (req, res) =>
      this.handleGetContentManagementPage(req, res)
    );
  }
}

export default ContentManagementController;
