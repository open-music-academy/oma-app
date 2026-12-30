import type { AlwaysRunningJob, JobContext } from '../job-types.ts';
import EventService from '../../event-service.ts';

const IDLE_POLL_INTERVAL_IN_MS = 10000;
const BUSY_POLL_INTERVAL_IN_MS = 1000;

export default class ProcessEventsJob implements AlwaysRunningJob {
  static dependencies = [EventService];

  name: string;
  idlePollIntervalInMs: number;
  busyPollIntervalInMs: number;
  eventService: EventService;

  constructor(eventService: EventService) {
    this.name = 'process-events';
    this.eventService = eventService;
    this.idlePollIntervalInMs = Number(process.env.IDLE_POLL_INTERVAL_IN_MS) || IDLE_POLL_INTERVAL_IN_MS;
    this.busyPollIntervalInMs = Number(process.env.BUSY_POLL_INTERVAL_IN_MS) || BUSY_POLL_INTERVAL_IN_MS;
  }

  process(context: JobContext) {
    return this.eventService.processNextEvent(context);
  }
}
