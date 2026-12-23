import PageRenderer from './page-renderer.jsx';
import permissions from '../domain/permissions.js';
import { PAGE_NAME } from '../domain/page-name.js';
import RoomService from '../services/room-service.js';
import needsPermission from '../domain/needs-permission-middleware.js';
import ClientDataMappingService from '../services/client-data-mapping-service.js';

class TestsController {
  static dependencies = [PageRenderer, RoomService, ClientDataMappingService];

  constructor(pageRenderer, roomService, clientDataMappingService) {
    this.pageRenderer = pageRenderer;
    this.roomService = roomService;
    this.clientDataMappingService = clientDataMappingService;
  }

  async handleGetTestsPage(req, res) {
    const { user } = req;

    const rooms = await this.roomService.getRoomsOwnedByUser(user?._id || 'hihi');
    const room = rooms[0] || null;

    let roomMediaContext;
    if (room) {
      const singleRoomMediaOverview = await this.roomService.getSingleRoomMediaOverview({ user, roomId: room._id });
      roomMediaContext =
        singleRoomMediaOverview.storagePlan || singleRoomMediaOverview.usedBytes
          ? {
              singleRoomMediaOverview,
              isDeletionEnabled: true
            }
          : null;
    } else {
      roomMediaContext = null;
    }

    const mappedRoom = room ? await this.clientDataMappingService.mapRoom({ room, viewingUser: user }) : null;
    const initialState = { room: mappedRoom, roomMediaContext };

    return this.pageRenderer.sendPage(req, res, PAGE_NAME.tests, initialState);
  }

  // Development only (D-072): the page is not served in production
  registerPages(router) {
    if (process.env.NODE_ENV === 'development') {
      router.get('/tests', needsPermission(permissions.MANAGE_SETUP), (req, res) => this.handleGetTestsPage(req, res));
    }
  }
}

export default TestsController;
