interface EtsyCredentials {
  apiKey: string;
  accessToken: string;
  shopId: string;
}

interface EtsyMoney {
  amount: number;
  divisor: number;
  currency_code: string;
}

interface EtsyTransaction {
  transaction_id: number;
  title: string;
  quantity: number;
  price: EtsyMoney;
  sku: string | null;
  listing_id: number;
}

interface EtsyReceipt {
  receipt_id: number;
  receipt_type: number;
  order_id: number;
  status: string;
  create_timestamp: number;
  update_timestamp: number;
  grandtotal: EtsyMoney;
  name: string;
  buyer_email: string | null;
  formatted_address: string | null;
  first_line: string | null;
  second_line: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country_iso: string | null;
  transactions: EtsyTransaction[];
}

interface EtsyReceiptsResponse {
  count: number;
  results: EtsyReceipt[];
}

interface EtsyApiErrorResponse {
  error: string;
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

export class EtsyApiClient {
  private credentials: EtsyCredentials;
  private baseUrl = "https://openapi.etsy.com/v3/application";

  constructor(credentials: EtsyCredentials) {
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
          "Authorization": `Bearer ${this.credentials.accessToken}`,
          "x-api-key": this.credentials.apiKey,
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
            const errorData = JSON.parse(errorBody) as EtsyApiErrorResponse;
            errorMessage = errorData.error_description || errorData.error || errorBody;
          } catch {
          }

