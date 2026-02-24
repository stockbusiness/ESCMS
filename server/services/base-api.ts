interface BaseCredentials {
  clientId: string;
  clientSecret: string;
  accessToken: string;
  refreshToken: string;
}

interface BaseOrder {
  unique_key: string;
  ordered: number;
  payment: boolean;
  delivery: boolean;
  terminated: boolean;
  cancelled: boolean;
  dispatched: boolean;
  modified: number;
  total: number;
  first_name: string;
  last_name: string;
  zip_code: string;
  prefecture: string;
  address1: string;
  address2: string;
  mail_address: string;
  tel: string;
  order_items: BaseLineItem[];
}

interface BaseLineItem {
  product_id: string;
  title: string;
  variation: string;
  quantity: number;
  price: number;
  item_tax: number;
}

interface BaseApiErrorResponse {
  error?: string;
  error_description?: string;
  message?: string;
}

interface BaseTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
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

export class BaseApiClient {
  private credentials: BaseCredentials;
  private baseUrl = "https://api.thebase.in/1";

  constructor(credentials: BaseCredentials) {
    this.credentials = credentials;
  }

  private async makeRequest<T>(
    method: string,
    path: string,
    body?: object | string,
    contentType?: string
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const url = `${this.baseUrl}${path}`;

        const headers: Record<string, string> = {
          "Authorization": `Bearer ${this.credentials.accessToken}`,
        };

        if (contentType) {
          headers["Content-Type"] = contentType;
        } else if (body && typeof body !== "string") {
          headers["Content-Type"] = "application/json";
        }

        const response = await fetch(url, {
          method,
          headers,
          body: body
            ? typeof body === "string"
              ? body
              : JSON.stringify(body)
            : undefined,
        });

        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get("Retry-After") || "2", 10);
          await this.sleep(retryAfter * 1000);
          continue;
        }

        if (response.status === 401) {
          const refreshed = await this.refreshAccessToken();
          if (refreshed && attempt < MAX_RETRIES - 1) {
            continue;
          }
        }

        if (!response.ok) {
          const errorBody = await response.text();
          let errorMessage = errorBody;

          try {
            const errorData = JSON.parse(errorBody) as BaseApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }

          throw new BaseApiError(
            response.status,
            `BASE API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof BaseApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("BASE API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async refreshAccessToken(): Promise<boolean> {
    try {
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        refresh_token: this.credentials.refreshToken,
      }).toString();

      const response = await fetch("https://api.thebase.in/1/oauth/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      });

      if (!response.ok) {
        return false;
      }

      const tokenData = await response.json() as BaseTokenResponse;
      this.credentials.accessToken = tokenData.access_token;
      if (tokenData.refresh_token) {
        this.credentials.refreshToken = tokenData.refresh_token;
      }
      return true;
    } catch {
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const now = Math.floor(Date.now() / 1000);
      const oneDayAgo = now - 86400;
      await this.makeRequest<{ orders: BaseOrder[]; meta: { total: number } }>(
        "GET",
        `/orders?start_created=${oneDayAgo}&end_created=${now}&limit=1&offset=0`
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
  } = {}): Promise<BaseOrder[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const limit = options.limit || 20;
    const offset = options.offset || 0;

    const startCreated = Math.floor(startDate.getTime() / 1000);
    const endCreated = Math.floor(endDate.getTime() / 1000);

    const response = await this.makeRequest<{
      orders: BaseOrder[];
      meta: { total: number; page: number; per_page: number };
    }>(
      "GET",
      `/orders?start_created=${startCreated}&end_created=${endCreated}&limit=${limit}&offset=${offset}`
    );

    return response.orders || [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 20;

    const response = await this.makeRequest<{
      items: Array<{
        title?: string;
        identifier?: string;
        category?: string;
        price?: number;
        detail?: string;
        img1?: string;
      }>;
      meta?: { total: number };
    }>("GET", `/items?limit=${limit}&offset=0`);

    return (response.items || []).map(item => mapBaseProductToInternal(item));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 20;

    const response = await this.makeRequest<{
      items: Array<{
        title?: string;
        identifier?: string;
        stock?: number;
      }>;
      meta?: { total: number };
    }>("GET", `/items?limit=${limit}&offset=0`);

    return (response.items || []).map(item => ({
      sku: item.identifier || "",
      quantity: item.stock || 0,
      reservedQuantity: 0,
      productName: item.title || null,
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
      const response = await this.makeRequest<{ item: { item_id?: number } }>("POST", "/items", {
        title: params.title,
        detail: params.description || "",
        price: params.price,
        stock: params.quantity ?? 0,
        identifier: params.sku || "",
      });
      return { success: true, externalProductId: response.item?.item_id ? String(response.item.item_id) : undefined };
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
    orderItemId: string;
    addComment?: string;
  }): Promise<void> {
    await this.makeRequest<object>(
      "POST",
      "/orders/edit_status",
      {
        order_item_id: params.orderItemId,
        status: "dispatched",
        add_comment: params.addComment || "",
      }
    );
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ message?: { id?: string } }>("POST", `/orders/${encodeURIComponent(params.orderId)}/messages`, {
        subject: params.subject,
        body: params.body,
      });
      return { success: true, messageId: result.message?.id || `msg-${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの送信に失敗しました" };
    }
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    try {
      const limit = params.limit || 20;
      const path = params.orderId
        ? `/orders/${encodeURIComponent(params.orderId)}/messages?limit=${limit}`
        : `/messages?limit=${limit}`;
      const result = await this.makeRequest<{
        messages?: Array<{
          id?: string;
          order_id?: string;
          from?: string;
          to?: string;
          subject?: string;
          body?: string;
          created?: number;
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
        sentAt: msg.created ? new Date(msg.created * 1000) : new Date(),
        direction: (msg.direction === "inbound" ? "inbound" : "outbound") as "inbound" | "outbound",
      }));
      return { success: true, messages };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの取得に失敗しました" };
    }
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    try {
      const limit = params.limit || 20;
      let path = `/reviews?limit=${limit}&offset=0`;
      if (params.productId) {
        path += `&item_id=${encodeURIComponent(params.productId)}`;
      }
      const result = await this.makeRequest<{
        reviews?: Array<{
          id?: string;
          item_id?: string;
          item_title?: string;
          reviewer_name?: string;
          rating?: number;
          title?: string;
          body?: string;
          created?: number;
          reply?: { body?: string; created?: number };
        }>;
      }>("GET", path);
      const reviews = (result.reviews || []).map(r => ({
        reviewId: r.id || "",
        productId: r.item_id || undefined,
        productName: r.item_title || undefined,
        reviewer: r.reviewer_name || "",
        rating: r.rating || 0,
        title: r.title || undefined,
        body: r.body || "",
        reviewDate: r.created ? new Date(r.created * 1000) : new Date(),
        reply: r.reply?.body || undefined,
        replyDate: r.reply?.created ? new Date(r.reply.created * 1000) : undefined,
      }));
      return { success: true, reviews };
    } catch (error: any) {
      return { success: false, error: error.message || "レビューの取得に失敗しました" };
    }
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest("POST", `/reviews/${encodeURIComponent(params.reviewId)}/reply`, {
        body: params.body,
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "レビュー返信に失敗しました" };
    }
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ id?: string; returnId?: string }>("POST", `/orders/${params.orderId}/returns`, {
        items: params.items,
        reason: params.reason,
      });
      return { success: true, returnId: result.id || result.returnId || `ret_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返品処理に失敗しました" };
    }
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ id?: string; refundId?: string }>("POST", `/orders/${params.orderId}/refunds`, {
        amount: params.amount,
        currency: params.currency || "JPY",
        reason: params.reason,
      });
      return { success: true, refundId: result.id || result.refundId || `ref_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返金処理に失敗しました" };
    }
  }
}

