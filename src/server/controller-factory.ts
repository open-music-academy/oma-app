import type { Router } from 'express';
import { Container } from '../common/di.ts';
import AmbController from './amb-controller.ts';
import RoomController from './room-controller.ts';
import I18nController from './i18n-controller.ts';
import UserController from './user-controller.ts';
import IndexController from './index-controller.ts';
import ErrorController from './error-controller.ts';
import AdminController from './admin-controller.ts';
import BatchController from './batch-controller.ts';
import SearchController from './search-controller.ts';
import StaticController from './static-controller.ts';
import SettingsController from './settings-controller.ts';
import DocumentController from './document-controller.ts';
import RevisionController from './revision-controller.ts';
import PdfJsApiController from './pdfjs-api-controller.ts';
import DashboardController from './dashboard-controller.ts';
import UserAgentController from './user-agent-controller.ts';
import TestsController from './tests-controller.ts';
import ComparisonController from './comparison-controller.ts';
import StatisticsController from './statistics-controller.ts';
import MediaTrashController from './media-trash-controller.ts';
import StoragePlanController from './storage-plan-controller.ts';
import NotificationController from './notification-controller.ts';
import MediaLibraryController from './media-library-controller.ts';
import DocumentInputController from './document-input-controller.ts';
import DocumentRatingController from './document-rating-controller.ts';
import DocumentCommentController from './document-comment-controller.ts';
import DocumentCategoryController from './document-category-controller.ts';
import ContentManagementController from './content-management-controller.ts';
import RecentContributionsController from './recent-contributions-controller.ts';

const setupControllers = [StaticController, I18nController, UserAgentController, SettingsController];

const pageAndApiControllers = [
  IndexController,
  SearchController,
  UserController,
  DocumentController,
  MediaLibraryController,
  StoragePlanController,
  BatchController,
  RoomController,
  DashboardController,
  RevisionController,
  ComparisonController,
  PdfJsApiController,
  AdminController,
  AmbController,
  DocumentInputController,
  DocumentRatingController,
  DocumentCommentController,
  DocumentCategoryController,
  ContentManagementController,
  StatisticsController,
  MediaTrashController,
  NotificationController,
  RecentContributionsController,
  TestsController
];

const finalMiddlewareControllers = [ErrorController];

const controllerTypes = [...setupControllers, ...pageAndApiControllers, ...finalMiddlewareControllers];

// A controller adds its handlers to the router in one or more of these methods, which the server calls in this order
export interface Controller {
  registerMiddleware?(router: Router): void;
  registerAfterMiddleware?(router: Router): void;
  registerBeforeApi?(router: Router): void;
  registerApi?(router: Router): void;
  registerAfterApi?(router: Router): void;
  registerBeforePages?(router: Router): void;
  registerPages?(router: Router): void;
  registerAfterPages?(router: Router): void;
  registerBeforeErrorHandler?(router: Router): void;
  registerErrorHandler?(router: Router): void;
}

class ControllerFactory {
  static dependencies = [Container];

  container: Container;

  constructor(container: Container) {
    this.container = container;
  }

  getAllControllers() {
    return controllerTypes.map(ControllerType => this.container.get<Controller>(ControllerType));
  }
}

export default ControllerFactory;
