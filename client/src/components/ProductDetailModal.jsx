import { brandText } from '../lib/brand';
import { productImage } from '../lib/productImage';
import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Star,
  ShoppingCart,
  Sparkles,
  Phone,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Check,
} from 'lucide-react';
import { apiFetch, formatVnd, getSessionId } from '../lib/api';
import { formatPhone } from './StoreModal';
import InstallmentModal from './InstallmentModal';

const CONDITIONS = [
  { id: 'new', label: 'Hàng mới 100%', short: 'Mới' },
  { id: 'used', label: 'Hàng cũ', short: 'Cũ' },
  { id: 'warranty_return', label: 'Đổi trả BH', short: 'Đổi trả' },
];

function buildGroupedSpecs(product) {
  const raw = product?.specs && typeof product.specs === 'object' ? product.specs : {};
  const entries = Object.entries(raw);
  const find = (...keys) => {
    for (const k of keys) {
      const hit = entries.find(([ek]) => ek.toLowerCase().includes(k.toLowerCase()));
      if (hit) return hit[1];
    }
    return '';
  };

  const slug = product?.categorySlug || '';
  const groups = [];
  const usedKeys = new Set();
  const pick = (...keys) => {
    for (const k of keys) {
      const hit = entries.find(([ek]) => ek.toLowerCase().includes(k.toLowerCase()) && !usedKeys.has(ek));
      if (hit) {
        usedKeys.add(hit[0]);
        return hit[1];
      }
    }
    return '';
  };
  const compactRows = (rows) => rows.filter(([, v]) => v && String(v).trim() !== '' && v !== 'Đang cập nhật');

  if (slug === 'smartphone') {
    groups.push(
      {
        title: 'Màn hình & Hiển thị',
        rows: compactRows([
          ['Màn hình', pick('màn hình', 'display')],
          ['Tần số quét', pick('tần số', 'hz')],
          ['Độ sáng', pick('độ sáng')],
          ['Kính bảo vệ', pick('kính')],
        ]),
      },
      {
        title: 'Hiệu năng & Bộ nhớ',
        rows: compactRows([
          ['Vi xử lý (Chip)', pick('chip', 'cpu')],
          ['RAM', pick('ram')],
          ['Bộ nhớ trong', pick('bộ nhớ', 'rom', 'dung lượng')],
          ['Hệ điều hành', pick('hệ điều hành', 'os')],
          ['Màu sắc', pick('màu', 'color')],
        ]),
      },
      {
        title: 'Camera & Quay phim',
        rows: compactRows([
          ['Camera sau', pick('camera sau', 'camera')],
          ['Camera trước', pick('camera trước', 'selfie')],
          ['Quay video', pick('quay', 'video')],
        ]),
      },
      {
        title: 'Pin, Kết nối & Thiết kế',
        rows: compactRows([
          ['Pin & Sạc', pick('pin', 'battery', 'sạc')],
          ['Kháng nước / bụi', pick('kháng nước', 'ip')],
          ['Kết nối', pick('kết nối', 'wifi', '5g')],
          ['Chất liệu / Trọng lượng', pick('trọng lượng', 'chất liệu')],
          ['Bảo hành', pick('bảo hành') || 'Chính hãng 12 tháng · 1 đổi 1 15 ngày'],
        ]),
      }
    );
  } else if (slug === 'laptop') {
    groups.push(
      {
        title: 'Vi xử lý & Đồ họa',
        rows: compactRows([
          ['CPU / Chip', pick('cpu', 'chip', 'vi xử lý')],
          ['GPU / Đồ họa', pick('gpu', 'đồ họa', 'card')],
          ['NPU / AI', pick('npu', 'ai')],
        ]),
      },
      {
        title: 'Bộ nhớ & Lưu trữ',
        rows: compactRows([
          ['RAM', pick('ram')],
          ['Ổ cứng', pick('ổ cứng', 'ssd')],
        ]),
      },
      {
        title: 'Màn hình & Thiết kế',
        rows: compactRows([
          ['Màn hình', pick('màn hình', 'display')],
          ['Tần số quét', pick('tần số', 'hz')],
          ['Cổng kết nối', pick('cổng', 'kết nối')],
          ['Trọng lượng', pick('trọng lượng', 'cân nặng')],
          ['Chất liệu / Màu sắc', pick('màu', 'chất liệu')],
        ]),
      },
      {
        title: 'Pin & Hệ điều hành',
        rows: compactRows([
          ['Pin & Sạc', pick('pin', 'sạc')],
          ['Hệ điều hành', pick('hệ điều hành', 'os')],
          ['Bảo hành', pick('bảo hành') || 'Chính hãng 12–24 tháng · Hỗ trợ cài đặt'],
        ]),
      }
    );
  } else if (slug === 'audio') {
    groups.push(
      {
        title: 'Âm thanh & Chống ồn',
        rows: compactRows([
          ['Kiểu thiết kế', pick('loại', 'thiết kế')],
          ['Chống ồn', pick('chống ồn', 'anc')],
          ['Codec / Âm thanh', pick('codec', 'âm thanh')],
        ]),
      },
      {
        title: 'Pin, Kết nối & Bảo hành',
        rows: compactRows([
          ['Thời lượng pin', pick('pin')],
          ['Sạc', pick('sạc')],
          ['Kết nối', pick('kết nối', 'bluetooth')],
          ['Kháng nước', pick('kháng nước', 'ip')],
          ['Trọng lượng', pick('trọng lượng')],
          ['Màu sắc', pick('màu')],
          ['Bảo hành', pick('bảo hành') || 'Chính hãng 12 tháng'],
        ]),
      }
    );
  } else if (slug === 'monitor') {
    groups.push(
      {
        title: 'Hiển thị',
        rows: compactRows([
          ['Kích thước / Tấm nền', pick('kích thước', 'tấm nền')],
          ['Độ phân giải', pick('độ phân giải')],
          ['Tần số quét', pick('tần số')],
          ['Độ phủ màu', pick('màu', 'dci')],
          ['Phản hồi', pick('phản hồi')],
        ]),
      },
      {
        title: 'Kết nối & Thiết kế',
        rows: compactRows([
          ['Cổng kết nối', pick('cổng')],
          ['Kiểu / Chân đế', pick('kiểu', 'chân đế', 'tính năng')],
          ['Bảo hành', pick('bảo hành') || 'Chính hãng 24–36 tháng'],
        ]),
      }
    );
  }

  const remaining = entries.filter(([k]) => !usedKeys.has(k));
  const nonEmptyGroups = groups.filter((g) => g.rows.length > 0);
  if (remaining.length > 0) {
    nonEmptyGroups.push({
      title: nonEmptyGroups.length === 0 ? 'Thông số chi tiết' : 'Thông tin thêm',
      rows: remaining,
    });
  }
  return nonEmptyGroups;
}

