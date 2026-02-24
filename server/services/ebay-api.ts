interface EbayCredentials {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  environment?: string;
}

interface EbayOrder {
  orderId: string;
  creationDate: string;
  orderFulfillmentStatus: string;
  orderPaymentStatus: string;
  pricingSummary: {
    total: {
      value: string;
      currency: string;
    };
  };
  buyer: {
    username: string;
    buyerRegistrationAddress?: {
      fullName?: string;
      email?: string;
      contactAddress?: {
        addressLine1?: string;
        addressLine2?: string;
        city?: string;
        stateOrProvince?: string;
        postalCode?: string;
        countryCode?: string;
      };
    };
  };
  fulfillmentStartInstructions?: Array<{
    shippingStep?: {
      shipTo?: {
        fullName?: string;
        contactAddress?: {
          addressLine1?: string;
          addressLine2?: string;
          city?: string;
          stateOrProvince?: string;
          postalCode?: string;
          countryCode?: string;
        };
        primaryPhone?: {
          phoneNumber?: string;
        };
      };
    };
  }>;
  lineItems: EbayLineItem[];
}

interface EbayLineItem {
  lineItemId: string;
  title: string;
  sku: string | null;
  quantity: number;
  lineItemCost: {
    value: string;
    currency: string;
  };
}

interface EbayOrdersResponse {
  orders: EbayOrder[];
  total: number;
  offset: number;
  limit: number;
}

interface EbayTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

interface EbayShippingFulfillment {
  fulfillmentId: string;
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

export class EbayApiClient {
  private credentials: EbayCredentials;
  private baseUrl: string;
  private accessToken: string | null = null;
  private tokenExpiresAt: Date | null = null;

  constructor(credentials: EbayCredentials) {
    this.credentials = credentials;
    const env = credentials.environment || "production";
    this.baseUrl = env === "sandbox"
      ? "https://api.sandbox.ebay.com"
      : "https://api.ebay.com";
  }

