import React, { useEffect, useState } from 'react';
import {
  X,
  Trash2,
  Tag,
  ShoppingBag,
  CheckCircle2,
  CreditCard,
  Smartphone,
  Landmark,
  ShieldCheck,
  Phone,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR, extractErrorMessage } from '../utils/format';

export default function CartDrawer() {
  const {
    items,
    couponCode,
    paymentConfig,
    pricing,
    drawerOpen,
    setDrawerOpen,
    removeItem,
    applyCoupon,
    checkout,
  } = useCart();
  const { showToast } = useToast();
  const [inputCode, setInputCode] = useState(couponCode || '');
  const [payMethod, setPayMethod] = useState('upi');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (couponCode) setInputCode(couponCode);
  }, [couponCode]);

  if (!drawerOpen) return null;

  const isRazorpay = Boolean(paymentConfig?.razorpay_enabled);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    applyCoupon(inputCode);
  };

  const handleCheckout = async () => {
    setSubmitting(true);
    try {
      await checkout(payMethod, { customer_phone: phone.trim() });
    } catch (err) {
      showToast(extractErrorMessage(err, 'Checkout failed.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-navy-950/70 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
      <aside className="relative w-full max-w-md bg-white dark:bg-navy-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-700">
        <div className="p-5 bg-navy-900 text-white flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2 font-extrabold text-sm">
            <ShoppingBag className="w-4 h-4 text-cyanpvz-400" />
            Your Cart ({items.length})
          </div>
          <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16 space-y-2 text-slate-500 dark:text-slate-400 text-sm">
              <ShoppingBag className="w-10 h-10 mx-auto opacity-30" />
              <p className="font-bold">Your cart is empty.</p>
              <p className="text-xs">Explore courses, bundles, and the Sunday webinar in Store.</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-800/60 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyanpvz-600 dark:text-cyanpvz-400">
                        {item.badge}
                      </span>
                      <h4 className="font-bold text-xs text-navy-900 dark:text-white leading-snug">
                        {item.title}
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-navy-900 dark:text-white">
                          {formatINR(item.price)}
                        </span>
                        <span className="text-[11px] line-through text-slate-400">
                          {formatINR(item.mrp)}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleApplyCoupon} className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-amberpvz-500" /> Apply Student Coupon
                </label>
                <div className="flex gap-2">
                  <input
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                    placeholder="e.g. PRAVIZ20"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-navy-950 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-navy-900 dark:bg-cyanpvz-500 text-white dark:text-navy-950 text-xs font-extrabold"
                  >
                    Apply
                  </button>
                </div>
                {pricing.coupon_message && (
                  <p
                    className={`text-[11px] font-semibold flex items-center gap-1 ${
                      pricing.coupon_valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {pricing.coupon_valid && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    {pricing.coupon_message}
                  </p>
                )}
              </form>

              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-cyanpvz-500" /> WhatsApp / Phone (optional, for receipt)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-navy-950 text-xs focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
                />
              </div>

              {!isRazorpay && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Payment Method (Local Sandbox Mode)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'upi', label: 'UPI / QR', Icon: Smartphone },
                      { id: 'card', label: 'Card', Icon: CreditCard },
                      { id: 'netbanking', label: 'NetBank', Icon: Landmark },
                    ].map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPayMethod(id)}
                        className={`p-2.5 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-1 transition ${
                          payMethod === id
                            ? 'border-cyanpvz-500 bg-cyanpvz-500/10 text-cyanpvz-600 dark:text-cyanpvz-400'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" /> {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-950 space-y-3">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                  isRazorpay
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                {isRazorpay ? 'Secured by Razorpay' : 'Sandbox Dev Mode'}
              </span>
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span>{formatINR(pricing.subtotal)}</span>
              </div>
              {pricing.discount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                  <span>Coupon Discount ({couponCode})</span>
                  <span>-{formatINR(pricing.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-navy-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
                <span>Total (incl. 18% GST)</span>
                <span>{formatINR(pricing.total)}</span>
              </div>
            </div>
            <button
              onClick={handleCheckout}
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 disabled:opacity-60 text-navy-950 font-extrabold text-xs transition"
            >
              {submitting
                ? 'Processing...'
                : pricing.total <= 0
                ? 'Unlock Free with Coupon'
                : isRazorpay
                ? `Pay Securely with Razorpay • ${formatINR(pricing.total)}`
                : `Complete Sandbox Order • ${formatINR(pricing.total)}`}
            </button>
            <p className="text-[10px] text-center text-slate-500">
              {isRazorpay
                ? 'Order totals, coupons & HMAC signatures are verified server-side by FastAPI.'
                : 'Add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in backend/.env to enable live Razorpay Checkout.'}
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
