import assert from 'node:assert/strict';
import test from 'node:test';
import { returnCopy, returnState } from '../src/lib/payment-return.ts';
import { notifyBillingChange, watchBillingChanges } from '../src/lib/checkout-return.ts';

test('a verified checkout only invalidates usage for other tabs of its owner', { timeout: 3000 }, async () => {
  const changes: string[] = [];
  let stopOwner = () => {};
  const stopOther = watchBillingChanges('another-user', () => changes.push('other'));
  const next = new Promise<void>(resolve => {
    stopOwner = watchBillingChanges('buyer', () => {
      changes.push('buyer');
      resolve();
    });
  });
  try {
    notifyBillingChange('buyer');
    await next;
    stopOwner();
    const done = new Promise<void>(resolve => {
      const stop = watchBillingChanges('buyer', () => { stop(); resolve(); });
    });
    notifyBillingChange('buyer');
    await done;
    assert.deepEqual(changes, ['buyer']);
  } finally {
    stopOther();
    stopOwner();
  }
});

test('an existing Pro plan never confirms an unverified or pending checkout', () => {
  assert.equal(returnState(null, 'pro'), 'legacy');
  assert.equal(returnState(null, 'free'), 'pending');
  for (const status of ['pending', 'failed', 'refunded', 'review'] as const) {
    assert.equal(returnState({ sku: 'pro_pass', status }, 'pro'), status);
  }
});

test('confirmed purchases distinguish credits from active and expired Pro', () => {
  assert.equal(returnState({ sku: 'image_credits_300', status: 'fulfilled' }, 'free'), 'credits');
  assert.equal(returnState({ sku: 'image_credits_300', status: 'fulfilled' }, 'pro'), 'credits');
  for (const sku of ['pro_pass', 'recurring'] as const) {
    assert.equal(returnState({ sku, status: 'fulfilled' }, 'free'), 'legacy');
    assert.equal(returnState({ sku, status: 'fulfilled' }, 'pro'), 'pro');
  }
  for (const copy of Object.values(returnCopy)) {
    assert.match(copy.credits, /300/);
    assert.notEqual(copy.pending, copy.pro);
    assert.ok(copy.review && copy.review !== String(copy.refunded));
  }
});
