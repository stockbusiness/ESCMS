interface Qoo10Credentials {
  apiKey: string;
  userInfo: string;
}

interface Qoo10Order {
  orderNo: string;
  orderDate: string;
  orderAmt: number;
  buyer_nm: string;
  buyer_email: string;
  buyer_tel: string;
  receiver_nm: string;
  receiver_zipcode: string;
  receiver_addr: string;
  receiver_tel: string;
  shippingCompany: string;
  invoiceNo: string;
  itemTitle: string;
  itemCode: string;
  orderQty: number;
  itemPrice: number;
}

interface Qoo10LineItem {
  itemTitle: string;
  itemCode: string;
  orderQty: number;
  itemPrice: number;
}

interface Qoo10ApiResponse<T> {
  ResultCode: number;
  ResultMsg: string;
  ResultObject: T;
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

export class Qoo10ApiClient {
  private credentials: Qoo10Credentials;
  private baseUrl = "https://api.qoo10.jp/GMKT.INC.Front.QAPIService/ebayjapan.qapi";

  constructor(credentials: Qoo10Credentials) {
    this.credentials = credentials;
  }

  private async makeRequest<T>(params: Record<string, string>): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const queryParams = new URLSearchParams({
          ...params,
          key: this.credentials.apiKey,
        });
        const url = `${this.baseUrl}?${queryParams.toString()}`;

