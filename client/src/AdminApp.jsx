import { accountLabel } from './lib/brand';
import { useEffect, useState } from 'react';
import {
  Shield,
  ArrowLeft,

  LogOut,
  ExternalLink,
  UserCheck,
} from 'lucide-react';
import AdminDashboard from './components/AdminDashboard';
import { apiFetch, getToken, setToken } from './lib/api';

export default function AdminApp({ onGoStore }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [categories, setCategories] = useState([]);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = () => {
    apiFetch('/api/products/categories')
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadCategories();
    if (!getToken()) {
      setChecking(false);
      return;
    }
    apiFetch('/api/auth/me')
      .then((res) => {
        if (res.user?.role === 'admin') {
          setUser(res.user);
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        setToken('');
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.user?.role !== 'admin') {
        throw new Error('Tài khoản này không có quyền Quản trị viên.');
      }
      setToken(res.token);
      setUser(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    setEmail('');
    setPassword('');
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Đang kiểm tra phiên đăng nhập quản trị...
      </div>
    );
  }

  // Dedicated Admin Login Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-600/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-sky-500/20 blur-3xl pointer-events-none" />

        <div className="relative w-full max-w-md bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <img src="/htech.svg" width="38" height="36" alt="" />
            <div>
              <h1 className="font-extrabold text-xl leading-tight">HTech Admin</h1>
              <p className="text-xs text-slate-400">Trang quản trị độc lập (/admin)</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email quản trị viên
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@techpulse.vn"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Mật khẩu
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 text-white text-sm font-bold transition cursor-pointer"
            >
              {submitting ? 'Đang đăng nhập...' : 'Đăng nhập Quản trị'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setEmail('admin@techpulse.vn');
              setPassword('admin123');
              setError('');
            }}
            className="mt-4 w-full py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            Điền nhanh tài khoản demo (admin@techpulse.vn)
          </button>

          <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-center">
            <button
              type="button"
              onClick={onGoStore}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay về trang cửa hàng
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Dedicated Standalone Admin Shell
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Admin Topbar */}
      <header className="sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/htech.svg" width="38" height="36" alt="" />
            <div className="leading-tight">
              <div className="font-extrabold text-sm flex items-center gap-2">
                HTech Admin
                <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-[10px] font-bold">
                  /admin
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Hệ thống quản lý bán hàng & cấu hình AI
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onGoStore}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Xem cửa hàng
            </button>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-semibold text-slate-200">{accountLabel(user.name)}</span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition cursor-pointer"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Admin Content */}
      <main className="flex-1">
        <AdminDashboard
          categories={categories}
          onDataChanged={loadCategories}
        />
      </main>
    </div>
  );
}
