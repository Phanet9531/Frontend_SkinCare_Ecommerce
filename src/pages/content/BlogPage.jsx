import apiClient from '../../services/api';
import BotanicalDialog from '../../components/common/BotanicalDialog';
import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/LanguageContext';
import {
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  FlaskConical,
  Search,
  CheckCircle2,
  X,
  Share2,
  Check,
  Bookmark,
} from 'lucide-react';
import { resolveImageUrl, handleImageError } from '../../utils/imageUrl';

const FALLBACK_IMAGE = resolveImageUrl('brand-story.jpg');

const ARTICLES = [
  {
    id: 1,
    title: 'The Dermal Barrier Architecture: Why Acid Mantle pH Matters',
    category: 'Dermatology',
    excerpt:
      'How the stratum corneum and natural skin lipids protect against irritation and dehydration when kept at a balanced physiological pH.',
    readTime: '4 min read',
    date: 'Nov 3, 2026',
    author: 'Dr. S. Vance, Formulation Chemist',
    image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=80',
    featured: true,
    keyTakeaway:
      'Maintaining surface acidity between pH 4.7 and 5.5 supports the enzymes responsible for natural ceramide production.',
    content: `The outer layer of your skin acts like a protective brick wall: skin cells are the bricks, held together by natural lipids including ceramides, cholesterol, and fatty acids.

When harsh cleansers raise your skin surface pH above 5.5, two unhelpful shifts happen:
1. Protective barrier junctions break down faster than normal.
2. Natural lipid-building enzymes slow down, leaving skin feeling tight and reactive.

Our dispensary guidelines recommend buffering daily cleansers and hydrating essences to pH 4.7 – 5.2 so your skin stays calm and resilient.`,
    relatedProducts: [
      { name: 'Cetaphil Gentle Skin Cleanser', path: '/shop?search=cetaphil' },
      { name: 'La Roche-Posay Toleriane Cleanser', path: '/shop?search=toleriane' },
    ],
  },
  {
    id: 2,
    title: 'Morning vs. Evening Active Scheduling: Avoiding Barrier Burnout',
    category: 'Routines',
    excerpt:
      'A practical routine guide to pairing Vitamin C in the morning with retinoids and exfoliants at night without redness.',
    readTime: '3 min read',
    date: 'Oct 28, 2026',
    author: 'Elena Rostova, Dermal Specialist',
    image: 'https://images.unsplash.com/photo-1608248597359-5433246872a9?auto=format&fit=crop&w=900&q=80',
    keyTakeaway:
      'Use antioxidant protection in the morning and reserve exfoliants or retinoids for separate evening nights.',
    content: `Layering too many strong actives in the same routine is the most common reason for sudden sensitivity.

Simple daily rotation:
• Morning (Protect): Gentle cleanser, antioxidant Vitamin C serum, lightweight ceramide moisturizer, and broad-spectrum SPF 50+.
• Evening (Repair): Gentle cleanse followed by alternating nights of retinoids, BHA exfoliants, or soothing hydration recovery.`,
    relatedProducts: [
      { name: 'SkinCeuticals C E Ferulic', path: '/shop?search=skinceuticals' },
      { name: "Paula's Choice 2% BHA Liquid Exfoliant", path: '/shop?search=paula' },
    ],
  },
  {
    id: 3,
    title: 'Niacinamide, Azelaic Acid & Centella: Calming Redness Together',
    category: 'Ingredients',
    excerpt:
      'Why pairing Vitamin B3 with soothing Centella Asiatica and Azelaic Acid helps visibly calm uneven tone and blemishes.',
    readTime: '3 min read',
    date: 'Oct 20, 2026',
    author: 'Dispensary Lab Panel',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80',
    keyTakeaway:
      'Combining Niacinamide with Centella Asiatica calms visible redness while helping fade post-blemish marks gently.',
    content: `Niacinamide supports healthy skin barrier energy and balanced oil production. Paired with 10% Azelaic Acid and Centella Asiatica extract, this trio targets redness from multiple angles:
• Softens post-blemish dark spots gradually.
• Calms flushed, sensitive cheeks without stinging.
• Keeps pores clear without stripping moisture.`,
    relatedProducts: [
      { name: 'The Ordinary Niacinamide 10% + Zinc 1%', path: '/shop?search=niacinamide' },
      { name: 'Naturium Azelaic Topical Acid 10%', path: '/shop?search=azelaic' },
    ],
  },
  {
    id: 4,
    title: 'Multi-Weight Hyaluronic Acid: How Hydration Reaches Deeper',
    category: 'Ingredients',
    excerpt:
      'Understanding how large and micro-sized hyaluronic acid molecules work together to plump fine dehydration lines.',
    readTime: '3 min read',
    date: 'Oct 15, 2026',
    author: 'Dispensary Lab Panel',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=900&q=80',
    keyTakeaway:
      'Combining multiple molecular weights hydrates both the surface and upper epidermal layers for lasting softness.',
    content: `Not all hyaluronic acid feels or behaves the same on skin:
• High Molecular Weight: Forms a breathable cushion on top of skin to prevent moisture loss.
• Medium Molecular Weight: Boosts softness in the outer stratum corneum.
• Low Molecular Weight: Absorbs easily into the upper skin layers for bounce without stickiness.`,
    relatedProducts: [
      { name: 'Torriden Dive-In Low Molecular Hyaluronic Acid', path: '/shop?search=torriden' },
    ],
  },
  {
    id: 5,
    title: 'Mineral vs. Chemical Sunscreens in Warm, Humid Weather',
    category: 'Formulations',
    excerpt:
      'Choosing breathable UV protection that stays comfortable in tropical humidity without leaving a heavy white cast.',
    readTime: '3 min read',
    date: 'Oct 8, 2026',
    author: 'Dr. S. Vance, Formulation Chemist',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80',
    keyTakeaway:
      'Non-nano zinc suits reactive skin, while modern hybrid filters feel weightless under makeup in humid climates.',
    content: `In warm, humid weather, sunscreen needs to resist sweat while still feeling light enough for daily wear. Non-nano Zinc Oxide gently reflects UV light for sensitive skin, whereas modern photostable organic filters absorb smoothly with zero white cast.`,
    relatedProducts: [
      { name: 'Beauty of Joseon Relief Sun: Rice + Probiotics', path: '/shop?search=joseon' },
    ],
  },
  {
    id: 6,
    title: 'Cold-Process Extraction: Protecting Delicate Plant Antioxidants',
    category: 'Formulations',
    excerpt:
      'Why low-temperature botanical processing preserves green tea polyphenols and calming plant nutrients far better than heat.',
    readTime: '3 min read',
    date: 'Sep 29, 2026',
    author: 'Dispensary Lab Panel',
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80',
    keyTakeaway:
      'Heat-free extraction preserves up to 94% of natural antioxidant polyphenols that traditional boiling destroys.',
    content: `Delicate plant compounds such as green tea EGCG and calming Centella triterpenes break down quickly under high heat. Cold processing protects their natural potency so every drop delivers real soothing benefits.`,
    relatedProducts: [
      { name: 'Beauty of Joseon Glow Serum : Propolis + Niacinamide', path: '/shop?search=glow' },
    ],
  },
  {
    id: 7,
    title: 'Simple 3-Step Barrier Recovery Routine After Over-Exfoliation',
    category: 'Routines',
    excerpt:
      'How to pause harsh acids, simplify your routine for 14 days, and rebuild calm hydration when skin feels tight or sensitized.',
    readTime: '4 min read',
    date: 'Sep 18, 2026',
    author: 'Elena Rostova, Dermal Specialist',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=80',
    keyTakeaway:
      'Pause exfoliating acids for two weeks and focus strictly on gentle cleansing, ceramide cream, and daily SPF.',
    content: `When skin suddenly stings with products that used to feel fine, it is signaling a compromised moisture barrier.

For 14 days, keep your routine minimal:
1. Cleanse with lukewarm water and a non-foaming pH 5.5 wash.
2. Apply hydrating serum on slightly damp skin.
3. Seal with a ceramide-rich barrier moisturizer morning and night, plus gentle sunscreen every morning.`,
    relatedProducts: [
      { name: 'CeraVe Hydrating Facial Cleanser', path: '/shop?search=cerave' },
    ],
  },
];

