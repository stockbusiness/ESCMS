interface MakeShopCredentials {
  shopId: string;
  authToken: string;
}

interface MakeShopOrder {
  order_id: string;
  order_date: string;
  status: string;
  total_price: number;
  customer: {
    name: string;
    email?: string;
    phone?: string;
  };
  shipping: {
    name?: string;
    zip_code?: string;
    prefecture?: string;
    city?: string;
    address?: string;
    phone?: string;
  };
  items: MakeShopLineItem[];
}

interface MakeShopLineItem {
  product_name: string;
  product_code?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface MakeShopApiErrorResponse {
  error?: string;
  message?: string;
  error_description?: string;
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

export class MakeShopApiClient {
  private credentials: MakeShopCredentials;
  private baseUrl = "https://api.makeshop.jp/v1";

  constructor(credentials: MakeShopCredentials) {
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

        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          "X-MakeShop-API-Auth": this.credentials.authToken,
        };

        const response = await fetch(url, {
          method,
          headers,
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
            const errorData = JSON.parse(errorBody) as MakeShopApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }

          throw new MakeShopApiError(
            response.status,
            `MakeShop API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof MakeShopApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("MakeShop API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.getOrders({ limit: 1 });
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
  } = {}): Promise<MakeShopOrder[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const limit = options.limit || 50;
    const offset = options.offset || 0;

    const params = new URLSearchParams({
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      limit: String(limit),
      offset: String(offset),
    });

    const response = await this.makeRequest<{ orders: MakeShopOrder[] }>(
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
      products: Array<{
        name?: string;
        code?: string;
        category?: string;
        price?: number;
        description?: string;
      }>;
    }>("GET", `/shops/${this.credentials.shopId}/products?${params.toString()}`);

    return (response.products || []).map(product => mapMakeShopProductToInternal(product));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;

    const params = new URLSearchParams({
      limit: String(limit),
      offset: "0",
    });

    const response = await this.makeRequest<{
      products: Array<{
        name?: string;
        code?: string;
        stock?: number;
      }>;
    }>("GET", `/shops/${this.credentials.shopId}/products?${params.toString()}`);

    return (response.products || []).map(product => ({
      sku: product.code || "",
      quantity: product.stock || 0,
      reservedQuantity: 0,
      productName: product.name || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<object>("PUT", `/shops/${this.credentials.shopId}/products/${encodeURIComponent(params.sku)}`, {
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
        `/shops/${this.credentials.shopId}/products`,
        {
          name: params.title,
          code: params.sku || "",
          price: params.price,
          stock: params.quantity ?? 0,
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
      await this.makeRequest<object>("PUT", `/products/${encodeURIComponent(params.sku)}`, {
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

  async getCustomers(options?: { limit?: number }): Promise<PlatformCustomer[]> {
    const limit = options?.limit || 50;

    const params = new URLSearchParams({
      limit: String(limit),
      offset: "0",
    });

    const response = await this.makeRequest<{
      members: Array<{
        name?: string;
        email?: string;
        tel?: string;
        address?: string;
        zip?: string;
      }>;
    }>("GET", `/shops/${this.credentials.shopId}/members?${params.toString()}`);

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
  }): Promise<void> {
    await this.makeRequest<object>(
      "PUT",
      `/shops/${this.credentials.shopId}/orders/${params.orderId}`,
      {
        status: "shipped",
        tracking_number: params.trackingNumber,
        shipping_company: params.shippingCompany,
      }
    );
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ message?: { id?: string } }>(
        "POST",
        `/shops/${this.credentials.shopId}/orders/${encodeURIComponent(params.orderId)}/messages`,
        {
          subject: params.subject,
          body: params.body,
        }
      );
      return { success: true, messageId: result.message?.id || `msg-${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの送信に失敗しました" };
    }
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    try {
      const limit = params.limit || 50;
      const path = params.orderId
        ? `/shops/${this.credentials.shopId}/orders/${encodeURIComponent(params.orderId)}/messages?limit=${limit}`
        : `/shops/${this.credentials.shopId}/messages?limit=${limit}`;
      const result = await this.makeRequest<{
        messages?: Array<{
          id?: string;
          order_id?: string;
          from?: string;
          to?: string;
          subject?: string;
          body?: string;
          created_at?: string;
          direction?: string;
        }>;
      }>("GET", path);
      const messages = (result.messages || []).map(msg => ({
        messageId: msg.id || `msg-${Date.now()}`,
        orderId: msg.order_id || undefined,
        from: msg.from || "",
        to: msg.to || "",
        subject: msg.subject || "",
        body: msg.body || "",
        sentAt: msg.created_at ? new Date(msg.created_at) : new Date(),
        direction: (msg.direction === "inbound" ? "inbound" : "outbound") as "inbound" | "outbound",
      }));
      return { success: true, messages };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの取得に失敗しました" };
    }
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "MakeShopのレビュー管理APIには対応していません" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "MakeShopの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    return { success: false, error: "MakeShopの返品管理APIには対応していません。管理画面から処理してください" };
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    return { success: false, error: "MakeShopの返金管理APIには対応していません。管理画面から処理してください" };
  }
}

export class MakeShopApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "MakeShopApiError";
  }
}

export function createMakeShopClient(credentials: MakeShopCredentials): MakeShopApiClient {
  return new MakeShopApiClient(credentials);
}

export function mapMakeShopProductToInternal(product: {
  name?: string;
  code?: string;
  category?: string;
  price?: number;
  description?: string;
}): PlatformProduct {
  return {
    name: product.name || "",
    sku: product.code || null,
    janCode: null,
    category: product.category || null,
    unitPrice: product.price != null ? String(product.price) : null,
    costPrice: null,
    description: product.description || null,
    imageUrl: null,
  };
}

export function mapMakeShopOrderToInternal(
  makeshopOrder: MakeShopOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "makeshop";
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
  switch (makeshopOrder.status) {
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

  const shipping = makeshopOrder.shipping;
  const shippingAddress = shipping
    ? [shipping.prefecture, shipping.city, shipping.address].filter(Boolean).join(" ")
    : null;

  return {
    order: {
      storeId,
      externalOrderId: makeshopOrder.order_id,
      platform: "makeshop",
      status,
      customerName: makeshopOrder.customer?.name || "Unknown",
      customerEmail: makeshopOrder.customer?.email || null,
      customerPhone: makeshopOrder.customer?.phone || null,
      shippingAddress: shippingAddress || null,
      shippingPostalCode: shipping?.zip_code || null,
      shippingCity: shipping?.city || null,
      shippingCountry: "JP",
      totalAmount: String(makeshopOrder.total_price),
      currency: "JPY",
      orderDate: new Date(makeshopOrder.order_date),
    },
    items: (makeshopOrder.items || []).map(item => ({
      productName: item.product_name,
      sku: item.product_code || null,
      quantity: item.quantity,
      unitPrice: String(item.unit_price),
      totalPrice: String(item.subtotal),
    })),
  };
}
