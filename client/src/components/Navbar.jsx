import { accountLabel } from '../lib/brand';
import {useState, useEffect} from 'react';
import {Search, ShoppingCart, Sparkles, User, LayoutDashboard, LogOut, X, MapPin, ChevronDown, TicketPercent, Award} from 'lucide-react';

export default function Navbar({
  view, onNavigate, cartCount, onOpenCart, user, onOpenAuth, onLogout, searchQuery,
  onSearchSubmit, onClearSearch, onOpenAiChat, stores = [], selectedStore, onOpenStoreModal, onOpenPolicies,
}) {
  const [value, setValue] = useState(searchQuery);
  const [cartBump, setCartBump] = useState(false);
  const branch = stores.find(s => s.slug === selectedStore);
  useEffect(() => setValue(searchQuery), [searchQuery]);
  useEffect(() => {
    if (cartCount <= 0) return;
    setCartBump(true);
    const t = setTimeout(() => setCartBump(false), 420);
    return () => clearTimeout(t);
  }, [cartCount]);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="shell mast">
        <button className="wordmark" onClick={() => { setValue(''); onNavigate('store'); }}>
          <img src="/htech.svg" width="40" height="36" alt="" />
          <span>H<b>Tech</b></span>
        </button>
        {view === 'store' && (
          <form role="search" className="finder" onSubmit={e => { e.preventDefault(); onSearchSubmit(value); }}>
            <button title="Tìm kiếm"><Search size={20}/></button>
            <input aria-label="Tìm sản phẩm" value={value} onChange={e => setValue(e.target.value)}
              placeholder="Tìm sản phẩm, thương hiệu, nhu cầu…" />
            {value && <button type="button" title="Xóa tìm kiếm" onClick={() => {setValue(''); onClearSearch();}}><X size={18}/></button>}
          </form>
        )}
        <div className="actions">
          <a href="/member" target="_blank" rel="noopener noreferrer" title="HTech Member — Hạng thành viên & đổi điểm" className="inline-flex items-center gap-1.5"><Award/><span>Member</span></a>
          <a href="/chinh-sach" target="_blank" rel="noopener noreferrer" title="Mở trang Mã giảm giá & Chính sách ở tab mới" className="inline-flex items-center gap-1.5"><TicketPercent/><span>Ưu đãi</span></a>
          <button title="Chọn chi nhánh" onClick={onOpenStoreModal}><MapPin/><span>{branch?.city || 'Toàn quốc'}</span><ChevronDown size={14}/></button>
          {user?.role === 'admin' && <button title={view === 'admin' ? 'Về cửa hàng' : 'Quản trị'} onClick={() => onNavigate(view === 'admin' ? 'store' : 'admin')}><LayoutDashboard/></button>}
          <button title={accountLabel(user?.name) || 'Đăng nhập'} onClick={onOpenAuth}><User/><span className="max-w-24 truncate">{accountLabel(user?.name) || 'Đăng nhập'}</span></button>
          {user && <button title="Đăng xuất" onClick={onLogout}><LogOut/></button>}
          <button className={`basket ${cartBump ? 'animate-cart-pop' : ''}`} title="Giỏ hàng" onClick={onOpenCart}><ShoppingCart/><b>{cartCount}</b></button>
        </div>
      </div>
    </header>
  );
}
