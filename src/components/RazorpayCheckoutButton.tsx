'use client';

import React, { useState } from 'react';
import { initiateCashfreeCheckout } from '@/lib/cashfree';
import { Loader2, CreditCard } from 'lucide-react';

interface CheckoutButtonProps {
  amountInRupees: number;
  name?: string;
  itemName?: string;
  description?: string;
  notes?: Record<string, string>;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  buttonText?: string;
  label?: string;
  className?: string;
  disabled?: boolean;
  onSuccess?: (result: { success: boolean; order_id: string; payment_id: string }) => void | Promise<void>;
  onError?: (error: any) => void;
}

export default function RazorpayCheckoutButton({
  amountInRupees,
  name,
  itemName = 'Majh Boisar Services',
  description = 'Online Payment via Cashfree',
  notes = {},
  prefill,
  buttonText,
  label,
  className = '',
  disabled = false,
  onSuccess,
  onError,
}: CheckoutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (loading || disabled) return;
    setLoading(true);
    try {
      await initiateCashfreeCheckout({
        amountInRupees,
        name: name || itemName,
        description,
        notes,
        prefill,
        onSuccess: async (res) => {
          setLoading(false);
          await onSuccess?.(res);
        },
        onFailure: (err) => {
          setLoading(false);
          if (onError) {
            onError(err);
          } else {
            alert(err?.message || 'Payment gateway could not be opened. Please check your internet or try again.');
          }
        },
        onDismiss: () => {
          setLoading(false);
        },
      });
    } catch (err: any) {
      setLoading(false);
      if (onError) {
        onError(err);
      } else {
        alert(err?.message || 'Payment failed to initialize. Please try again.');
      }
    }
  };

  const hasCustomBg = /\bbg-/.test(className);

  return (
    <button
      type="button"
      onClick={handlePay}
      disabled={loading || disabled}
      className={`inline-flex items-center justify-center gap-2 font-bold rounded-xl transition-all cursor-pointer disabled:opacity-60 ${
        hasCustomBg ? '' : 'w-full bg-[#0d7b74] hover:bg-[#09645e] text-white py-3 px-4 text-xs sm:text-sm shadow-sm'
      } ${className}`}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
      <span>{loading ? 'Processing...' : buttonText || label || `Pay ₹${amountInRupees}`}</span>
    </button>
  );
}
