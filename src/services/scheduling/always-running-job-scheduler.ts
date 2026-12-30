import type { AlwaysRunningJob, JobContext } from './job-types.ts';
import { hrtime } from 'node:process';
import Logger from '../../common/logger.ts';

const logger = new Logger(import.meta.url);

class JobRunner {
  job: AlwaysRunningJob;
  timeout: ReturnType<typeof setTimeout> | undefined;
  currentTick: Promise<void>;
  context: JobContext;

  constructor(job: AlwaysRunningJob) {
    this.job = job;
    this.timeout = undefined;
    this.currentTick = Promise.resolve();
    this.context = { cancellationRequested: false };
  }

  start() {
    this._tick();
  }

  async stop() {
    this.context.cancellationRequested = true;
    clearTimeout(this.timeout);
    await this.currentTick;
  }

  _tick() {
    logger.debug(`Starting job '${this.job.name}'`);
    this.currentTick = (async () => {
      let isThereMoreWork: boolean;

      try {
        const startInNs = hrtime.bigint();
        isThereMoreWork = await this.job.process(this.context);
        const endInNs = hrtime.bigint();
        const durationInMs = (endInNs - startInNs) / 1000000n;
        logger.debug(`Job '${this.job.name}' finished successfully in ${durationInMs} ms`);
      } catch (error) {
        logger.error(`Error in job '${this.job.name}':`, error);
        isThereMoreWork = false;
      }

      if (!this.context.cancellationRequested) {
        const nextPollTimeSpan = isThereMoreWork ? this.job.busyPollIntervalInMs : this.job.idlePollIntervalInMs;
        logger.debug(`Waiting ${nextPollTimeSpan} ms before starting next job of type '${this.job.name}'`);
        this.timeout = setTimeout(() => this._tick(), nextPollTimeSpan);
      }
    })();
  }
}

export default class AlwaysRunningJobScheduler {
  jobs: AlwaysRunningJob[];
  runners: JobRunner[];

  constructor() {
    this.jobs = [];
    this.runners = [];
  }

  registerJobs(jobs: AlwaysRunningJob[]) {
    this.jobs = jobs;
  }

  start() {
    this.runners = this.jobs.map(job => new JobRunner(job));
    this.runners.forEach(runner => runner.start());
  }

  stop() {
    return Promise.all(this.runners.map(runner => runner.stop()));
  }
}
