import type { Request } from 'express';
import type { SinonStub } from 'sinon';

type MethodNames<T> = { [Key in keyof T]: T[Key] extends (...args: never[]) => unknown ? Key : never }[keyof T];

/** An object whose methods are Sinon stubs, or real methods that a test replaces by stubs */
export type Stubbed<T> = T & Record<MethodNames<T>, SinonStub>;

/** A request that fits every handler, whatever the handler expects as parameters, query and body */
export type TestRequest = Request<never, unknown, never, never>;

type DeepPartial<T> = { [Key in keyof T]?: DeepPartial<T[Key]> };

/**
 * Test data that has only some of the properties of its type. The type is the one that is expected in the place where
 * it is used: `room.members = [partial({ userId })]`
 */
export function partial<T>(value: DeepPartial<NoInfer<T>>) {
  return value as T;
}
