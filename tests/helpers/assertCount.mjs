import nodeAssert from 'node:assert/strict';

if (typeof globalThis.__NETOPS_ASSERTION_COUNT__ !== 'number') {
  globalThis.__NETOPS_ASSERTION_COUNT__ = 0;
}

function track(methodName) {
  return (...args) => {
    globalThis.__NETOPS_ASSERTION_COUNT__ += 1;
    return nodeAssert[methodName](...args);
  };
}

export const assert = {
  ok: track('ok'),
  equal: track('equal'),
  notEqual: track('notEqual'),
  deepEqual: track('deepEqual'),
  notDeepEqual: track('notDeepEqual'),
  strictEqual: track('strictEqual'),
  notStrictEqual: track('notStrictEqual'),
  rejects: track('rejects'),
  doesNotReject: track('doesNotReject'),
  throws: track('throws'),
  doesNotThrow: track('doesNotThrow'),
  match: track('match'),
  doesNotMatch: track('doesNotMatch'),
};

export function getAssertionCount() {
  return globalThis.__NETOPS_ASSERTION_COUNT__;
}

export function resetAssertionCount() {
  globalThis.__NETOPS_ASSERTION_COUNT__ = 0;
}
