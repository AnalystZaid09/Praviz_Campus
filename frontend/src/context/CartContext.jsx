import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { couponsAPI, ordersAPI } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { extractErrorMessage } from '../utils/format';
import { openRazorpayModal } from '../utils/razorpay';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, refreshUser, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('praviz_cart_v2') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [couponCode, setCouponCode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refFromUrl = params.get('ref');
      if (refFromUrl && /^PVZ-REF-[A-Z0-9]+$/i.test(refFromUrl.trim())) {
        const clean = refFromUrl.trim().toUpperCase();
        localStorage.setItem('praviz_ref_code', clean);
        return clean;
      }
      return localStorage.getItem('praviz_ref_code') || '';
    } catch {
      return '';
    }
  });
  const [paymentConfig, setPaymentConfig] = useState({
    razorpay_enabled: false,
    key_id: '',
    mode: 'sandbox',
  });
  const [pricing, setPricing] = useState({
    subtotal: 0,
    discount: 0,
    total: 0,
    coupon_valid: false,
    coupon_message: '',
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('praviz_cart_v2', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    ordersAPI
      .paymentConfig()
      .then((cfg) => setPaymentConfig(cfg))
      .catch(() => {});
  }, []);

  const recalc = useCallback(
    async (nextItems, nextCoupon = couponCode) => {
      if (nextItems.length === 0) {
        setPricing({ subtotal: 0, discount: 0, total: 0, coupon_valid: false, coupon_message: '' });
        return;
      }
      const localSubtotal = nextItems.reduce((sum, i) => sum + (Number(i.price) || 0), 0);
      if (!nextCoupon) {
        setPricing({
          subtotal: localSubtotal,
          discount: 0,
          total: localSubtotal,
          coupon_valid: false,
          coupon_message: '',
        });
        return;
      }
      try {
        const res = await couponsAPI.validate({
          code: nextCoupon,
          course_ids: nextItems.map((i) => i.id),
        });
        setPricing({
          subtotal: res.subtotal,
          discount: res.discount,
          total: res.total,
          coupon_valid: res.coupon_valid,
          coupon_message: res.coupon_message,
        });
      } catch (err) {
        setPricing({
          subtotal: localSubtotal,
          discount: 0,
          total: localSubtotal,
          coupon_valid: false,
          coupon_message: extractErrorMessage(err, 'Could not validate coupon.'),
        });
      }
    },
    [couponCode]
  );

  useEffect(() => {
    recalc(items, couponCode);
  }, [items, couponCode, recalc]);

  const addItem = (course) => {
    const entitled = user?.entitled_ids || user?.purchased_ids || [];
    if (entitled.includes(course.id)) {
      showToast('You already have access to this course! Open it from Campus.', 'info');
      return;
    }
    if (items.some((i) => i.id === course.id)) {
      showToast('Already in your cart.', 'info');
      setDrawerOpen(true);
      return;
    }
    setItems((prev) => [...prev, course]);
    showToast(`Added "${course.title}" to cart!`);
  };

  const removeItem = (courseId) => {
    setItems((prev) => prev.filter((i) => i.id !== courseId));
  };

  const clearCart = () => {
    setItems([]);
    setCouponCode('');
    try {
      localStorage.removeItem('praviz_ref_code');
    } catch {}
  };

  const applyCoupon = async (code) => {
    const clean = (code || '').trim().toUpperCase();
    setCouponCode(clean);
    if (!clean) {
      try {
        localStorage.removeItem('praviz_ref_code');
      } catch {}
    }
    await recalc(items, clean);
  };

  const checkout = async (paymentMethod = 'upi', details = {}) => {
    if (!user) {
      showToast('Please sign in to complete checkout.', 'info');
      openAuthModal('login');
      return null;
    }

    const basePayload = {
      course_ids: items.map((i) => i.id),
      coupon_code: pricing.coupon_valid ? couponCode : undefined,
      customer_name: details.customer_name || user.name,
      customer_phone: details.customer_phone || '',
      college: details.college || user.college || '',
    };

    // Always try server-orchestrated Razorpay / ₹0-coupon flow first
    const initRes = await ordersAPI.createRazorpayOrder(basePayload);

    if (initRes.auto_unlocked) {
      clearCart();
      setDrawerOpen(false);
      await refreshUser();
      showToast(`Order ${initRes.order.order_id} unlocked via coupon!`);
      return initRes.order;
    }

    if (initRes.razorpay_enabled) {
      const outcome = await openRazorpayModal({
        keyId: initRes.key_id,
        amountPaise: initRes.amount_paise,
        currency: initRes.currency || 'INR',
        orderId: initRes.order_id,
        razorpayOrderId: initRes.razorpay_order_id,
        prefill: initRes.prefill,
        description:
          items.length === 1
            ? items[0].title
            : `Praviz Campus (${items.length} items)`,
        onSuccess: async (sigPayload) => ordersAPI.verifyRazorpayPayment(sigPayload),
        onDismiss: () => {
          showToast('Payment cancelled. Your order remains pending.', 'info');
        },
      });

      if (outcome.cancelled) return null;

      clearCart();
      setDrawerOpen(false);
      await refreshUser();
      showToast(
        `Payment verified! Order ${outcome.result.order.order_id} unlocked.`
      );
      return outcome.result.order;
    }

    // Fallback: local dev sandbox checkout when Razorpay keys are blank
    const res = await ordersAPI.checkout({
      ...basePayload,
      payment_method: paymentMethod,
    });
    clearCart();
    setDrawerOpen(false);
    await refreshUser();
    showToast(`Sandbox order ${res.order.order_id} confirmed! Courses unlocked.`);
    return res.order;
  };

  return (
    <CartContext.Provider
      value={{
        items,
        count: items.length,
        couponCode,
        paymentConfig,
        pricing,
        drawerOpen,
        setDrawerOpen,
        addItem,
        removeItem,
        clearCart,
        applyCoupon,
        checkout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
