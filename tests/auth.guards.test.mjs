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
    const session = guard.tryBegin();
    assert.ok(session);
    assert.equal(guard.tryBegin(), null);
    assert.equal(guard.getSnapshot().dialogOpen, true);
    assert.equal(guard.getSnapshot().confirmed, false);
  });

  it('cancel/dismiss via session.release unlocks the guard', () => {
    const guard = createConfirmDialogGuard();
    const session = guard.tryBegin();
    session.release();
    assert.deepEqual(
      { dialogOpen: guard.getSnapshot().dialogOpen, confirmed: guard.getSnapshot().confirmed },
      { dialogOpen: false, confirmed: false }
    );
    assert.ok(guard.tryBegin());
  });

  it('cancelled session cannot confirm (stale confirm after release)', () => {
    const guard = createConfirmDialogGuard();
    const session = guard.tryBegin();
    session.release();

    let calls = 0;
    const accepted = session.confirm(() => {
      calls += 1;
    });

    assert.equal(accepted, false);
    assert.equal(calls, 0);
    assert.equal(guard.getSnapshot().confirmed, false);
  });

  it('confirm executes once and ignores duplicate confirmation', () => {
    const guard = createConfirmDialogGuard();
    const session = guard.tryBegin();

    let calls = 0;
    assert.equal(
      session.confirm(() => {
        calls += 1;
      }),
      true
    );
    assert.equal(
      session.confirm(() => {
        calls += 1;
      }),
      false
    );
    assert.equal(calls, 1);
    assert.equal(guard.getSnapshot().confirmed, true);
    assert.equal(guard.tryBegin(), null);
  });

  it('session.release does not unlock after confirmation', () => {
    const guard = createConfirmDialogGuard();
    const session = guard.tryBegin();
    session.confirm(() => {});
    session.release();
    assert.equal(guard.getSnapshot().confirmed, true);
    assert.equal(guard.getSnapshot().dialogOpen, true);
  });

  it('old session release cannot cancel a newer dialog', () => {
    const guard = createConfirmDialogGuard();
    const first = guard.tryBegin();
    first.release();
    const second = guard.tryBegin();
    assert.ok(second);

    first.release();
    assert.equal(guard.getSnapshot().dialogOpen, true);

    let calls = 0;
    assert.equal(
      second.confirm(() => {
        calls += 1;
      }),
      true
    );
    assert.equal(calls, 1);
  });

  it('old session confirm cannot confirm a newer dialog', () => {
    const guard = createConfirmDialogGuard();
    const first = guard.tryBegin();
    first.release();
    const second = guard.tryBegin();

    let calls = 0;
    assert.equal(
      first.confirm(() => {
        calls += 1;
      }),
      false
    );
    assert.equal(calls, 0);
    assert.equal(guard.getSnapshot().confirmed, false);

    assert.equal(
      second.confirm(() => {
        calls += 1;
      }),
      true
    );
    assert.equal(calls, 1);
  });

  it('resetForRetry allows another dialog after failed persistence', () => {
    const guard = createConfirmDialogGuard();
    const session = guard.tryBegin();
    session.confirm(() => {});
    guard.resetForRetry();
    assert.equal(guard.getSnapshot().dialogOpen, false);
    assert.equal(guard.getSnapshot().confirmed, false);
    assert.ok(guard.tryBegin());
  });

  it('callback exception still marks confirmed; resetForRetry recovers', () => {
    const guard = createConfirmDialogGuard();
    const session = guard.tryBegin();
    assert.throws(() => {
      session.confirm(() => {
        throw new Error('callback boom');
      });
    }, /callback boom/);
    assert.equal(guard.getSnapshot().confirmed, true);
    guard.resetForRetry();
    assert.ok(guard.tryBegin());
  });

  it('cancelled confirmation never runs persistence callback', () => {
    const guard = createConfirmDialogGuard();
    const session = guard.tryBegin();
    session.release();
    let deleted = false;
    session.confirm(() => {
      deleted = true;
    });
    assert.equal(deleted, false);
  });
});

describe('createLogoutDialogGuard (pure JS; not native navigation)', () => {
  it('accepts first begin, rejects duplicate, cancel releases', () => {
    const guard = createLogoutDialogGuard();
    const session = guard.tryBegin();
    assert.ok(session);
    assert.equal(guard.tryBegin(), null);
    session.release();
    assert.ok(guard.tryBegin());
  });

  it('confirm runs once; successful logout cannot repeat', () => {
    const guard = createLogoutDialogGuard();
    const session = guard.tryBegin();
    let calls = 0;
    assert.equal(
      session.confirm(() => {
        calls += 1;
      }),
      true
    );
    assert.equal(
      session.confirm(() => {
        calls += 1;
      }),
      false
    );
    assert.equal(calls, 1);
    assert.equal(guard.getSnapshot().logoutDone, true);
    assert.equal(guard.tryBegin(), null);
    session.release();
    assert.equal(guard.tryBegin(), null);
  });

  it('cancelled logout session cannot confirm later', () => {
    const guard = createLogoutDialogGuard();
    const session = guard.tryBegin();
    session.release();
    let calls = 0;
    assert.equal(
      session.confirm(() => {
        calls += 1;
      }),
      false
    );
    assert.equal(calls, 0);
  });

  it('old logout release cannot cancel a newer dialog', () => {
    const guard = createLogoutDialogGuard();
    const first = guard.tryBegin();
    first.release();
    const second = guard.tryBegin();
    first.release();
    assert.equal(guard.getSnapshot().dialogOpen, true);
    let calls = 0;
    assert.equal(
      second.confirm(() => {
        calls += 1;
      }),
      true
    );
    assert.equal(calls, 1);
  });
});

after(() => {
  console.log(`[assert-count] auth.guards.test.mjs=${getAssertionCount()}`);
});
