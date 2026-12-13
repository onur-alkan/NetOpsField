import { after, describe, it } from 'node:test';

import {
  DEMO_PASSWORD,
  DEMO_USERNAME,
  validateDemoCredentials,
} from '../src/config/demoAuth.js';
import { createConfirmDialogGuard } from '../src/utils/confirmDialogGuard.js';
import { createLogoutDialogGuard } from '../src/utils/logoutDialogGuard.js';
import { assert, getAssertionCount } from './helpers/assertCount.mjs';

describe('demoAuth (educational local credentials)', () => {
  it('accepts correct username and password', () => {
    assert.deepEqual(validateDemoCredentials(DEMO_USERNAME, DEMO_PASSWORD), {
      ok: true,
      reason: 'ok',
    });
  });

  it('trims username but compares password exactly', () => {
    assert.deepEqual(
      validateDemoCredentials(`  ${DEMO_USERNAME}  `, DEMO_PASSWORD),
      { ok: true, reason: 'ok' }
    );
    assert.deepEqual(
      validateDemoCredentials(DEMO_USERNAME, ` ${DEMO_PASSWORD}`),
      { ok: false, reason: 'invalid_credentials' }
    );
    assert.deepEqual(
      validateDemoCredentials(DEMO_USERNAME, `${DEMO_PASSWORD} `),
      { ok: false, reason: 'invalid_credentials' }
    );
  });

  it('rejects incorrect username and password', () => {
    assert.deepEqual(validateDemoCredentials('other', DEMO_PASSWORD), {
      ok: false,
      reason: 'invalid_credentials',
    });
    assert.deepEqual(validateDemoCredentials(DEMO_USERNAME, 'wrong'), {
      ok: false,
      reason: 'invalid_credentials',
    });
  });

  it('rejects empty and whitespace-only username', () => {
    assert.deepEqual(validateDemoCredentials('', DEMO_PASSWORD), {
      ok: false,
      reason: 'empty_username',
    });
    assert.deepEqual(validateDemoCredentials('   ', DEMO_PASSWORD), {
      ok: false,
      reason: 'empty_username',
    });
  });

  it('rejects empty password after username validation', () => {
    assert.deepEqual(validateDemoCredentials(DEMO_USERNAME, ''), {
      ok: false,
      reason: 'empty_password',
    });
  });

  it('is case-sensitive for username and password', () => {
    assert.deepEqual(
      validateDemoCredentials(DEMO_USERNAME.toUpperCase(), DEMO_PASSWORD),
      { ok: false, reason: 'invalid_credentials' }
    );
    assert.deepEqual(
      validateDemoCredentials(DEMO_USERNAME, DEMO_PASSWORD.toUpperCase()),
      { ok: false, reason: 'invalid_credentials' }
    );
  });

  it('rejects invalid input types', () => {
    assert.deepEqual(validateDemoCredentials(null, DEMO_PASSWORD), {
      ok: false,
      reason: 'invalid_type',
    });
    assert.deepEqual(validateDemoCredentials(DEMO_USERNAME, null), {
      ok: false,
      reason: 'invalid_type',
    });
    assert.deepEqual(validateDemoCredentials(123, DEMO_PASSWORD), {
      ok: false,
      reason: 'invalid_type',
    });
    assert.deepEqual(validateDemoCredentials(DEMO_USERNAME, 123), {
      ok: false,
      reason: 'invalid_type',
    });
  });
});

describe('createConfirmDialogGuard (pure JS; not native Alert)', () => {
  it('accepts first dialog begin and rejects duplicate begin', () => {
    const guard = createConfirmDialogGuard();
    assert.equal(guard.tryBegin(), true);
    assert.equal(guard.tryBegin(), false);
    assert.deepEqual(guard.getSnapshot(), { dialogOpen: true, confirmed: false });
  });

  it('cancel/dismiss via releaseIfPending unlocks the guard', () => {
    const guard = createConfirmDialogGuard();
    assert.equal(guard.tryBegin(), true);
    guard.releaseIfPending();
    assert.deepEqual(guard.getSnapshot(), { dialogOpen: false, confirmed: false });
    assert.equal(guard.tryBegin(), true);
  });

  it('confirmOnce executes once and ignores duplicate confirmation', () => {
    const guard = createConfirmDialogGuard();
    assert.equal(guard.tryBegin(), true);

    let calls = 0;
    assert.equal(
      guard.confirmOnce(() => {
        calls += 1;
      }),
      true
    );
    assert.equal(
      guard.confirmOnce(() => {
        calls += 1;
      }),
      false
    );
    assert.equal(calls, 1);
    assert.deepEqual(guard.getSnapshot(), { dialogOpen: true, confirmed: true });
    assert.equal(guard.tryBegin(), false);
  });

  it('releaseIfPending does not unlock after confirmation', () => {
    const guard = createConfirmDialogGuard();
    guard.tryBegin();
    guard.confirmOnce(() => {});
    guard.releaseIfPending();
    assert.deepEqual(guard.getSnapshot(), { dialogOpen: true, confirmed: true });
  });

  it('resetForRetry allows another dialog after failed persistence', () => {
    const guard = createConfirmDialogGuard();
    guard.tryBegin();
    guard.confirmOnce(() => {});
    guard.resetForRetry();
    assert.deepEqual(guard.getSnapshot(), { dialogOpen: false, confirmed: false });
    assert.equal(guard.tryBegin(), true);
  });

  it('callback exception still marks confirmed; resetForRetry recovers', () => {
    const guard = createConfirmDialogGuard();
    guard.tryBegin();
    assert.throws(() => {
      guard.confirmOnce(() => {
        throw new Error('callback boom');
      });
    }, /callback boom/);
    assert.deepEqual(guard.getSnapshot(), { dialogOpen: true, confirmed: true });
    guard.resetForRetry();
    assert.equal(guard.tryBegin(), true);
  });
});

describe('createLogoutDialogGuard (pure JS; not native navigation)', () => {
  it('accepts first begin, rejects duplicate, cancel releases', () => {
    const guard = createLogoutDialogGuard();
    assert.equal(guard.tryBegin(), true);
    assert.equal(guard.tryBegin(), false);
    guard.releaseIfPending();
    assert.equal(guard.tryBegin(), true);
  });

  it('confirmOnce runs once; successful logout cannot repeat', () => {
    const guard = createLogoutDialogGuard();
    guard.tryBegin();
    let calls = 0;
    assert.equal(
      guard.confirmOnce(() => {
        calls += 1;
      }),
      true
    );
    assert.equal(
      guard.confirmOnce(() => {
        calls += 1;
      }),
      false
    );
    assert.equal(calls, 1);
    assert.deepEqual(guard.getSnapshot(), { dialogOpen: true, logoutDone: true });
    assert.equal(guard.tryBegin(), false);
    guard.releaseIfPending();
    assert.equal(guard.tryBegin(), false);
  });
});

after(() => {
  console.log(`[assert-count] auth.guards.test.mjs=${getAssertionCount()}`);
});
