const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptPromise = null;

export function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => {
        scriptPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function openRazorpayModal({
  keyId,
  amountPaise,
  currency = 'INR',
  orderId,
  razorpayOrderId,
  prefill = {},
  description = 'Praviz Technologies Campus Enrollment',
  onSuccess,
  onDismiss,
}) {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: keyId,
      amount: amountPaise,
      currency,
      name: 'Praviz Technologies Campus',
      description,
      order_id: razorpayOrderId,
      prefill: {
        name: prefill.name || '',
        email: prefill.email || '',
        contact: prefill.contact || '',
      },
      notes: {
        internal_order_id: orderId,
      },
      theme: {
        color: '#071A36',
      },
      modal: {
        ondismiss: () => {
          if (onDismiss) onDismiss();
          resolve({ cancelled: true });
        },
      },
      handler: async (response) => {
        try {
          const result = await onSuccess({
            order_id: orderId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          resolve({ cancelled: false, result });
        } catch (err) {
          reject(err);
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      const msg = resp?.error?.description || 'Payment failed in Razorpay Checkout.';
      reject(new Error(msg));
    });

    rzp.open();
  });
}