        const response = await fetch(url, { method: "GET" });

        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get("Retry-After") || "2", 10);
          await this.sleep(retryAfter * 1000);
          continue;
        }

        if (!response.ok) {
          const errorBody = await response.text();
          throw new Qoo10ApiError(
            response.status,
            `Qoo10 API Error (${response.status}): ${errorBody}`
          );
        }

        const data = await response.json() as Qoo10ApiResponse<T>;

        if (data.ResultCode !== 0) {
          throw new Qoo10ApiError(
            data.ResultCode,
            `Qoo10 API Error: ${data.ResultMsg}`
          );
        }

        return data.ResultObject;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof Qoo10ApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("Qoo10 API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(): Promise<boolean> {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      await this.makeRequest<Qoo10Order[] | string>({
        method: "ShippingBasic.GetShippingInfo_v2",
        ShippingStat: "0",
        search_Sdate: this.formatDate(oneDayAgo),
        search_Edate: this.formatDate(now),
      });
      return true;
    } catch {
      return false;
    }
  }

  async getOrders(options: {
    startDate?: Date;
    endDate?: Date;
    shippingStat?: number;
  } = {}): Promise<Qoo10Order[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const shippingStat = options.shippingStat ?? 0;

    const result = await this.makeRequest<Qoo10Order[] | string>({
      method: "ShippingBasic.GetShippingInfo_v2",
      ShippingStat: String(shippingStat),
      search_Sdate: this.formatDate(startDate),
      search_Edate: this.formatDate(endDate),
    });

    if (!result || (typeof result === "string" && result === "")) {
      return [];
    }

    if (Array.isArray(result)) {
      return result;
    }

    return [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const result = await this.makeRequest<Array<{
      ItemTitle?: string;
      SellerCode?: string;
      SellingPrice?: number;
      ItemDetail?: string;
    }> | string>({
      method: "ItemsLookup",
      ItemStatus: "S2",
    });

    if (!result || typeof result === "string") {
      return [];
    }

    if (Array.isArray(result)) {
      const items = options.limit ? result.slice(0, options.limit) : result;
      return items.map(item => mapQoo10ProductToInternal(item));
    }

    return [];
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const result = await this.makeRequest<Array<{
      ItemTitle?: string;
      SellerCode?: string;
      ItemQty?: number;
    }> | string>({
      method: "ItemsLookup",
      ItemStatus: "S2",
    });

    if (!result || typeof result === "string") {
      return [];
    }

    if (Array.isArray(result)) {
      const items = options.limit ? result.slice(0, options.limit) : result;
      return items.map(item => ({
        sku: item.SellerCode || "",
        quantity: item.ItemQty || 0,
        reservedQuantity: 0,
        productName: item.ItemTitle || null,
      }));
    }

    return [];
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<string | object>({
        method: "UpdateGoodsQuantity",
        SellerCode: params.sku,
        Qty: String(params.quantity),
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
      const requestParams: Record<string, string> = {
        method: "ItemsBasic.InsertGoodsInfo",
        ItemTitle: params.title,
        SellingPrice: String(params.price),
        ItemDetail: params.description || "",
        ItemQty: String(params.quantity ?? 0),
        SellerCode: params.sku || "",
      };
      if (params.weight != null) {
        requestParams.Weight = String(params.weight);
      }
      if (params.images && params.images.length > 0) {
        requestParams.ImageUrl = params.images[0];
      }
      const result = await this.makeRequest<string | { ItemCode?: string }>(requestParams);
      const externalId = typeof result === "object" && result?.ItemCode ? result.ItemCode : undefined;
      return { success: true, externalProductId: externalId };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<string | object>({
        method: "ItemsBasic.UpdateGoodsPrice",
        ItemCode: params.sku,
        SellerPrice: String(params.price),
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async getShipments(options?: { limit?: number }): Promise<PlatformShipment[]> {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const result = await this.makeRequest<Array<{
      orderNo?: string;
      shippingComp?: string;
      trackingNo?: string;
      shippingDate?: string;
    }> | string>({
      method: "ShippingBasic.GetShippingInfo_v2",
      ShippingStat: "3",
      search_Sdate: this.formatDate(thirtyDaysAgo),
      search_Edate: this.formatDate(now),
    });

    if (!result || typeof result === "string") {
      return [];
    }

    if (Array.isArray(result)) {
      const items = options?.limit ? result.slice(0, options.limit) : result;
      return items.map(item => ({
        externalOrderId: item.orderNo || "",
        carrier: item.shippingComp || "",
        trackingNumber: item.trackingNo || "",
        shippedAt: item.shippingDate || null,
        externalFulfillmentId: null,
      }));
    }

    return [];
  }

  async getAdCosts(options?: { limit?: number }): Promise<PlatformAdCost[]> {
    return [];
  }

  async getCustomers(options?: { limit?: number }): Promise<PlatformCustomer[]> {
    return [];
  }

  async createShipment(params: {
    orderNo: string;
    shippingComp: string;
    trackingNumber: string;
  }): Promise<void> {
    await this.makeRequest<string>({
      method: "ShippingBasic.SetSendingInfo",
      OrderNo: params.orderNo,
      ShippingComp: params.shippingComp,
      TrackingNo: params.trackingNumber,
    });
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      await this.makeRequest<string | object>({
        method: "ShippingBasic.SendMessage",
        OrderNo: params.orderId,
        Subject: params.subject,
        Message: params.body,
      });
      return { success: true, messageId: `msg-${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの送信に失敗しました" };
    }
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    try {
      const requestParams: Record<string, string> = {
        method: "ShippingBasic.GetMessageList",
      };
      if (params.orderId) {
        requestParams.OrderNo = params.orderId;
      }
      const result = await this.makeRequest<Array<{
        MessageNo?: string;
        OrderNo?: string;
        SenderID?: string;
        ReceiverID?: string;
        Subject?: string;
        Message?: string;
        SendDate?: string;
        MessageType?: string;
      }> | string>(requestParams);
      if (!result || typeof result === "string") {
        return { success: true, messages: [] };
      }
      if (Array.isArray(result)) {
        const items = params.limit ? result.slice(0, params.limit) : result;
        const messages = items.map(msg => ({
          messageId: msg.MessageNo || `msg-${Date.now()}`,
          orderId: msg.OrderNo || undefined,
          from: msg.SenderID || "",
          to: msg.ReceiverID || "",
          subject: msg.Subject || "",
          body: msg.Message || "",
          sentAt: msg.SendDate ? new Date(msg.SendDate) : new Date(),
          direction: (msg.MessageType === "inbound" ? "inbound" : "outbound") as "inbound" | "outbound",
        }));
        return { success: true, messages };
      }
      return { success: true, messages: [] };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの取得に失敗しました" };
    }
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    try {
      const requestParams: Record<string, string> = {
        method: "ItemsLookup.GetItemReviews",
      };
      if (params.productId) {
        requestParams.ItemCode = params.productId;
      }
      const result = await this.makeRequest<Array<{
        ReviewNo?: string;
        ItemCode?: string;
        ItemTitle?: string;
        BuyerID?: string;
        Rating?: number;
        ReviewTitle?: string;
        ReviewContent?: string;
        ReviewDate?: string;
        ReplyContent?: string;
        ReplyDate?: string;
      }> | string>(requestParams);
      if (!result || typeof result === "string") {
        return { success: true, reviews: [] };
      }
      if (Array.isArray(result)) {
        const items = params.limit ? result.slice(0, params.limit) : result;
        const reviews = items.map(r => ({
          reviewId: r.ReviewNo || "",
          productId: r.ItemCode || undefined,
          productName: r.ItemTitle || undefined,
          reviewer: r.BuyerID || "",
          rating: r.Rating || 0,
          title: r.ReviewTitle || undefined,
          body: r.ReviewContent || "",
          reviewDate: r.ReviewDate ? new Date(r.ReviewDate) : new Date(),
          reply: r.ReplyContent || undefined,
          replyDate: r.ReplyDate ? new Date(r.ReplyDate) : undefined,
        }));
        return { success: true, reviews };
      }
      return { success: true, reviews: [] };
    } catch (error: any) {
      return { success: false, error: error.message || "レビューの取得に失敗しました" };
    }
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest<string | object>({
        method: "ItemsLookup.SetReviewReply",
        ReviewNo: params.reviewId,
        ReplyContent: params.body,
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "レビュー返信に失敗しました" };
    }
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<string | object>({
        method: "ShippingBasic.SetReturnRequest",
        OrderNo: params.orderId,
        ReturnReason: params.reason || "",
      });
      const returnId = typeof result === "object" && result !== null && "ReturnNo" in result ? String((result as Record<string, unknown>).ReturnNo) : `ret_${Date.now()}`;
      return { success: true, returnId };
    } catch (error: any) {
      return { success: false, error: error.message || "返品処理に失敗しました" };
    }
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    try {
      const requestParams: Record<string, string> = {
        method: "ShippingBasic.SetRefundRequest",
        OrderNo: params.orderId,
        RefundReason: params.reason || "",
      };
      if (params.amount != null) {
        requestParams.RefundAmount = String(params.amount);
      }
      const result = await this.makeRequest<string | object>(requestParams);
      const refundId = typeof result === "object" && result !== null && "RefundNo" in result ? String((result as Record<string, unknown>).RefundNo) : `ref_${Date.now()}`;
      return { success: true, refundId };
    } catch (error: any) {
      return { success: false, error: error.message || "返金処理に失敗しました" };
    }
  }

  private formatDate(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  }
}

export class Qoo10ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "Qoo10ApiError";
  }
}

export function createQoo10Client(credentials: Qoo10Credentials): Qoo10ApiClient {
  return new Qoo10ApiClient(credentials);
}

export function mapQoo10ProductToInternal(item: {
  ItemTitle?: string;
  SellerCode?: string;
  SellingPrice?: number;
  ItemDetail?: string;
}): PlatformProduct {
  return {
    name: item.ItemTitle || "",
    sku: item.SellerCode || null,
    janCode: null,
    category: null,
    unitPrice: item.SellingPrice != null ? String(item.SellingPrice) : null,
    costPrice: null,
    description: item.ItemDetail || null,
    imageUrl: null,
  };
}

export function mapQoo10OrderToInternal(
  qoo10Order: Qoo10Order,
  storeId: string,
  shippingStat?: number
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "qoo10";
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
  switch (shippingStat) {
    case 0:
      status = "pending";
      break;
    case 1:
      status = "processing";
      break;
    case 2:
    case 3:
      status = "shipped";
      break;
    default:
      status = "pending";
      break;
  }

  return {
    order: {
      storeId,
      externalOrderId: qoo10Order.orderNo,
      platform: "qoo10",
      status,
      customerName: qoo10Order.buyer_nm || "Unknown",
      customerEmail: qoo10Order.buyer_email || null,
      customerPhone: qoo10Order.buyer_tel || null,
      shippingAddress: qoo10Order.receiver_addr || null,
      shippingPostalCode: qoo10Order.receiver_zipcode || null,
      shippingCity: null,
      shippingCountry: "JP",
      totalAmount: String(qoo10Order.orderAmt),
      currency: "JPY",
      orderDate: new Date(qoo10Order.orderDate),
    },
    items: [
      {
        productName: qoo10Order.itemTitle,
        sku: qoo10Order.itemCode || null,
        quantity: qoo10Order.orderQty,
        unitPrice: String(qoo10Order.itemPrice),
        totalPrice: String(qoo10Order.itemPrice * qoo10Order.orderQty),
      },
    ],
  };
}
