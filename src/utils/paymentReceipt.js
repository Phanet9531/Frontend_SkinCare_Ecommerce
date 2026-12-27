// A delayed transfer may settle after the customer has started a different cart.
export function cartMatchesOrder(cart, order) {
  const purchased = order?.items;
  if (!cart?.length || cart.length !== purchased?.length) return false;
  const keys = items => items.map(({ bundle_id, product_id, qty }) =>
    JSON.stringify([bundle_id ? 'bundle' : 'product', Number(bundle_id || product_id), Number(qty)])
  ).sort();
  const expected = keys(purchased);
  return keys(cart).every((key, index) => key === expected[index]);
}

export function noPaymentRequired(order) {
  const amount = order?.final_total ?? order?.total;
  return amount != null && String(amount).trim() !== '' && Number(amount) === 0;
}

export function isPaid(order, payment) {
  if (noPaymentRequired(order)) return false;
  return order?.payment_status === 'paid' || payment?.is_paid === true ||
    ['paid', 'completed'].includes(payment?.status);
}

// A successful HTTP response can also mean that the invoice is still pending.
export function khqrConfirmed(result, order, paymentId) {
  const payment = result?.payment;
  if (!payment?.id || !order?.invoice_number || result.verified === false) return false;
  if (paymentId != null && String(payment.id) !== String(paymentId)) return false;
  if (payment.invoice_number !== order.invoice_number) return false;
  if (payment.order_id != null && String(payment.order_id) !== String(order.id)) return false;
  if (result.order && (result.order.invoice_number !== order.invoice_number ||
      result.order.payment_status !== 'paid' || String(result.order.id) !== String(order.id))) return false;
  if (result.status && !['paid', 'completed'].includes(result.status)) return false;
  return payment.is_paid !== false && ['paid', 'completed'].includes(payment.status);
}

// Only carry receipt metadata into browser history. Never retain QR payloads or bank account details.
export function receiptState(order, payment) {
  return {
    order,
    invoiceNumber: order.invoice_number || payment?.invoice_number,
    payment: payment && {
      is_paid: isPaid(order, payment),
      paid_at: payment.paid_at,
      transaction_reference: payment.transaction_reference || payment.transaction_hash,
    },
  };
}
