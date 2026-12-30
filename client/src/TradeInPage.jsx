import PromoCarousel from './components/PromoCarousel';
import PagedList from './components/PagedList';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Phone, Search } from 'lucide-react';
import { apiFetch, formatVnd } from './lib/api';
import { productImage } from './lib/productImage';

const FILTER_CATS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'smartphone', label: 'Điện thoại' },
  { id: 'laptop', label: 'Laptop' },
  { id: 'audio', label: 'Âm thanh' },
  { id: 'wearable', label: 'Đồng hồ' },
];

const OLD_CATS = [
  { id: 'smartphone', label: 'Điện thoại' },
  { id: 'laptop', label: 'Laptop' },
  { id: 'audio', label: 'Tai nghe / Loa' },
  { id: 'wearable', label: 'Đồng hồ' },
];

const CONDITIONS = [
  { id: 'like_new', label: 'Đẹp như mới (99%)', desc: 'Không trầy xước, pin tốt', factor: 1.0 },
  { id: 'good', label: 'Tốt (95–98%)', desc: 'Trầy nhẹ không đáng kể', factor: 0.85 },
  { id: 'scratched', label: 'Cấn móp / xước màn', desc: 'Ngoại hình cũ, vẫn dùng ổn', factor: 0.68 },
  { id: 'broken', label: 'Hư pin / lỗi nhẹ', desc: 'Cần sửa chữa nhẹ', factor: 0.45 },
];

