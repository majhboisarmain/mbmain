// Client-side Cashfree PG v3 helper utility

declare global {
  interface Window {
    Cashfree?: (config: { mode: 'production' | 'sandbox' }) => {
      checkout: (opts: {
        paymentSessionId: string;
        redirectTarget?: '_modal' | '_self' | '_blank';
      }) => Promise<{ error?: any; redirect?: boolean; paymentDetails?: any }>;
    };
  }
}

export const loadCashfreeScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }
    if (window.Cashfree) {
      resolve(true);
      return;
    }

    const existing = document.querySelector('script[src*="sdk.cashfree.com"]') as HTMLScriptElement | null;
    if (existing) {
      let checks = 0;
      const interval = setInterval(() => {
        checks++;
        if (window.Cashfree) {
          clearInterval(interval);
          resolve(true);
        } else if (checks > 30) {
          clearInterval(interval);
          resolve(Boolean(window.Cashfree));
        }
      }, 50);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => {
      let retries = 0;
      const t = setInterval(() => {
        retries++;
        if (window.Cashfree) {
          clearInterval(t);
          resolve(true);
        } else if (retries > 25) {
          clearInterval(t);
          resolve(Boolean(window.Cashfree));
        }
      }, 50);
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
};

export interface CashfreeCheckoutOptions {
  amountInPaise?: number;
  amountInRupees?: number;
  currency?: string;
  name?: string;
  description?: string;
  receipt?: string;
  notes?: Record<string, string>;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  themeColor?: string;
  onSuccess?: (verifyResult: { success: boolean; order_id: string; payment_id: string }) => void;
  onFailure?: (error: any) => void;
  onDismiss?: () => void;
}

export const initiateCashfreeCheckout = async (options: CashfreeCheckoutOptions) => {
  try {
    const isLoaded = await loadCashfreeScript();
    if (!isLoaded || !window.Cashfree) {
      const err = new Error('Could not open Cashfree gateway. Please check internet connection or disable ad-blocker.');
      options.onFailure?.(err);
      return null;
    }

    const amountInPaise = options.amountInPaise
      ? options.amountInPaise
      : options.amountInRupees
      ? Math.round(options.amountInRupees * 100)
      : 0;

    if (!amountInPaise || amountInPaise < 100) {
      const err = new Error('Invalid payment amount (minimum ₹1.00).');
      options.onFailure?.(err);
      return null;
    }

    const orderRes = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: options.currency || 'INR',
        receipt: options.receipt,
        notes: options.notes,
        customer: {
          name: options.prefill?.name || 'MajhBoisar Customer',
          email: options.prefill?.email || 'support@majhboisar.in',
          phone: options.prefill?.contact || '9999999999',
        },
      }),
    });

    const orderData = await orderRes.json();
    if (!orderRes.ok || !orderData?.payment_session_id) {
      throw new Error(orderData?.error || 'Failed to initiate Cashfree order.');
    }

    const mode = process.env.NEXT_PUBLIC_CASHFREE_ENV === 'sandbox' ? 'sandbox' : 'production';
    const cashfree = window.Cashfree({ mode });

    const checkoutResult = await cashfree.checkout({
      paymentSessionId: orderData.payment_session_id,
      redirectTarget: '_modal',
    });

    if (checkoutResult?.error) {
      if (checkoutResult.error?.message?.toLowerCase().includes('cancel')) {
        options.onDismiss?.();
      } else {
        options.onFailure?.(checkoutResult.error);
      }
      return null;
    }

    const verifyRes = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: orderData.order_id,
        bookingId: options.notes?.bookingId,
      }),
    });

    const verifyData = await verifyRes.json();
    if (!verifyRes.ok || !verifyData?.success) {
      throw new Error(verifyData?.error || 'Payment could not be verified.');
    }

    options.onSuccess?.(verifyData);
    return verifyData;
  } catch (error) {
    options.onFailure?.(error);
    return null;
  }
};
