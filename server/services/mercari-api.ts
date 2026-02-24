interface MercariCredentials {
  shopId: string;
  accessToken: string;
}

interface MercariLineItem {
  id: string;
  name: string;
  sku: string | null;
  quantity: number;
  price: number;
  subtotal: number;
}

interface MercariOrder {
  id: string;
  order_number: string;
  created_at: string;
  status: string;
  total_amount: number;
  buyer_name: string;
  buyer_email: string | null;
  shipping_name: string | null;
  shipping_zip_code: string | null;
  shipping_prefecture: string | null;
  shipping_city: string | null;
  shipping_address: string | null;
  shipping_phone: string | null;
  items: MercariLineItem[];
}

interface MercariOrdersResponse {
  orders: MercariOrder[];
  total_count: number;
}

interface MercariApiErrorResponse {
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

export class MercariApiClient {
  private credentials: MercariCredentials;
  private baseUrl = "https://api.mercari-shops.com/v1";

  constructor(credentials: MercariCredentials) {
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
            const errorData = JSON.parse(errorBody) as MercariApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }

          throw new MercariApiError(
            response.status,
            `Mercari API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof MercariApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("Mercari API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      await this.makeRequest<MercariOrdersResponse>(
        "GET",
        `/shops/${this.credentials.shopId}/orders?created_after=${oneDayAgo.toISOString()}&created_before=${now.toISOString()}&limit=1&offset=0`
      );
      return true;
    } catch {
      return false;
    }
  }

  async getOrders(options: {
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  } = {}): Promise<MercariOrder[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const limit = options.limit || 50;
    const offset = options.offset || 0;

    const params = new URLSearchParams({
      created_after: startDate.toISOString(),
      created_before: endDate.toISOString(),
      limit: String(limit),
      offset: String(offset),
    });

    const response = await this.makeRequest<MercariOrdersResponse>(
      "GET",
      `/shops/${this.credentials.shopId}/orders?${params.toString()}`
    );

    return response.orders || [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 50;

    const params = new URLSearchParams({
      limit: String(limit),
      offset: "0",
    });

    const response = await this.makeRequest<{
      items: Array<{
        name?: string;
        sku?: string;
        category?: string;
        price?: number;
        description?: string;
        photos?: string[];
      }>;
    }>("GET", `/shops/${this.credentials.shopId}/items?${params.toString()}`);

    return (response.items || []).map(item => mapMercariProductToInternal(item));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;

    const params = new URLSearchParams({
      limit: String(limit),
      offset: "0",
    });

    const response = await this.makeRequest<{
      items: Array<{
        name?: string;
        sku?: string;
        stock?: number;
      }>;
    }>("GET", `/shops/${this.credentials.shopId}/items?${params.toString()}`);

    return (response.items || []).map(item => ({
      sku: item.sku || "",
      quantity: item.stock || 0,
      reservedQuantity: 0,
      productName: item.name || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<object>("PATCH", `/items/${encodeURIComponent(params.sku)}`, {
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
    return { success: false, error: "メルカリでの商品出品はプラットフォーム管理画面から行ってください" };
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "メルカリShopsの管理画面から価格を更新してください" };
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
    trackingNumber: string;
    shippingCompany: string;
  }): Promise<void> {
    await this.makeRequest<object>(
      "POST",
      `/shops/${this.credentials.shopId}/orders/${params.orderId}/ship`,
      {
        tracking_number: params.trackingNumber,
        shipping_company: params.shippingCompany,
      }
    );
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return { success: false, error: "メルカリShopsの管理画面からメッセージを送信してください" };
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: false, error: "メルカリShopsのメッセージングAPIには対応していません" };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "メルカリShopsのレビュー管理APIには対応していません" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "メルカリShopsの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    return { success: false, error: "メルカリShopsの返品管理APIには対応していません。管理画面から処理してください" };
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    return { success: false, error: "メルカリShopsの返金管理APIには対応していません。管理画面から処理してください" };
  }
}

export class MercariApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "MercariApiError";
  }
}

export function createMercariClient(credentials: MercariCredentials): MercariApiClient {
  return new MercariApiClient(credentials);
}

export function mapMercariProductToInternal(item: {
  name?: string;
  sku?: string;
  category?: string;
  price?: number;
  description?: string;
  photos?: string[];
}): PlatformProduct {
  return {
    name: item.name || "",
    sku: item.sku || null,
    janCode: null,
    category: item.category || null,
    unitPrice: item.price != null ? String(item.price) : null,
    costPrice: null,
    description: item.description || null,
    imageUrl: item.photos?.[0] || null,
  };
}

export function mapMercariOrderToInternal(
  mercariOrder: MercariOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "mercari_shops";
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
  switch (mercariOrder.status) {
    case "pending":
      status = "pending";
      break;
    case "paid":
      status = "processing";
      break;
    case "shipped":
      status = "shipped";
      break;
    case "cancelled":
      status = "cancelled";
      break;
    case "completed":
      status = "shipped";
      break;
    default:
      status = "pending";
      break;
  }

  const shippingAddress = [
    mercariOrder.shipping_prefecture,
    mercariOrder.shipping_city,
    mercariOrder.shipping_address,
  ].filter(Boolean).join(" ") || null;

  const items = (mercariOrder.items || []).map(item => ({
    productName: item.name,
    sku: item.sku || null,
    quantity: item.quantity,
    unitPrice: String(item.price),
    totalPrice: String(item.subtotal),
  }));

  return {
    order: {
      storeId,
      externalOrderId: mercariOrder.order_number,
      platform: "mercari_shops",
      status,
      customerName: mercariOrder.buyer_name || "Unknown",
      customerEmail: mercariOrder.buyer_email || null,
      customerPhone: mercariOrder.shipping_phone || null,
      shippingAddress,
      shippingPostalCode: mercariOrder.shipping_zip_code || null,
      shippingCity: mercariOrder.shipping_city || null,
      shippingCountry: "JP",
      totalAmount: String(mercariOrder.total_amount),
      currency: "JPY",
      orderDate: new Date(mercariOrder.created_at),
    },
    items,
  };
}
