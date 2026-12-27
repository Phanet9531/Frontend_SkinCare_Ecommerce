import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import OrderProgress from '../../components/orders/OrderProgress';
import ErrorState from '../../components/feedback/ErrorState';
import { orderStep } from '../../utils/orderProgress';
import { Link } from 'react-router-dom';
import orderService from '../../services/orderService';
import { useTranslation } from '../../i18n/LanguageContext';
import { formatDate, formatOrderPrice } from '../../utils/formatters';
import Breadcrumbs from '../../components/navigation/Breadcrumbs';
import AccountNav from '../../components/navigation/AccountNav';
import EmptyState from '../../components/feedback/EmptyState';
import { Package, Truck, ChevronRight } from 'lucide-react';

export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const { t, language } = useTranslation();
  const { customer } = useAuth();
  const { data, isLoading: loading, error, refetch } = useQuery({
    queryKey: ['customer-orders', customer.id, page],
    queryFn: () => orderService.getOrders(page),
    gcTime: 0,
    refetchInterval: (query) => query.state.data?.data?.some((order) => {
      const step = orderStep(order);
      return step && step < 4;
    }) ? 30000 : false,
  });
  const orders = data?.data || [];
  const lastPage = data?.pagination?.last_page || 1;

  return (
    <div className="garden-page min-h-screen py-8 sm:py-12 md:py-16">
      <div className="container max-w-6xl mx-auto px-4">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: t('account.client_portal') || 'Client Portal', link: '/account/profile' },
            { label: t('account.order_history') || 'Order History' },
          ]}
        />

        {/* Global Account Navigation Bar */}
        <AccountNav />

        {/* Section Header */}
        <div className="mb-6">
          <h1 className="font-serif text-2xl sm:text-3xl font-normal text-pine mb-1">
            {t('account.my_orders') || 'Order History & Receipts'}
          </h1>
          <p className="text-xs sm:text-sm text-body font-normal">
            {t('account.orders_desc') || 'Review all fulfilled dispensations, live courier dispatches, and invoices.'}
          </p>
        </div>

        {/* Loading Skeletons */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-3xl bg-white border border-line p-6 h-28 animate-pulse shadow-xs" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title={t('account.my_orders')} message={t('order_tracking.load_error')} onRetry={() => refetch()} />
        ) : orders.length === 0 ? (
          <div className="botanical-panel rounded-3xl bg-white border border-line p-8 sm:p-12 shadow-xs text-center">
            <EmptyState
              icon={Package}
              title={t('account.no_orders_title') || 'No Orders Yet'}
              description={t('account.no_orders_desc') || 'Your dispensary order log is currently empty. Explore our catalog of active botanical formulations.'}
              actionText={t('account.explore_dispensary') || 'Explore Formulations'}
              actionLink="/shop"
            />
          </div>
        ) : (
          <div className="botanical-panel rounded-2xl bg-white border border-line overflow-hidden shadow-xs">
            <table className="block lg:table w-full text-left text-xs text-pine">
              <caption className="sr-only">{t('account.my_orders')}</caption>
              <thead className="hidden lg:table-header-group bg-[#F2F4EF] text-[#52644E]">
                <tr>
                  <th scope="col" className="p-5">{t('account.order_number')}</th>
                  <th scope="col" className="p-5 text-center w-[40%]">{t('order_tracking.order_timeline')}</th>
                  <th scope="col" className="p-5">{t('account.total_amount')}</th>
                  <th scope="col" className="p-5 text-right">{t('account.order_summary')}</th>
                </tr>
              </thead>
              <tbody className="block lg:table-row-group divide-y divide-line">
                {orders.map((order) => (
                  <tr key={order.id} className="grid grid-cols-2 lg:table-row hover:bg-[#FAFBF8]">
                    <th scope="row" className="p-4 sm:p-5 col-span-2 lg:whitespace-nowrap">
                      <Link to={`/account/orders/${order.id}`} className="font-bold text-sm hover:underline">
                        {order.invoice_number}
                      </Link>
                      <span className="block mt-1 font-normal text-body">
                        {formatDate(order.created_at, false, language)}
                      </span>
                      {order.tracking_number && orderStep(order) && (
                        <Link to={`/track?query=${encodeURIComponent(order.invoice_number)}`}
                              className="inline-flex items-center gap-1.5 mt-2 font-medium text-[#50674B] hover:underline">
                          <Truck size={14} /> {order.tracking_number}
                        </Link>
                      )}
                    </th>
                    <td className="col-span-2 text-center px-2 lg:p-4">
                      <OrderProgress order={order} compact />
                    </td>
                    <td className="p-4 sm:p-5">
                      <strong className="text-sm">{formatOrderPrice(order)}</strong>
                      <span className="block mt-1 capitalize text-body">
                        {order.payment_type} &middot; {order.payment_status}
                      </span>
                    </td>
                    <td className="p-4 sm:p-5 text-right self-center">
                      <Link to={`/account/orders/${order.id}`}
                            className="inline-flex items-center gap-1 rounded-full bg-pine hover:bg-[#52644E] text-white px-3 py-2 font-medium">
                        {t('account.view_details')} <ChevronRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {lastPage > 1 && (
              <nav className="flex justify-between items-center border-t border-line p-4 text-sm">
                <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {t('order_tracking.previous')}
                </button>
                <span>{page} / {lastPage}</span>
                <button className="btn btn-outline btn-sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
                  {t('order_tracking.next')}
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