const CATEGORIES = ['All', 'Dermatology', 'Ingredients', 'Formulations', 'Routines'];

export default function BlogPage() {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);

  const toggleBookmark = (id, e) => {
    if (e) e.stopPropagation();
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const featuredArticle = useMemo(
    () => ARTICLES.find((a) => a.featured) || ARTICLES[0],
    []
  );

  const showFeaturedBanner =
    selectedCategory === 'All' && !searchQuery.trim() && !showBookmarksOnly;

  const filteredArticles = useMemo(() => {
    return ARTICLES.filter((article) => {
      if (showFeaturedBanner && article.id === featuredArticle.id) {
        return false;
      }
      if (showBookmarksOnly && !bookmarkedIds.includes(article.id)) {
        return false;
      }
      const matchesCategory =
        selectedCategory === 'All' || article.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.author.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery, showBookmarksOnly, bookmarkedIds, showFeaturedBanner, featuredArticle]);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (sending || !subscribedEmail.trim()) return;
    setSending(true);
    setSubscriptionError('');
    try {
      await apiClient.post('/store/newsletter', { email: subscribedEmail.trim() }, { timeout: 20000 });
      setIsSubscribed(true);
      setSubscribedEmail('');
    } catch (error) {
      setSubscriptionError(error.userMessage || 'Could not subscribe. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="garden-page min-h-screen py-10 sm:py-14 md:py-16">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ─── 1. CLEAN JOURNAL HEADER ─── */}
        <header className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-mint border border-forest/20 text-forest text-[11px] font-semibold tracking-wider uppercase mb-3">
            <BookOpen size={12} className="text-forest" />
            <span>Skincare Journal</span>
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold text-pine tracking-tight leading-[1.15] mb-3">
            {t('blog.title_part1') || 'The Dermal'}{' '}
            <span className="text-forest">
              {t('blog.title_part2') || 'Compendium'}
            </span>
          </h1>
          <p className="text-sm sm:text-base text-body leading-relaxed">
            Practical guides on ingredients, routines, and healthy skin barrier care.
          </p>
        </header>

        {/* ─── 2. SINGLE CLEAN FILTER + SEARCH BAR ─── */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-6 mb-9 border-b border-line">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat && !showBookmarksOnly;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setShowBookmarksOnly(false);
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-pine text-white'
                      : 'bg-white border border-line text-body hover:text-pine hover:border-forest/50'
                  }`}
                >
                  {cat === 'All' ? (t('common.all') || 'All') : cat}
                </button>
              );
            })}

            {bookmarkedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setShowBookmarksOnly(!showBookmarksOnly)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  showBookmarksOnly
                    ? 'bg-forest text-white'
                    : 'bg-white border border-line text-forest hover:border-forest'
                }`}
              >
                <Bookmark size={12} />
                <span>Saved ({bookmarkedIds.length})</span>
              </button>
            )}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles or topics..."
              className="w-full pl-9 pr-8 py-2.5 rounded-full bg-white border border-line text-xs text-pine placeholder-muted focus:outline-none focus:border-forest transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-pine cursor-pointer"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* ─── 3. FEATURED EDITORIAL STORY ─── */}
        {showFeaturedBanner && featuredArticle && (
          <article
            tabIndex={0}
                onKeyDown={e => { if (e.target === e.currentTarget && e.key === 'Enter') setActiveArticle(featuredArticle); }}
                onClick={() => setActiveArticle(featuredArticle)}
            className="group mb-10 rounded-3xl bg-white border border-line overflow-hidden shadow-2xs hover:shadow-md transition-all duration-300 cursor-pointer"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 bg-sage aspect-[16/10] lg:aspect-auto lg:h-[340px] overflow-hidden">
                <img
                  src={resolveImageUrl(featuredArticle.image)}
                  alt={featuredArticle.title}
                  className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-500"
                  onError={(e) => handleImageError(e, FALLBACK_IMAGE)}
                />
              </div>

              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2.5 text-xs mb-3">
                    <span className="px-3 py-1 rounded-full bg-mint text-forest font-semibold text-[11px]">
                      Featured • {featuredArticle.category}
                    </span>
                    <span className="text-muted inline-flex items-center gap-1 text-[11px]">
                      <Clock size={12} />
                      {featuredArticle.readTime}
                    </span>
                  </div>

                  <h2 className="font-serif text-xl sm:text-2xl lg:text-[1.75rem] font-semibold text-pine group-hover:text-forest transition-colors leading-snug mb-3">
                    {featuredArticle.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-body leading-relaxed mb-6">
                    {featuredArticle.excerpt}
                  </p>
                </div>

                <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <div className="font-medium text-pine">{featuredArticle.author}</div>
                    <div className="text-[11px] text-muted">{featuredArticle.date}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => toggleBookmark(featuredArticle.id, e)}
                      className={`p-2 rounded-full border transition-colors cursor-pointer ${
                        bookmarkedIds.includes(featuredArticle.id)
                          ? 'bg-forest text-white border-forest'
                          : 'bg-white border-line text-muted hover:text-pine'
                      }`}
                      aria-label="Save article"
                    >
                      <Bookmark size={14} />
                    </button>
                    <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-pine group-hover:bg-forest text-white text-xs font-semibold transition-colors">
                      <span>Read Article</span>
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        )}

        {/* ─── 4. CLEAN 3-COLUMN ARTICLE GRID ─── */}
        {filteredArticles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                tabIndex={0}
                onKeyDown={e => { if (e.target === e.currentTarget && e.key === 'Enter') setActiveArticle(article); }}
                onClick={() => setActiveArticle(article)}
                className="group bg-white rounded-2xl border border-line overflow-hidden shadow-2xs hover:shadow-md hover:-translate-y-1 transition-all duration-200 flex flex-col cursor-pointer"
              >
                <div className="relative aspect-[16/10] bg-sage overflow-hidden">
                  <img
                    src={resolveImageUrl(article.image)}
                    alt={article.title}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    onError={(e) => handleImageError(e, FALLBACK_IMAGE)}
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-forest text-[10px] font-semibold tracking-wide uppercase border border-line">
                    {article.category}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => toggleBookmark(article.id, e)}
                    className={`absolute top-3 right-3 p-1.5 rounded-full transition-colors cursor-pointer ${
                      bookmarkedIds.includes(article.id)
                        ? 'bg-forest text-white'
                        : 'bg-white/90 text-muted hover:text-pine'
                    }`}
                    aria-label="Bookmark article"
                  >
                    <Bookmark size={13} />
                  </button>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-muted mb-2">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} />
                        {article.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} />
                        {article.readTime}
                      </span>
                    </div>

                    <h3 className="font-serif text-base sm:text-lg font-semibold text-pine group-hover:text-forest transition-colors leading-snug mb-2 line-clamp-2">
                      {article.title}
                    </h3>

                    <p className="text-xs sm:text-[13px] text-body leading-relaxed line-clamp-2 mb-4">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-line flex items-center justify-between text-xs">
                    <span className="text-[11px] text-muted truncate max-w-[160px]">
                      {article.author.split(',')[0]}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-forest group-hover:text-pine transition-colors">
                      <span>Read</span>
                      <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="botanical-panel text-center py-14 bg-white rounded-3xl border border-line p-8 max-w-md mx-auto mb-14">
            <BookOpen size={36} className="mx-auto text-muted mb-3" />
            <h3 className="font-serif text-lg font-semibold text-pine mb-1.5">
              No Articles Found
            </h3>
            <p className="text-xs sm:text-sm text-body mb-5">
              No articles match your current filter. Try clearing your search or switching categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setShowBookmarksOnly(false);
              }}
              className="px-6 py-2.5 rounded-full bg-pine hover:bg-forest text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* ─── 5. CLEAN NEWSLETTER STRIP ─── */}
        <section className="rounded-3xl bg-pine text-white p-8 sm:p-11 text-center">
          <div className="max-w-lg mx-auto">
            <span className="text-[11px] tracking-widest uppercase text-[#B9C6B6] block mb-2 font-semibold">
              Dispensary Newsletter
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white mb-2.5">
              Skincare Notes in Your Inbox
            </h2>
            <p className="text-xs sm:text-sm text-[#DCE2DA] mb-6 leading-relaxed">
              Get practical ingredient guides and new formula announcements every two weeks.
            </p>

            {subscriptionError && <p role="alert" className="mb-3 text-sm text-white">{subscriptionError}</p>}
              {isSubscribed ? (
              <div className="px-5 py-3 rounded-full bg-white/15 border border-white/25 text-white text-xs font-medium inline-flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[#86EFAC]" />
                <span>Your subscription request has been saved.</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="flex flex-col sm:flex-row items-center gap-2.5 max-w-md mx-auto"
              >
                <input
                  type="email"
                  required
                  value={subscribedEmail}
                  onChange={(e) => setSubscribedEmail(e.target.value)}
                  placeholder="Enter your email address..."
                  className="w-full px-5 py-3 rounded-full bg-white/10 focus:bg-white/15 border border-white/20 focus:border-white text-white placeholder-white/60 text-xs focus:outline-none transition-colors"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full sm:w-auto px-7 py-3 rounded-full bg-white text-pine hover:bg-mint text-xs font-semibold tracking-wide transition-colors whitespace-nowrap cursor-pointer"
                >
                  {sending ? 'Subscribing…' : 'Subscribe'}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* ─── CLEAN ARTICLE READER MODAL ─── */}
      {activeArticle && (
        <BotanicalDialog label={activeArticle.title} onClose={() => setActiveArticle(null)}>
          <div
            className="article-reader bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-line p-6 sm:p-8 relative animate-[modalPop_0.2s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="px-3 py-1 rounded-full bg-mint text-forest text-[11px] font-semibold">
                {activeArticle.category}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleBookmark(activeArticle.id)}
                  className={`p-2 rounded-full border transition-colors cursor-pointer ${
                    bookmarkedIds.includes(activeArticle.id)
                      ? 'bg-forest text-white border-forest'
                      : 'bg-cream border-line text-body hover:text-pine'
                  }`}
                  aria-label="Bookmark article"
                >
                  <Bookmark size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="p-2 rounded-full bg-cream border border-line text-body hover:text-pine transition-colors cursor-pointer"
                  aria-label="Copy link"
                >
                  {copiedLink ? <Check size={14} className="text-forest" /> : <Share2 size={14} />}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="p-2 rounded-full bg-cream border border-line text-body hover:text-pine transition-colors cursor-pointer"
                  aria-label="Close article"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-pine mb-2.5 leading-snug">
              {activeArticle.title}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted pb-4 mb-5 border-b border-line">
              <span className="font-medium text-body">{activeArticle.author}</span>
              <span>•</span>
              <span>{activeArticle.date}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {activeArticle.readTime}
              </span>
            </div>

            {activeArticle.keyTakeaway && (
              <div className="p-4 rounded-2xl bg-mint border border-forest/20 mb-5 text-xs sm:text-sm text-pine">
                <div className="flex items-center gap-1.5 font-semibold text-forest text-xs mb-1">
                  <CheckCircle2 size={14} />
                  <span>Key Takeaway</span>
                </div>
                <p className="leading-relaxed">{activeArticle.keyTakeaway}</p>
              </div>
            )}

            <div className="rounded-2xl overflow-hidden aspect-[16/9] mb-6 bg-sage">
              <img
                src={resolveImageUrl(activeArticle.image)}
                alt={activeArticle.title}
                className="w-full h-full object-cover"
                onError={(e) => handleImageError(e, FALLBACK_IMAGE)}
              />
            </div>

            <div className="text-[#495248] leading-relaxed whitespace-pre-line mb-6 text-sm sm:text-[15px]">
              {activeArticle.content}
            </div>

            {activeArticle.relatedProducts && activeArticle.relatedProducts.length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-cream border border-line">
                <h4 className="font-serif text-sm font-semibold text-pine mb-2.5 flex items-center gap-2">
                  <FlaskConical size={14} className="text-forest" />
                  <span>Recommended Products</span>
                </h4>
                <div className="flex flex-wrap gap-2">
                  {activeArticle.relatedProducts.map((p) => (
                    <Link
                      key={p.name}
                      to={p.path}
                      onClick={() => setActiveArticle(null)}
                      className="px-3.5 py-1.5 rounded-full bg-white border border-line hover:border-forest text-xs font-medium text-pine hover:text-forest transition-colors no-underline"
                    >
                      {p.name} &rarr;
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </BotanicalDialog>
      )}
    </div>
  );
}
