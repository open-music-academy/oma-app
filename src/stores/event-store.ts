import type { Collection } from 'mongodb';
import type { EventType } from '../domain/constants.ts';
import type { DbEvent, EventParamsByType } from '../domain/schemas/event-schemas.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbRoom } from '../domain/schemas/room-schemas.ts';
import type { DbDocument, DbDocumentRevision } from '../domain/schemas/document-schemas.ts';
import type { DbDocumentComment } from '../domain/schemas/document-comment-schemas.ts';
import type { DbDocumentInput } from '../domain/schemas/document-input-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import uniqueId from '../utils/unique-id.js';
import { validate } from '../domain/validation.ts';
import { EVENT_TYPE } from '../domain/constants.ts';
import { eventDbSchema } from '../domain/schemas/event-schemas.ts';

class EventStore {
  static dependencies = [Database];

  collection: Collection<DbEvent>;

  constructor(db: Database) {
    this.collection = db.events;
  }

  getEventById(eventId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: eventId }, { session });
  }

  async getOldestUnprocessedEventId({ session }: StoreOptions = {}) {
    const latestUnprocessedEvents = await this.collection
      .find({ processedOn: null }, { projection: { _id: 1 }, session })
      .sort({ createdOn: -1 })
      .limit(1)
      .toArray();

    return latestUnprocessedEvents[0]?._id || null;
  }

  recordDocumentRevisionCreatedEvent(
    {
      documentRevision,
      user
    }: { documentRevision: Pick<DbDocumentRevision, '_id' | 'documentId' | 'roomId'>; user: Pick<DbUser, '_id'> },
    { session }: StoreOptions = {}
  ) {
    return this._recordEvent(
      EVENT_TYPE.documentRevisionCreated,
      {
        userId: user._id,
        documentId: documentRevision.documentId,
        documentRevisionId: documentRevision._id,
        roomId: documentRevision.roomId
      },
      { session }
    );
  }

  recordDocumentCommentCreatedEvent(
    {
      documentComment,
      document,
      user
    }: {
      documentComment: Pick<DbDocumentComment, '_id' | 'documentId'>;
      document: Pick<DbDocument, 'roomId'>;
      user: Pick<DbUser, '_id'>;
    },
    { session }: StoreOptions = {}
  ) {
    return this._recordEvent(
      EVENT_TYPE.documentCommentCreated,
      {
        userId: user._id,
        documentId: documentComment.documentId,
        documentCommentId: documentComment._id,
        roomId: document.roomId
      },
      { session }
    );
  }

  recordRoomMessageCreatedEvent(
    { userId, roomId, roomMessageKey }: { userId: string; roomId: string; roomMessageKey: string },
    { session }: StoreOptions = {}
  ) {
    return this._recordEvent(EVENT_TYPE.roomMessageCreated, { userId, roomId, roomMessageKey }, { session });
  }

  recordDocumentInputCreatedEvent(
    {
      documentInput,
      room,
      user
    }: {
      documentInput: Pick<DbDocumentInput, '_id' | 'documentId'>;
      room: Pick<DbRoom, '_id'>;
      user: Pick<DbUser, '_id'>;
    },
    { session }: StoreOptions = {}
  ) {
    return this._recordEvent(
      EVENT_TYPE.documentInputCreated,
      { userId: user._id, documentInputId: documentInput._id, documentId: documentInput.documentId, roomId: room._id },
      { session }
    );
  }

  recordDocumentInputCommentCreatedEvent(
    {
      commentKey,
      documentInput,
      room,
      user
    }: {
      commentKey: string;
      documentInput: Pick<DbDocumentInput, '_id' | 'documentId'>;
      room: Pick<DbRoom, '_id'>;
      user: Pick<DbUser, '_id'>;
    },
    { session }: StoreOptions = {}
  ) {
    return this._recordEvent(
      EVENT_TYPE.documentInputCommentCreated,
      {
        userId: user._id,
        commentKey,
        documentInputId: documentInput._id,
        documentId: documentInput.documentId,
        roomId: room._id
      },
      { session }
    );
  }

  async _recordEvent<Type extends EventType>(
    type: Type,
    params: EventParamsByType[Type],
    { session }: StoreOptions = {}
  ) {
    const event = {
      _id: uniqueId.create(),
      type,
      params,
      createdOn: new Date(),
      processedOn: null,
      processingErrors: []
    } as unknown as DbEvent;
    await this.insertEvent(event, { session });
    return event;
  }

  async insertEvent(event: DbEvent, { session }: StoreOptions = {}) {
    validate(event, eventDbSchema);
    await this.collection.insertOne(event, { session });
    return event;
  }

  updateEvent(event: DbEvent, { session }: StoreOptions = {}) {
    validate(event, eventDbSchema);
    return this.collection.replaceOne({ _id: event._id }, event, { session });
  }

  async setEventProcessedOn(eventId: string, processedOn: Date, { session }: StoreOptions = {}) {
    await this.collection.updateOne({ _id: eventId }, { processedOn }, { session });
  }

  async deleteEvent(eventId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteOne({ _id: eventId }, { session });
  }
}

export default EventStore;
