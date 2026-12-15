import path from 'node:path';
import bcrypt from 'bcrypt';
import { promises as fs } from 'node:fs';
import { ROOMS, getRoomDocuments } from './rooms.js';
import { ApiClient } from '../harness/api-client.js';
import { withDatabase } from '../harness/reset.js';
import { getHomepageSettings } from './settings.js';
import { getPluginDocuments } from './plugins/index.js';
import { USERS, USERS_WITH_STORAGE_PLAN } from './users.js';
import { INITIAL_ADMIN, stateDir } from '../harness/config.js';
import { MEDIA_LIBRARY_FILES, ROOM_MEDIA_FILES, mediaDir } from './media.js';
import { DEFAULT_PUBLIC_CONTEXT, getPublicDocuments } from './documents.js';

export const authDir = path.resolve(stateDir, 'auth');
export const fixtureFile = path.resolve(stateDir, 'fixture.json');

export const CATEGORIES = [
  {
    key: 'theory',
    name: 'E2E Music Theory',
    description: 'Category of the E2E fixture with documents on harmony.',
    documents: ['harmony', 'verified']
  }
];

// User document as the app stores it for a verified, active account.
export function buildUserRecord(user, passwordHash) {
  return {
    _id: user._id,
    email: user.email,
    passwordHash,
    displayName: user.displayName,
    organization: '',
    profileOverview: '',
    shortDescription: '',
    role: user.role,
    expiresOn: null,
    verificationCode: null,
    storage: { planId: null, usedBytes: 0, reminders: [] },
    favorites: [],
    emailNotificationFrequency: 'never',
    allowContactRequestEmails: false,
    accountLockedOn: null,
    accountClosedOn: null,
    lastLoggedInOn: null,
    dashboardSettings: { rooms: { hiddenRooms: [] } },
    cdnResources: []
  };
}

async function uploadFile(client, apiPath, { file, contentType, metadata }) {
  const form = new FormData();
  const content = await fs.readFile(path.resolve(mediaDir, file));
  form.append('file', new Blob([content], { type: contentType }), file);
  if (metadata) {
    form.append('metadata', JSON.stringify(metadata));
  }
  return client.request('POST', apiPath, { body: form });
}

function summarizeDocument(doc) {
  return {
    _id: doc._id,
    slug: doc.slug,
    title: doc.title,
    roomId: doc.roomId || null,
    sections: doc.sections.map(s => ({ key: s.key, type: s.type }))
  };
}

