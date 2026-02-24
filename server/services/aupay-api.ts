interface AuPayCredentials {
  shopId: string;
  accessToken: string;
  apiKey: string;
}

interface AuPayOrder {
  orderId: string;
  orderDate: string;
  orderStatus: number;
  totalAmount: number;
  buyerName: string;
  buyerMailAddress?: string;
  buyerPhoneNumber?: string;
  shippingName?: string;
  shippingZipCode?: string;
  shippingAddress1?: string;
  shippingAddress2?: string;
  shippingPhoneNumber?: string;
  orderDetailList: AuPayLineItem[];
}

interface AuPayLineItem {
  detailId: string;
  itemName: string;
  itemCode?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

interface AuPayApiErrorResponse {
  error?: string;
  error_description?: string;
  message?: string;
}

export interface PlatformProduct {
  name: string;
  sku: string | null;
  janCode: string | null;
  category: string | null;
  unitPrice: string | null;
  costPrice: string | null;
  description: string | null;
  imageUrl: string | null;
}

export interface PlatformCustomer {
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  country: string | null;
}

export interface PlatformInventoryItem {
  sku: string;
  quantity: number;
  reservedQuantity: number;
  productName: string | null;
}

export interface PlatformShipment {
  externalOrderId: string;
  carrier: string;
  trackingNumber: string;
  shippedAt: string | null;
  externalFulfillmentId: string | null;
}

export interface PlatformAdCost {
  campaignName: string;
  costAmount: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
}

const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;

export class AuPayApiClient {
  private credentials: AuPayCredentials;
  private baseUrl = "https://api.manager.wowma.jp/wmshopapi/v2";

  constructor(credentials: AuPayCredentials) {
    this.credentials = credentials;
  }

  private getAuthHeader(): string {
    return `Bearer ${this.credentials.accessToken}`;
  }

