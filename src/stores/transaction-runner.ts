import type { ClientSession } from 'mongodb';
import Database from './database.ts';

export default class TransactionRunner {
  static dependencies = [Database];

  database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  async run(func: (session: ClientSession) => Promise<unknown>) {
    const session = this.database.startSession();
    try {
      await session.withTransaction(() => func(session), { readPreference: 'primary' });
    } finally {
      await session.endSession();
    }
  }
}
