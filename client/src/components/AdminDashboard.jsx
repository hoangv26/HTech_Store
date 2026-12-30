import PagedList from './PagedList';
import UsedInventory from './UsedInventory';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Sparkles,
  Plus,
  Pencil,
  Trash2,
  TrendingUp,
  AlertTriangle,
  MessageSquare,
  Search,
  Save,
  X,
  CheckCircle2,
  TicketPercent,
  Power,
  CreditCard,
  Repeat,
  Mail,
} from 'lucide-react';
import { apiFetch, formatDate, formatVnd, ORDER_STATUS_META } from '../lib/api';

const EMPTY_FORM = {
  sku: '',
  name: '',
  brand: '',
  categoryId: 1,
  price: '',
  originalPrice: '',
  stock: 10,
  imageUrl: '',
  shortDesc: '',
  description: '',
  tags: '',
  featured: false,
};

export default function AdminDashboard({ categories, onDataChanged }) {
  const [tab, setTab] = useState('overview'); // overview | products | orders | ai
  const [stats, setStats] = useState(null);
  const [productQuery,setProductQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [installments, setInstallments] = useState([]);
  const [tradeIns, setTradeIns] = useState([]);
  const [couponForm, setCouponForm] = useState({
    code: '',
    title: '',
    description: '',
    discountType: 'fixed',
    discountValue: '',
    maxDiscount: '',
    minOrderAmount: '',
    usageLimit: '',
    expiresAt: '2027-12-31',
  });
  const [aiForm, setAiForm] = useState({
    aiProvider: 'auto',
    geminiModel: 'gemini-2.5-flash',
    openaiModel: 'gpt-4o-mini',
    geminiApiKey: '',
    openaiApiKey: '',
    hasGeminiKey: false,
    hasOpenaiKey: false,
  });
  const [aiTestResult, setAiTestResult] = useState(null);
  const [aiTesting, setAiTesting] = useState(false);
  const [emailForm, setEmailForm] = useState({
    smtpHost: 'smtp.gmail.com',
    smtpPort: '587',
    smtpUser: '',
    smtpPass: '',
    smtpFrom: '',
    hasSmtpPass: false,
    testTo: '',
  });
  const [emailTestResult, setEmailTestResult] = useState(null);
  const [emailTesting, setEmailTesting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  // Product modal state
  const [showProdModal, setShowProdModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [prodForm, setProdForm] = useState(EMPTY_FORM);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, pRes, oRes, aiRes, cRes, iRes, tRes, emRes] = await Promise.all([
        apiFetch('/api/admin/stats'),
        apiFetch('/api/products'),
        apiFetch('/api/orders'),
        apiFetch('/api/admin/ai-settings'),
        apiFetch('/api/coupons/all'),
        apiFetch('/api/installments'),
        apiFetch('/api/tradein'),
        apiFetch('/api/admin/email-settings'),
      ]);
      setStats(sRes);
      setProducts(pRes.products || []);
      setOrders(oRes.orders || []);
      setCoupons(cRes.coupons || []);
      setInstallments(iRes.requests || []);
      setTradeIns(tRes.requests || []);
      setEmailForm((prev) => ({
        ...prev,
        smtpHost: emRes.smtpHost || 'smtp.gmail.com',
        smtpPort: emRes.smtpPort || '587',
        smtpUser: emRes.smtpUser || '',
        smtpFrom: emRes.smtpFrom || '',
        hasSmtpPass: Boolean(emRes.hasSmtpPass),
        smtpPass: '',
        testTo: prev.testTo || emRes.smtpUser || '',
      }));
      setAiForm((prev) => ({
        ...prev,
        aiProvider: aiRes.aiProvider,
        geminiModel: aiRes.geminiModel,
        openaiModel: aiRes.openaiModel,
        hasGeminiKey: aiRes.hasGeminiKey,
        hasOpenaiKey: aiRes.hasOpenaiKey,
        geminiApiKey: '',
        openaiApiKey: '',
      }));
    } catch (err) {
      notify(`Lỗi tải dữ liệu: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreateProduct = () => {
    setEditingId(null);
    setProdForm({ ...EMPTY_FORM, categoryId: categories[0]?.id || 1 });
    setShowProdModal(true);
  };

  const openEditProduct = (p) => {
    setEditingId(p.id);
    setProdForm({
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      categoryId: p.categoryId,
      price: p.price,
      originalPrice: p.originalPrice,
      stock: p.stock,
      imageUrl: p.imageUrl,
      shortDesc: p.shortDesc,
      description: p.description,
      tags: (p.tags || []).join(', '),
      featured: Boolean(p.featured),
    });
    setShowProdModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...prodForm,
        categoryId: Number(prodForm.categoryId),
        price: Number(prodForm.price),
        originalPrice: Number(prodForm.originalPrice || prodForm.price),
        stock: Number(prodForm.stock),
      };
      if (editingId) {
        await apiFetch(`/api/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Đã cập nhật sản phẩm.');
      } else {
        await apiFetch('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Đã thêm sản phẩm mới.');
      }
      setShowProdModal(false);
      await loadAll();
      onDataChanged?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteProduct = async (p) => {
    if (!window.confirm(`Xóa sản phẩm "${p.name}"?`)) return;
    try {
      await apiFetch(`/api/products/${p.id}`, { method: 'DELETE' });
      notify('Đã xóa sản phẩm.');
      await loadAll();
      onDataChanged?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      await apiFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify('Đã cập nhật trạng thái đơn hàng.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleTestAi = async () => {
    setAiTesting(true);
    setAiTestResult(null);
    try {
      const res = await apiFetch('/api/admin/ai-test', { method: 'POST' });
      setAiTestResult({ ok: true, message: `Thành công (${res.model}): ${res.reply}` });
    } catch (err) {
      setAiTestResult({ ok: false, message: err.message });
    } finally {
      setAiTesting(false);
    }
  };

  const handleSaveEmailSettings = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/email-settings', {
        method: 'PUT',
        body: JSON.stringify(emailForm),
      });
      notify('Đã lưu cấu hình email SMTP!');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleTestEmail = async () => {
    setEmailTesting(true);
    setEmailTestResult(null);
    try {
      const res = await apiFetch('/api/admin/email-test', {
        method: 'POST',
        body: JSON.stringify({ to: emailForm.testTo || emailForm.smtpUser }),
      });
      setEmailTestResult({ ok: true, message: res.message });
    } catch (err) {
      setEmailTestResult({ ok: false, message: err.message });
    } finally {
      setEmailTesting(false);
    }
  };

  const handleSaveAiSettings = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/ai-settings', {
        method: 'PUT',
        body: JSON.stringify(aiForm),
      });
      notify('Đã lưu cấu hình AI thành công!');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...couponForm,
          discountValue: Number(couponForm.discountValue),
          maxDiscount: couponForm.maxDiscount ? Number(couponForm.maxDiscount) : null,
          minOrderAmount: Number(couponForm.minOrderAmount || 0),
          usageLimit: couponForm.usageLimit ? Number(couponForm.usageLimit) : null,
        }),
      });
      notify('Đã tạo mã giảm giá mới.');
      setCouponForm({
        code: '',
        title: '',
        description: '',
        discountType: 'fixed',
        discountValue: '',
        maxDiscount: '',
        minOrderAmount: '',
        usageLimit: '',
        expiresAt: '2027-12-31',
      });
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateTradeInStatus = async (id, status) => {
    try {
      await apiFetch(`/api/tradein/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify('Đã cập nhật trạng thái phiếu thu cũ.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateInstallmentStatus = async (id, status) => {
    try {
      await apiFetch(`/api/installments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify('Đã cập nhật trạng thái hồ sơ trả góp.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleToggleCoupon = async (id) => {
    try {
      await apiFetch(`/api/coupons/${id}/toggle`, { method: 'PATCH' });
      notify('Đã cập nhật trạng thái mã.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteCoupon = async (c) => {
    if (!window.confirm(`Xóa mã giảm giá "${c.code}"?`)) return;
    try {
      await apiFetch(`/api/coupons/${c.id}`, { method: 'DELETE' });
      notify('Đã xóa mã giảm giá.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const maxStatusCount = Math.max(
    1,
    ...(stats?.ordersByStatus || []).map((x) => Number(x.count || 0))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Bảng điều khiển Quản trị</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý kho hàng, đơn hàng, thống kê doanh thu và cấu hình trợ lý AI.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200/80">
          {[
            { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
            { id: 'products', label: `Sản phẩm (${products.length})`, icon: Package },
            { id: 'used', label: 'Hàng cũ', icon: Package },
            { id: 'orders', label: `Đơn hàng (${orders.length})`, icon: ShoppingBag },
            { id: 'coupons', label: `Mã giảm giá (${coupons.length})`, icon: TicketPercent },
            { id: 'installments', label: `Trả góp (${installments.length})`, icon: CreditCard },
            { id: 'tradein', label: `Thu cũ (${tradeIns.length})`, icon: Repeat },
            { id: 'email', label: 'Email', icon: Mail },
            { id: 'ai', label: 'Cấu hình AI', icon: Sparkles },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  tab === t.id
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="mb-4 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-2 w-fit animate-fade-in-up">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {loading && !stats && (
        <div className="py-20 text-center text-sm text-slate-500">Đang tải dữ liệu quản trị...</div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Doanh thu</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatVnd(stats.kpis.totalRevenue)}
              </div>
              <div className="mt-1 text-[11px] text-emerald-600 font-medium">
                {stats.kpis.totalOrders} đơn hàng hợp lệ
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Chờ xác nhận</span>
                <ShoppingBag className="w-4 h-4 text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {stats.kpis.pendingOrders}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">Cần xử lý ngay</div>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Lượt hỏi HTech AI</span>
                <MessageSquare className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {stats.kpis.totalAiChats}
              </div>
              <div className="mt-1 text-[11px] text-indigo-600 font-medium">
                Chế độ: {stats.aiStatus.activeProvider.toUpperCase()}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Tìm kiếm thông minh</span>
                <Search className="w-4 h-4 text-sky-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {stats.kpis.totalSmartSearches}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {stats.kpis.totalProducts} sản phẩm đang bán
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Order Status Chart */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200/80">
              <h3 className="font-bold text-sm text-slate-900 mb-4">Phân bổ đơn hàng theo trạng thái</h3>
              <div className="space-y-3">
                {['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'].map((status) => {
                  const row = (stats.ordersByStatus || []).find((x) => x.status === status) || { count: 0, amount: 0 };
                  const meta = ORDER_STATUS_META[status];
                  const pct = Math.round((row.count / maxStatusCount) * 100);
                  return (
                    <div key={status} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700">{meta.label}</span>
                        <span className="text-slate-500">
                          {row.count} đơn • {formatVnd(row.amount)}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                          style={{ width: `${row.count ? Math.max(8, pct) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Low Stock Alert */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200/80">
              <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Cảnh báo tồn kho thấp (≤ 10)
              </h3>
              {stats.lowStockProducts.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">Tất cả sản phẩm đều còn dồi dào.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {stats.lowStockProducts.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">{p.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {p.sku} • {p.brand}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold shrink-0 ${
                          p.stock <= 5
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        Còn {p.stock}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent AI queries */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200/80">
            <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Câu hỏi khách hàng hỏi HTech AI gần đây
            </h3>
            {stats.recentChats.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Chưa có hội thoại AI nào. Hãy mở widget HTech AI ở góc phải dưới để thử nghiệm!
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.recentChats.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                    <span className="text-slate-700 truncate">“{c.content}”</span>
                    <span className="text-[11px] text-slate-400 shrink-0">{formatDate(c.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: PRODUCTS */}
      {tab === 'used' && <UsedInventory products={products} refresh={loadAll} notify={notify}/>}
      {tab === 'products' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Danh sách sản phẩm</h3>
            <button
              onClick={openCreateProduct}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm sản phẩm
            </button>
          </div>
          <input type="search" placeholder="Tìm tên, hãng hoặc SKU" className="m-4 p-2 border border-slate-200 rounded-lg text-sm" value={productQuery} onChange={e=>setProductQuery(e.target.value)}/>
          <PagedList key={productQuery} items={products.filter(p => [p.name,p.brand,p.sku].join(' ').toLowerCase().includes(productQuery.trim().toLowerCase()))}>{page =>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3">Giá bán</th>
                  <th className="px-4 py-3">Tồn kho</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {page.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                        />
                        <div>
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {p.sku} • {p.brand}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.categoryName}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{formatVnd(p.price)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          p.stock <= 5
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEditProduct(p)}
                          className="p-2 rounded-lg hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 cursor-pointer"
                          title="Chỉnh sửa"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p)}
                          className="p-2 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          }</PagedList>
        </div>
      )}

      {/* TAB: ORDERS */}
      {tab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900">Quản lý đơn hàng</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Tổng tiền</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const meta = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.pending;
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70 align-top">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{o.orderCode}</div>
                        <div className="text-[11px] text-slate-400">{formatDate(o.createdAt)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{o.customerName}</div>
                        <div className="text-[11px] text-slate-500">{o.customerPhone}</div>
                        <div className="text-[11px] text-slate-400 max-w-[200px] truncate">{o.shippingAddress}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {o.items.map((it) => (
                          <div key={it.id} className="truncate max-w-[220px]">
                            {it.productName} × {it.quantity}
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-indigo-600">
                        {formatVnd(o.totalAmount)}
                        <div className="text-[10px] font-medium text-slate-400">{o.paymentMethod}</div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold outline-none cursor-pointer ${meta.className}`}
                        >
                          {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: EMAIL / SMTP */}
      {tab === 'email' && (
        <form
          onSubmit={handleSaveEmailSettings}
          className="max-w-2xl bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4"
        >
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Mail className="w-5 h-5 text-slate-700" />
              Cấu hình gửi email đơn hàng (Gmail / SMTP)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Dùng <strong>Mật khẩu ứng dụng (App Password)</strong> 16 ký tự của Gmail (Google Account → Bảo mật → Xác minh 2 bước).
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Host</label>
              <input
                value={emailForm.smtpHost}
                onChange={(e) => setEmailForm({ ...emailForm, smtpHost: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Port</label>
              <input
                value={emailForm.smtpPort}
                onChange={(e) => setEmailForm({ ...emailForm, smtpPort: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email gửi (SMTP_USER)</label>
              <input
                type="email"
                value={emailForm.smtpUser}
                onChange={(e) => setEmailForm({ ...emailForm, smtpUser: e.target.value })}
                placeholder="shop@gmail.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                App Password {emailForm.hasSmtpPass && <span className="text-emerald-600">(Đã lưu)</span>}
              </label>
              <input
                type="password"
                value={emailForm.smtpPass}
                onChange={(e) => setEmailForm({ ...emailForm, smtpPass: e.target.value })}
                placeholder={emailForm.hasSmtpPass ? '•••••••• (để trống nếu giữ nguyên)' : '16 ký tự App Password'}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email hiển thị người gửi (tùy chọn)</label>
              <input
                type="email"
                value={emailForm.smtpFrom}
                onChange={(e) => setEmailForm({ ...emailForm, smtpFrom: e.target.value })}
                placeholder="Mặc định giống Email gửi"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gửi thử tới email</label>
              <input
                type="email"
                value={emailForm.testTo}
                onChange={(e) => setEmailForm({ ...emailForm, testTo: e.target.value })}
                placeholder="email_nhan_thu@gmail.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Lưu cấu hình Email
            </button>
            <button
              type="button"
              onClick={handleTestEmail}
              disabled={emailTesting}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              {emailTesting ? 'Đang gửi...' : 'Gửi email test'}
            </button>
          </div>

          {emailTestResult && (
            <div
              className={`p-3 rounded-xl text-xs border ${
                emailTestResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {emailTestResult.message}
            </div>
          )}
        </form>
      )}

      {/* TAB: AI SETTINGS */}
      {tab === 'ai' && (
        <form
          onSubmit={handleSaveAiSettings}
          className="max-w-2xl bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5"
        >
          <div>
            <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              Cấu hình Bộ não AI (HTech AI)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Mặc định hệ thống chạy mượt bằng <strong>Smart Local AI</strong> tích hợp sẵn (không cần API key).
              Khi bạn điền API key của Gemini hoặc OpenAI, trợ lý sẽ tự nâng cấp sang LLM thật và vẫn tự fallback an toàn nếu mất mạng.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Chế độ AI</label>
            <select
              value={aiForm.aiProvider}
              onChange={(e) => setAiForm({ ...aiForm, aiProvider: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
            >
              <option value="auto">Tự động (Ưu tiên Gemini / OpenAI nếu có key, fallback Local AI)</option>
              <option value="local">Smart Local AI (Chạy nội bộ, miễn phí, tốc độ cao)</option>
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI</option>
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Gemini API Key {aiForm.hasGeminiKey && <span className="text-emerald-600">(Đã cấu hình)</span>}
              </label>
              <input
                type="password"
                value={aiForm.geminiApiKey}
                onChange={(e) => setAiForm({ ...aiForm, geminiApiKey: e.target.value })}
                placeholder={aiForm.hasGeminiKey ? '•••••••••••• (để trống nếu giữ nguyên)' : 'AIza...'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Gemini Model</label>
              <input
                value={aiForm.geminiModel}
                onChange={(e) => setAiForm({ ...aiForm, geminiModel: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                OpenAI API Key {aiForm.hasOpenaiKey && <span className="text-emerald-600">(Đã cấu hình)</span>}
              </label>
              <input
                type="password"
                value={aiForm.openaiApiKey}
                onChange={(e) => setAiForm({ ...aiForm, openaiApiKey: e.target.value })}
                placeholder={aiForm.hasOpenaiKey ? '•••••••••••• (để trống nếu giữ nguyên)' : 'sk-...'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">OpenAI Model</label>
              <input
                value={aiForm.openaiModel}
                onChange={(e) => setAiForm({ ...aiForm, openaiModel: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Lưu cấu hình AI
            </button>
            <button
              type="button"
              onClick={handleTestAi}
              disabled={aiTesting}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 text-sm font-semibold transition cursor-pointer"
            >
              {aiTesting ? 'Đang kiểm tra...' : 'Kiểm tra kết nối Gemini'}
            </button>
          </div>
          {aiTestResult && (
            <div
              className={`p-3 rounded-xl text-xs border break-all ${
                aiTestResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {aiTestResult.message}
            </div>
          )}
        </form>
      )}

      {/* TAB: TRADE-IN */}
      {tab === 'tradein' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900">Phiếu đăng ký thu cũ đổi mới</h3>
          </div>
          {tradeIns.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              Chưa có yêu cầu thu cũ đổi mới nào.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Mã phiếu</th>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Máy cũ</th>
                    <th className="px-4 py-3">Định giá / Lên đời</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tradeIns.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{r.requestCode}</div>
                        <div className="text-[11px] text-slate-400">{formatDate(r.createdAt)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{r.customerName}</div>
                        <div className="text-[11px] text-slate-500">{r.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{r.oldDeviceName}</div>
                        <div className="text-[11px] text-slate-500">{r.oldCondition} · {r.storeSlug?.toUpperCase()}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">
                          Thu: {formatVnd(r.estimatedValue)} (+{formatVnd(r.tradeInBonus)})
                        </div>
                        {r.targetProductName && (
                          <div className="text-[11px] text-slate-500">
                            Lên đời: {r.targetProductName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={r.status}
                          onChange={(e) => handleUpdateTradeInStatus(r.id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold outline-none cursor-pointer"
                        >
                          <option value="pending">Chờ kiểm tra</option>
                          <option value="appraised">Đã báo giá</option>
                          <option value="completed">Hoàn tất</option>
                          <option value="cancelled">Đã hủy</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: INSTALLMENTS */}
      {tab === 'installments' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900">Hồ sơ đăng ký trả góp</h3>
          </div>
          {installments.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              Chưa có khách hàng đăng ký trả góp nào.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Mã hồ sơ</th>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3">Gói trả góp</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {installments.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{r.requestCode}</div>
                        <div className="text-[11px] text-slate-400">{formatDate(r.createdAt)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{r.customerName}</div>
                        <div className="text-[11px] text-slate-500">{r.customerPhone}</div>
                        {r.cccdLast4 && (
                          <div className="text-[10px] text-slate-400">CCCD: ****{r.cccdLast4}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{r.productName}</div>
                        <div className="text-[11px] text-slate-500">{formatVnd(r.productPrice)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">
                          {formatVnd(r.monthlyPayment)}/tháng × {r.months}T
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {r.provider === 'credit_card' ? 'Thẻ tín dụng (0%)' : 'Tài chính (~1.8%/T)'}
                          {' · '}Trả trước {r.downPaymentPercent}%
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={r.status}
                          onChange={(e) => handleUpdateInstallmentStatus(r.id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold outline-none cursor-pointer"
                        >
                          <option value="pending">Chờ duyệt</option>
                          <option value="approved">Đã duyệt</option>
                          <option value="rejected">Từ chối</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: COUPONS */}
      {tab === 'coupons' && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Create form */}
          <form
            onSubmit={handleCreateCoupon}
            className="bg-white rounded-3xl border border-slate-200/80 p-5 space-y-3 h-fit"
          >
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-600" />
              Tạo mã giảm giá mới
            </h3>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Mã code *</label>
              <input
                required
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                placeholder="VD: SALE300"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold uppercase"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tiêu đề *</label>
              <input
                required
                value={couponForm.title}
                onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })}
                placeholder="Giảm 300K cuối tuần"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Loại</label>
                <select
                  value={couponForm.discountType}
                  onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="fixed">Tiền mặt (₫)</option>
                  <option value="percent">Phần trăm (%)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Giá trị giảm *</label>
                <input
                  required
                  type="number"
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                  placeholder={couponForm.discountType === 'percent' ? '10' : '200000'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Đơn tối thiểu</label>
                <input
                  type="number"
                  value={couponForm.minOrderAmount}
                  onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
                  placeholder="1000000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Hạn dùng</label>
                <input
                  type="date"
                  value={couponForm.expiresAt}
                  onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Mô tả ngắn</label>
              <input
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                placeholder="Điều kiện áp dụng..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              Tạo mã giảm giá
            </button>
          </form>

          {/* List */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">Danh sách mã giảm giá</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {coupons.map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-extrabold">
                        {c.code}
                      </span>
                      <span className="font-bold text-slate-900">{c.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.active ? 'Đang bật' : 'Tạm dừng'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Giảm{' '}
                      <strong>
                        {c.discountType === 'percent' ? `${c.discountValue}%` : formatVnd(c.discountValue)}
                      </strong>
                      {c.minOrderAmount > 0 ? ` • Đơn từ ${formatVnd(c.minOrderAmount)}` : ''}
                      {` • Đã dùng ${c.usedCount}${c.usageLimit ? `/${c.usageLimit}` : ''}`}
                      {c.expiresAt ? ` • HSD ${c.expiresAt}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleToggleCoupon(c.id)}
                      className="p-2 rounded-lg hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      title={c.active ? 'Tạm dừng mã' : 'Bật lại mã'}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCoupon(c)}
                      className="p-2 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                      title="Xóa mã"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Product Create/Edit Modal */}
      {showProdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 animate-fade-in-up"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900">
                {editingId ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h3>
              <button
                type="button"
                onClick={() => setShowProdModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tên sản phẩm *</label>
                <input
                  required
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Thương hiệu *</label>
                <input
                  required
                  value={prodForm.brand}
                  onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Danh mục</label>
                <select
                  value={prodForm.categoryId}
                  onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Giá bán (₫) *</label>
                <input
                  required
                  type="number"
                  value={prodForm.price}
                  onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tồn kho *</label>
                <input
                  required
                  type="number"
                  value={prodForm.stock}
                  onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">URL hình ảnh</label>
              <input
                value={prodForm.imageUrl}
                onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mô tả ngắn</label>
              <input
                value={prodForm.shortDesc}
                onChange={(e) => setProdForm({ ...prodForm, shortDesc: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tags hỗ trợ AI (cách nhau bằng dấu phẩy)
              </label>
              <input
                value={prodForm.tags}
                onChange={(e) => setProdForm({ ...prodForm, tags: e.target.value })}
                placeholder="laptop, lap trinh, gon nhe, duoi 20 trieu"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={prodForm.featured}
                onChange={(e) => setProdForm({ ...prodForm, featured: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600"
              />
              Đánh dấu sản phẩm nổi bật
            </label>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowProdModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                {editingId ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
