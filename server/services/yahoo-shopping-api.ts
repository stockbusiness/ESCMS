interface YahooShoppingCredentials {
  accessToken: string;
  sellerId: string;
}

interface YahooShoppingOrder {
  OrderId: string;
  OrderTime: string;
  OrderStatus: number;
  TotalPrice: number;
  PayStatus: string;
  ShipStatus: string;
  Ship: {
    Name1?: string;
    Name2?: string;
    Zip?: string;
    Prefecture?: string;
    City?: string;
    Address1?: string;
    Address2?: string;
    PhoneNumber?: string;
  };
  Pay: {
    PayMethodName?: string;
  };
  Detail: {
    Item: YahooShoppingLineItem[];
  };
  Buyer: {
    Name1?: string;
    Name2?: string;
    Mail?: string;
  };
}

interface YahooShoppingLineItem {
  Title: string;
  SubCode?: string;
  Quantity: number;
  UnitPrice: number;
  ItemId?: string;
}

interface YahooShoppingApiErrorResponse {
  Error?: {
    Code?: string;
    Message?: string;
  };
  message?: string;
}

interface YahooShoppingOrderListResponse {
  ResultSet: {
    totalResultsAvailable: number;
    Result: {
      OrderInfo: YahooShoppingOrder[];
    };
  };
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

export class YahooShoppingApiClient {
  private credentials: YahooShoppingCredentials;
  private baseUrl = "https://circus.shopping.yahooapis.jp/ShoppingWebService/V1";

  constructor(credentials: YahooShoppingCredentials) {
    this.credentials = credentials;
  }

