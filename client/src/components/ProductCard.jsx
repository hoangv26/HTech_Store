import { productImage } from '../lib/productImage';
import { useState } from 'react';
import { Star, ShoppingCart, Sparkles, Eye, MapPin, Check } from 'lucide-react';
import { formatVnd } from '../lib/api';

const CONDITION_BADGE = {
  new: { label: 'Mới 100%', className: 'bg-emerald-600/90 text-white' },
  used: { label: 'Hàng cũ', className: 'bg-amber-500/95 text-white' },
  warranty_return: { label: 'Đổi trả BH', className: 'bg-violet-600/95 text-white' },
};

const FALLBACK_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" fill="none"><rect width="600" height="420" fill="#f1f5f9"/><rect x="210" y="130" width="180" height="120" rx="16" fill="#cbd5e1"/><text x="300" y="300" font-family="sans-serif" font-size="22" font-weight="600" fill="#64748b" text-anchor="middle">HTech</text></svg>`
  );

export default function ProductCard({ product, onView, onAddToCart, compact = false, selectedStoreLabel = '' }) {
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = () => {
    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };
  const discount =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const topSpecs = !compact && product.specs ? Object.entries(product.specs).slice(0, 2) : [];

  return (
    <article className="group bg-white rounded-3xl border border-slate-200/80 hover:border-indigo-300/90 hover:shadow-[0_14px_34px_-12px_rgba(79,70,229,0.2)] transition-all duration-300 overflow-hidden flex flex-col">
      {/* Image stage */}
      <div className="relative p-2 pb-0">
        <button
          onClick={() => onView(product)}
          className="relative block w-full overflow-hidden rounded-xl bg-white aspect-square sm:aspect-[4/3] pt-6 px-1 sm:pt-5 sm:px-3 cursor-pointer"
        >
          <img
            src={productImage(product) || FALLBACK_IMG}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMG;
            }}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

          {/* Badges */}
          <div className="absolute top-1 left-1 flex flex-wrap gap-1.5">
            {discount > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 text-xs font-bold">
                -{discount}%
              </span>
            )}
            {product.activeCondition && product.activeCondition !== 'new' && CONDITION_BADGE[product.activeCondition] ? (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm ${CONDITION_BADGE[product.activeCondition].className}`}>
                {CONDITION_BADGE[product.activeCondition].label}
              </span>
            ) : null}
          </div>

          {product.stock <= 5 && product.stock > 0 && (
            <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full bg-amber-500/95 text-white text-[10px] font-bold shadow-sm">
              Còn {product.stock} chiếc
            </span>
          )}

          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-slate-800 text-[11px] font-bold shadow-sm opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
            <Eye className="w-3 h-3 text-indigo-600" />
            Xem nhanh
          </span>
        </button>
      </div>

      {/* Content */}
      <div className="p-2.5 sm:p-4 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] mb-1.5">
          <span className="font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
            {product.brand}
          </span>
          {product.reviewsCount > 0 && <span className="inline-flex items-center gap-1 font-bold text-slate-700">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {product.rating}
            <span className="hidden sm:inline font-medium text-slate-500">({product.reviewsCount})</span>
          </span>}
        </div>

        <button
          onClick={() => onView(product)}
          className="text-left font-bold text-[13px] sm:text-[15px] text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2 leading-snug cursor-pointer"
        >
          {product.name}
        </button>

        {!compact && (
          <p className="mt-1.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {product.shortDesc}
          </p>
        )}

        {/* Micro spec pills */}
        {topSpecs.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {topSpecs.map(([k, v]) => (
              <span
                key={k}
                className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-semibold truncate max-w-full"
              >
                {v}
              </span>
            ))}
          </div>
        )}

        {/* AI Match Reason badge */}
        {product.matchReasons && product.matchReasons.length > 0 && (
          <div className="mt-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-indigo-50 to-sky-50 text-indigo-700 border border-indigo-100 text-[11px] font-semibold w-fit max-w-full">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span className="truncate">{product.matchReasons[0]}</span>
          </div>
        )}

        {/* Store availability & condition summary */}
        {!compact && product.activeStock != null && (
          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 font-semibold truncate ${
                product.inStockAtStore !== false ? 'text-emerald-600' : 'text-rose-500'
              }`}
            >
              <MapPin className="w-3 h-3 shrink-0" />
              {selectedStoreLabel
                ? product.inStockAtStore !== false
                  ? `Còn ${product.activeStock} ở ${selectedStoreLabel}`
                  : `Hết ở ${selectedStoreLabel}`
                : `Còn ${product.activeStock ?? product.stock} chiếc toàn quốc`}
            </span>
          </div>
        )}

        {/* Price & Action */}
        <div className="mt-auto pt-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[14px] sm:text-[17px] font-extrabold text-indigo-700 leading-none">
              {formatVnd(product.price)}
            </div>
            {discount > 0 ? (
              <div className="text-[11px] text-slate-400 line-through mt-1">
                {formatVnd(product.originalPrice)}
              </div>
            ) : (
              <div className="text-[10px] text-emerald-600 font-semibold mt-1">
                {product.activeCondition === 'used' ? 'Đã qua sử dụng' : 'Sẵn hàng'}
              </div>
            )}
          </div>
          <button
            disabled={product.stock <= 0}
            onClick={handleAdd}
            className={`inline-flex items-center justify-center gap-1.5 max-sm:w-full px-3 py-2.5 rounded-xl disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-all cursor-pointer shrink-0 shadow-xs ${
              justAdded ? 'bg-emerald-600 scale-95' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
            {product.stock > 0 ? (justAdded ? 'Đã thêm' : 'Thêm') : 'Hết'}
          </button>
        </div>
      </div>
    </article>
  );
}