  private async refreshAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiresAt && new Date() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    const tokenUrl = `${this.baseUrl}/identity/v1/oauth2/token`;
    const basicAuth = Buffer.from(
      `${this.credentials.clientId}:${this.credentials.clientSecret}`
    ).toString("base64");

    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${basicAuth}`,
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: this.credentials.refreshToken,
        scope: "https://api.ebay.com/oauth/api_scope/sell.fulfillment",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new EbayApiError(
        response.status,
        `Failed to refresh access token: ${errorText}`
      );
    }

    const tokenData = await response.json() as EbayTokenResponse;
    this.accessToken = tokenData.access_token;
    this.tokenExpiresAt = new Date(Date.now() + (tokenData.expires_in - 300) * 1000);

    return this.accessToken;
  }

  private async makeRequest<T>(
    method: string,
    path: string,
    body?: object
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const token = await this.refreshAccessToken();
        const url = `${this.baseUrl}${path}`;

        const response = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          body: body ? JSON.stringify(body) : undefined,
        });

        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get("Retry-After") || "2", 10);
          await this.sleep(retryAfter * 1000);
          continue;
        }

        if (response.status === 401) {
          this.accessToken = null;
          this.tokenExpiresAt = null;
          if (attempt < MAX_RETRIES - 1) {
            continue;
          }
        }

        if (!response.ok) {
          const errorBody = await response.text();
          let errorMessage = errorBody;

          try {
            const errorData = JSON.parse(errorBody);
            if (errorData.errors && Array.isArray(errorData.errors)) {
              errorMessage = errorData.errors
                .map((e: { message?: string }) => e.message || "Unknown error")
                .join("; ");
            }
          } catch {
            // Use raw error body
          }

          throw new EbayApiError(
            response.status,
            `eBay API Error (${response.status}): ${errorMessage}`
          );
        }

        const text = await response.text();
        if (!text) {
          return {} as T;
        }
        return JSON.parse(text) as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof EbayApiError && !error.isRetryable()) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("eBay API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.refreshAccessToken();
      await this.getOrders({ limit: 1 });
      return true;
    } catch {
      return false;
    }
  }

  async getOrders(options: {
    createdAfter?: Date;
    createdBefore?: Date;
    limit?: number;
    offset?: number;
  } = {}): Promise<EbayOrder[]> {
    const { limit = 50, offset = 0, createdAfter, createdBefore } = options;

    const params = new URLSearchParams();
    params.set("limit", limit.toString());
    params.set("offset", offset.toString());

    if (createdAfter || createdBefore) {
      const from = createdAfter ? createdAfter.toISOString() : "";
      const to = createdBefore ? createdBefore.toISOString() : "";
      params.set("filter", `creationdate:[${from}..${to}]`);
    }

    const queryString = params.toString();
    const path = `/sell/fulfillment/v1/order${queryString ? `?${queryString}` : ""}`;

    const response = await this.makeRequest<EbayOrdersResponse>("GET", path);
    return response.orders || [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 25;

    const params = new URLSearchParams();
    params.set("limit", limit.toString());
    params.set("offset", "0");

    const response = await this.makeRequest<{
      inventoryItems?: Array<{
        sku?: string;
        product?: {
          title?: string;
          description?: string;
          upc?: string[];
          aspects?: Record<string, string[]>;
          imageUrls?: string[];
        };
        offers?: Array<{
          price?: {
            value?: string;
            currency?: string;
          };
        }>;
      }>;
      total?: number;
    }>("GET", `/sell/inventory/v1/inventory_item?${params.toString()}`);

    return (response.inventoryItems || []).map(item => mapEbayProductToInternal(item));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 25;

    const params = new URLSearchParams();
    params.set("limit", limit.toString());
    params.set("offset", "0");

    const response = await this.makeRequest<{
      inventoryItems?: Array<{
        sku?: string;
        product?: {
          title?: string;
        };
        availability?: {
          shipToLocationAvailability?: {
            quantity?: number;
          };
        };
      }>;
      total?: number;
    }>("GET", `/sell/inventory/v1/inventory_item?${params.toString()}`);

    return (response.inventoryItems || []).map(item => ({
      sku: item.sku || "",
      quantity: item.availability?.shipToLocationAvailability?.quantity || 0,
      reservedQuantity: 0,
      productName: item.product?.title || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<object>("PUT", `/sell/inventory/v1/inventory_item/${encodeURIComponent(params.sku)}`, {
        availability: {
          shipToLocationAvailability: {
            quantity: params.quantity,
          },
        },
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
    return { success: false, error: "eBayでの商品出品はプラットフォーム管理画面から行ってください" };
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "eBay Seller Hubの管理画面から価格を更新してください" };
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
    carrier: string;
    lineItems: { lineItemId: string; quantity: number }[];
  }): Promise<EbayShippingFulfillment> {
    const body = {
      lineItems: params.lineItems,
      trackingNumber: params.trackingNumber,
      shippingCarrierCode: EbayApiClient.getCarrierCode(params.carrier),
    };

    const response = await this.makeRequest<EbayShippingFulfillment>(
      "POST",
      `/sell/fulfillment/v1/order/${params.orderId}/shipping_fulfillment`,
      body
    );

    return response;
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ inquiryId?: string }>(
        "POST",
        `/post-order/v2/inquiry`,
        {
          orderId: params.orderId,
          subject: params.subject,
          message: params.body,
        }
      );
      return { success: true, messageId: result.inquiryId || `msg-${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの送信に失敗しました" };
    }
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    try {
      const limit = params.limit || 25;
      const queryParams = new URLSearchParams();
      queryParams.set("limit", String(limit));
      if (params.orderId) {
        queryParams.set("order_id", params.orderId);
      }
      const result = await this.makeRequest<{
        messages?: Array<{
          messageId?: string;
          orderId?: string;
          sender?: string;
          recipient?: string;
          subject?: string;
          content?: string;
          creationDate?: string;
          messageType?: string;
        }>;
      }>("GET", `/post-order/v2/message?${queryParams.toString()}`);
      const messages = (result.messages || []).map(msg => ({
        messageId: msg.messageId || `msg-${Date.now()}`,
        orderId: msg.orderId || undefined,
        from: msg.sender || "",
        to: msg.recipient || "",
        subject: msg.subject || "",
        body: msg.content || "",
        sentAt: msg.creationDate ? new Date(msg.creationDate) : new Date(),
        direction: (msg.messageType === "INBOUND" ? "inbound" : "outbound") as "inbound" | "outbound",
      }));
      return { success: true, messages };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの取得に失敗しました" };
    }
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    try {
      const limit = params.limit || 25;
      const queryParams = new URLSearchParams();
      queryParams.set("limit", String(limit));
      if (params.productId) {
        queryParams.set("item_id", params.productId);
      }
      const result = await this.makeRequest<{
        feedbackItems?: Array<{
          feedbackId?: string;
          itemId?: string;
          itemTitle?: string;
          commentingUser?: string;
          feedbackRating?: string;
          commentText?: string;
          commentTime?: string;
          response?: { responseText?: string; responseTime?: string };
        }>;
      }>("GET", `/sell/feedback/v1/feedback?${queryParams.toString()}`);
      const reviews = (result.feedbackItems || []).map(r => {
        let rating = 3;
        if (r.feedbackRating === "POSITIVE") rating = 5;
        else if (r.feedbackRating === "NEUTRAL") rating = 3;
        else if (r.feedbackRating === "NEGATIVE") rating = 1;
        return {
          reviewId: r.feedbackId || "",
          productId: r.itemId || undefined,
          productName: r.itemTitle || undefined,
          reviewer: r.commentingUser || "",
          rating,
          title: undefined,
          body: r.commentText || "",
          reviewDate: r.commentTime ? new Date(r.commentTime) : new Date(),
          reply: r.response?.responseText || undefined,
          replyDate: r.response?.responseTime ? new Date(r.response.responseTime) : undefined,
        };
      });
      return { success: true, reviews };
    } catch (error: any) {
      return { success: false, error: error.message || "レビューの取得に失敗しました" };
    }
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest("POST", `/sell/feedback/v1/feedback/${params.reviewId}/reply`, {
        responseText: params.body,
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "レビュー返信に失敗しました" };
    }
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ returnId?: string; id?: string }>("POST", `/post-order/v2/return`, {
        orderId: params.orderId,
        returnItems: params.items?.map(item => ({ lineItemId: item.itemId, quantity: item.quantity, reason: item.reason })),
        reason: params.reason,
      });
      return { success: true, returnId: result.returnId || result.id || `ret_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返品処理に失敗しました" };
    }
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ refundId?: string; id?: string }>("POST", `/sell/finances/v1/order/${params.orderId}/refund`, {
        amount: params.amount ? { value: String(params.amount), currency: params.currency || "USD" } : undefined,
        reason: params.reason,
      });
      return { success: true, refundId: result.refundId || result.id || `ref_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返金処理に失敗しました" };
    }
  }

  static getCarrierCode(carrierName: string): string {
    const carrierMap: Record<string, string> = {
      yamato: "OTHER",
      sagawa: "OTHER",
      japan_post: "JAPAN_POST",
      fedex: "FEDEX",
      ups: "UPS",
      dhl: "DHL",
      usps: "USPS",
    };
    return carrierMap[carrierName] || carrierName;
  }
}