export default function ProductDetailModal({
  product,
  selectedStore = 'all',
  onClose,
  onAddToCart,
  onAskAi,
  onSelectProduct,
}) {
  const [similar, setSimilar] = useState([]);
  const [detail, setDetail] = useState(product);
  const [activeCondition, setActiveCondition] = useState('new');
  const [installmentOpen, setInstallmentOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setDetail(product);
    setActiveCondition(product?.activeCondition || 'new');
    setActiveSlide(0);
    if (!product) return;

    apiFetch(`/api/products/${product.id}?store=${encodeURIComponent(selectedStore)}`)
      .then((res) => {
        if (res.product) setDetail(res.product);
      })
      .catch(() => {});

    apiFetch(`/api/ai/recommendations?productId=${product.id}&limit=3&sessionId=${getSessionId()}`)
      .then((res) => setSimilar(res.items || []))
      .catch(() => setSimilar([]));
  }, [product, selectedStore]);

  const inventory = detail?.inventory || [];

  const conditionOptions = useMemo(() => {
    return CONDITIONS.map((c) => {
      const rows = inventory.filter((r) => r.condition === c.id);
      const scoped = selectedStore === 'all' ? rows : rows.filter((r) => r.storeSlug === selectedStore);
      const totalStock = scoped.reduce((sum, r) => sum + Number(r.stock || 0), 0);
      const inStock = scoped.filter((r) => r.stock > 0);
      const minPrice = scoped.length > 0
        ? Math.min(...(inStock.length > 0 ? inStock : scoped).map((r) => r.price))
        : null;
      return {
        ...c,
        totalStock,
        minPrice,
        available: rows.length > 0,
        warrantyNote: (inStock.find((r) => r.price === minPrice) || scoped[0])?.warrantyNote || '',
      };
    });
  }, [inventory, selectedStore]);

  const currentConditionMeta =
    conditionOptions.find((c) => c.id === activeCondition) || conditionOptions[0];

  const storeBreakdown = useMemo(() => {
    const byStore = new Map();
    for (const r of inventory) {
      if (r.condition !== activeCondition) continue;
      byStore.set(r.storeSlug, r);
    }
    return [...byStore.values()];
  }, [inventory, activeCondition]);

  const gallery = useMemo(() => {
    if (!detail) return [];
    const main = productImage(detail);
    if (Array.isArray(detail.images) && detail.images.length > 1) {
      return detail.images.map((src, i) => ({ src, alt: `${detail.name} - ảnh ${i + 1}`, style: {} }));
    }
    // Build multi-view gallery (full, close-up, left detail, right detail) from main photo
    return [
      { src: main, label: 'Tổng quan', imgClass: 'object-contain scale-100' },
      { src: main, label: 'Cận cảnh', imgClass: 'object-contain scale-125 origin-center' },
      { src: main, label: 'Góc trái', imgClass: 'object-contain scale-135 origin-left' },
      { src: main, label: 'Góc phải', imgClass: 'object-contain scale-135 origin-right' },
    ];
  }, [detail]);

  if (!product || !detail) return null;

  const displayPrice = currentConditionMeta?.minPrice ?? detail.price;
  const discount =
    detail.originalPrice > displayPrice
      ? Math.round(((detail.originalPrice - displayPrice) / detail.originalPrice) * 100)
      : 0;
  const activePhoto = gallery[activeSlide] || gallery[0];
  const hasStock = currentConditionMeta ? currentConditionMeta.totalStock > 0 : detail.stock > 0;
  const mainHotline = storeBreakdown[0]?.phone || '02471001234';

  const prevSlide = () => setActiveSlide((s) => (s - 1 + gallery.length) % gallery.length);
  const nextSlide = () => setActiveSlide((s) => (s + 1) % gallery.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-3.5 bg-white border-b border-slate-100">
          <div className="text-xs text-slate-500">
            <span>{detail.categoryName}</span>
            <span className="mx-1.5 text-slate-300">/</span>
            <span className="font-medium text-slate-800">{detail.brand}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main 2-column content */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Left: Gallery */}
          <div className="md:col-span-6 space-y-3">
            <div className="relative aspect-[4/3] rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center group">
              {activePhoto && (
                <img
                  src={activePhoto.src}
                  alt={detail.name}
                  className={`w-full h-full p-4 transition-transform duration-300 ${activePhoto.imgClass || 'object-contain'}`}
                />
              )}
              {gallery.length > 1 && (
                <>
                  <button
                    onClick={prevSlide}
                    aria-label="Ảnh trước"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-slate-200 text-slate-700 flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer hover:bg-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={nextSlide}
                    aria-label="Ảnh sau"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-slate-200 text-slate-700 flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer hover:bg-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip */}
            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-2.5">
                {gallery.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveSlide(idx)}
                    className={`aspect-[4/3] rounded-lg border bg-white overflow-hidden transition cursor-pointer ${
                      activeSlide === idx
                        ? 'border-slate-900 ring-1 ring-slate-900'
                        : 'border-slate-200 hover:border-slate-400 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.src}
                      alt={img.label || detail.name}
                      className={`w-full h-full p-1 ${img.imgClass || 'object-contain'}`}
                    />
                  </button>
                ))}
              </div>
            )}

            <p className="text-[11px] text-slate-500 text-center pt-1">
              Chính hãng 100% · Giao nhanh 2 giờ · Đổi trả 15–30 ngày
            </p>
          </div>

          {/* Right: Info & Actions */}
          <div className="md:col-span-6 flex flex-col">
            <div className="flex items-center gap-2.5 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">{detail.brand}</span>
              {Number(detail.reviewsCount) > 0 && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {detail.rating} ({detail.reviewsCount} đánh giá)
                  </span>
                </>
              )}
            </div>

            <h2 className="mt-1.5 text-2xl font-bold text-slate-900 leading-snug">
              {detail.name}
            </h2>

            {/* Price */}
            <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {formatVnd(displayPrice)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-sm text-slate-400 line-through tabular-nums">
                    {formatVnd(detail.originalPrice)}
                  </span>
                  <span className="text-xs font-semibold text-rose-600">
                    -{discount}%
                  </span>
                </>
              )}
            </div>

            {currentConditionMeta?.warrantyNote && (
              <p className="mt-1 text-xs text-slate-500">
                {currentConditionMeta.warrantyNote}
              </p>
            )}

            {/* Condition selector */}
            {inventory.length > 0 && (
              <div className="mt-5">
                <div className="text-xs font-medium text-slate-600 mb-2">Tình trạng máy</div>
                <div className="grid grid-cols-3 gap-2">
                  {conditionOptions.map((c) => {
                    const active = activeCondition === c.id;
                    return (
                      <button
                        key={c.id}
                        disabled={!c.available}
                        onClick={() => setActiveCondition(c.id)}
                        className={`px-3 py-2.5 rounded-lg border text-left transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          active
                            ? 'border-slate-900 bg-slate-50'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900">{c.short}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {c.minPrice ? formatVnd(c.minPrice) : 'Chưa có'}
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            c.totalStock > 0 ? 'text-emerald-600 font-medium' : 'text-slate-400'
                          }`}
                        >
                          {c.totalStock > 0 ? `Còn ${c.totalStock}` : 'Hết hàng'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="mt-4 text-sm text-slate-600 leading-relaxed">
              {detail.description}
            </p>

            {/* Clean 2-row Actions */}
            <div className="mt-5 space-y-2.5">
              <button
                disabled={!hasStock}
                onClick={() => {
                  onAddToCart({
                    ...detail,
                    price: displayPrice,
                    activeCondition,
                    activeStoreSlug: selectedStore,
                    stock: currentConditionMeta?.totalStock ?? detail.stock,
                  });
                  setJustAdded(true);
                  setTimeout(() => setJustAdded(false), 1400);
                }}
                className={`w-full h-11 rounded-lg disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                  justAdded ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-slate-800'
                }`}
              >
                {justAdded ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                {hasStock ? (justAdded ? 'Đã thêm vào giỏ hàng' : 'Thêm vào giỏ hàng') : 'Tạm hết hàng'}
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setInstallmentOpen(true)}
                  className="h-10 px-2 rounded-lg border border-slate-200 hover:border-slate-400 bg-white text-slate-800 text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                  Trả góp 0%
                </button>
                <a
                  href={`tel:${mainHotline}`}
                  className="h-10 px-2 rounded-lg border border-slate-200 hover:border-slate-400 bg-white text-slate-800 text-xs font-medium flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  Gọi tư vấn
                </a>
                <button
                  onClick={() => {
                    onClose();
                    onAskAi(
                      `Đánh giá giúp mình sản phẩm ${detail.name} (${currentConditionMeta?.label}) này có phù hợp không?`,
                      detail.id
                    );
                  }}
                  className="h-10 px-2 rounded-lg border border-slate-200 hover:border-slate-400 bg-white text-slate-800 text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                  Hỏi AI
                </button>
              </div>
            </div>

            {/* Short Quick Specs */}
            {detail.specs && Object.keys(detail.specs).length > 0 && (
              <div className="mt-6">
                <h3 className="text-xs font-semibold text-slate-900 mb-2">Tóm tắt cấu hình</h3>
                <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
                  {Object.entries(detail.specs).slice(0, 4).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 py-2 text-xs">
                      <span className="text-slate-500">{k}</span>
                      <span className="font-medium text-slate-900 text-right">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Full Detailed Categorized Specs Section */}
        <div className="px-6 py-6 border-t border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 mb-4">
            Thông số kỹ thuật chi tiết
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {buildGroupedSpecs(detail).map((group) => (
              <div key={group.title} className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                  {group.title}
                </div>
                <div className="divide-y divide-slate-100">
                  {group.rows.map(([label, value]) => (
                    <div key={label} className="grid grid-cols-12 gap-3 px-4 py-2.5 text-xs">
                      <span className="col-span-5 text-slate-500">{label}</span>
                      <span className="col-span-7 font-medium text-slate-900 text-right">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom row: Store Availability & Similar */}
        {(storeBreakdown.length > 0 || similar.length > 0) && (
          <div className="px-6 py-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-8 bg-slate-50/50">
            {storeBreakdown.length > 0 && (
              <div className={similar.length > 0 ? 'md:col-span-6' : 'md:col-span-12'}>
                <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
                  Tình trạng tại cửa hàng ({currentConditionMeta?.short})
                </h3>
                <div className="divide-y divide-slate-200/70">
                  {storeBreakdown.map((st) => (
                    <div
                      key={st.storeSlug}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900">
                          {st.city}
                          <span
                            className={`ml-2 text-[11px] font-normal ${
                              st.stock > 0 ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          >
                            {st.stock > 0 ? `Còn ${st.stock}` : 'Hết hàng'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{st.address}</div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {formatVnd(st.price)}
                        </span>
                        <a
                          href={`tel:${st.phone}`}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2"
                          title={`Gọi ${brandText(st.name)}: ${formatPhone(st.phone)}`}
                        >
                          Gọi
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {similar.length > 0 && (
              <div className={storeBreakdown.length > 0 ? 'md:col-span-6' : 'md:col-span-12'}>
                <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
                  Sản phẩm tương tự
                </h3>
                <div className="space-y-2">
                  {similar.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => onSelectProduct(item)}
                      className="w-full flex items-center gap-3 p-2 rounded-lg bg-white border border-slate-200 hover:border-slate-400 transition text-left cursor-pointer"
                    >
                      <img
                        src={productImage(item)}
                        alt={item.name}
                        className="w-12 h-12 rounded object-contain shrink-0 bg-white"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-900 truncate">
                          {item.name}
                        </div>
                        <div className="text-xs font-semibold text-slate-600 mt-0.5 tabular-nums">
                          {formatVnd(item.price)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <InstallmentModal
        open={installmentOpen}
        product={detail}
        price={displayPrice}
        storeSlug={selectedStore}
        onClose={() => setInstallmentOpen(false)}
      />
    </div>
  );
}
