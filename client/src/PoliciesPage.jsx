import { useEffect, useState } from 'react';
import {
  TicketPercent,
  Copy,
  Check,
  ShieldCheck,
  RotateCcw,
  CreditCard,
  Repeat,
  Truck,
  GraduationCap,
  ArrowLeft,
  PhoneCall,
} from 'lucide-react';
import { apiFetch, formatVnd } from './lib/api';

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

export default function PoliciesPage({ onGoStore }) {
  const [coupons, setCoupons] = useState([]);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    document.title = 'Mã giảm giá & Chính sách — HTech';
    apiFetch('/api/coupons')
      .then((res) => setCoupons(res.coupons || []))
      .catch(() => setCoupons([]));
  }, []);

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onGoStore?.();
            }}
            className="flex items-center gap-2.5 text-slate-900 font-extrabold text-lg"
          >
            <img src="/htech.svg" width="38" height="34" alt="" />
            <span>
              H<b className="text-indigo-600">Tech</b>
            </span>
          </a>

          <div className="flex items-center gap-2">
            <a
              href="tel:02471001234"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Gọi 0247 100 1234
            </a>
            <button
              onClick={onGoStore}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Về cửa hàng
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-sky-200 mb-3">
            <TicketPercent className="w-3.5 h-3.5" />
            Trang ưu đãi & chính sách chính thức
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Mã giảm giá & Chính sách chương trình
          </h1>
          <p className="mt-2 text-sm text-slate-300 max-w-2xl">
            Tổng hợp toàn bộ voucher đang áp dụng, chế độ bảo hành, đổi trả, trả góp 0% và ưu đãi Học sinh – Sinh viên tại hệ thống Hà Nội, TP.HCM & Đà Nẵng.
          </p>
        </div>
      </section>

      {/* Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Active Coupons */}
        <section>
          <h2 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
            <TicketPercent className="w-5 h-5 text-indigo-600" />
            Mã giảm giá đang áp dụng ({coupons.length})
          </h2>
          {coupons.length === 0 ? (
            <div className="text-xs text-slate-500 py-10 text-center bg-white rounded-3xl border border-dashed border-slate-300">
              Hiện chưa có mã giảm giá nào đang mở.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="p-5 rounded-3xl bg-white border border-indigo-200/80 shadow-xs flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <span className="inline-flex items-center px-3 py-1 rounded-xl bg-indigo-600 text-white text-xs font-extrabold tracking-wide">
                      {c.code}
                    </span>
                    <h3 className="font-extrabold text-base text-slate-900 mt-2.5">{c.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{c.description}</p>
                    <p className="text-[11px] font-semibold text-slate-400 mt-2.5">
                      Đơn tối thiểu {formatVnd(c.minOrderAmount)}
                      {c.expiresAt ? ` • HSD: ${c.expiresAt}` : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopy(c.code)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      copied === c.code
                        ? 'bg-emerald-600 text-white'
                        : 'bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700'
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
        </section>

        {/* Policies */}
        <section>
          <h2 className="text-lg font-extrabold text-slate-900 mb-4">
            Chính sách & Chương trình ưu đãi
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {POLICIES.map((pol) => {
              const Icon = pol.icon;
              return (
                <div
                  key={pol.title}
                  className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-3"
                >
                  <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${pol.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-slate-900">{pol.title}</h3>
                  <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                    {pol.items.map((it) => (
                      <li key={it} className="flex gap-2">
                        <span className="text-indigo-500 font-bold">•</span>
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
