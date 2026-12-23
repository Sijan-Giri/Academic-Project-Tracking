import { env } from '../../config/env';
import { AppError, ValidationError } from '../../shared/errors';

export interface KhaltiInitiateParams {
  purchaseOrderId: string;
  purchaseOrderName: string;
  amountNpr: number;
  customerName: string;
  customerEmail: string;
  returnUrl: string;
  websiteUrl: string;
}

export interface KhaltiInitiateResponse {
  pidx: string;
  payment_url: string;
  expires_at: string;
  expires_in: number;
  chargedAmountNpr: number;
  isSandbox: boolean;
}

export interface KhaltiLookupResponse {
  pidx: string;
  total_amount: number;
  status: 'Completed' | 'Pending' | 'Initiated' | 'Refunded' | 'Expired' | 'User canceled' | string;
  transaction_id: string | null;
  fee: number;
  refunded: boolean;
}

const getKhaltiConfig = () => {
  const baseUrl = (env.KHALTI_BASE_URL || 'https://dev.khalti.com/api/v2').replace(/\/+$/, '');
  const secretKey = env.KHALTI_SECRET_KEY?.trim().replace(/^key\s+/i, '');
  if (!secretKey) {
    throw new ValidationError(
      'Khalti Sandbox key is not configured. Get your secret key from https://test-admin.khalti.com and set KHALTI_SECRET_KEY in backend/.env.'
    );
  }
  const isSandbox = baseUrl.includes('dev.khalti.com') || baseUrl.includes('a.khalti.com');
  return { baseUrl, secretKey, isSandbox };
};

export const khaltiService = {
  async initiatePayment(params: KhaltiInitiateParams): Promise<KhaltiInitiateResponse> {
    const { baseUrl, secretKey, isSandbox } = getKhaltiConfig();

    // Khalti Sandbox limits test wallet transactions (typically Rs. 10 - Rs. 1,000).
    // In sandbox mode we cap the gateway demo charge to Rs. 100 while recording the real plan tier.
    const chargedAmountNpr = isSandbox ? Math.min(params.amountNpr, 100) : params.amountNpr;
    const amountPaisa = Math.round(chargedAmountNpr * 100);

    const response = await fetch(`${baseUrl}/epayment/initiate/`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        return_url: params.returnUrl,
        website_url: params.websiteUrl,
        amount: amountPaisa,
        purchase_order_id: params.purchaseOrderId,
        purchase_order_name: params.purchaseOrderName,
        customer_info: {
          name: params.customerName,
          email: params.customerEmail,
        },
      }),
    });

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok || !data?.pidx || !data?.payment_url) {
      const detail =
        data?.detail ||
        data?.error_key ||
        (typeof data === 'object' ? JSON.stringify(data) : 'Khalti initiation failed');
      throw new AppError(`Khalti payment initiation failed: ${detail}`, 502, 'KHALTI_INITIATE_FAILED');
    }

    return {
      ...data,
      chargedAmountNpr,
      isSandbox,
    };
  },

  async lookupPayment(pidx: string): Promise<KhaltiLookupResponse> {
    const { baseUrl, secretKey } = getKhaltiConfig();

    const response = await fetch(`${baseUrl}/epayment/lookup/`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ pidx }),
    });

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok || !data?.status) {
      const detail = data?.detail || 'Unable to verify Khalti payment';
      throw new AppError(`Khalti verification failed: ${detail}`, 502, 'KHALTI_LOOKUP_FAILED');
    }

    return data as KhaltiLookupResponse;
  },
};