  private async makeRequest<T>(
    method: string,
    path: string,
    body?: object
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const url = `${this.baseUrl}${path}`;

        const response = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": this.getAuthHeader(),
            "X-Api-Key": this.credentials.apiKey,
          },
          body: body ? JSON.stringify(body) : undefined,
        });

        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get("Retry-After") || "2", 10);
          await this.sleep(retryAfter * 1000);
          continue;
        }

        if (!response.ok) {
          const errorBody = await response.text();
          let errorMessage = errorBody;

          try {
            const errorData = JSON.parse(errorBody) as AuPayApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }

          throw new AuPayApiError(
            response.status,
            `au PAY API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof AuPayApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("au PAY API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const dateFrom = this.formatDate(oneDayAgo);
      const dateTo = this.formatDate(now);
      await this.makeRequest<{
        resultCount: number;
        orderList: AuPayOrder[];
      }>("GET", `/orders?shopId=${this.credentials.shopId}&searchDateFrom=${dateFrom}&searchDateTo=${dateTo}&limit=1&offset=0`);
      return true;
    } catch {
      return false;
    }
  }

  async getOrders(options: {
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  } = {}): Promise<AuPayOrder[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const limit = options.limit || 50;
    const offset = ((options.page || 1) - 1) * limit;

    const dateFrom = this.formatDate(startDate);
    const dateTo = this.formatDate(endDate);

    const response = await this.makeRequest<{
      resultCount: number;
      orderList: AuPayOrder[];
    }>("GET", `/orders?shopId=${this.credentials.shopId}&searchDateFrom=${dateFrom}&searchDateTo=${dateTo}&limit=${limit}&offset=${offset}`);

    return response.orderList || [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 50;

    const response = await this.makeRequest<{
      items: Array<{
        name?: string;
        code?: string;
        category?: string;
        price?: number;
        description?: string;
        imageUrl?: string;
      }>;
    }>("GET", `/items?shopId=${this.credentials.shopId}&limit=${limit}&offset=0`);

    return (response.items || []).map(item => mapAuPayProductToInternal(item));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;

    const response = await this.makeRequest<{
      items: Array<{
        name?: string;
        code?: string;
        stock?: number;
      }>;
    }>("GET", `/items?shopId=${this.credentials.shopId}&limit=${limit}&offset=0`);

    return (response.items || []).map(item => ({
      sku: item.code || "",
      quantity: item.stock || 0,
      reservedQuantity: 0,
      productName: item.name || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<object>("PUT", `/items/${encodeURIComponent(params.sku)}`, {
        stock: params.quantity,
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async createProduct(params: {
    title: string;
    description?: string;
    price: number;
    sku?: string;
    quantity?: number;
    images?: string[];
    weight?: number;
    currency?: string;
  }): Promise<{ success: boolean; externalProductId?: string; error?: string }> {
    return { success: false, error: "au PAY マーケットでの商品出品はプラットフォーム管理画面から行ってください" };
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "au PAY マーケットの管理画面から価格を更新してください" };
  }

  async getAdCosts(options?: { limit?: number }): Promise<PlatformAdCost[]> {
    return [];
  }

  async getShipments(options?: { limit?: number }): Promise<PlatformShipment[]> {
    return [];
  }

  async getCustomers(options?: { limit?: number }): Promise<PlatformCustomer[]> {
    return [];
  }

  async createShipment(params: {
    orderId: string;
    shippingCompany: string;
    trackingNumber: string;
  }): Promise<void> {
    await this.makeRequest<object>("PUT", `/orders/${params.orderId}/shipping`, {
      shippingCompany: params.shippingCompany,
      trackingNumber: params.trackingNumber,
    });
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return { success: false, error: "au PAY マーケットの管理画面からメッセージを送信してください" };
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: false, error: "au PAY マーケットのメッセージングAPIには対応していません" };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "au PAY マーケットのレビュー管理APIには対応していません" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "au PAY マーケットの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    return { success: false, error: "au PAY マーケットの返品管理APIには対応していません。管理画面から処理してください" };
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    return { success: false, error: "au PAY マーケットの返金管理APIには対応していません。管理画面から処理してください" };
  }

  private formatDate(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  }
}

export class AuPayApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "AuPayApiError";
  }
}

export function createAuPayClient(credentials: AuPayCredentials): AuPayApiClient {
  return new AuPayApiClient(credentials);
}

export function mapAuPayProductToInternal(item: {
  name?: string;
  code?: string;
  category?: string;
  price?: number;
  description?: string;
  imageUrl?: string;
}): PlatformProduct {
  return {
    name: item.name || "",
    sku: item.code || null,
    janCode: null,
    category: item.category || null,
    unitPrice: item.price != null ? String(item.price) : null,
    costPrice: null,
    description: item.description || null,
    imageUrl: item.imageUrl || null,
  };
}

export function mapAuPayOrderToInternal(
  auPayOrder: AuPayOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "au_pay";
    status: "pending" | "processing" | "shipped" | "cancelled";
    customerName: string;
    customerEmail: string | null;
    customerPhone: string | null;
    shippingAddress: string | null;
    shippingPostalCode: string | null;
    shippingCity: string | null;
    shippingCountry: string | null;
    totalAmount: string;
    currency: string;
    orderDate: Date;
  };
  items: {
    productName: string;
    sku: string | null;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
  }[];
} {
  let status: "pending" | "processing" | "shipped" | "cancelled" = "pending";
  switch (auPayOrder.orderStatus) {
    case 1:
      status = "pending";
      break;
    case 2:
      status = "processing";
      break;
    case 3:
      status = "shipped";
      break;
    case 9:
      status = "cancelled";
      break;
    default:
      status = "pending";
      break;
  }

  const shippingAddress = [auPayOrder.shippingAddress1, auPayOrder.shippingAddress2]
    .filter(Boolean)
    .join(" ") || null;

  const items: {
    productName: string;
    sku: string | null;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
  }[] = [];

  for (const item of auPayOrder.orderDetailList || []) {
    items.push({
      productName: item.itemName,
      sku: item.itemCode || null,
      quantity: item.quantity,
      unitPrice: String(item.unitPrice),
      totalPrice: String(item.subtotal),
    });
  }

  return {
    order: {
      storeId,
      externalOrderId: auPayOrder.orderId,
      platform: "au_pay",
      status,
      customerName: auPayOrder.buyerName || "Unknown",
      customerEmail: auPayOrder.buyerMailAddress || null,
      customerPhone: auPayOrder.buyerPhoneNumber || null,
      shippingAddress,
      shippingPostalCode: auPayOrder.shippingZipCode || null,
      shippingCity: null,
      shippingCountry: "JP",
      totalAmount: String(auPayOrder.totalAmount),
      currency: "JPY",
      orderDate: new Date(auPayOrder.orderDate),
    },
    items,
  };
}
