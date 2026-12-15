import Logger from './logger.js';

const logger = new Logger(import.meta.url);

export const getDisposalInfo = Symbol('getDisposalInfo');

// A class the container creates instances of, or that serves as the key of a registered instance. Its
// dependencies are the classes whose instances are passed to the constructor, in this order.
export type ServiceClass<T = unknown> = (new (
  ...args: never[]
) => T) & {
  dependencies?: ServiceClass[];
};

type ResolveChain = ServiceClass[] | null;

interface Resolver<T = unknown> {
  hasInstance: boolean;
  resolve(resolveChain: ResolveChain): T;
}

export interface DisposalInfo {
  priority: number;
  dispose: () => unknown;
}

interface Disposable {
  [getDisposalInfo](): DisposalInfo;
}

const keyToString = (key: ServiceClass) => (key.name || key).toString();

const isDisposable = (obj: unknown): obj is Disposable =>
  !!obj && typeof (obj as Partial<Disposable>)[getDisposalInfo] === 'function';

export const DISPOSAL_PRIORITY = {
  server: 100,
  domain: 200,
  storage: 300
};

class InstanceResolver<T> implements Resolver<T> {
  _instance: T;
  hasInstance: boolean;

  constructor(instance: T) {
    this._instance = instance;
    this.hasInstance = true;
  }

  resolve() {
    return this._instance;
  }
}

class ServiceResolver<T> implements Resolver<T> {
  _container: Container;
  _ctor: ServiceClass<T>;
  _instance: T | null;
  hasInstance: boolean;

  constructor(container: Container, ctor: ServiceClass<T>) {
    this._container = container;
    this._ctor = ctor;
    this._instance = null;
    this.hasInstance = false;
  }

  resolve(resolveChain: ResolveChain): T {
    if (!this.hasInstance) {
      this._checkForCircularDependency(resolveChain);

      const deps = this._getDependencies();
      const nextChain = resolveChain ? [...resolveChain, this._ctor] : [this._ctor];
      const args = deps.map(dep => this._container._resolve(dep, nextChain));
      const Service = this._ctor;
      this._instance = new Service(...(args as never[]));

      this.hasInstance = true;
    }

    return this._instance as T;
  }

  _getDependencies() {
    const dependencies = this._ctor.dependencies;
    return Array.isArray(dependencies) ? dependencies : [];
  }

  _checkForCircularDependency(resolveChain: ResolveChain) {
    if (!resolveChain || !resolveChain.length) {
      return;
    }

    const myIndex = resolveChain.indexOf(this._ctor);
    if (myIndex !== -1) {
      const depCircle = [...resolveChain.slice(myIndex), this._ctor];
      const depCircleString = depCircle.map(keyToString).join(' -> ');
      throw new Error(`Circular dependency: ${depCircleString}`);
    }
  }
}

export class Container {
  // null after dispose()
  _resolversByKey: Map<unknown, Resolver> | null;
  _resolversByService: Map<ServiceClass, Resolver> | null;

  constructor() {
    this._resolversByKey = new Map();
    this._resolversByService = new Map();
    this.registerInstance(Container, this);
  }

  get<T>(key: ServiceClass<T>): T {
    return this._resolve(key, null);
  }

  registerInstance<T>(key: ServiceClass<T>, instance: T) {
    this._registerResolver(key, new InstanceResolver(instance));
  }

  registerService<T>(key: ServiceClass<T>, ctor: ServiceClass<T>) {
    let resolver = this._resolversByService!.get(ctor);
    if (!resolver) {
      resolver = new ServiceResolver(this, ctor);
      this._resolversByService!.set(ctor, resolver);
    }

    this._registerResolver(key, resolver);
  }

  async dispose() {
    const resolvers = [...this._resolversByKey!.values()];

    this._resolversByKey = null;
    this._resolversByService = null;

    const allResolvedObjects = resolvers
      .filter(resolver => resolver.hasInstance)
      .map(resolver => resolver.resolve(null))
      .filter(isDisposable);

    const uniqueObjects = [...new Set(allResolvedObjects)];

    const disposalGroups = uniqueObjects
      .map(obj => obj[getDisposalInfo]())
      .reduce((acc, value) => {
        acc.set(value.priority, [...(acc.get(value.priority) || []), value.dispose]);
        return acc;
      }, new Map<number, DisposalInfo['dispose'][]>());

    const sortedDisposalPriorities = [...disposalGroups.keys()].sort();

    for (const priority of sortedDisposalPriorities) {
      const disposalGroup = disposalGroups.get(priority)!;

      logger.debug(`Disposing ${disposalGroup.length} items in priority group ${priority}`);
      await Promise.all(disposalGroup.map(dispose => dispose()));
    }
  }

  _registerResolver(key: ServiceClass, resolver: Resolver) {
    this._resolversByKey!.set(key, resolver);
  }

  _resolve<T>(key: ServiceClass<T>, resolveChain: ResolveChain): T {
    let resolver = this._resolversByKey!.get(key);
    if (typeof resolver === 'undefined') {
      resolver = this._createResolver(key);
      this._registerResolver(key, resolver);
    }

    return resolver.resolve(resolveChain) as T;
  }

  _createResolver(key: ServiceClass): Resolver {
    if (key === null || typeof key === 'undefined') {
      throw new Error('key must not be null or undefined');
    }

    return typeof key === 'function' ? new ServiceResolver(this, key) : new InstanceResolver(key);
  }
}
