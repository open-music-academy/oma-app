import { assert, createSandbox } from 'sinon';
import { afterEach, describe, expect, it } from 'vitest';
import { Container, getDisposalInfo, DISPOSAL_PRIORITY, type ServiceClass } from './di.ts';

class A {
  disposedCalled?: number;
}

class B {}

class C {
  static dependencies = [B];
  b: B;

  constructor(b: B) {
    this.b = b;
  }
}

class D {
  disposedCalled: number;

  constructor() {
    this.disposedCalled = 0;
  }

  [getDisposalInfo]() {
    return {
      priority: DISPOSAL_PRIORITY.domain,
      dispose: () => {
        this.disposedCalled += 1;
        return Promise.resolve();
      }
    };
  }
}

// Circular dependencies:
class E {
  static dependencies: ServiceClass[];
}
class F {
  static dependencies: ServiceClass[];
}
class G {
  static dependencies: ServiceClass[];
}
E.dependencies = [F];
F.dependencies = [G];
G.dependencies = [E];

describe('di', () => {
  const sandbox = createSandbox();

  afterEach(() => {
    sandbox.restore();
  });

  describe('Container', () => {
    describe('after creation', () => {
      it('should resolve itself', () => {
        const container = new Container();
        const result = container.get(Container);
        expect(result).toBe(container);
      });
    });

    describe('registerInstance', () => {
      it('should resolve to the same instance', () => {
        const container = new Container();
        const myInitializedA = new A();
        container.registerInstance(A, myInitializedA);
        const result = container.get(A);
        expect(result).toBe(myInitializedA);
      });
    });

    describe('registerService', () => {
      it('should resolve to an instance of the registered service', () => {
        const container = new Container();
        container.registerService(A, B);
        const result = container.get(A);
        expect(result).toBeInstanceOf(B);
      });
    });

    describe('get', () => {
      it('should auto-resolve transient dependencies', () => {
        const container = new Container();
        const resultC = container.get(C);
        const resultB = container.get(B);
        expect(resultC).toBeInstanceOf(C);
        expect(resultB).toBeInstanceOf(B);
        expect(resultC.b).toBeInstanceOf(B);
      });

      it('should throw on circular dependencies', () => {
        const container = new Container();
        expect(() => container.get(E)).toThrow('E -> F -> G -> E');
      });
    });

    describe('dispose', () => {
      it('should call all available object finalizers exactly once', async () => {
        const container = new Container();
        container.registerService(A, D);
        container.registerService(B, D);

        const resultA = container.get(A);
        const resultB = container.get(B);

        const previousDisposedCalled = resultA.disposedCalled;

        await container.dispose();

        expect(resultA).toBe(resultB);
        expect(resultA.disposedCalled).toBe(previousDisposedCalled! + 1);
      });

      it('should call the dispose functions in the right priority order', async () => {
        const disposalInfoA = {
          priority: DISPOSAL_PRIORITY.domain,
          dispose: sandbox.spy()
        };

        const a = {
          [getDisposalInfo]: () => disposalInfoA
        };

        const disposalInfoB = {
          priority: DISPOSAL_PRIORITY.storage,
          dispose: sandbox.spy()
        };

        const b = {
          [getDisposalInfo]: () => disposalInfoB
        };
        const container = new Container();

        container.registerInstance<object>(B, b);
        container.registerInstance<object>(A, a);

        await container.dispose();
        assert.callOrder(disposalInfoA.dispose, disposalInfoB.dispose);
      });
    });
  });
});
