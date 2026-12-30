import { brandText } from '../lib/brand';
import { X, Check, Phone } from 'lucide-react';

export function formatPhone(phone = '') {
  const clean = String(phone).replace(/\D/g, '');
  if (clean.length === 11 || clean.length === 10) {
    return `${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}`;
  }
  return phone;
}

export default function StoreModal({ open, stores, selectedStore, onSelectStore, onClose }) {
  if (!open) return null;

  const choose = (slug) => {
    onSelectStore(slug);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Chọn cửa hàng</h2>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          <button
            onClick={() => choose('all')}
            className="w-full px-5 py-3.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3 cursor-pointer"
          >
            <div>
              <div className="text-sm font-medium text-slate-900">Tất cả cửa hàng</div>
              <div className="text-xs text-slate-500">Xem toàn bộ sản phẩm và giá thấp nhất</div>
            </div>
            {selectedStore === 'all' && <Check className="w-4 h-4 text-slate-900 shrink-0" />}
          </button>

          {stores.map((st) => {
            const active = selectedStore === st.slug;
            return (
              <div
                key={st.id}
                onClick={() => choose(st.slug)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    choose(st.slug);
                  }
                }}
                className={`w-full px-5 py-3.5 hover:bg-slate-50 flex items-center justify-between gap-3 cursor-pointer ${
                  active ? 'bg-slate-50' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 flex items-center gap-2">
                    <span>{brandText(st.name)}</span>
                    {active && <Check className="w-4 h-4 text-slate-900 shrink-0" />}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{st.address}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {st.openHours} · Còn {st.availableProducts} mẫu
                  </div>
                </div>

                <a
                  href={`tel:${st.phone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {formatPhone(st.phone)}
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
