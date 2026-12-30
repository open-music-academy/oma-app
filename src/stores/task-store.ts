import type { Collection } from 'mongodb';
import type { TaskType } from '../domain/constants.ts';
import Database, { type StoreOptions } from './database.ts';

export type DbTaskAttempt = {
  startedOn: Date;
  completedOn: Date | null;
  // Serialized errors
  errors: unknown[];
};

export type DbTask = {
  _id: string;
  batchId: string;
  taskType: TaskType;
  processed: boolean;
  attempts: DbTaskAttempt[];
  // The processor of the task type knows the parameters
  taskParams: Record<string, string>;
};

class TaskStore {
  static dependencies = [Database];

  collection: Collection<DbTask>;

  constructor(db: Database) {
    this.collection = db.tasks;
  }

  getTasksByBatchId(batchId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ batchId }, { session }).toArray();
  }

  getUnprocessedTaskById(taskId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: taskId, processed: false }, { session });
  }

  async getRandomUnprocessedTaskWithBatchId(batchId: string) {
    const results = await this.collection
      .aggregate<DbTask>([{ $match: { batchId, processed: false } }, { $sample: { size: 1 } }])
      .toArray();

    return results[0];
  }

  countTasksWithBatchIdGroupedByProcessedStatus(batchId: string) {
    return this.collection
      .aggregate<{ _id: boolean; count: number }>([
        { $match: { batchId } },
        { $group: { _id: '$processed', count: { $sum: 1 } } }
      ])
      .toArray();
  }

  saveTask(task: DbTask, { session }: StoreOptions = {}) {
    return this.collection.replaceOne({ _id: task._id }, task, { session, upsert: true });
  }

  addTasks(tasks: DbTask[], { session }: StoreOptions = {}) {
    return this.collection.insertMany(tasks, { session });
  }
}

export default TaskStore;