          throw new EtsyApiError(
            response.status,
            `Etsy API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof EtsyApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("Etsy API request failed after retries");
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
    limit?: number;
    offset?: number;
    createdAfter?: Date;
    createdBefore?: Date;
  } = {}): Promise<EtsyReceipt[]> {
    const { limit = 25, offset = 0, createdAfter, createdBefore } = options;

    const params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("offset", String(offset));
    params.set("was_paid", "true");

    if (createdAfter) {
      params.set("min_created", String(Math.floor(createdAfter.getTime() / 1000)));
    }
    if (createdBefore) {
      params.set("max_created", String(Math.floor(createdBefore.getTime() / 1000)));
    }

    const response = await this.makeRequest<EtsyReceiptsResponse>(
      "GET",
      `/shops/${this.credentials.shopId}/receipts?${params.toString()}`
    );

    return response.results || [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 25;

    const params = new URLSearchParams();
    params.set("limit", String(limit));

    const response = await this.makeRequest<{
      count: number;
      results: Array<{
        title?: string;
        sku?: string[];
        taxonomy_path?: string[];
        price?: {
          amount: number;
          divisor: number;
          currency_code: string;
        };
        description?: string;
        images?: Array<{
          url_570xN?: string;
        }>;
      }>;
    }>("GET", `/shops/${this.credentials.shopId}/listings/active?${params.toString()}`);

    return (response.results || []).map(listing => mapEtsyProductToInternal(listing));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 25;

    const params = new URLSearchParams();
    params.set("limit", String(limit));

    const response = await this.makeRequest<{
      count: number;
      results: Array<{
        listing_id?: number;
        title?: string;
        quantity?: number;
      }>;
    }>("GET", `/shops/${this.credentials.shopId}/listings/active?${params.toString()}`);

    return (response.results || []).map(listing => ({
      sku: String(listing.listing_id || ""),
      quantity: listing.quantity || 0,
      reservedQuantity: 0,
      productName: listing.title || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      const listingId = parseInt(params.sku, 10);
      if (isNaN(listingId)) {
        return { success: false, error: "Invalid listing_id" };
      }
      await this.makeRequest<object>("PUT", `/shops/${this.credentials.shopId}/listings/${listingId}`, {
        quantity: params.quantity,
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
      const response = await this.makeRequest<{ listing_id?: number }>(
        "POST",
        `/shops/${this.credentials.shopId}/listings`,
        {
          title: params.title,
          description: params.description || params.title,
          price: params.price,
          quantity: params.quantity ?? 1,
          who_made: "i_did",
          when_made: "made_to_order",
          taxonomy_id: 1,
          sku: [params.sku || ""],
        }
      );
      return { success: true, externalProductId: response.listing_id ? String(response.listing_id) : undefined };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<object>(
        "PATCH",
        `/listings/${encodeURIComponent(params.sku)}`,
        { price: params.price }
      );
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
    receiptId: number;
    trackingCode: string;
    carrierName: string;
  }): Promise<void> {
    await this.makeRequest<object>(
      "POST",
      `/shops/${this.credentials.shopId}/receipts/${params.receiptId}/tracking`,
      {
        tracking_code: params.trackingCode,
        carrier_name: params.carrierName,
      }
    );
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const receiptId = parseInt(params.orderId, 10);
      if (isNaN(receiptId)) {
        return { success: false, error: "Invalid receipt ID" };
      }
      const result = await this.makeRequest<{ message_id?: number }>(
        "POST",
        `/shops/${this.credentials.shopId}/receipts/${receiptId}/messages`,
        { message: params.body }
      );
      return { success: true, messageId: result.message_id ? String(result.message_id) : `msg-${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの送信に失敗しました" };
    }
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    try {
      if (!params.orderId) {
        return { success: true, messages: [] };
      }
      const receiptId = parseInt(params.orderId, 10);
      if (isNaN(receiptId)) {
        return { success: false, error: "Invalid receipt ID" };
      }
      const limit = params.limit || 25;
      const result = await this.makeRequest<{
        count: number;
        results: Array<{
          message_id?: number;
          message?: string;
          sender_user_id?: number;
          create_timestamp?: number;
        }>;
      }>("GET", `/shops/${this.credentials.shopId}/receipts/${receiptId}/messages?limit=${limit}`);
      const messages = (result.results || []).map(msg => ({
        messageId: msg.message_id ? String(msg.message_id) : `msg-${Date.now()}`,
        orderId: params.orderId,
        from: msg.sender_user_id ? String(msg.sender_user_id) : "",
        to: "",
        subject: "",
        body: msg.message || "",
        sentAt: msg.create_timestamp ? new Date(msg.create_timestamp * 1000) : new Date(),
        direction: "outbound" as "inbound" | "outbound",
      }));
      return { success: true, messages };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの取得に失敗しました" };
    }
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    try {
      const limit = params.limit || 25;
      let path: string;
      if (params.productId) {
        path = `/shops/${this.credentials.shopId}/listings/${params.productId}/reviews?limit=${limit}`;
      } else {
        path = `/shops/${this.credentials.shopId}/reviews?limit=${limit}`;
      }
      const result = await this.makeRequest<{
        count: number;
        results: Array<{
          review_id?: number;
          listing_id?: number;
          listing_title?: string;
          buyer_user_id?: number;
          rating?: number;
          review?: string;
          create_timestamp?: number;
        }>;
      }>("GET", path);
      const reviews = (result.results || []).map(r => ({
        reviewId: r.review_id ? String(r.review_id) : "",
        productId: r.listing_id ? String(r.listing_id) : undefined,
        productName: r.listing_title || undefined,
        reviewer: r.buyer_user_id ? String(r.buyer_user_id) : "",
        rating: r.rating || 0,
        title: undefined,
        body: r.review || "",
        reviewDate: r.create_timestamp ? new Date(r.create_timestamp * 1000) : new Date(),
        reply: undefined,
        replyDate: undefined,
      }));
      return { success: true, reviews };
    } catch (error: any) {
      return { success: false, error: error.message || "レビューの取得に失敗しました" };
    }
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest("POST", `/shops/${this.credentials.shopId}/reviews/${params.reviewId}/reply`, {
        message: params.body,
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "レビュー返信に失敗しました" };
    }
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ id?: string; returnId?: string }>("POST", `/shops/${this.credentials.shopId}/receipts/${params.orderId}/returns`, {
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
      const result = await this.makeRequest<{ id?: string; refundId?: string }>("POST", `/shops/${this.credentials.shopId}/receipts/${params.orderId}/refund`, {
        amount: params.amount,
        currency: params.currency || "USD",
        reason: params.reason,
      });
      return { success: true, refundId: result.id || result.refundId || `ref_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返金処理に失敗しました" };
    }
  }
}

export class EtsyApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "EtsyApiError";
  }
}

export function createEtsyClient(credentials: EtsyCredentials): EtsyApiClient {
  return new EtsyApiClient(credentials);
}

export function mapEtsyProductToInternal(listing: {
  title?: string;
  sku?: string[];
  taxonomy_path?: string[];
  price?: {
    amount: number;
    divisor: number;
    currency_code: string;
  };
  description?: string;
  images?: Array<{
    url_570xN?: string;
  }>;
}): PlatformProduct {
  const unitPrice = listing.price
    ? String(listing.price.amount / listing.price.divisor)
    : null;

  return {
    name: listing.title || "",
    sku: listing.sku?.[0] || null,
    janCode: null,
    category: listing.taxonomy_path?.join(" > ") || null,
    unitPrice,
    costPrice: null,
    description: listing.description || null,
    imageUrl: listing.images?.[0]?.url_570xN || null,
  };
}

export function mapEtsyOrderToInternal(
  receipt: EtsyReceipt,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "etsy";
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
  const receiptStatus = receipt.status?.toLowerCase() || "";

  if (receiptStatus === "completed" || receiptStatus === "shipped") {
    status = "shipped";
  } else if (receiptStatus === "paid") {
    status = "processing";
  } else if (receiptStatus === "canceled" || receiptStatus === "refunded") {
    status = "cancelled";
  }

  const addressParts = [receipt.first_line, receipt.second_line].filter(Boolean);
  const shippingAddress = addressParts.length > 0 ? addressParts.join(", ") : (receipt.formatted_address || null);

  const currency = receipt.grandtotal?.currency_code || "USD";
  const totalAmount = receipt.grandtotal
    ? String(receipt.grandtotal.amount / receipt.grandtotal.divisor)
    : "0";

  return {
    order: {
      storeId,
      externalOrderId: String(receipt.receipt_id),
      platform: "etsy",
      status,
      customerName: receipt.name || "Unknown",
      customerEmail: receipt.buyer_email || null,
      customerPhone: null,
      shippingAddress,
      shippingPostalCode: receipt.zip || null,
      shippingCity: receipt.city || null,
      shippingCountry: receipt.country_iso || null,
      totalAmount,
      currency,
      orderDate: new Date(receipt.create_timestamp * 1000),
    },
    items: (receipt.transactions || []).map(tx => {
      const unitPrice = tx.price ? String(tx.price.amount / tx.price.divisor) : "0";
      const totalPrice = tx.price ? String((tx.price.amount / tx.price.divisor) * tx.quantity) : "0";

      return {
        productName: tx.title,
        sku: tx.sku || null,
        quantity: tx.quantity,
        unitPrice,
        totalPrice,
      };
    }),
  };
}
