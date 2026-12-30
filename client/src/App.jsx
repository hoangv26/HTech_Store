import SidePromos from './components/SidePromos';
import CatalogFilters from './components/CatalogFilters';
import PagedList from './components/PagedList';
import {matchesFilters,toggleChoice} from './lib/catalogFilters';
import BrandFilter from './components/BrandFilter';
import { cartKey } from './lib/cart';
import { brandText, accountLabel } from './lib/brand';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Laptop,
  Smartphone,
  Headphones,
  Monitor,
  Keyboard,
  Watch,
  LayoutGrid,

  ShieldCheck,
  Truck,
  RefreshCw,
  ArrowRight,
  X,
  MapPin,
  PhoneCall,

  Tag,
  Check,
  Repeat,
} from 'lucide-react';
import TradeInPage from './TradeInPage';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductDetailModal from './components/ProductDetailModal';
import CartDrawer from './components/CartDrawer';
import AiChatWidget from './components/AiChatWidget';
import AuthModal from './components/AuthModal';
import StoreModal, { formatPhone } from './components/StoreModal';
import PromoCarousel from './components/PromoCarousel';
import { apiFetch, getSessionId, getToken, setToken } from './lib/api';

const CAT_ICONS = {
  laptop: Laptop,
  smartphone: Smartphone,
  audio: Headphones,
  monitor: Monitor,
  accessory: Keyboard,
  wearable: Watch,
};

const CART_KEY = 'techpulse_cart_v1';

