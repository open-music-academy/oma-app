import { getCookie } from './cookie.ts';
import { isBrowser } from '../ui/browser-helper.ts';
import { LOG_LEVEL_COOKIE_NAME } from '../domain/constants.ts';

const getServerLevel = () => process.env.EDUCANDU_LOG_LEVEL || 'info';
const getBrowserLevel = () => getCookie(LOG_LEVEL_COOKIE_NAME) || 'info';

const supportsColor = isBrowser() || process.env.EDUCANDU_LOG_COLOR === true.toString();

const shortenNodeUrl = (url: string) => {
  const relativePath = url.match(/(\/(src|dist)\/.+)/)?.[1];
  return relativePath || url;
};

const shortenBrowserUrl = (url: string) => {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
};

type LogLevel = 'fatal' | 'error' | 'warn' | 'info' | 'debug';

type LogLevelInfo = {
  rank: number;
  serverLevelColor: string;
  serverMessageColor: string;
  browserLevelStyle: string;
  browserMessageStyle: string;
};

type LogFunction = (level: LogLevel, timestamp: string, path: string, args: unknown[]) => void;

const logLevels: Record<LogLevel, LogLevelInfo> = {
  fatal: {
    rank: 1,
    serverLevelColor: '[31m',
    serverMessageColor: '[0m',
    browserLevelStyle: 'color: #f5222d; font-weight: bold',
    browserMessageStyle: 'color: inherit'
  },
  error: {
    rank: 2,
    serverLevelColor: '[31m',
    serverMessageColor: '[0m',
    browserLevelStyle: 'color: #f5222d',
    browserMessageStyle: 'color: inherit'
  },
  warn: {
    rank: 3,
    serverLevelColor: '[31m',
    serverMessageColor: '[0m',
    browserLevelStyle: 'color: #d46b08',
    browserMessageStyle: 'color: inherit'
  },
  info: {
    rank: 4,
    serverLevelColor: '[34m',
    serverMessageColor: '[0m',
    browserLevelStyle: 'color: #096dd9',
    browserMessageStyle: 'color: inherit'
  },
  debug: {
    rank: 5,
    serverLevelColor: '[37m',
    serverMessageColor: '[0m',
    browserLevelStyle: 'color: #40a9ff',
    browserMessageStyle: 'color: inherit'
  }
};

const logLevel = isBrowser() ? getBrowserLevel() : getServerLevel();
const logLevelRank = logLevels[logLevel as LogLevel]?.rank || logLevels.error.rank;

const logInBrowserConsole: LogFunction = (level, timestamp, path, args) => {
  const { browserLevelStyle, browserMessageStyle } = logLevels[level];
  // biome-ignore lint/suspicious/noConsole: carried over from an eslint-disable comment
  console.log(`%c${level}%c [${timestamp}] [${path}]`, browserLevelStyle, browserMessageStyle, ...args);
};

const logInServerConsole: LogFunction = (level, timestamp, path, args) => {
  const { serverLevelColor, serverMessageColor } = logLevels[level];
  const levelColorOn = supportsColor ? `\u001b${serverLevelColor}` : '';
  const messageColorOn = supportsColor ? `\u001b${serverMessageColor}` : '';
  // biome-ignore lint/suspicious/noConsole: carried over from an eslint-disable comment
  console.log(`${levelColorOn}${level}${messageColorOn} [${timestamp}] [${path}]`, ...args);
};

class Logger {
  callerPath: string;
  logFunction: LogFunction;

  constructor(name: string) {
    this.callerPath = isBrowser() ? shortenBrowserUrl(name) : shortenNodeUrl(name);
    this.logFunction = isBrowser() ? logInBrowserConsole : logInServerConsole;
  }

  fatal(...args: unknown[]) {
    this._logMessage('fatal', args);
    return this;
  }

  error(...args: unknown[]) {
    this._logMessage('error', args);
    return this;
  }

  warn(...args: unknown[]) {
    this._logMessage('warn', args);
    return this;
  }

  info(...args: unknown[]) {
    this._logMessage('info', args);
    return this;
  }

  debug(...args: unknown[]) {
    this._logMessage('debug', args);
    return this;
  }

  _logMessage(messageLogLevel: LogLevel, args: unknown[]) {
    if (logLevels[messageLogLevel].rank > logLevelRank) {
      return;
    }

    const timestamp = new Date().toISOString();
    this.logFunction(messageLogLevel, timestamp, this.callerPath, args);
  }
}

export default Logger;