export class EbayApiError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "EbayApiError";
    this.statusCode = statusCode;
  }

  isRetryable(): boolean {
    const retryableStatuses = [429, 500, 502, 503, 504];
    return retryableStatuses.includes(this.statusCode);
  }
}

export function createEbayClient(credentials: EbayCredentials): EbayApiClient {
  return new EbayApiClient(credentials);
}

export function mapEbayProductToInternal(item: {
  sku?: string;
  product?: {
    title?: string;
    description?: string;
    upc?: string[];
    aspects?: Record<string, string[]>;
    imageUrls?: string[];
  };
  offers?: Array<{
    price?: {
      value?: string;
      currency?: string;
    };
  }>;
}): PlatformProduct {
  const categoryAspect = item.product?.aspects?.["Category"];
  return {
    name: item.product?.title || "",
    sku: item.sku || null,
    janCode: item.product?.upc?.[0] || null,
    category: categoryAspect?.[0] || null,
    unitPrice: item.offers?.[0]?.price?.value || null,
    costPrice: null,
    description: item.product?.description || null,
    imageUrl: item.product?.imageUrls?.[0] || null,
  };
}

export function mapEbayOrderToInternal(
  ebayOrder: EbayOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "ebay";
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
  const shipTo = ebayOrder.fulfillmentStartInstructions?.[0]?.shippingStep?.shipTo;
  const buyerAddr = ebayOrder.buyer?.buyerRegistrationAddress;
  const shippingAddr = shipTo?.contactAddress || buyerAddr?.contactAddress;

  const customerName = shipTo?.fullName || buyerAddr?.fullName || ebayOrder.buyer?.username || "Unknown";
  const customerEmail = buyerAddr?.email || null;
  const customerPhone = shipTo?.primaryPhone?.phoneNumber || null;

  let status: "pending" | "processing" | "shipped" | "cancelled" = "pending";
  if (ebayOrder.orderPaymentStatus === "REFUNDED") {
    status = "cancelled";
  } else if (ebayOrder.orderFulfillmentStatus === "FULFILLED") {
    status = "shipped";
  } else if (ebayOrder.orderFulfillmentStatus === "IN_PROGRESS") {
    status = "processing";
  }

  const addressParts = [
    shippingAddr?.addressLine1,
    shippingAddr?.addressLine2,
  ].filter(Boolean);

  return {
    order: {
      storeId,
      externalOrderId: ebayOrder.orderId,
      platform: "ebay",
      status,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress: addressParts.length > 0 ? addressParts.join(", ") : null,
      shippingPostalCode: shippingAddr?.postalCode || null,
      shippingCity: shippingAddr?.city || null,
      shippingCountry: shippingAddr?.countryCode || null,
      totalAmount: ebayOrder.pricingSummary.total.value,
      currency: ebayOrder.pricingSummary.total.currency,
      orderDate: new Date(ebayOrder.creationDate),
    },
    items: ebayOrder.lineItems.map(item => ({
      productName: item.title,
      sku: item.sku || null,
      quantity: item.quantity,
      unitPrice: item.lineItemCost.value,
      totalPrice: (parseFloat(item.lineItemCost.value) * item.quantity).toFixed(2),
    })),
  };
}