export class BaseApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "BaseApiError";
  }
}

export function createBaseClient(credentials: BaseCredentials): BaseApiClient {
  return new BaseApiClient(credentials);
}

export function mapBaseProductToInternal(item: {
  title?: string;
  identifier?: string;
  category?: string;
  price?: number;
  detail?: string;
  img1?: string;
}): PlatformProduct {
  return {
    name: item.title || "",
    sku: item.identifier || null,
    janCode: null,
    category: item.category || null,
    unitPrice: item.price != null ? String(item.price) : null,
    costPrice: null,
    description: item.detail || null,
    imageUrl: item.img1 || null,
  };
}

export function mapBaseOrderToInternal(
  baseOrder: BaseOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "base";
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
  if (baseOrder.dispatched) {
    status = "shipped";
  } else if (baseOrder.cancelled) {
    status = "cancelled";
  } else if (baseOrder.payment && !baseOrder.dispatched) {
    status = "processing";
  }

  const customerName = [baseOrder.last_name, baseOrder.first_name].filter(Boolean).join("") || "Unknown";

  const shippingAddress = [baseOrder.prefecture, baseOrder.address1, baseOrder.address2]
    .filter(Boolean)
    .join(" ") || null;

  return {
    order: {
      storeId,
      externalOrderId: baseOrder.unique_key,
      platform: "base",
      status,
      customerName,
      customerEmail: baseOrder.mail_address || null,
      customerPhone: baseOrder.tel || null,
      shippingAddress,
      shippingPostalCode: baseOrder.zip_code || null,
      shippingCity: baseOrder.prefecture || null,
      shippingCountry: "JP",
      totalAmount: String(baseOrder.total),
      currency: "JPY",
      orderDate: new Date(baseOrder.ordered * 1000),
    },
    items: (baseOrder.order_items || []).map(item => ({
      productName: item.title,
      sku: item.product_id || null,
      quantity: item.quantity,
      unitPrice: String(item.price),
      totalPrice: String(item.price * item.quantity),
    })),
  };
}
