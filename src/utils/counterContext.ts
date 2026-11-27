// src/utils/counterContext.ts
//
// Carries "which registered counter sent THIS request" from the early
// middleware down to the sign-in code, without threading a new argument
// through every function in between.
import { AsyncLocalStorage } from "async_hooks";

export interface VerifiedCounter {
  id: string;
  tenantId: string;
  locationId: string;
  name: string;
}

export interface CounterStore {
  counter?: VerifiedCounter;
  // set by the "sign in to activate this computer" step only: the sign-in is
  // used to prove who the person is and then thrown away (no session)
  activationOnly?: boolean;
}

const als = new AsyncLocalStorage<CounterStore>();

export function runWithCounter<T>(store: CounterStore, fn: () => T): T {
  return als.run(store, fn);
}

export function currentCounter(): VerifiedCounter | undefined {
  return als.getStore()?.counter;
}

export function isActivationOnly(): boolean {
  return !!als.getStore()?.activationOnly;
}
