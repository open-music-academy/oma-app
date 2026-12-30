import type { SimpleIntervalSchedule } from 'toad-scheduler';
import toadScheduler from 'toad-scheduler';

const { ToadScheduler, AsyncTask, SimpleIntervalJob, CronJob } = toadScheduler;

export default class ToadSchedulerWrapper {
  _scheduler: InstanceType<typeof ToadScheduler>;

  constructor() {
    this._scheduler = new ToadScheduler();
  }

  // The scheduler takes `preventOverrun` only in the constructor of the job (where the default is true), so the value
  // is ignored here
  addIntervalJob({
    name,
    schedule,
    preventOverrun,
    onProcess,
    onError
  }: {
    name: string;
    schedule: SimpleIntervalSchedule;
    preventOverrun: boolean;
    onProcess: () => Promise<void>;
    onError: (error: Error) => void;
  }) {
    const task = new AsyncTask(name, onProcess, onError);
    const job = new SimpleIntervalJob(schedule, task);
    this._scheduler.addSimpleIntervalJob(job);
  }

  addCronJob({
    name,
    cronExpression,
    preventOverrun,
    onProcess,
    onError
  }: {
    name: string;
    cronExpression: string;
    preventOverrun: boolean;
    onProcess: () => Promise<void>;
    onError: (error: Error) => void;
  }) {
    const task = new AsyncTask(name, onProcess, onError);
    const job = new CronJob({ cronExpression }, task, { preventOverrun });
    this._scheduler.addCronJob(job);
  }
}
