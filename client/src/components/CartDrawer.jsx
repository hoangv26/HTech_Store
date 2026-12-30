import { cartKey, conditionLabel } from '../lib/cart';
import { productImage } from '../lib/productImage';
import { useEffect, useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, CheckCircle2, ArrowRight, TicketPercent } from 'lucide-react';
import { apiFetch, formatVnd } from '../lib/api';

export default function CartDrawer({ open, items, user, onClose, onUpdateQty, onRemove, onClear, onOrderSuccess }) {
  const [step, setStep] = useState('cart'); // cart | checkout | success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null); // { code, discountAmount, title }
  const [couponError, setCouponError] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);

  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerPhone: user?.phone || '',
    customerEmail: user?.email || '',
    shippingAddress: user?.address || '',
    paymentMethod: 'COD',
    note: '',
  });

  useEffect(() => {
    if (!open) return;
    apiFetch('/api/coupons')
      .then((res) => setAvailableCoupons(res.coupons || []))
      .catch(() => setAvailableCoupons([]));
  }, [open]);

  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const discountAmount = appliedCoupon ? Math.min(appliedCoupon.discountAmount, subtotal) : 0;
  const shippingFee = subtotal >= 1_000_000 || subtotal === 0 ? 0 : 30_000;
  const total = Math.max(0, subtotal - discountAmount) + shippingFee;

  const handleApplyCoupon = async (codeOverride) => {
    const code = String(codeOverride ?? couponInput).trim().toUpperCase();
    setCouponError('');
    if (!code) {
      setAppliedCoupon(null);
      return;
    }
    try {
      const res = await apiFetch('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal }),
      });
      setCouponInput(res.coupon.code);
      setAppliedCoupon({
        code: res.coupon.code,
        title: res.coupon.title,
        discountAmount: res.discountAmount,
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    }
  };

  const handleCheckoutOpen = () => {
    setForm((prev) => ({
      ...prev,
      customerName: prev.customerName || user?.name || '',
      customerPhone: prev.customerPhone || user?.phone || '',
      customerEmail: prev.customerEmail || user?.email || '',
      shippingAddress: prev.shippingAddress || user?.address || '',
    }));
    setError('');
    setStep('checkout');
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          couponCode: appliedCoupon?.code || '',
          items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity, condition: i.product.activeCondition || 'new', store: i.product.activeStoreSlug || 'all', expectedPrice: i.product.price })),
        }),
      });
      setCreatedOrder(res.order);
      setAppliedCoupon(null);
      setCouponInput('');
      onClear();
      onOrderSuccess?.();
      setStep('success');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (step === 'success') setStep('cart');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-fade-in-up">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-indigo-600" />
            <h2 className="font-bold text-slate-900">
              {step === 'cart' && `Giỏ hàng (${items.reduce((s, i) => s + i.quantity, 0)})`}
              {step === 'checkout' && 'Thông tin giao hàng'}
              {step === 'success' && 'Đặt hàng thành công'}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
                    <ShoppingBag className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="font-semibold text-slate-700">Giỏ hàng của bạn đang trống</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-[240px]">
                    Hãy thử nhờ HTech AI tư vấn hoặc chọn sản phẩm công nghệ bạn yêu thích nhé.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map(({ product, quantity }) => (
                    <div
                      key={cartKey(product)}
                      className="flex gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50/50"
                    >
                      <img
                        src={productImage(product)}
                        alt={`${product.name} · ${conditionLabel[product.activeCondition || 'new'] || ''} ${product.inventory?.find(row => row.storeSlug === product.activeStoreSlug)?.city || ''}`}
                        className="w-20 h-20 rounded-xl object-contain bg-white shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                            {product.name}
                          </div>
                          <div className="text-xs font-semibold mt-1 text-slate-600">
                            {conditionLabel[product.activeCondition || 'new']} {product.inventory?.find(row => row.storeSlug === product.activeStoreSlug)?.city}
                          </div>
                          <div className="text-xs font-extrabold text-indigo-600 mt-1">
                            {formatVnd(product.price)}
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                            <button
                              onClick={() => onUpdateQty(cartKey(product), quantity - 1)}
                              className="p-1.5 hover:bg-slate-100 text-slate-600 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-bold">{quantity}</span>
                            <button
                              onClick={() => onUpdateQty(cartKey(product), Math.min(product.stock, quantity + 1))}
                              className="p-1.5 hover:bg-slate-100 text-slate-600 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            onClick={() => onRemove(cartKey(product))}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên *</label>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="Nguyễn Văn A"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại *</label>
                  <input
                    required
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                    placeholder="09xx xxx xxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                    placeholder="email@domain.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ nhận hàng *</label>
                <input
                  required
                  value={form.shippingAddress}
                  onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                  placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phương thức thanh toán</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'COD', label: 'Thanh toán COD', desc: 'Nhận hàng rồi trả' },
                    { id: 'BANKING', label: 'Chuyển khoản', desc: 'Demo VietQR/Bank' },
                  ].map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setForm({ ...form, paymentMethod: m.id })}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        form.paymentMethod === m.id
                          ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{m.label}</div>
                      <div className="text-[11px] text-slate-500">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ghi chú đơn hàng</label>
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Giao giờ hành chính, gọi trước khi giao..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </form>
          )}

          {step === 'success' && createdOrder && (
            <div className="h-full flex flex-col items-center justify-center text-center py-10">
              <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-9 h-9 text-emerald-600" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">Đặt hàng thành công!</h3>
              <p className="text-sm text-slate-600 mt-1">
                Mã đơn hàng: <span className="font-bold text-indigo-600">{createdOrder.orderCode}</span>
              </p>
              <p className="text-xs text-slate-500 mt-2 max-w-xs">
                Cảm ơn bạn đã mua sắm tại HTech. Chúng tôi sẽ sớm liên hệ xác nhận và giao hàng.
              </p>
              <div className="mt-5 w-full rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left space-y-2">
                {createdOrder.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span className="text-slate-600 truncate pr-2">
                      {it.productName} × {it.quantity}
                    </span>
                    <span className="font-semibold text-slate-900">{formatVnd(it.subtotal)}</span>
                  </div>
                ))}
                {createdOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-xs text-emerald-600 font-semibold">
                    <span>Giảm giá ({createdOrder.couponCode})</span>
                    <span>-{formatVnd(createdOrder.discountAmount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold">
                  <span>Tổng thanh toán</span>
                  <span className="text-indigo-600">{formatVnd(createdOrder.totalAmount)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step !== 'success' && items.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50/70 space-y-3">
            {/* Coupon Box */}
            <div className="space-y-2">
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <TicketPercent className="w-3.5 h-3.5 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã giảm giá (VD: TECHPULSE10)"
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none focus:border-indigo-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyCoupon()}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition cursor-pointer shrink-0"
                >
                  Áp dụng
                </button>
              </div>
              {couponError && (
                <div className="text-[11px] font-medium text-rose-600">{couponError}</div>
              )}
              {appliedCoupon && (
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-700 font-semibold">
                  <span>Đã áp dụng <strong>{appliedCoupon.code}</strong> (-{formatVnd(discountAmount)})</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                      setCouponError('');
                    }}
                    className="text-rose-500 hover:underline cursor-pointer"
                  >
                    Gỡ
                  </button>
                </div>
              )}
              {!appliedCoupon && availableCoupons.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {availableCoupons.slice(0, 3).map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => handleApplyCoupon(c.code)}
                      className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 text-indigo-700 text-[10px] font-bold shrink-0 cursor-pointer transition"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính</span>
                <span className="font-semibold">{formatVnd(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Giảm giá ({appliedCoupon?.code})</span>
                  <span>-{formatVnd(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Phí vận chuyển</span>
                <span className="font-semibold text-emerald-600">
                  {shippingFee === 0 ? 'Miễn phí' : formatVnd(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Tổng cộng</span>
                <span className="text-indigo-600">{formatVnd(total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                onClick={handleCheckoutOpen}
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm shadow-indigo-200"
              >
                Tiến hành đặt hàng
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-2xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={loading}
                  className="flex-1 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-bold transition cursor-pointer"
                >
                  {loading ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
                </button>
              </div>
            )}
          </div>
        )}

        {step === 'success' && (
          <div className="p-5 border-t border-slate-200">
            <button
              onClick={handleClose}
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
            >
              Tiếp tục mua sắm
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
