import test from 'node:test';
import assert from 'node:assert/strict';
import { cartMatchesOrder, isPaid, khqrConfirmed, noPaymentRequired, receiptState } from '../src/utils/paymentReceipt.js';

test('delayed confirmation only clears an unchanged cart', () => {
  const product = { product_id: 7, qty: 1 };
  const bundle = { bundle_id: 7, qty: 2 };
  const original = { items: [product, bundle] };
  assert.equal(cartMatchesOrder([bundle, product], original), true);
  assert.equal(cartMatchesOrder([product, { product_id: 7, qty: 2 }], original), false);
  assert.equal(cartMatchesOrder([product, { ...bundle, qty: 1 }], original), false);
  assert.equal(cartMatchesOrder([product, bundle, product], original), false);
  assert.equal(cartMatchesOrder([product], {}), false);
});

const order = {
  invoice_number: 'INV-42', payment_status: 'pending', final_total: 44.5,
  items: [{ product_name: 'Cleanser', qty: 2 }],
};

test('a zero balance is an order confirmation without a bank payment', () => {
  for (const final_total of [0, '0.00']) {
    const free = { ...order, final_total, payment_status: 'paid' };
    assert.equal(noPaymentRequired(free), true);
    assert.equal(isPaid(free), false);
  }
  for (const final_total of [null, undefined, '', '1.50', 0.01]) {
    assert.equal(noPaymentRequired({ final_total }), false);
  }
});

test('an order or an unverified payment never implies payment success', () => {
  assert.equal(isPaid(), false);
  assert.equal(isPaid({ ...order, payment_type: 'cash' }), false);
  for (const status of ['pending', 'failed', 'cancelled', 'expired', 'refunded']) {
    assert.equal(isPaid(order, { status, is_paid: false }), false);
  }
});

test('paid orders and restored KHQR confirmations both show a paid receipt', () => {
  assert.equal(isPaid({ ...order, payment_status: 'paid' }), true);
  for (const payment of [{ status: 'paid' }, { is_paid: true }]) {
    const state = receiptState(order, payment);
    assert.equal(isPaid(state.order, state.payment), true);
    assert.equal(state.invoiceNumber, order.invoice_number);
    assert.deepEqual(state.order.items, order.items);
  }
});

test('receipt history saves the payment reference without QR or banking details', () => {
  const state = receiptState(order, {
    status: 'paid', paid_at: '2026-12-23T08:00:00Z', transaction_reference: 'KHQR-42',
    qr_string: 'private', account_number: 'private', deep_link: 'private',
  });
  assert.deepEqual(state.payment, {
    is_paid: true, paid_at: '2026-12-23T08:00:00Z', transaction_reference: 'KHQR-42',
  });
});

test('KHQR confirmation must refer to the current payment and invoice', () => {
  const checkout = { ...order, id: 7 };
  const payment = { id: 81, order_id: 7, invoice_number: 'INV-42', is_paid: true, status: 'paid' };
  const paid = { verified: true, payment, order: { ...checkout, payment_status: 'paid' } };
  assert.equal(khqrConfirmed(paid, checkout, 81), true);
  assert.equal(khqrConfirmed(paid, checkout, 80), false);
  assert.equal(khqrConfirmed(paid, { ...checkout, id: 8 }, 81), false);
  assert.equal(khqrConfirmed(paid, { ...checkout, invoice_number: 'INV-43' }, 81), false);
  for (const changes of [
    { verified: false }, { order: checkout }, { payment: null }, { status: 'pending' },
    { payment: { ...payment, is_paid: false } }, { payment: { ...payment, status: 'refunded' } },
  ]) {
    assert.equal(khqrConfirmed({ ...paid, ...changes }, checkout, 81), false);
  }
});
