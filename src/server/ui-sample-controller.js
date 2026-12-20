import PageRenderer from './page-renderer.jsx';
import { PAGE_NAME } from '../domain/page-name.js';

// The sample page of Phase 5, step 3 (src/components/pages/ui-sample.tsx): development only
class UiSampleController {
  static dependencies = [PageRenderer];

  constructor(pageRenderer) {
    this.pageRenderer = pageRenderer;
  }

  handleGetUiSamplePage(req, res) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.uiSample);
  }

  registerPages(router) {
    if (process.env.NODE_ENV === 'development') {
      router.get('/ui-sample', (req, res) => this.handleGetUiSamplePage(req, res));
    }
  }
}

export default UiSampleController;
