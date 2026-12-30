import { useEffect, useState } from 'react';
import {
  X,
  TicketPercent,
  Copy,
  Check,
  ShieldCheck,
  RotateCcw,
  CreditCard,
  Repeat,
  Truck,
  GraduationCap,
} from 'lucide-react';
import { apiFetch, formatVnd } from '../lib/api';

const POLICIES = [
  {
    icon: ShieldCheck,
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200/70',
    title: 'Bảo hành chính hãng',
    items: [
      'Hàng mới 100%: bảo hành chính hãng 12–24 tháng toàn quốc.',
      'Hàng cũ (Like New 98–99%): bảo hành 6 tháng tại cả 3 chi nhánh.',
      'Hàng đổi trả bảo hành / trưng bày: bảo hành 3–6 tháng rõ ràng.',
    ],
  },
  {
    icon: RotateCcw,
    color: 'text-violet-600 bg-violet-50 border-violet-200/70',
    title: 'Chính sách đổi trả 15–30 ngày',
    items: [
      'Hàng mới: 1 đổi 1 trong 15 ngày nếu lỗi phần cứng từ nhà sản xuất.',
      'Hàng cũ & đổi trả BH: hỗ trợ đổi máy tương đương trong 30 ngày đầu.',
      'Hoàn tiền 100% nếu hết sản phẩm cùng dòng để đổi.',
    ],
  },
  {
    icon: CreditCard,
    color: 'text-sky-600 bg-sky-50 border-sky-200/70',
    title: 'Trả góp 0% lãi suất',
    items: [
      'Hỗ trợ trả góp 0% qua thẻ tín dụng kỳ hạn 3, 6, 9, 12 tháng.',
      'Duyệt hồ sơ nhanh qua CCCD chỉ trong 10 phút tại cửa hàng.',
      'Không bắt buộc mua kèm phụ kiện hay bảo hiểm ẩn.',
    ],
  },
  {
    icon: Repeat,
    color: 'text-amber-600 bg-amber-50 border-amber-200/70',
    title: 'Thu cũ đổi mới — Lên đời tiết kiệm',
    items: [
      'Định giá minh bạch máy cũ ngay tại chi nhánh HN, TP.HCM & Đà Nẵng.',
      'Trợ giá thêm lên đến 2.000.000₫ khi lên đời laptop / flagship.',
      'Hỗ trợ sao lưu & chuyển dữ liệu miễn phí 100%.',
    ],
  },
  {
    icon: Truck,
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200/70',
    title: 'Giao hàng nhanh 2h & Thanh toán',
    items: [
      'Miễn phí giao hàng toàn quốc cho đơn từ 1.000.000₫.',
      'Giao siêu tốc 2 giờ nội thành Hà Nội, TP.HCM & Đà Nẵng.',
      'Hỗ trợ kiểm tra hàng trước khi thanh toán (COD) hoặc chuyển khoản.',
    ],
  },
  {
    icon: GraduationCap,
    color: 'text-rose-600 bg-rose-50 border-rose-200/70',
    title: 'Chương trình ưu đãi HSSV',
    items: [
      'Giảm ngay 500.000₫ với mã HSSV500 cho đơn từ 8.000.000₫.',
      'Tặng vệ sinh máy & cài phần mềm học tập/lập trình miễn phí.',
      'Áp dụng kèm bảo hành chính hãng đầy đủ tại 3 chi nhánh.',
    ],
  },
];

export default function PoliciesModal({ open, onClose }) {
  const [coupons, setCoupons] = useState([]);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    if (!open) return;
    apiFetch('/api/coupons')
      .then((res) => setCoupons(res.coupons || []))
      .catch(() => setCoupons([]));
  }, [open]);

  if (!open) return null;

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto animate-fade-in-up">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
              <TicketPercent className="w-5 h-5 text-indigo-600" />
              Mã giảm giá & Chính sách chương trình
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Áp dụng toàn hệ thống TechPulse AI (Hà Nội, TP.HCM & Đà Nẵng)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Active Coupons */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-3 flex items-center gap-1.5">
              <TicketPercent className="w-4 h-4" />
              Mã giảm giá đang áp dụng ({coupons.length})
            </h3>
            {coupons.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                Hiện chưa có mã giảm giá nào đang mở.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 via-white to-sky-50/70 border border-indigo-200/80 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white text-xs font-extrabold tracking-wide">
                        {c.code}
                      </div>
                      <div className="font-bold text-sm text-slate-900 mt-2">{c.title}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        {c.description}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400 mt-2">
                        Đơn tối thiểu {formatVnd(c.minOrderAmount)}
                        {c.expiresAt ? ` • HSD: ${c.expiresAt}` : ''}
                      </div>
                    </div>
                    <button
                      onClick={() => handleCopy(c.code)}
                      className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                        copied === c.code
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                      }`}
                    >
                      {copied === c.code ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Sao chép
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Policies & Programs */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Chính sách & Chương trình ưu đãi
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {POLICIES.map((pol) => {
                const Icon = pol.icon;
                return (
                  <div
                    key={pol.title}
                    className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2.5"
                  >
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${pol.color}`}>
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <h4 className="font-bold text-sm text-slate-900">{pol.title}</h4>
                    <ul className="space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                      {pol.items.map((it) => (
                        <li key={it} className="flex gap-1.5">
                          <span className="text-indigo-500 font-bold">•</span>
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
