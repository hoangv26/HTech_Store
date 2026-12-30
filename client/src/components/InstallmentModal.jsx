import { useMemo, useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { apiFetch, formatVnd } from '../lib/api';

const MONTHS_OPTIONS = [3, 6, 9, 12];
const DOWN_OPTIONS = [0, 20, 30, 40, 50];

export default function InstallmentModal({
  open,
  product,
  price,
  storeSlug = 'all',
  onClose,
}) {
  const [provider, setProvider] = useState('credit_card'); // credit_card | finance_company
  const [downPct, setDownPct] = useState(0);
  const [months, setMonths] = useState(6);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cccdLast4, setCccdLast4] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  const productPrice = Number(price || product?.price || 0);

  const calc = useMemo(() => {
    const downAmount = Math.round((productPrice * downPct) / 100);
    const loan = Math.max(0, productPrice - downAmount);
    const monthlyRate = provider === 'finance_company' ? 1.8 : 0;
    const monthlyInterest = Math.round((loan * monthlyRate) / 100);
    const monthlyPrincipal = Math.round(loan / months);
    const monthlyPayment = monthlyPrincipal + monthlyInterest;
    const totalPayable = downAmount + monthlyPayment * months;
    const interestTotal = Math.max(0, totalPayable - productPrice);
    return { downAmount, loan, monthlyRate, monthlyPayment, totalPayable, interestTotal };
  }, [productPrice, downPct, months, provider]);

  if (!open || !product) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/installments', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          productName: product.name,
          productPrice,
          storeSlug,
          provider,
          downPaymentPercent: downPct,
          months,
          customerName: name,
          customerPhone: phone,
          cccdLast4,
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

  const handleClose = () => {
    setSubmitted(null);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Tính & đăng ký trả góp</h2>
            <p className="text-xs text-slate-500 truncate max-w-[360px]">
              {product.name} · {formatVnd(productPrice)}
            </p>
          </div>
          <button
            onClick={handleClose}
            aria-label="Đóng"
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {submitted ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-lg font-semibold text-slate-900">Đã gửi hồ sơ trả góp</h3>
              <p className="text-sm text-slate-600">
                Mã hồ sơ: <strong className="text-slate-900">{submitted.requestCode}</strong>
              </p>
              <div className="mx-auto max-w-sm rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Hình thức</span>
                  <span className="font-medium text-slate-900">
                    {submitted.provider === 'credit_card' ? 'Thẻ tín dụng (0%)' : 'Công ty tài chính'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trả trước ({submitted.downPaymentPercent}%)</span>
                  <span className="font-medium text-slate-900">{formatVnd(submitted.downPaymentAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Góp mỗi tháng ({submitted.months}T)</span>
                  <span className="font-semibold text-slate-900">{formatVnd(submitted.monthlyPayment)}</span>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Nhân viên cửa hàng sẽ gọi xác nhận và hướng dẫn duyệt hồ sơ trong ít phút.
              </p>
              <button
                onClick={handleClose}
                className="mt-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Method */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Hình thức trả góp</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setProvider('credit_card')}
                    className={`px-3 py-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      provider === 'credit_card'
                        ? 'border-slate-900 bg-slate-50 font-semibold text-slate-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div>Thẻ tín dụng</div>
                    <div className="text-[11px] font-normal text-slate-500 mt-0.5">Lãi suất 0%</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProvider('finance_company');
                      if (downPct === 0) setDownPct(20);
                    }}
                    className={`px-3 py-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      provider === 'finance_company'
                        ? 'border-slate-900 bg-slate-50 font-semibold text-slate-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div>Công ty tài chính</div>
                    <div className="text-[11px] font-normal text-slate-500 mt-0.5">Qua CCCD · ~1.8%/tháng</div>
                  </button>
                </div>
              </div>

              {/* Down payment */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Trả trước</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {DOWN_OPTIONS.map((pct) => (
                    <button
                      type="button"
                      key={pct}
                      onClick={() => setDownPct(pct)}
                      className={`py-2 rounded-lg border text-xs cursor-pointer ${
                        downPct === pct
                          ? 'border-slate-900 bg-slate-900 text-white font-semibold'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Months */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Kỳ hạn</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {MONTHS_OPTIONS.map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setMonths(m)}
                      className={`py-2 rounded-lg border text-xs cursor-pointer ${
                        months === m
                          ? 'border-slate-900 bg-slate-900 text-white font-semibold'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {m} tháng
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Trả trước ({downPct}%)</span>
                  <span className="font-medium text-slate-900">{formatVnd(calc.downAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Số tiền trả góp</span>
                  <span className="font-medium text-slate-900">{formatVnd(calc.loan)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tổng lãi dự kiến</span>
                  <span className="font-medium text-slate-900">
                    {calc.interestTotal === 0 ? '0₫ (lãi suất 0%)' : formatVnd(calc.interestTotal)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Góp mỗi tháng</span>
                  <span className="text-lg font-bold text-slate-900">
                    {formatVnd(calc.monthlyPayment)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Tổng thanh toán</span>
                  <span>{formatVnd(calc.totalPayable)}</span>
                </div>
              </div>

              {/* Form */}
              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Họ tên *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Số điện thoại *</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-500"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    4 số cuối CCCD (tùy chọn)
                  </label>
                  <input
                    maxLength={4}
                    value={cccdLast4}
                    onChange={(e) => setCccdLast4(e.target.value.replace(/\D/g, ''))}
                    placeholder="1234"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Ghi chú</label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Gọi buổi chiều..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer"
              >
                {loading ? 'Đang gửi...' : 'Gửi đăng ký trả góp'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
