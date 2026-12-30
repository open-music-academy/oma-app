import type { RoomUserRole } from '../domain/constants.ts';
import HttpClient from './http-client.ts';
import urlUtils from '../utils/url-utils.ts';

class RoomApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getRoom({ roomId }: { roomId: string }) {
    return this.httpClient
      .get(`/api/v1/rooms/${encodeURIComponent(roomId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getRooms({ userRole }: { userRole: RoomUserRole }) {
    return this.httpClient
      .get(`/api/v1/rooms?${urlUtils.composeQueryString({ userRole })}`, { responseType: 'json' })
      .then(res => res.data);
  }

  addRoom({
    name,
    slug,
    isCollaborative,
    shortDescription
  }: {
    name: string;
    slug: string;
    isCollaborative: boolean;
    shortDescription: string;
  }) {
    return this.httpClient
      .post('/api/v1/rooms', { name, slug, isCollaborative, shortDescription }, { responseType: 'json' })
      .then(res => res.data);
  }

  updateRoomMetadata({
    roomId,
    name,
    slug,
    isCollaborative,
    shortDescription
  }: {
    roomId: string;
    name: string;
    slug: string;
    isCollaborative: boolean;
    shortDescription: string;
  }) {
    return this.httpClient
      .patch(
        `/api/v1/rooms/${encodeURIComponent(roomId)}/metadata`,
        { name, slug, isCollaborative, shortDescription },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  updateRoomContent({ roomId, overview }: { roomId: string; overview: string }) {
    return this.httpClient
      .patch(`/api/v1/rooms/${encodeURIComponent(roomId)}/content`, { overview }, { responseType: 'json' })
      .then(res => res.data);
  }

  updateRoomDocumentsOrder({ roomId, documentIds }: { roomId: string; documentIds: string[] }) {
    return this.httpClient
      .patch(`/api/v1/rooms/${encodeURIComponent(roomId)}/documents`, { documentIds }, { responseType: 'json' })
      .then(res => res.data);
  }

  deleteRoomMember({ roomId, memberUserId }: { roomId: string; memberUserId: string }) {
    return this.httpClient
      .delete(`/api/v1/rooms/${encodeURIComponent(roomId)}/members/${encodeURIComponent(memberUserId)}`, {
        responseType: 'json'
      })
      .then(res => res.data);
  }

  addRoomMessage({ roomId, text, emailNotification }: { roomId: string; text: string; emailNotification: boolean }) {
    return this.httpClient
      .post(
        `/api/v1/rooms/${encodeURIComponent(roomId)}/messages`,
        { text, emailNotification },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  deleteRoomMessage({ roomId, messageKey }: { roomId: string; messageKey: string }) {
    return this.httpClient
      .delete(`/api/v1/rooms/${encodeURIComponent(roomId)}/messages/${encodeURIComponent(messageKey)}`, {
        responseType: 'json'
      })
      .then(res => res.data);
  }

  deleteRoom({ roomId }: { roomId: string }) {
    return this.httpClient
      .delete(`/api/v1/rooms/${encodeURIComponent(roomId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  deleteAllRoomsOwnedByUser({ userId }: { userId: string }) {
    return this.httpClient
      .delete(`/api/v1/rooms?userId=${encodeURIComponent(userId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getAllRoomMediaOverview() {
    return this.httpClient.get('/api/v1/room-media-overview', { responseType: 'json' }).then(res => res.data);
  }

  getSingleRoomMediaOverview({ roomId }: { roomId: string }) {
    return this.httpClient
      .get(`/api/v1/room-media-overview/${encodeURIComponent(roomId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  postRoomMedia({ roomId, file }: { roomId: string; file: File }) {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.httpClient
      .post(`/api/v1/room-media/${encodeURIComponent(roomId)}`, formData, {
        responseType: 'json'
      })
      .then(res => res.data);
  }

  deleteRoomMedia({ roomId, roomMediaItemId }: { roomId: string; roomMediaItemId: string }) {
    return this.httpClient
      .delete(`/api/v1/room-media/${encodeURIComponent(roomId)}/${encodeURIComponent(roomMediaItemId)}`, {
        responseType: 'json'
      })
      .then(res => res.data);
  }

  getRoomInvitations() {
    return this.httpClient.get('/api/v1/room-invitations', { responseType: 'json' }).then(res => res.data);
  }

  addRoomInvitations({ emails, roomId }: { emails: string[]; roomId: string }) {
    return this.httpClient
      .post('/api/v1/room-invitations', { emails, roomId }, { responseType: 'json' })
      .then(res => res.data);
  }

  confirmInvitation({ token }: { token: string }) {
    return this.httpClient
      .post('/api/v1/room-invitations/confirm', { token }, { responseType: 'json' })
      .then(res => res.data);
  }

  deleteRoomInvitation({ invitationId }: { invitationId: string }) {
    return this.httpClient
      .delete(`/api/v1/room-invitations/${encodeURIComponent(invitationId)}`, { responseType: 'json' })
      .then(res => res.data);
  }
}

export default RoomApiClient;