// Creates all fixture data, mostly through the app's API so the app validates and stores it the
// way it does for real users. Stores a logged-in browser state per fixture user and writes the
// IDs tests need to e2e/.state/fixture.json.
export async function seed({ log }) {
  await fs.mkdir(authDir, { recursive: true });

  const initialAdmin = new ApiClient();
  const initialAdminUser = await initialAdmin.login(INITIAL_ADMIN);
  await initialAdmin.saveStorageState(path.resolve(authDir, 'initial-admin.json'));

  // Users: inserted directly, because registration needs an email confirmation per user.
  const users = Object.values(USERS);
  const userRecords = await Promise.all(
    users.map(async user => buildUserRecord(user, await bcrypt.hash(user.password, 10)))
  );
  await withDatabase(db => db.collection('users').insertMany(userRecords));

  const clients = {};
  for (const user of users) {
    const client = new ApiClient();
    await client.login(user);
    await client.saveStorageState(path.resolve(authDir, `${user.key}.json`));
    clients[user.key] = client;
  }
  log(`Created ${users.length} users`);

  const storagePlan = await initialAdmin.post(
    '/api/v1/storage-plans',
    { name: 'E2E Storage Plan', maxBytes: 100 * 1024 * 1024 },
    { expectedStatus: [200, 201] }
  );
  for (const key of USERS_WITH_STORAGE_PLAN) {
    await initialAdmin.post(`/api/v1/users/${USERS[key]._id}/storagePlan`, { storagePlanId: storagePlan._id });
  }

  const ctx = { users: USERS, media: {}, roomMedia: {}, documents: {}, rooms: {}, categories: {} };

  for (const item of MEDIA_LIBRARY_FILES) {
    const created = await uploadFile(clients.editor, '/api/v1/media-library/items', {
      file: item.file,
      contentType: item.contentType,
      metadata: {
        shortDescription: item.description,
        languages: ['en'],
        allRightsReserved: false,
        licenses: ['CC0-1.0'],
        tags: item.tags
      }
    });
    // Documents refer to media by portable URL (cdn://...), like content created in the app does.
    ctx.media[item.key] = {
      _id: created._id,
      name: created.name,
      url: created.url,
      portableUrl: `cdn://media-library/${created.name}`,
      contentType: created.contentType,
      tags: item.tags,
      description: item.description
    };
  }
  log(`Uploaded ${MEDIA_LIBRARY_FILES.length} media library items`);

  const publicDocuments = [...getPublicDocuments(ctx), ...getPluginDocuments(ctx)];
  for (const definition of publicDocuments) {
    // Later definitions may refer to earlier documents, so the factories are re-evaluated per step.
    const current = [...getPublicDocuments(ctx), ...getPluginDocuments(ctx)].find(d => d.key === definition.key);
    const created = await clients[current.createdBy].post(
      '/api/v1/docs',
      {
        ...current.data,
        roomId: null,
        publicContext: { ...DEFAULT_PUBLIC_CONTEXT, ...current.publicContext },
        roomContext: null
      },
      { expectedStatus: [200, 201] }
    );
    Object.assign(ctx.documents, { [current.key]: summarizeDocument(created) });
  }
  log(`Created ${publicDocuments.length} public documents`);

  for (const category of CATEGORIES) {
    const { documentCategory: created } = await clients.editor.post(
      '/api/v1/document-categories',
      { name: category.name, iconUrl: '', description: category.description },
      { expectedStatus: [200, 201] }
    );
    await clients.editor.patch(`/api/v1/document-categories/${created._id}/documents`, {
      documentIds: category.documents.map(key => ctx.documents[key]._id)
    });
    ctx.categories[category.key] = { _id: created._id, name: category.name, documents: category.documents };
  }

  const settings = getHomepageSettings(ctx);
  await initialAdmin.post('/api/v1/settings', { settings });
  log('Saved homepage settings');

  for (const room of ROOMS) {
    const owner = clients[room.owner];
    const created = await owner.post('/api/v1/rooms', room.data, { expectedStatus: [200, 201] });
    if (room.overview) {
      await owner.patch(`/api/v1/rooms/${created._id}/content`, { overview: room.overview });
    }
    await withDatabase(db =>
      db
        .collection('rooms')
        .updateOne(
          { _id: created._id },
          { $set: { members: room.members.map(key => ({ userId: USERS[key]._id, joinedOn: new Date() })) } }
        )
    );
    ctx.rooms[room.key] = {
      _id: created._id,
      slug: created.slug,
      name: created.name,
      owner: room.owner,
      members: room.members,
      isCollaborative: room.data.isCollaborative
    };

    if (room.key === 'private') {
      ctx.roomMedia.private = {};
      for (const item of ROOM_MEDIA_FILES) {
        // The response is the room's storage overview; the new item is the one named after the file.
        const overview = await uploadFile(owner, `/api/v1/room-media/${created._id}`, item);
        const baseName = path.parse(item.file).name;
        const uploaded = overview.roomStorage.roomMediaItems.find(mediaItem => mediaItem.name.startsWith(baseName));
        ctx.roomMedia.private[item.key] = {
          _id: uploaded._id,
          name: uploaded.name,
          url: uploaded.url,
          portableUrl: `cdn://room-media/${created._id}/${uploaded.name}`
        };
      }
    }
  }

  const roomDocuments = getRoomDocuments(ctx);
  for (const definition of roomDocuments) {
    const created = await clients[definition.createdBy].post(
      '/api/v1/docs',
      {
        ...definition.data,
        roomId: ctx.rooms[definition.room]._id,
        publicContext: null,
        roomContext: definition.roomContext
      },
      { expectedStatus: [200, 201] }
    );
    Object.assign(ctx.documents, { [definition.key]: summarizeDocument(created) });
  }
  log(`Created ${ROOMS.length} rooms with ${roomDocuments.length} documents`);

  const fixture = {
    users: {
      initialAdmin: { _id: initialAdminUser._id, key: 'initial-admin', ...INITIAL_ADMIN },
      ...USERS
    },
    storagePlan: { _id: storagePlan._id, name: storagePlan.name },
    media: ctx.media,
    roomMedia: ctx.roomMedia,
    documents: ctx.documents,
    categories: ctx.categories,
    rooms: ctx.rooms,
    settings
  };

  await fs.writeFile(fixtureFile, JSON.stringify(fixture, null, 2));
  return fixture;
}