export default function TradeInPage({ onGoStore, embedded = false }) {
  const [presets, setPresets] = useState([]);
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);

  // Step 1: Choose product to buy/upgrade to
  const [step, setStep] = useState(1); // 1 = pick new product, 2 = appraise old device
  const [browseCat, setBrowseCat] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedTarget, setSelectedTarget] = useState(null);

  // Step 2: Appraise old device
  const [oldCategory, setOldCategory] = useState('smartphone');
  const [oldDeviceName, setOldDeviceName] = useState('');
  const [oldCondition, setOldCondition] = useState('like_new');
  const [storeSlug, setStoreSlug] = useState('hn');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    if (!embedded) document.title = 'Thu cũ đổi mới — HTech';
    Promise.all([
      apiFetch('/api/tradein/catalog'),
      apiFetch('/api/products?condition=new&compact=1'),
      apiFetch('/api/stores'),
    ])
      .then(([tRes, pRes, sRes]) => {
        setPresets(tRes.presets || []);
        setProducts(pRes.products || []);
        setStores(sRes.stores || []);
      })
      .catch(() => {});
  }, [embedded]);

  const browsableProducts = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^ip(?:hone)?\s*(?=\d)/, 'iphone ').replace(/(\d)\s*pm\b/, '$1 pro max');
    return products.filter((p) => {
      if (browseCat !== 'all' && p.categorySlug !== browseCat) return false;
      if (q && !`${p.name} ${p.brand}`.toLowerCase().includes(q)) return false;
      return ['smartphone', 'laptop', 'audio', 'wearable'].includes(p.categorySlug);
    });
  }, [products, browseCat, search]);

  const filteredPresets = presets.filter((p) => p.category === oldCategory);

  const estimate = useMemo(() => {
    const clean = oldDeviceName.trim().toLowerCase();
    const match = presets.find((p) => clean && clean.includes(p.name.toLowerCase().split(' ').slice(0, 2).join(' ')));
    const fallbackBase = oldCategory === 'laptop' ? 9_000_000 : oldCategory === 'smartphone' ? 7_500_000 : oldCategory === 'wearable' ? 3_500_000 : 2_200_000;
    const baseValue = match ? match.baseValue : fallbackBase;
    const factor = CONDITIONS.find((c) => c.id === oldCondition)?.factor || 0.85;
    const estimatedValue = Math.round((baseValue * factor) / 100_000) * 100_000;
    const tPrice = selectedTarget?.price || 0;
    const tradeInBonus = tPrice >= 15_000_000 ? 1_500_000 : tPrice >= 8_000_000 ? 800_000 : tPrice > 0 ? 400_000 : 500_000;
    const totalCredit = estimatedValue + tradeInBonus;
    const estimatedTopUp = tPrice > 0 ? Math.max(0, tPrice - totalCredit) : null;
    return { estimatedValue, tradeInBonus, totalCredit, estimatedTopUp };
  }, [oldDeviceName, presets, oldCategory, oldCondition, selectedTarget]);

  const pickTargetProduct = (product) => {
    setSelectedTarget(product);
    if (['smartphone', 'laptop', 'audio', 'wearable'].includes(product.categorySlug)) {
      setOldCategory(product.categorySlug);
    }
    setStep(2);
    window.scrollTo({ top: embedded ? 0 : 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/tradein', {
        method: 'POST',
        body: JSON.stringify({
          category: oldCategory,
          oldDeviceName,
          oldCondition,
          targetProductId: selectedTarget?.id || null,
          targetProductName: selectedTarget?.name || '',
          storeSlug,
          customerName,
          customerPhone,
          note,
        }),
      });
      setSubmitted(res.request);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={embedded ? 'w-full' : 'min-h-screen bg-slate-50'}>
      {!embedded && (
        <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onGoStore?.();
              }}
              className="flex items-center gap-2 font-bold text-lg text-slate-900"
            >
              <img src="/htech.svg" width="36" height="32" alt="" />
              <span>H<b>Tech</b> Thu cũ</span>
            </a>
            <div className="flex items-center gap-2">
              <a
                href="tel:02471001234"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-800"
              >
                <Phone className="w-3.5 h-3.5" />
                0247 100 1234
              </a>
              <button
                onClick={onGoStore}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Về cửa hàng
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={embedded ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6' : 'max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6'}>
        {/* Title & Step indicator */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Thu cũ đổi mới</h1>
            <p className="text-sm text-slate-500 mt-1">
              Bước 1: Chọn máy muốn lên đời · Bước 2: Định giá máy cũ & nhận trợ giá đến 1.500.000₫.
            </p>
          </div>
          {!submitted && (
            <div className="inline-flex items-center gap-2 text-xs font-semibold shrink-0">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                  step === 1
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                1. Chọn máy mới
              </button>
              <span className="text-slate-300">→</span>
              <span
                className={`px-3 py-1.5 rounded-lg border ${
                  step === 2
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-400 border-slate-200'
                }`}
              >
                2. Định giá máy cũ
              </span>
            </div>
          )}
        </div>

        {/* Success Screen */}
        {submitted ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900">Đã tạo phiếu thu cũ đổi mới</h2>
            <p className="text-sm text-slate-600">
              Mã phiếu: <strong className="text-slate-900">{submitted.requestCode}</strong>
            </p>
            <div className="max-w-sm mx-auto rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-left space-y-1.5">
              {submitted.targetProductName && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Máy lên đời</span>
                  <span className="font-medium text-slate-900 text-right">{submitted.targetProductName}</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Máy cũ</span>
                <span className="font-medium text-slate-900 text-right">{submitted.oldDeviceName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Giá thu dự kiến</span>
                <span className="font-semibold text-slate-900">{formatVnd(submitted.estimatedValue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Trợ giá lên đời</span>
                <span className="font-semibold text-emerald-700">+{formatVnd(submitted.tradeInBonus)}</span>
              </div>
              {submitted.estimatedTopUp !== null && (
                <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                  <span>Bù thêm dự kiến</span>
                  <span>{formatVnd(submitted.estimatedTopUp)}</span>
                </div>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Nhân viên sẽ liên hệ hẹn lịch kiểm tra máy thực tế tại chi nhánh bạn chọn.
            </p>
            <button
              onClick={() => {
                setSubmitted(null);
                setStep(1);
                setSelectedTarget(null);
                setOldDeviceName('');
              }}
              className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              Đổi sản phẩm khác
            </button>
          </div>
        ) : step === 1 ? (
          /* STEP 1: BROWSE & PICK TARGET PRODUCT LIKE NORMAL SHOPPING */
          <div className="space-y-4">
            <PromoCarousel tradeIn products={products} onView={pickTargetProduct}/>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {FILTER_CATS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setBrowseCat(c.id)}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium shrink-0 cursor-pointer ${
                      browseCat === c.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="relative sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm máy muốn lên đời..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-slate-500"
                />
              </div>
            </div>

            <PagedList key={browseCat+search} items={browsableProducts}>{page =>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {page.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pickTargetProduct(p)}
                  className="group bg-white rounded-xl border border-slate-200 hover:border-slate-900 p-3 text-left flex flex-col transition cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full rounded-lg bg-white overflow-hidden flex items-center justify-center mb-2.5">
                    <img
                      src={productImage(p)}
                      alt={p.name}
                      className="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="text-[11px] text-slate-500">{p.brand}{p.sku?.startsWith('HT-V-') && ' · Dữ liệu mẫu'}</div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-2 mt-0.5 leading-snug">
                    {p.name}
                  </div>
                  <div className="mt-auto pt-2.5 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatVnd(p.price)}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600 group-hover:text-slate-900">
                      Chọn →
                    </span>
                  </div>
                </button>
              ))}
            </div>
            }</PagedList>
            {!browsableProducts.length && <p>Không tìm thấy sản phẩm phù hợp.</p>}
          </div>
        ) : (
          /* STEP 2: APPRAISE OLD DEVICE FOR THE SELECTED PRODUCT */
          <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
              {/* Chosen product summary bar */}
              {selectedTarget && (
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={productImage(selectedTarget)}
                      alt={selectedTarget.name}
                      className="w-12 h-12 rounded bg-white object-contain border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">Máy muốn lên đời</div>
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {selectedTarget.name}
                      </div>
                      <div className="text-xs font-bold text-slate-700 tabular-nums">
                        {formatVnd(selectedTarget.price)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 shrink-0 cursor-pointer"
                  >
                    Đổi máy khác
                  </button>
                </div>
              )}

              {/* Old device category */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Loại máy cũ cần định giá
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {OLD_CATS.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => {
                        setOldCategory(c.id);
                        setOldDeviceName('');
                      }}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                        oldCategory === c.id
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Old device name + presets */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tên máy cũ của bạn *
                </label>
                <input
                  required
                  value={oldDeviceName}
                  onChange={(e) => setOldDeviceName(e.target.value)}
                  placeholder="Ví dụ: iPhone 14 Pro 128GB, MacBook Air M1..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-500"
                />
                {filteredPresets.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {filteredPresets.map((p) => (
                      <button
                        type="button"
                        key={p.name}
                        onClick={() => setOldDeviceName(p.name)}
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-700 cursor-pointer"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Condition */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Tình trạng máy cũ
                </label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {CONDITIONS.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setOldCondition(c.id)}
                      className={`p-3 rounded-lg border text-left cursor-pointer ${
                        oldCondition === c.id
                          ? 'border-slate-900 bg-slate-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">{c.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{c.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Contact */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  Thông tin liên hệ & chi nhánh
                </div>
                {error && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {error}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Họ và tên *"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-500"
                  />
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Số điện thoại *"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-500"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <select
                    value={storeSlug}
                    onChange={(e) => setStoreSlug(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm outline-none focus:border-slate-500"
                  >
                    {stores.length > 0 ? (
                      stores.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          Chi nhánh {s.city}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="hn">Chi nhánh Hà Nội</option>
                        <option value="hcm">Chi nhánh TP.HCM</option>
                        <option value="dn">Chi nhánh Đà Nẵng</option>
                      </>
                    )}
                  </select>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ghi chú thêm (tùy chọn)"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-500"
                  />
                </div>
              </div>
            </div>

            {/* Right: Live Estimate Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">Tóm tắt lên đời</h2>

                <div className="space-y-2.5 text-sm border-t border-b border-slate-100 py-4">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Giá máy mới</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatVnd(selectedTarget?.price || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Giá thu máy cũ (dự kiến)</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      -{formatVnd(estimate.estimatedValue)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Trợ giá lên đời</span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      -{formatVnd(estimate.tradeInBonus)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100 text-base font-bold text-slate-900">
                    <span>Bù thêm dự kiến</span>
                    <span className="tabular-nums">{formatVnd(estimate.estimatedTopUp ?? 0)}</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  * Giá thu là tạm tính. Kỹ thuật viên sẽ kiểm tra thực tế và chốt giá chính xác tại cửa hàng trong 10–15 phút.
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer"
                >
                  {loading ? 'Đang gửi...' : 'Đăng ký thu cũ đổi mới'}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
