import type { Request, Response, Router } from 'express';
import PageRenderer from './page-renderer.tsx';
import permissions from '../domain/permissions.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import requestUtils from '../utils/request-utils.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';

class AdminController {
  static dependencies = [PageRenderer];

  pageRenderer: PageRenderer;

  constructor(pageRenderer: PageRenderer) {
    this.pageRenderer = pageRenderer;
  }

  handleGetAdminPage(req: Request, res: Response) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.admin, {});
  }

  handleGetRequestInfoRequest(req: Request, res: Response) {
    return res.send(requestUtils.requestToPlainObject(req));
  }

  registerPages(router: Router) {
    router.get('/admin', needsPermission(permissions.MANAGE_SETUP), (req, res) => this.handleGetAdminPage(req, res));
  }

  registerApi(router: Router) {
    router.get('/api/v1/admin/request-info', needsPermission(permissions.MANAGE_SETUP), (req, res) =>
      this.handleGetRequestInfoRequest(req, res)
    );
  }
}

export default AdminController;
