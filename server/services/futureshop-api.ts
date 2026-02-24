interface FutureshopCredentials {
  shopId: string;
  apiKey: string;
}

interface FutureshopOrder {
  order_id: string;
  order_date: string;
  status: string;
  total_amount: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_name: string;
  shipping_zip: string;
  shipping_prefecture: string;
  shipping_city: string;
  shipping_address: string;
  shipping_phone: string;
  items: FutureshopLineItem[];
}

interface FutureshopLineItem {
  product_name: string;
  product_code: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface FutureshopApiErrorResponse {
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

export class FutureshopApiClient {
  private credentials: FutureshopCredentials;
  private baseUrl = "https://api.futureshop.jp/v1";

  constructor(credentials: FutureshopCredentials) {
    this.credentials = credentials;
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
            "X-API-Key": this.credentials.apiKey,
            "X-Shop-ID": this.credentials.shopId,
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
            const errorData = JSON.parse(errorBody) as FutureshopApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }

          throw new FutureshopApiError(
            response.status,
            `Futureshop API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof FutureshopApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("Futureshop API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      await this.makeRequest<{
        orders: FutureshopOrder[];
        total_count: number;
      }>("GET", `/orders?start_date=${oneDayAgo.toISOString()}&end_date=${now.toISOString()}&limit=1&offset=0`);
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
  } = {}): Promise<FutureshopOrder[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const limit = options.limit || 50;
    const page = options.page || 1;
    const offset = (page - 1) * limit;

    const response = await this.makeRequest<{
      orders: FutureshopOrder[];
      total_count: number;
    }>("GET", `/orders?start_date=${startDate.toISOString()}&end_date=${endDate.toISOString()}&limit=${limit}&offset=${offset}`);

    return response.orders || [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 50;

    const response = await this.makeRequest<{
      products: Array<{
        name?: string;
        code?: string;
        category?: string;
        price?: number;
        description?: string;
        imageUrl?: string;
      }>;
      total_count?: number;
    }>("GET", `/products?limit=${limit}&offset=0`);

    return (response.products || []).map(product => mapFutureshopProductToInternal(product));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;

    const response = await this.makeRequest<{
      products: Array<{
        name?: string;
        code?: string;
        stock?: number;
      }>;
      total_count?: number;
    }>("GET", `/products?limit=${limit}&offset=0`);

    return (response.products || []).map(product => ({
      sku: product.code || "",
      quantity: product.stock || 0,
      reservedQuantity: 0,
      productName: product.name || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<object>("PUT", `/products/${encodeURIComponent(params.sku)}`, {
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
    return { success: false, error: "futureshopでの商品出品はプラットフォーム管理画面から行ってください" };
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "futureshopの管理画面から価格を更新してください" };
  }

  async getAdCosts(options?: { limit?: number }): Promise<PlatformAdCost[]> {
    return [];
  }

  async getCustomers(options?: { limit?: number }): Promise<PlatformCustomer[]> {
    const limit = options?.limit || 50;

    const response = await this.makeRequest<{
      members: Array<{
        name?: string;
        email?: string;
        tel?: string;
        address?: string;
        zip?: string;
      }>;
    }>("GET", `/members?limit=${limit}&offset=0`);

    return (response.members || []).map(m => ({
      name: m.name || "",
      email: m.email || null,
      phone: m.tel || null,
      address: m.address || null,
      postalCode: m.zip || null,
      city: null,
      country: null,
    }));
  }

  async getShipments(options?: { limit?: number }): Promise<PlatformShipment[]> {
    return [];
  }

  async createShipment(params: {
    orderId: string;
    trackingNumber: string;
    shippingCompany: string;
    shippedDate?: Date;
  }): Promise<void> {
    const shippedDate = params.shippedDate || new Date();
    await this.makeRequest<object>("PUT", `/orders/${params.orderId}/shipping`, {
      tracking_number: params.trackingNumber,
      shipping_company: params.shippingCompany,
      shipped_date: shippedDate.toISOString(),
    });
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return { success: false, error: "futureshopの管理画面からメッセージを送信してください" };
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: false, error: "futureshopのメッセージングAPIには対応していません" };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "futureshopのレビュー管理APIには対応していません" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "futureshopの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    return { success: false, error: "futureshopの返品管理APIには対応していません。管理画面から処理してください" };
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    return { success: false, error: "futureshopの返金管理APIには対応していません。管理画面から処理してください" };
  }
}

export class FutureshopApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "FutureshopApiError";
  }
}

export function createFutureshopClient(credentials: FutureshopCredentials): FutureshopApiClient {
  return new FutureshopApiClient(credentials);
}

export function mapFutureshopProductToInternal(product: {
  name?: string;
  code?: string;
  category?: string;
  price?: number;
  description?: string;
  imageUrl?: string;
}): PlatformProduct {
  return {
    name: product.name || "",
    sku: product.code || null,
    janCode: null,
    category: product.category || null,
    unitPrice: product.price != null ? String(product.price) : null,
    costPrice: null,
    description: product.description || null,
    imageUrl: product.imageUrl || null,
  };
}

export function mapFutureshopOrderToInternal(
  futureshopOrder: FutureshopOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "futureshop";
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
  switch (futureshopOrder.status) {
    case "new":
      status = "pending";
      break;
    case "confirmed":
      status = "processing";
      break;
    case "shipped":
      status = "shipped";
      break;
    case "cancelled":
      status = "cancelled";
      break;
    default:
      status = "pending";
      break;
  }

  const shippingAddress = [
    futureshopOrder.shipping_prefecture,
    futureshopOrder.shipping_city,
    futureshopOrder.shipping_address,
  ].filter(Boolean).join(" ") || null;

  const items = (futureshopOrder.items || []).map((item) => ({
    productName: item.product_name,
    sku: item.product_code || null,
    quantity: item.quantity,
    unitPrice: String(item.unit_price),
    totalPrice: String(item.subtotal),
  }));

  return {
    order: {
      storeId,
      externalOrderId: futureshopOrder.order_id,
      platform: "futureshop",
      status,
      customerName: futureshopOrder.customer_name || "Unknown",
      customerEmail: futureshopOrder.customer_email || null,
      customerPhone: futureshopOrder.customer_phone || null,
      shippingAddress,
      shippingPostalCode: futureshopOrder.shipping_zip || null,
      shippingCity: futureshopOrder.shipping_city || null,
      shippingCountry: "JP",
      totalAmount: String(futureshopOrder.total_amount),
      currency: "JPY",
      orderDate: new Date(futureshopOrder.order_date),
    },
    items,
  };
}
