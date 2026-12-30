function isObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

function isFunction(value: unknown) {
  return typeof value === 'function';
}

function isDate(value: unknown): value is Date {
  return value instanceof Date;
}

function isPrimitiveType(value: unknown) {
  return ['undefined', 'string', 'number', 'bigint', 'boolean'].includes(typeof value);
}

function cloneDeepFallback(value: unknown): unknown {
  if (isPrimitiveType(value) || isFunction(value) || value === null) {
    return value;
  }

  if (isDate(value)) {
    return new Date(value.getTime());
  }

  if (isArray(value)) {
    return value.map(item => cloneDeepFallback(item));
  }

  if (isObject(value)) {
    return Object.entries(value).reduce<Record<string, unknown>>((clone, entry) => {
      clone[entry[0]] = cloneDeepFallback(entry[1]);
      return clone;
    }, {});
  }

  throw new Error(`Cannot clone value of type ${Object.prototype.toString.call(value)}`);
}

// Use structuredClone if available (modern browsers and Node.js 17+)
const cloneDeep = (typeof structuredClone === 'function' ? structuredClone : cloneDeepFallback) as <T>(value: T) => T;

export default cloneDeep;
