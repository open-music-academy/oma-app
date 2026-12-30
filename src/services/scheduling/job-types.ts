import type { SimpleIntervalSchedule } from 'toad-scheduler';

/** Shared by a scheduler with its running jobs, so that they can stop early */
export type JobContext = {
  cancellationRequested: boolean;
};

type Job = {
  name: string;
};

/** A task processor gets the parameters of its batch in place of the context, so it never sees a cancellation */
export type TaskContext = {
  cancellationRequested?: unknown;
};

export type AlwaysRunningJob = Job & {
  // Resolves to true if there is more work
  process(context: JobContext): Promise<boolean>;
  idlePollIntervalInMs: number;
  busyPollIntervalInMs: number;
};

export type IntervalBasedJob = Job & {
  process(context: JobContext): Promise<void>;
  schedule: SimpleIntervalSchedule;
  preventOverrun: boolean;
};

export type CronJob = Job & {
  process(context: JobContext): Promise<void>;
  cronExpression: string;
  preventOverrun: boolean;
};
