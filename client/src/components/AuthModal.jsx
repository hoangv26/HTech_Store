import { accountLabel } from '../lib/brand';
import { useEffect, useState } from 'react';
import { X, Package, Shield, UserCheck } from 'lucide-react';
import { apiFetch, formatDate, formatVnd, ORDER_STATUS_META, setToken } from '../lib/api';

export default function AuthModal({ open, user, onClose, onAuthSuccess, onLogout }) {
  const [mode, setMode] = useState('login'); // login | register
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [myOrders, setMyOrders] = useState([]);

  useEffect(() => {
    if (open && user) {
      apiFetch('/api/orders/my')
        .then((res) => setMyOrders(res.orders || []))
        .catch(() => setMyOrders([]));
    }
  }, [open, user]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : form;
      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setToken(res.token);
      onAuthSuccess(res.user);
      if (mode === 'register') onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (email, password) => {
    setMode('login');
    setForm((prev) => ({ ...prev, email, password }));
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[88vh] overflow-y-auto animate-fade-in-up">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="font-extrabold text-slate-900">
            {user ? 'Tài khoản & Đơn hàng' : mode === 'login' ? 'Đăng nhập HTech' : 'Tạo tài khoản mới'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {user ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
                    {user.role === 'admin' ? <Shield className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      {accountLabel(user.name)}
                      {user.role === 'admin' && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                          ADMIN
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">{user.email}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                >
                  Đăng xuất
                </button>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
                  <Package className="w-4 h-4" />
                  Đơn hàng của tôi ({myOrders.length})
                </h3>
                {myOrders.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    Bạn chưa có đơn hàng nào.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {myOrders.map((order) => {
                      const st = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
                      return (
                        <div key={order.id} className="p-3.5 rounded-2xl border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-xs text-slate-900">{order.orderCode}</span>
                              <span className="text-[11px] text-slate-400 ml-2">{formatDate(order.createdAt)}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.className}`}>
                              {st.label}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 space-y-0.5">
                            {order.items.map((it) => (
                              <div key={it.id} className="flex justify-between">
                                <span className="truncate pr-2">{it.productName} × {it.quantity}</span>
                                <span className="font-medium">{formatVnd(it.subtotal)}</span>
                              </div>
                            ))}
                          </div>
                          <div className="pt-1.5 border-t border-slate-100 flex justify-between text-xs font-extrabold">
                            <span>Tổng tiền</span>
                            <span className="text-indigo-600">{formatVnd(order.totalAmount)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
                    placeholder="Nguyễn Minh Anh"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu</label>
                <input
                  required
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
                  placeholder="Tối thiểu 6 ký tự"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-bold transition cursor-pointer"
              >
                {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Đăng ký ngay'}
              </button>

              <div className="text-center text-xs text-slate-500">
                {mode === 'login' ? (
                  <>
                    Chưa có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError('');
                      }}
                      className="font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Đăng ký
                    </button>
                  </>
                ) : (
                  <>
                    Đã có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                      }}
                      className="font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Đăng nhập
                    </button>
                  </>
                )}
              </div>

              {/* Demo quick fill */}
              <div className="pt-4 border-t border-slate-100">
                <div className="text-[11px] font-semibold text-slate-500 mb-2">
                  Tài khoản demo nhanh để kiểm thử:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => quickFill('admin@techpulse.vn', 'admin123')}
                    className="p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-left cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-indigo-700">Quản trị (Admin)</div>
                    <div className="text-[10px] text-slate-600">admin@techpulse.vn</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => quickFill('khach@techpulse.vn', '123456')}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-slate-700">Khách hàng</div>
                    <div className="text-[10px] text-slate-600">khach@techpulse.vn</div>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
