// Older API responses contain only the sale status.
const stages = { pending: 1, confirmed: 1, processing: 2, shipped: 3, delivered: 4, completed: 4 };

export function orderStep(order) {
  if (!order || order.order_source === 'pos') return null;
  const status = order.status?.toLowerCase();
  if (['cancelled', 'void', 'returned', 'refunded'].includes(status)) return null;
  const step = order.fulfillment ? order.fulfillment.current_step : stages[status];
  return Number.isInteger(step) && step >= 1 && step <= 4 ? step : null;
}

export function refreshOrder(query) {
  const step = orderStep(query.state.data);
  return step && step < 4 ? 30000 : false;
}
