import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';

export default function NotFoundPage() {

  return (
    <div className="garden-page min-h-[75vh] flex items-center justify-center py-16 sm:py-24 px-4">
      <div className="container max-w-lg mx-auto text-center">
        {/* Monogram Badge */}
        <div className="w-16 h-16 rounded-full bg-mint text-forest border border-forest/20 flex items-center justify-center mx-auto mb-6 shadow-2xs">
          <Compass size={28} strokeWidth={1.6} />
        </div>

        {/* 404 Heading */}
        <span className="text-xs uppercase font-bold tracking-[0.16em] text-forest block mb-2">
          Dispensary Route Notice
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal text-pine mb-3 leading-tight">
          Formulation Not Located
        </h1>

        <p className="text-sm sm:text-base text-body max-w-md mx-auto mb-8 leading-relaxed font-normal">
          The skincare formulation, collection, or dispensary record you are seeking has been moved, reformulated, or archived.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-10">
          <Link
            to="/shop"
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-pine hover:bg-forest text-white text-xs sm:text-sm font-medium tracking-wide flex items-center justify-center gap-2 shadow-xs transition-all active:scale-[0.98]"
          >
            <span>Explore Clinical Catalog</span>
            <ArrowRight size={15} />
          </Link>

          <Link
            to="/"
            className="w-full sm:w-auto px-7 py-3.5 rounded-full border border-line hover:border-pine text-pine text-xs sm:text-sm font-medium tracking-wide flex items-center justify-center transition-all bg-white"
          >
            <span>Return to Boutique Homepage</span>
          </Link>
        </div>

        {/* Suggested Collections */}
        <div className="pt-6 border-t border-line text-xs text-muted">
          <span className="block mb-2">Popular Dispensary Collections:</span>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link to="/shop?category=Cleansers" className="text-forest hover:text-pine underline underline-offset-2">
              Gentle Cleansers
            </Link>
            <span>•</span>
            <Link to="/shop?category=Serums" className="text-forest hover:text-pine underline underline-offset-2">
              Active Antioxidant Serums
            </Link>
            <span>•</span>
            <Link to="/shop?category=Moisturizers" className="text-forest hover:text-pine underline underline-offset-2">
              Barrier Creams
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
