import { useId, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { BadgeCheck, Check, ChevronLeft, ChevronRight, LoaderCircle, MessageSquareText, Star, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../i18n/LanguageContext';
import catalogService from '../../services/catalogService';
import RatingDisplay from './RatingDisplay';
import './ProductReviews.css';

function ReviewForm({ productId, existing, onSaved }) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(existing?.rating || 0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const group = useId();
  const score = hover || rating;

  async function submit(event) {
    event.preventDefault();
    if (busy || !rating) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const result = await catalogService.submitReview(productId, {
        rating,
        title: fields.get('title').trim(),
        comment: fields.get('comment').trim(),
      });
      setSaved(true);
      onSaved(result);
    } catch (err) {
      setError(err.response?.status === 403 ? t('reviews.buy_first') : err.userMessage || t('reviews.failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setSaved(false)} className="review-form">
      <fieldset disabled={busy}>
        <legend>{t('product.your_rating')}</legend>
        <div className="review-picker" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map(value => (
            <label key={value} onMouseEnter={() => setHover(value)} data-lit={value <= score}>
              <input type="radio" name={group} value={value} checked={rating === value} required
                aria-label={t('reviews.score', { count: value })}
                onChange={() => { setRating(value); setHover(0); }} />
              <Star size={30} strokeWidth={1.65} fill={value <= score ? 'currentColor' : 'none'} aria-hidden="true" />
            </label>
          ))}
        </div>
        <span className="review-prompt" aria-live="polite">
          {score ? t('reviews.score', { count: score }) : t('reviews.choose')}
        </span>
        <label className="review-field">
          {t('product.review_title')}
          <input name="title" defaultValue={existing?.title || ''} maxLength={150} placeholder={t('reviews.headline_hint')} />
        </label>
        <label className="review-field">
          {t('product.review_comment')}
          <textarea name="comment" defaultValue={existing?.comment || ''} rows={4} maxLength={1000}
            placeholder={t('reviews.comment_hint')} />
        </label>
        {error && <p className="text-sm text-red-800" role="alert">{error}</p>}
        <button className="review-submit" type="submit" disabled={!rating || busy || saved}>
          {busy ? <LoaderCircle className="animate-spin" size={18} /> : <Check size={18} />}
          {busy ? t('product.submitting') : saved ? t('reviews.saved') : existing ? t('reviews.update') : t('product.submit_review')}
        </button>
        <span role="status" className="sr-only">{saved && t('reviews.saved')}</span>
      </fieldset>
    </form>
  );
}

function ReviewLoading({ query }) {
  const { t } = useTranslation();
  return query.isError ? (
    <div role="alert" className="text-sm text-body">
      {t('reviews.failed')}{' '}
      <button className="font-semibold underline" type="button" onClick={() => query.refetch()}>{t('reviews.retry')}</button>
    </div>
  ) : <div className="skeleton h-24" role="status" aria-label={t('common.loading')} />;
}

export function ReviewEditor({ productId, productName, onSaved, onClose }) {
  const { customer, isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const client = useQueryClient();
  const key = ['my-review', customer?.id, productId];
  const query = useQuery({
    queryKey: key,
    queryFn: () => catalogService.getMyReview(productId),
    enabled: isAuthenticated,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  function saved(result) {
    client.setQueryData(key, { can_review: true, review: result.data });
    client.invalidateQueries({ queryKey: ['product-reviews', productId] });
    onSaved(result);
  }

  return (
    <section className="review-editor botanical-panel">
      {onClose && <button type="button" className="review-close" aria-label={t('common.close')} onClick={onClose}><X size={19} /></button>}
      {query.data?.can_review && <span className="buyer-mark"><BadgeCheck size={15} />{t('product.verified_buyer')}</span>}
      <h2>{query.data?.review ? t('reviews.edit') : t('product.write_review')}</h2>
      {productName && <p className="review-product">{productName}</p>}
      {!isAuthenticated ? (
        <div className="text-sm text-body">
          <p>{t('product.login_to_review_desc')}</p>
          <Link className="review-submit" to="/login" state={{ from: location.pathname }}>{t('product.login_to_review')}</Link>
        </div>
      ) : !query.data ? <ReviewLoading query={query} /> : query.data.can_review ? (
        <ReviewForm key={customer.id} productId={productId} existing={query.data.review} onSaved={saved} />
      ) : <p className="text-sm text-body">{t('reviews.buy_first')}</p>}
    </section>
  );
}

export default function ProductReviews({ product, onSaved }) {
  const { t, language } = useTranslation();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['product-reviews', product.id, page],
    queryFn: () => catalogService.getReviews(product.id, page),
    staleTime: 0,
  });
  const { data: reviews, pagination, summary } = query.data || {};
  const total = summary?.reviews_count ?? product.reviews_count;

  return (
    <div className="review-layout">
      <ReviewEditor productId={product.id} onSaved={result => {
        setPage(1);
        onSaved(result);
      }} />
      <section className="review-list botanical-panel">
        <div className="review-overview">
          <h2>{t('product.tab_reviews', { count: total })}</h2>
          {total > 0 && <RatingDisplay rating={summary?.average_rating ?? product.average_rating} starSize={17} showCount={false} />}
        </div>
        {!reviews ? <ReviewLoading query={query} /> : !reviews.length ? (
          <div className="review-empty">
            <MessageSquareText size={28} />
            <strong>{t('product.no_reviews')}</strong>
            <p>{t('product.be_first_review')}</p>
          </div>
        ) : reviews.map(review => (
          <div key={review.id} className="review-entry">
            <div className="review-byline">
              <strong>{review.customer_name}</strong>
              {review.is_verified_purchase && <span className="buyer-mark"><BadgeCheck size={14} />{t('product.verified_buyer')}</span>}
              {review.reviewed_at && <time dateTime={review.reviewed_at}>
                {new Date(review.reviewed_at).toLocaleDateString(language, { dateStyle: 'medium' })}
              </time>}
            </div>
            <RatingDisplay rating={review.rating} starSize={14} showCount={false} />
            {review.title && <h3>{review.title}</h3>}
            {review.comment && <p>{review.comment}</p>}
          </div>
        ))}
        {pagination?.last_page > 1 && (
          <div className="review-pages">
            <button disabled={page === 1} onClick={() => setPage(page - 1)} aria-label={t('reviews.previous')}><ChevronLeft /></button>
            {page} / {pagination.last_page}
            <button disabled={page >= pagination.last_page} onClick={() => setPage(page + 1)} aria-label={t('reviews.next')}><ChevronRight /></button>
          </div>
        )}
      </section>
    </div>
  );
}
