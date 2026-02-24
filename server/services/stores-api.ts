interface StoresCredentials {
  accessToken: string;
  storeId: string;
}

interface StoresOrder {
  id: string;
  order_number: string;
  created_at: string;
  status: string;
  total: number;
  customer: {
    name: string;
    email?: string;
    phone?: string;
  };
  shipping_address: {
    name?: string;
    zip_code?: string;
    prefecture?: string;
    city?: string;
    address1?: string;
    address2?: string;
    phone?: string;
  };
  items: StoresLineItem[];
}

interface StoresLineItem {
  id: string;
  name: string;
  sku?: string;
  quantity: number;
  price: number;
  subtotal: number;
}

interface StoresOrdersResponse {
  orders: StoresOrder[];
  meta: {
    total: number;
    page: number;
    per_page: number;
  };
}

interface StoresApiErrorResponse {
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

export class StoresApiClient {
  private credentials: StoresCredentials;
  private baseUrl = "https://api.stores.jp/v1";

  constructor(credentials: StoresCredentials) {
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
            const errorData = JSON.parse(errorBody) as StoresApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }

          throw new StoresApiError(
            response.status,
            `STORES API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof StoresApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("STORES API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      await this.makeRequest<StoresOrdersResponse>(
        "GET",
        `/stores/${this.credentials.storeId}/orders?since=${oneDayAgo.toISOString()}&until=${now.toISOString()}&per_page=1&page=1`
      );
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
  } = {}): Promise<StoresOrder[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const page = options.page || 1;
    const limit = options.limit || 50;

    const params = new URLSearchParams({
      since: startDate.toISOString(),
      until: endDate.toISOString(),
      per_page: String(limit),
      page: String(page),
    });

    const response = await this.makeRequest<StoresOrdersResponse>(
      "GET",
      `/stores/${this.credentials.storeId}/orders?${params.toString()}`
    );

    return response.orders || [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 50;

    const params = new URLSearchParams({
      per_page: String(limit),
      page: "1",
    });

    const response = await this.makeRequest<{
      products: Array<{
        name?: string;
        code?: string;
        category?: string;
        price?: number;
        description?: string;
        image?: string;
      }>;
    }>("GET", `/stores/${this.credentials.storeId}/products?${params.toString()}`);

    return (response.products || []).map(product => mapStoresProductToInternal(product));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;

    const params = new URLSearchParams({
      per_page: String(limit),
      page: "1",
    });

    const response = await this.makeRequest<{
      products: Array<{
        name?: string;
        code?: string;
        stock?: number;
      }>;
    }>("GET", `/stores/${this.credentials.storeId}/products?${params.toString()}`);

    return (response.products || []).map(product => ({
      sku: product.code || "",
      quantity: product.stock || 0,
      reservedQuantity: 0,
      productName: product.name || null,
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
    try {
      const response = await this.makeRequest<{ product: { id?: string } }>(
        "POST",
        `/stores/${this.credentials.storeId}/items`,
        {
          name: params.title,
          price: params.price,
          stock: params.quantity ?? 0,
          code: params.sku || "",
          description: params.description || "",
        }
      );
      return { success: true, externalProductId: response.product?.id || undefined };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<object>("PUT", `/items/${encodeURIComponent(params.sku)}`, {
        price: params.price,
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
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
      "PUT",
      `/stores/${this.credentials.storeId}/orders/${params.orderId}`,
      {
        status: "shipped",
        tracking_number: params.trackingNumber,
        shipping_company: params.shippingCompany,
      }
    );
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return { success: false, error: "STORESの管理画面からメッセージを送信してください" };
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: false, error: "STORESのメッセージングAPIには対応していません" };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "STORESのレビュー管理APIには対応していません" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "STORESの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    return { success: false, error: "STORESの返品管理APIには対応していません。管理画面から処理してください" };
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    return { success: false, error: "STORESの返金管理APIには対応していません。管理画面から処理してください" };
  }
}

export class StoresApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "StoresApiError";
  }
}

export function createStoresClient(credentials: StoresCredentials): StoresApiClient {
  return new StoresApiClient(credentials);
}

export function mapStoresProductToInternal(product: {
  name?: string;
  code?: string;
  category?: string;
  price?: number;
  description?: string;
  image?: string;
}): PlatformProduct {
  return {
    name: product.name || "",
    sku: product.code || null,
    janCode: null,
    category: product.category || null,
    unitPrice: product.price != null ? String(product.price) : null,
    costPrice: null,
    description: product.description || null,
    imageUrl: product.image || null,
  };
}

export function mapStoresOrderToInternal(
  storesOrder: StoresOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "stores_jp";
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
  switch (storesOrder.status) {
    case "paid":
    case "confirmed":
      status = "processing";
      break;
    case "shipped":
      status = "shipped";
      break;
    case "cancelled":
      status = "cancelled";
      break;
    case "pending":
    default:
      status = "pending";
      break;
  }

  const addr = storesOrder.shipping_address;
  const shippingAddress = addr
    ? [addr.prefecture, addr.city, addr.address1, addr.address2].filter(Boolean).join(" ")
    : null;

  const items: {
    productName: string;
    sku: string | null;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
  }[] = [];

  for (const item of storesOrder.items || []) {
    items.push({
      productName: item.name,
      sku: item.sku || null,
      quantity: item.quantity,
      unitPrice: String(item.price),
      totalPrice: String(item.subtotal),
    });
  }

  return {
    order: {
      storeId,
      externalOrderId: storesOrder.id,
      platform: "stores_jp",
      status,
      customerName: storesOrder.customer?.name || "Unknown",
      customerEmail: storesOrder.customer?.email || null,
      customerPhone: storesOrder.customer?.phone || null,
      shippingAddress: shippingAddress || null,
      shippingPostalCode: addr?.zip_code || null,
      shippingCity: addr?.city || null,
      shippingCountry: "JP",
      totalAmount: String(storesOrder.total),
      currency: "JPY",
      orderDate: new Date(storesOrder.created_at),
    },
    items,
  };
}
