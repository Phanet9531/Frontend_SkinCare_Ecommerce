import test from 'node:test';
import assert from 'node:assert/strict';
import { orderStep, refreshOrder } from '../src/utils/orderProgress.js';

test('payment confirmation and an assigned tracking number do not imply dispatch', () => {
  const order = { status: 'confirmed', payment_status: 'paid', tracking_number: 'TRK-123' };
  assert.equal(orderStep(order), 1);
  assert.equal(orderStep({ ...order, fulfillment: { current_step: 2 } }), 2);
});

test('older orders use the same four stages', () => {
  const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'completed'];
  assert.deepEqual(statuses.map(status => orderStep({ status })), [1, 1, 2, 3, 4, 4]);
});

test('closed orders, POS receipts and unknown statuses have no active stage', () => {
  for (const status of ['cancelled', 'returned', 'void', 'refunded', 'other']) {
    assert.equal(orderStep({ status }), null);
  }
  assert.equal(orderStep({ order_source: 'pos', status: 'completed' }), null);
  assert.equal(orderStep({ status: 'returned', fulfillment: { current_step: 4 } }), null);
});

test('active tracking refreshes until the order closes', () => {
  const interval = status => refreshOrder({ state: { data: { status } } });
  assert.equal(interval('shipped'), 30000);
  assert.equal(interval('delivered'), false);
  assert.equal(interval('cancelled'), false);
});
