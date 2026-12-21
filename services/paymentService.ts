export type TBankProduct = 'qr_card' | 'ready_bouquet';

export interface TBankConfig {
  configured: boolean;
  isTestMode: boolean;
  amountRub: number;
  readyBouquetAmountRub?: number;
  freeReadyLimit?: number;
  freeReadyUsed?: number;
  freeReadyRemaining?: number;
}

export interface TBankInitResponse {
  success: boolean;
  missingConfig?: boolean;
  freeCovered?: boolean;
  paymentId?: string;
  orderId?: string;
  paymentUrl?: string;
  status?: string;
  amountRub?: number;
  error?: string;
}

export interface TBankStatusResponse {
  success: boolean;
  paymentId?: string;
  status?: string;
  paid?: boolean;
  error?: string;
}

export async function getTBankConfig(): Promise<TBankConfig> {
  const res = await fetch('/api/payments/tbank/config');
  if (!res.ok) {
    throw new Error(`Не удалось проверить статус Т-Банка (HTTP ${res.status})`);
  }
  return res.json();
}

export async function initTBankPayment(params: {
  bouquetId: string;
  product?: TBankProduct;
  quantity?: number;
  email?: string;
  phone?: string;
  description?: string;
}): Promise<TBankInitResponse> {
  const res = await fetch('/api/payments/tbank/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      success: false,
      missingConfig: data.missingConfig,
      error: data.error || `Ошибка инициализации платежа (HTTP ${res.status})`,
    };
  }
  return data;
}

export async function checkTBankPaymentStatus(paymentId: string): Promise<TBankStatusResponse> {
  const res = await fetch('/api/payments/tbank/status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paymentId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      success: false,
      error: data.error || `Ошибка проверки статуса (HTTP ${res.status})`,
    };
  }
  return data;
}