  private async makeRequest<T>(
    method: string,
    url: string,
    options?: {
      body?: string;
      contentType?: string;
    }
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const headers: Record<string, string> = {
          "Authorization": `Bearer ${this.credentials.accessToken}`,
        };

        if (options?.contentType) {
          headers["Content-Type"] = options.contentType;
        }

        const response = await fetch(url, {
          method,
          headers,
          body: options?.body || undefined,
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
            const errorData = JSON.parse(errorBody) as YahooShoppingApiErrorResponse;
            errorMessage = errorData.Error?.Message || errorData.message || errorBody;
          } catch {
          }

          throw new YahooShoppingApiError(
            response.status,
            `Yahoo Shopping API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof YahooShoppingApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("Yahoo Shopping API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const params = new URLSearchParams({
        sellerId: this.credentials.sellerId,
        StartDate: oneDayAgo.toISOString(),
        EndDate: now.toISOString(),
        Result: "1",
        Page: "1",
        output: "json",
      });
      await this.makeRequest<YahooShoppingOrderListResponse>(
        "GET",
        `${this.baseUrl}/orderList?${params.toString()}`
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
  } = {}): Promise<YahooShoppingOrder[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const page = options.page || 1;
    const limit = options.limit || 30;

    const params = new URLSearchParams({
      sellerId: this.credentials.sellerId,
      StartDate: startDate.toISOString(),
      EndDate: endDate.toISOString(),
      Result: String(limit),
      Page: String(page),
      output: "json",
    });

    const response = await this.makeRequest<YahooShoppingOrderListResponse>(
      "GET",
      `${this.baseUrl}/orderList?${params.toString()}`
    );

    const orderInfos = response.ResultSet?.Result?.OrderInfo;
    if (!orderInfos || !Array.isArray(orderInfos)) {
      return [];
    }

    return orderInfos;
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 30;

    const params = new URLSearchParams({
      sellerId: this.credentials.sellerId,
      results: String(limit),
      output: "json",
    });

    const response = await this.makeRequest<{
      ResultSet?: {
        "0"?: {
          Result?: Record<string, {
            Name?: string;
            Code?: string;
            JanCode?: string;
            Path?: string;
            Price?: string;
            Description?: string;
            Image?: {
              Medium?: string;
            };
          }>;
        };
      };
    }>("GET", `https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch?${params.toString()}`);

    const results = response.ResultSet?.["0"]?.Result || {};
    const items = Object.values(results).filter(item => item && typeof item === "object" && item.Name);

    return items.map(item => mapYahooShoppingProductToInternal(item));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 30;

    const params = new URLSearchParams({
      sellerId: this.credentials.sellerId,
      results: String(limit),
      output: "json",
    });

    const response = await this.makeRequest<{
      ResultSet?: {
        Result?: Array<{
          Code?: string;
          Name?: string;
          Quantity?: number;
        }>;
      };
    }>("GET", `https://shopping.yahooapis.jp/ShoppingWebService/V3/getStock?${params.toString()}`);

    const results = response.ResultSet?.Result || [];
    return results.map(item => ({
      sku: item.Code || "",
      quantity: item.Quantity || 0,
      reservedQuantity: 0,
      productName: item.Name || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      const updateParams = new URLSearchParams({
        sellerId: this.credentials.sellerId,
        itemCode: params.sku,
        quantity: String(params.quantity),
        output: "json",
      });
      await this.makeRequest<object>(
        "POST",
        `https://circus.shopping.yahooapis.jp/ShoppingWebService/V1/setStock?${updateParams.toString()}`
      );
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
    return { success: false, error: "Yahoo!ショッピングでの商品出品はプラットフォーム管理画面から行ってください" };
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "Yahoo!ショッピングストアクリエイターProの管理画面から価格を更新してください" };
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
    carrier: string;
    trackingNumber: string;
  }): Promise<void> {
    const body = new URLSearchParams({
      sellerId: this.credentials.sellerId,
      OrderId: params.orderId,
      Status: "shipped",
      ShipCompanyCode: params.carrier,
      ShipInvoiceNumber1: params.trackingNumber,
    });

    await this.makeRequest<object>(
      "POST",
      `${this.baseUrl}/orderStatusChange`,
      {
        body: body.toString(),
        contentType: "application/x-www-form-urlencoded",
      }
    );
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return { success: false, error: "Yahoo!ショッピングの管理画面からメッセージを送信してください" };
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: false, error: "Yahoo!ショッピングのメッセージングAPIには対応していません" };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "Yahoo!ショッピングのレビュー管理APIには対応していません" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "Yahoo!ショッピングの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    return { success: false, error: "Yahoo!ショッピングの返品管理APIには対応していません。管理画面から処理してください" };
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    return { success: false, error: "Yahoo!ショッピングの返金管理APIには対応していません。管理画面から処理してください" };
  }
}

export class YahooShoppingApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "YahooShoppingApiError";
  }
}

export function createYahooShoppingClient(credentials: YahooShoppingCredentials): YahooShoppingApiClient {
  return new YahooShoppingApiClient(credentials);
}

export function mapYahooShoppingProductToInternal(item: {
  Name?: string;
  Code?: string;
  JanCode?: string;
  Path?: string;
  Price?: string;
  Description?: string;
  Image?: {
    Medium?: string;
  };
}): PlatformProduct {
  return {
    name: item.Name || "",
    sku: item.Code || null,
    janCode: item.JanCode || null,
    category: item.Path || null,
    unitPrice: item.Price || null,
    costPrice: null,
    description: item.Description || null,
    imageUrl: item.Image?.Medium || null,
  };
}

export function mapYahooShoppingOrderToInternal(
  yahooOrder: YahooShoppingOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "yahoo_shopping";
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
  switch (yahooOrder.OrderStatus) {
    case 1:
      status = "pending";
      break;
    case 2:
      status = "processing";
      break;
    case 5:
      status = "shipped";
      break;
    case 8:
      status = "cancelled";
      break;
    default:
      status = "pending";
      break;
  }

  const ship = yahooOrder.Ship;
  const shippingAddress = ship
    ? [ship.Prefecture, ship.City, ship.Address1, ship.Address2].filter(Boolean).join(" ")
    : null;

  const buyerName = [yahooOrder.Buyer?.Name1, yahooOrder.Buyer?.Name2].filter(Boolean).join(" ") || "Unknown";

  const itemList = yahooOrder.Detail?.Item;
  const items: {
    productName: string;
    sku: string | null;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
  }[] = [];

  if (Array.isArray(itemList)) {
    for (const item of itemList) {
      items.push({
        productName: item.Title,
        sku: item.SubCode || item.ItemId || null,
        quantity: item.Quantity,
        unitPrice: String(item.UnitPrice),
        totalPrice: String(item.UnitPrice * item.Quantity),
      });
    }
  }

  return {
    order: {
      storeId,
      externalOrderId: yahooOrder.OrderId,
      platform: "yahoo_shopping",
      status,
      customerName: buyerName,
      customerEmail: yahooOrder.Buyer?.Mail || null,
      customerPhone: ship?.PhoneNumber || null,
      shippingAddress: shippingAddress || null,
      shippingPostalCode: ship?.Zip || null,
      shippingCity: ship?.City || null,
      shippingCountry: "JP",
      totalAmount: String(yahooOrder.TotalPrice),
      currency: "JPY",
      orderDate: new Date(yahooOrder.OrderTime),
    },
    items,
  };
}