export default function App({ onGoAdmin }) {
  const [view, setView] = useState('store'); // store | admin
  const [categories, setCategories] = useState([]);
  const requestId = useRef(0);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedBrand, setBrand] = useState('all');
  const [generation,setGeneration] = useState('');
  const [hardware,setHardware] = useState({});
  function setSelectedBrand(brand) {
    setBrand(brand);
    setGeneration('');
    setHardware({});
  }
  const [priceRange, setPriceRange] = useState(null);
  const [sortBy, setSortBy] = useState('featured');

  // Store & Inventory condition filters
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState('all');
  const [selectedCondition, setSelectedCondition] = useState('new');
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [showTradeIn, setShowTradeIn] = useState(false);

  // Smart AI Search
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSearchSummary, setAiSearchSummary] = useState('');
  const [isAiSearchActive, setIsAiSearchActive] = useState(false);

  // Personalized Recommendations
  const [recommendations, setRecommendations] = useState({ reason: '', items: [] });

  // UI overlays
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialPrompt, setChatInitialPrompt] = useState('');
  const [chatContextProductId, setChatContextProductId] = useState(null);
  const [toast, setToast] = useState('');
  const [cartNotice, setCartNotice] = useState(null);

  // Auth
  const [user, setUser] = useState(null);

  // Cart (persisted in localStorage)
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const loadRecommendations = useCallback(async () => {
    try {
      const res = await apiFetch(
        `/api/ai/recommendations?sessionId=${encodeURIComponent(getSessionId())}&limit=4`
      );
      setRecommendations(res);
    } catch {
      // ignore
    }
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const [catRes, storeRes] = await Promise.all([
        apiFetch('/api/products/categories'),
        apiFetch('/api/stores'),
      ]);
      setCategories(catRes.categories || []);
      setStores(storeRes.stores || []);
    } catch {
      // ignore
    }
  }, []);

  const loadProducts = useCallback(async () => {
    if (isAiSearchActive) return;
    const id = ++requestId.current;
    setLoading(true);
    try {
      const params = new URLSearchParams({compact:'1'});
      if (selectedCategory !== 'all') params.set('category', selectedCategory);

      if (selectedStore !== 'all') params.set('store', selectedStore);
      if (selectedCondition !== 'all') params.set('condition', selectedCondition);
      if (sortBy) params.set('sort', sortBy);
      const res = await apiFetch(`/api/products?${params.toString()}`);
      if (id === requestId.current) setProducts(res.products || []);
    } catch (err) {
      if (id === requestId.current) { setProducts([]); showToast(err.message); }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [selectedCategory, selectedStore, selectedCondition, sortBy, isAiSearchActive]);

  // Initial boot
  useEffect(() => {
    loadCategories();
    loadRecommendations();
    if (getToken()) {
      apiFetch('/api/auth/me')
        .then((res) => setUser(res.user))
        .catch(() => setToken(''));
    }
  }, [loadCategories, loadRecommendations]);

  useEffect(() => {
    loadProducts();
    const refresh = () => { if (document.visibilityState === 'visible') loadProducts(); };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [loadProducts]);

  const handleSmartSearch = async (query) => {
    const clean = String(query || '').trim();
    if (!clean) {
      handleClearSearch();
      return;
    }
    setView('store');
    window.scrollTo(0, 0);
    const id = ++requestId.current;
    setHardware({});
    setPriceRange(null);
    setSearchQuery(clean);
    setIsAiSearchActive(true);
    setLoading(true);
    try {
      const [res, catalog] = await Promise.all([apiFetch('/api/ai/search', {
        method: 'POST',
        body: JSON.stringify({ query: clean, sessionId: getSessionId() }),
      }), apiFetch('/api/products?' + new URLSearchParams({compact:'1',condition:selectedCondition, store:selectedStore}))]);
      if (id !== requestId.current) return;
      const offers = new Map(catalog.products.map(p => [p.id,p]));
      const matches = (res.results || []).filter(p => offers.has(p.id)).map(p => ({...p,...offers.get(p.id)}));
      setProducts(matches);
      setAiSearchSummary(selectedCondition === 'used' ? 'Chỉ hiển thị hàng cũ còn trong kho.' : res.summary?.startsWith('AI tìm thấy') ? 'Chỉ hiển thị sản phẩm còn hàng tại khu vực đã chọn.' : res.summary || '');
      loadRecommendations();
    } catch (err) {
      if (id === requestId.current) { setProducts([]); showToast(err.message); }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setHardware({});
    setPriceRange(null);
    setSearchQuery('');
    setAiSearchSummary('');
    setIsAiSearchActive(false);
  };

  const trackEvent = (eventType, product) => {
    apiFetch('/api/ai/events', {
      method: 'POST',
      body: JSON.stringify({
        sessionId: getSessionId(),
        eventType,
        productId: product.id,
        categorySlug: product.categorySlug,
        brand: product.brand,
        price: product.price,
      }),
    })
      .then(() => {
        if (eventType === 'view' || eventType === 'add_to_cart') {
          loadRecommendations();
        }
      })
      .catch(() => {});
  };

  const handleViewProduct = (product) => {
    setSelectedProduct(product);
    trackEvent('view', product);
  };

  const handleAddToCart = (product) => {
    if (product.inventory) {
      const offers = product.inventory.filter(row =>
        row.condition === (product.activeCondition || 'new') && row.price === product.price &&
        (!product.activeStoreSlug || product.activeStoreSlug === 'all' || row.storeSlug === product.activeStoreSlug));
      product = {...product, stock:offers.reduce((n,row) => n+row.stock,0)};
    }
    if (product.stock <= 0) return showToast('Sản phẩm đã hết ở mức giá này.');
    setCart((prev) => {
      const existing = prev.find((i) => cartKey(i.product) === cartKey(product));
      if (existing) {
        return prev.map((i) =>
          cartKey(i.product) === cartKey(product)
            ? { ...i, product, quantity: Math.min(product.stock, i.quantity + 1) }
            : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    trackEvent('add_to_cart', product);
    setCartNotice({
      name: product.name,
      id: Date.now(),
    });
    setTimeout(() => setCartNotice((cur) => (cur && Date.now() - cur.id >= 2900 ? null : cur)), 3000);
  };

  const handleUpdateQty = (productId, qty) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => cartKey(i.product) !== productId));
      return;
    }
    setCart((prev) => prev.map((i) => (cartKey(i.product) === productId ? { ...i, quantity: qty } : i)));
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prev) => prev.filter((i) => cartKey(i.product) !== productId));
  };

  const handleOpenAiChat = (prompt = '', contextProductId = null) => {
    setChatContextProductId(contextProductId);
    if (prompt) setChatInitialPrompt(prompt);
    setChatOpen(true);
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    setView('store');
    showToast('Đã đăng xuất');
  };

  const used = selectedCondition === 'used';
  const brands = [...new Set(products.map(p => p.brand))].sort((a,b) => a.localeCompare(b,'vi'));
  const iphone = !isAiSearchActive && selectedBrand === 'Apple' && selectedCategory === 'smartphone';
  const getGeneration = p => p.name.match(/iPhone\s+(?:\d+|SE|Air|X[RS]?)/i)?.[0];
  const branded = isAiSearchActive || selectedBrand === 'all' ? products : products.filter(p => p.brand === selectedBrand);
  const generations = iphone ? [...new Set(branded.map(getGeneration).filter(Boolean))].sort((a,b) =>
    (parseInt(b.split(' ')[1]) || 0) - (parseInt(a.split(' ')[1]) || 0)) : [];
  const pool = iphone && generation ? branded.filter(p => getGeneration(p) === generation) : branded;
  const visibleProducts = priceRange || Object.keys(hardware).length
    ? pool.filter(p => matchesFilters(p,priceRange,hardware)) : pool;
  const priceCategory = isAiSearchActive ? 'search' : selectedCategory;
  const suggested = recommendations.items?.map(item => products.find(p => p.id === item.id)).filter(Boolean) || [];
  const home = !isAiSearchActive && selectedCategory === 'all' && !used;

  function browse(category = 'all', condition = 'new') {
    setView('store');
    setShowTradeIn(false);
    handleClearSearch();
    if (category !== selectedCategory || condition !== selectedCondition || isAiSearchActive) setLoading(true);
    setSelectedCategory(category);
    setSelectedBrand('all');
    setSelectedCondition(condition);
    setSortBy(condition === 'used' ? 'newest' : 'featured');
    window.scrollTo(0, 0);
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const activeStoreObj = stores.find((s) => s.slug === selectedStore);
  const activeStoreLabel = activeStoreObj?.city || '';
  const activeHotline = activeStoreObj?.phone || '02471001234';

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f8fc]">
      <Navbar
        view={view}
        onNavigate={(v) => {
          if (v === 'admin') {
            onGoAdmin?.();
          } else {
            browse();
          }
        }}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
        searchQuery={searchQuery}
        onSearchSubmit={handleSmartSearch}
        onClearSearch={handleClearSearch}
        onOpenAiChat={handleOpenAiChat}
        stores={stores}
        selectedStore={selectedStore}
        onOpenStoreModal={() => setStoreModalOpen(true)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-lg animate-fade-in-up">
          {toast}
        </div>
      )}

      {/* Add-to-Cart Notification */}
      {cartNotice && (
        <div className="fixed top-20 right-4 z-50 w-[310px] max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-lg p-3 flex items-center gap-3 animate-fade-in-up">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Check className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900">Đã thêm vào giỏ hàng</div>
            <div className="text-[11px] text-slate-500 truncate">{cartNotice.name}</div>
          </div>
          <button
            onClick={() => {
              setCartNotice(null);
              setCartOpen(true);
            }}
            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer"
          >
            Xem giỏ
          </button>
        </div>
      )}

      <main className="flex-1">
        <>
            <nav aria-label="Danh mục sản phẩm" className="categories">
              <div className="shell no-scrollbar">
                {[{slug:'all', name:'Tất cả', icon:LayoutGrid}, ...categories].map(cat => {
                  const Icon = cat.icon === LayoutGrid ? LayoutGrid : CAT_ICONS[cat.slug] || Laptop;
                  return (
                    <button key={cat.slug} aria-pressed={!isAiSearchActive && !used && selectedCategory === cat.slug}
                      onClick={() => browse(cat.slug)}>
                      <Icon size={19}/>
                      {({audio:'Âm thanh', wearable:'Đồng hồ'})[cat.slug] || cat.name}
                    </button>
                  );
                })}
                <button className="used-link" aria-pressed={!isAiSearchActive && !showTradeIn && used} onClick={() => browse('all','used')}>
                  <Tag size={18}/> Hàng cũ
                </button>
                <button aria-pressed={showTradeIn} onClick={() => { setShowTradeIn(true); handleClearSearch(); window.scrollTo(0, 0); }}>
                  <Repeat size={18}/> Thu cũ
                </button>
              </div>
            </nav>

            {showTradeIn ? (
              <TradeInPage embedded onGoStore={() => browse('all')} />
            ) : (
            <div className={home ? 'store-layout' : undefined}>
            {home && (
              <section className="shell">
                <PromoCarousel products={products} onView={handleViewProduct}/>
                <div className="benefits">
                  <div><ShieldCheck/><span>Chính hãng 100%<small>Bảo hành 12–24 tháng</small></span></div>
                  <div><Truck/><span>Giao nhanh 2 giờ<small>Miễn phí từ 1 triệu</small></span></div>
                  <div><RefreshCw/><span>Đổi trả 15 ngày<small>1 đổi 1 nếu lỗi sản xuất</small></span></div>
                  <a href={`tel:${activeHotline}`}><PhoneCall/><span>Hỗ trợ tư vấn<small>{activeHotline}</small></span></a>
                </div>
              </section>
            )}

            {/* AI SEARCH BANNER */}
            {isAiSearchActive && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-sky-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-extrabold text-indigo-900">
                        Kết quả tìm kiếm thông minh cho “{searchQuery}”
                      </div>
                      <div className="text-xs text-indigo-700 mt-0.5">{aiSearchSummary}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleOpenAiChat(`Tư vấn thêm về "${searchQuery}"`)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Hỏi AI sâu hơn
                    </button>
                    <button
                      onClick={handleClearSearch}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Xóa lọc
                    </button>
                  </div>
                </div>
              </section>
            )}

            {home && suggested.length > 0 && (
              <section className="shell picks">
                <div className="section-heading">
                  <h2 title={recommendations.reason}><Sparkles/> Gợi ý cho bạn</h2>
                  <a href="#catalog">Xem tất cả <ArrowRight size={17}/></a>
                </div>
                <div className="product-grid">
                    {suggested.map((p) => (
                      <ProductCard
                        key={`rec-${p.id}`}
                        product={p}
                        compact
                        onView={handleViewProduct}
                        onAddToCart={handleAddToCart}
                      />
                    ))}
                </div>
              </section>
            )}

            {home && <SidePromos products={products} onView={handleViewProduct}/>}
            {/* CATALOG SECTION */}
            <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 scroll-mt-28">
              <div className="catalog-title">
                <h2>{isAiSearchActive ? 'Kết quả tìm kiếm' : used ? 'Hàng cũ' :
                  selectedCategory === 'all' ? 'Tất cả hàng mới' :
                  (categories.find(c => c.slug === selectedCategory)?.name || 'Sản phẩm') + ' mới'}
                  {!loading && <small>{visibleProducts.length} sản phẩm</small>}
                </h2>
                <div className="filter-toolbar">
                  {!isAiSearchActive && <button className="branch-filter" onClick={() => setStoreModalOpen(true)}>
                    <MapPin size={16}/>{activeStoreLabel || 'Toàn quốc'}
                  </button>}
                  {!isAiSearchActive && <select aria-label="Sắp xếp" value={sortBy} onChange={e => setSortBy(e.target.value)}>
                    <option value="featured">Nổi bật nhất</option>
                    <option value="price_asc">Giá tăng dần</option>
                    <option value="price_desc">Giá giảm dần</option>
                    <option value="rating_desc">Đánh giá cao</option>
                    <option value="newest">Mới cập nhật</option>
                  </select>}
                  <CatalogFilters products={pool} category={priceCategory} range={priceRange} selected={hardware}
                    onApply={(range,chosen) => {setPriceRange(range);setHardware(chosen);}}/>
                </div>
              </div>
              <div className="catalog-filters empty:hidden" key={JSON.stringify([selectedCategory, selectedCondition, searchQuery])}>
                {!isAiSearchActive && used && <div role="group" aria-label="Loại hàng cũ">
                  <strong>Danh mục</strong>
                  {[{slug:'all',name:'Tất cả'},...categories].map(c =>
                    <button key={c.slug} aria-pressed={selectedCategory === c.slug}
                      onClick={() => {setSelectedCategory(c.slug); setSelectedBrand('all'); setPriceRange(null);}}>
                      {c.name}
                    </button>)}
                </div>}
                {!isAiSearchActive && <BrandFilter brands={brands} value={selectedBrand} onChange={setSelectedBrand} category={selectedCategory}/>}
                {generations.length > 0 && <div role="group" aria-label="Đời iPhone">
                  <strong>Đời iPhone</strong>
                  {['',...generations].map(g => <button key={g} aria-pressed={generation === g}
                    onClick={() => {setGeneration(g);setHardware({});}}>{g || 'Tất cả đời'}</button>)}
                </div>}
                {(priceRange || Object.keys(hardware).length > 0) && <div className="filter-summary">
                  {priceRange && <button onClick={() => setPriceRange(null)}>
                    {priceRange.label === 'Tùy chọn' ? ((priceRange.min ?? 0).toLocaleString('vi-VN') + (priceRange.max == null ? ' ₫ trở lên' : ' – '+priceRange.max.toLocaleString('vi-VN')+' ₫')) : priceRange.label}<X size={13}/>
                  </button>}
                  {Object.entries(hardware).flatMap(([key,choices]) => choices.map(choice =>
                    <button key={key+choice} onClick={() => setHardware(toggleChoice(hardware,key,choice))}>{key} · {choice}<X size={13}/></button>))}
                  <button onClick={() => {setPriceRange(null);setHardware({});}}>Xóa bộ lọc</button>
                </div>}
              </div>

              {/* Product Grid */}
              {loading ? (
                <div className="product-grid">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
                  ))}
                </div>
              ) : visibleProducts.length === 0 ? (
                <div className="py-16 text-center bg-white rounded-3xl border border-dashed border-slate-300">
                  <p className="font-bold text-slate-700">Chưa tìm thấy sản phẩm phù hợp</p>
                  <button
                    onClick={() => {
                      setSelectedBrand('all');
                      setPriceRange(null);
                      if (!products.length) browse('all',selectedCondition);
                    }}
                    className="mt-3 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              ) : (
                <PagedList key={JSON.stringify([selectedCategory,selectedBrand,generation,selectedCondition,selectedStore,priceRange,hardware,sortBy,searchQuery])} items={visibleProducts}>
                  {page => <div className="product-grid">
                  {page.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      selectedStoreLabel={activeStoreLabel}
                      onView={handleViewProduct}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                  </div>}
                </PagedList>
              )}
            </section>
            </div>
            )}
          </>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid sm:grid-cols-3 gap-6 text-xs text-slate-500">
          <div className="space-y-2">
            <div className="text-base font-extrabold text-slate-900">
              H<span className="text-indigo-600">Tech</span>
            </div>
            <p className="leading-relaxed max-w-xs">
              Cửa hàng công nghệ chính hãng — Hà Nội, TP.HCM & Đà Nẵng.
            </p>
            <div className="text-[11px] text-slate-400 pt-1">© 2026 HTech</div>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-2.5">Danh mục</h4>
            <ul className="space-y-1.5">
              {categories.slice(0, 4).map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => {
                      setView('store');
                      handleClearSearch();
                      setSelectedCategory(c.slug);
                      browse(c.slug);
                    }}
                    className="hover:text-indigo-600 transition cursor-pointer"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-2.5">Hỗ trợ</h4>
            <ul className="space-y-1.5">
              <li>
                <a
                  href="/chinh-sach"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-indigo-600 transition"
                >
                  Chính sách & Mã giảm giá
                </a>
              </li>
              <li>
                <a
                  href={`tel:${activeHotline}`}
                  className="hover:text-emerald-600 transition font-semibold"
                >
                  Hotline: {formatPhone(activeHotline)}
                </a>
              </li>
              <li>Bảo hành chính hãng • Đổi trả 15–30 ngày</li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <StoreModal
        open={storeModalOpen}
        stores={stores}
        selectedStore={selectedStore}
        onSelectStore={slug => {setSelectedStore(slug); setSelectedBrand('all');}}
        onClose={() => setStoreModalOpen(false)}
      />

      <ProductDetailModal
        product={selectedProduct}
        selectedStore={selectedStore}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onAskAi={handleOpenAiChat}
        onSelectProduct={handleViewProduct}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        user={user}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveFromCart}
        onClear={() => setCart([])}
        onOrderSuccess={() => {
          loadProducts();
          showToast('Cảm ơn bạn! Đơn hàng đã được ghi nhận.');
        }}
      />

      <AuthModal
        open={authOpen}
        user={user}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={(u) => {
          setUser(u);
          showToast(`Chào mừng ${accountLabel(u.name)}!`);
        }}
        onLogout={handleLogout}
      />

      {/* Minimal Floating Icon Buttons (Gọi & HTech AI) */}
      {!chatOpen && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
          {/* Call Icon Button */}
          <a
            href={`tel:${activeHotline}`}
            aria-label={`Gọi ngay ${formatPhone(activeHotline)}`}
            className="group relative flex items-center"
          >
            <span className="pointer-events-none mr-2.5 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-lg whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200">
              Gọi{activeStoreObj ? ` ${activeStoreObj.city}` : ''}: {formatPhone(activeHotline)}
            </span>
            <span className="relative flex w-12 h-12 items-center justify-center rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/35 hover:scale-105 transition-all">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-45 motion-safe:animate-ping" />
              <PhoneCall className="relative w-5 h-5" />
            </span>
          </a>

          {/* AI Icon Button */}
          <button
            onClick={() => setChatOpen(true)}
            aria-label="Mở HTech AI"
            className="group relative flex items-center cursor-pointer"
          >
            <span className="pointer-events-none mr-2.5 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-lg whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200">
              HTech AI · Tư vấn
            </span>
            <span className="relative flex w-12 h-12 items-center justify-center rounded-full bg-slate-900 hover:bg-indigo-600 text-white shadow-lg shadow-slate-900/30 hover:scale-105 transition-all">
              <Sparkles className="w-5 h-5 text-sky-300 group-hover:text-white transition-colors" />
              <span className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-white" />
            </span>
          </button>
        </div>
      )}

      <AiChatWidget
        open={chatOpen}
        onToggle={setChatOpen}
        hideLauncher
        initialPrompt={chatInitialPrompt}
        onClearInitialPrompt={() => setChatInitialPrompt('')}
        contextProductId={chatContextProductId}
        onAddToCart={handleAddToCart}
        onViewProduct={(p) => handleViewProduct(p)}
        onOpenCart={() => setCartOpen(true)}
        onFilterCategory={(slug) => {
          setView('store');
          handleClearSearch();
          setSelectedBrand('all');
          setPriceRange(null);
          setSelectedCategory(slug);
          document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />
    </div>
  );
}
