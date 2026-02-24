interface RakutenCredentials {
  serviceSecret: string;
  licenseKey: string;
}

interface RakutenOrder {
  orderNumber: string;
  orderDatetime: string;
  totalPrice: number;
  currency?: string;
  orderProgress: number;
  ordererModel: {
    fullName?: string;
    emailAddress?: string;
    phoneNumber1?: string;
  };
  senderModel?: {
    fullName?: string;
    zipCode?: string;
    prefecture?: string;
    city?: string;
    subAddress?: string;
    phoneNumber1?: string;
  };
  packageModelList: RakutenPackage[];
}

interface RakutenPackage {
  basketId?: number;
  itemModelList: RakutenLineItem[];
  shippingModelList?: RakutenShippingEntry[];
}

interface RakutenLineItem {
  itemName: string;
  itemNumber?: string;
  units: number;
  price: number;
  selectedChoice?: string;
}

interface RakutenShippingEntry {
  shippingCompany?: string;
  shippingNumber?: string;
}

interface RakutenFulfillment {
  orderNumber: string;
  packageModelList: {
    basketId: number;
    shippingModelList: {
      shippingCompany: string;
      shippingNumber: string;
    }[];
  }[];
}

interface RakutenApiErrorResponse {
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

export class RakutenApiClient {
  private credentials: RakutenCredentials;
  private baseUrl = "https://api.rms.rakuten.co.jp/es/2.0/order";

  constructor(credentials: RakutenCredentials) {
    this.credentials = credentials;
  }

  private getAuthHeader(): string {
    const encoded = Buffer.from(
      `${this.credentials.serviceSecret}:${this.credentials.licenseKey}`
    ).toString("base64");
    return `Basic ${encoded}`;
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
            const errorData = JSON.parse(errorBody) as RakutenApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }

          throw new RakutenApiError(
            response.status,
            `Rakuten API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof RakutenApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("Rakuten API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 30;

    const itemsBaseUrl = "https://api.rms.rakuten.co.jp/es/2.0/items";
    const url = `${itemsBaseUrl}/search?hits=${limit}`;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const response = await fetch(url, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": this.getAuthHeader(),
          },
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
            const errorData = JSON.parse(errorBody) as RakutenApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }
          throw new RakutenApiError(response.status, `Rakuten API Error (${response.status}): ${errorMessage}`);
        }

        const data = await response.json() as {
          items?: Array<{
            itemName?: string;
            itemNumber?: string;
            genreName?: string;
            price?: number;
            itemCaption?: string;
            itemUrl?: string;
          }>;
        };

        return (data.items || []).map(item => mapRakutenProductToInternal(item));
      } catch (error) {
        lastError = error as Error;
        if (error instanceof RakutenApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("Rakuten API request failed after retries");
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 30;

    const itemsBaseUrl = "https://api.rms.rakuten.co.jp/es/2.0/items";
    const url = `${itemsBaseUrl}/search?hits=${limit}`;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const response = await fetch(url, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": this.getAuthHeader(),
          },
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
            const errorData = JSON.parse(errorBody) as RakutenApiErrorResponse;
            errorMessage = errorData.message || errorData.error_description || errorData.error || errorBody;
          } catch {
          }
          throw new RakutenApiError(response.status, `Rakuten API Error (${response.status}): ${errorMessage}`);
        }

        const data = await response.json() as {
          items?: Array<{
            itemNumber?: string;
            itemName?: string;
            stock?: number;
          }>;
        };

        return (data.items || []).map(item => ({
          sku: item.itemNumber || "",
          quantity: item.stock || 0,
          reservedQuantity: 0,
          productName: item.itemName || null,
        }));
      } catch (error) {
        lastError = error as Error;
        if (error instanceof RakutenApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("Rakuten API request failed after retries");
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    const updateUrl = "https://api.rms.rakuten.co.jp/es/2.0/items/manage-numbers/" + encodeURIComponent(params.sku);
    try {
      const response = await fetch(updateUrl, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": this.getAuthHeader(),
        },
        body: JSON.stringify({ stock: params.quantity }),
      });
      if (!response.ok) {
        const errorBody = await response.text();
        return { success: false, error: `楽天API在庫更新エラー (${response.status}): ${errorBody}` };
      }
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
      const itemUrl = params.sku || `item-${Date.now()}`;
      const itemsBaseUrl = "https://api.rms.rakuten.co.jp/es/2.0/items";
      const response = await fetch(`${itemsBaseUrl}/manage-numbers/${encodeURIComponent(itemUrl)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": this.getAuthHeader(),
        },
        body: JSON.stringify({
          itemName: params.title,
          itemPrice: params.price,
          genreId: "0",
          itemCaption: params.description || "",
          stock: params.quantity ?? 0,
        }),
      });
      if (!response.ok) {
        const errorBody = await response.text();
        return { success: false, error: `楽天API商品登録エラー (${response.status}): ${errorBody}` };
      }
      return { success: true, externalProductId: itemUrl };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      await this.makeRequest("POST", "/updateItemPrice", {
        itemPrice: { itemUrl: params.sku, price: params.price },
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

  async testConnection(): Promise<boolean> {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      await this.makeRequest<{
        orderSearchResponse: {
          orderNumberList: string[];
          PaginationResponseModel: { totalRecordsAmount: number; totalPages: number };
        };
      }>("POST", "/searchOrder", {
        dateType: 1,
        startDatetime: this.formatDatetime(oneDayAgo),
        endDatetime: this.formatDatetime(now),
        PaginationRequestModel: {
          requestRecordsAmount: 1,
          requestPage: 1,
        },
      });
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
  } = {}): Promise<RakutenOrder[]> {
    const now = new Date();
    const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDate = options.startDate || defaultStart;
    const endDate = options.endDate || now;
    const page = options.page || 1;
    const limit = options.limit || 30;

    const searchResponse = await this.makeRequest<{
      orderSearchResponse: {
        orderNumberList: string[];
        PaginationResponseModel: { totalRecordsAmount: number; totalPages: number };
      };
    }>("POST", "/searchOrder", {
      dateType: 1,
      startDatetime: this.formatDatetime(startDate),
      endDatetime: this.formatDatetime(endDate),
      PaginationRequestModel: {
        requestRecordsAmount: limit,
        requestPage: page,
      },
    });

    const orderNumbers = searchResponse.orderSearchResponse?.orderNumberList;
    if (!orderNumbers || orderNumbers.length === 0) {
      return [];
    }

    const detailResponse = await this.makeRequest<{
      orderModelList: RakutenOrder[];
    }>("POST", "/getOrder", {
      orderNumberList: orderNumbers,
    });

    return detailResponse.orderModelList || [];
  }

  async getOrder(orderNumber: string): Promise<RakutenOrder> {
    const response = await this.makeRequest<{
      orderModelList: RakutenOrder[];
    }>("POST", "/getOrder", {
      orderNumberList: [orderNumber],
    });

    if (!response.orderModelList || response.orderModelList.length === 0) {
      throw new RakutenApiError(404, `Order not found: ${orderNumber}`);
    }

    return response.orderModelList[0];
  }

  async createShipment(params: {
    orderNumber: string;
    basketId: number;
    shippingCompany: string;
    shippingNumber: string;
  }): Promise<void> {
    await this.makeRequest<object>("POST", "/updateOrderShipping", {
      orderNumber: params.orderNumber,
      packageModelList: [
        {
          basketId: params.basketId,
          shippingModelList: [
            {
              shippingCompany: params.shippingCompany,
              shippingNumber: params.shippingNumber,
            },
          ],
        },
      ],
    });
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ messageId?: string }>("POST", "/sendMessage", {
        orderNumber: params.orderId,
        subject: params.subject,
        body: params.body,
      });
      return { success: true, messageId: result.messageId || `msg-${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの送信に失敗しました" };
    }
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    try {
      const requestBody: Record<string, unknown> = {};
      if (params.orderId) {
        requestBody.orderNumber = params.orderId;
      }
      if (params.limit) {
        requestBody.limit = params.limit;
      }
      const result = await this.makeRequest<{
        messages?: Array<{
          messageId?: string;
          orderNumber?: string;
          fromAddress?: string;
          toAddress?: string;
          subject?: string;
          body?: string;
          sendDatetime?: string;
          direction?: string;
        }>;
      }>("POST", "/getMessages", requestBody);
      const messages = (result.messages || []).map(msg => ({
        messageId: msg.messageId || `msg-${Date.now()}`,
        orderId: msg.orderNumber || undefined,
        from: msg.fromAddress || "",
        to: msg.toAddress || "",
        subject: msg.subject || "",
        body: msg.body || "",
        sentAt: msg.sendDatetime ? new Date(msg.sendDatetime) : new Date(),
        direction: (msg.direction === "inbound" ? "inbound" : "outbound") as "inbound" | "outbound",
      }));
      return { success: true, messages };
    } catch (error: any) {
      return { success: false, error: error.message || "メッセージの取得に失敗しました" };
    }
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    try {
      const requestBody: Record<string, unknown> = {};
      if (params.productId) {
        requestBody.itemUrl = params.productId;
      }
      if (params.limit) {
        requestBody.hits = params.limit;
      }
      const reviewsBaseUrl = "https://api.rms.rakuten.co.jp/es/2.0/review";
      const url = `${reviewsBaseUrl}/search`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": this.getAuthHeader(),
        },
        body: JSON.stringify(requestBody),
      });
      if (!response.ok) {
        const errorBody = await response.text();
        return { success: false, error: `楽天レビューAPI エラー (${response.status}): ${errorBody}` };
      }
      const data = await response.json() as {
        reviews?: Array<{
          reviewId?: string;
          itemUrl?: string;
          itemName?: string;
          reviewer?: string;
          rating?: number;
          title?: string;
          comment?: string;
          reviewDatetime?: string;
          replyComment?: string;
          replyDatetime?: string;
        }>;
      };
      const reviews = (data.reviews || []).map(r => ({
        reviewId: r.reviewId || "",
        productId: r.itemUrl || undefined,
        productName: r.itemName || undefined,
        reviewer: r.reviewer || "",
        rating: r.rating || 0,
        title: r.title || undefined,
        body: r.comment || "",
        reviewDate: r.reviewDatetime ? new Date(r.reviewDatetime) : new Date(),
        reply: r.replyComment || undefined,
        replyDate: r.replyDatetime ? new Date(r.replyDatetime) : undefined,
      }));
      return { success: true, reviews };
    } catch (error: any) {
      return { success: false, error: error.message || "レビューの取得に失敗しました" };
    }
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    try {
      const reviewsBaseUrl = "https://api.rms.rakuten.co.jp/es/2.0/review";
      const response = await fetch(`${reviewsBaseUrl}/${encodeURIComponent(params.reviewId)}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": this.getAuthHeader(),
        },
        body: JSON.stringify({ replyComment: params.body }),
      });
      if (!response.ok) {
        const errorBody = await response.text();
        return { success: false, error: `楽天レビュー返信エラー (${response.status}): ${errorBody}` };
      }
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "レビュー返信に失敗しました" };
    }
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    try {
      const returnUrl = `${this.baseUrl}/orderReturn`;
      const response = await fetch(returnUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": this.getAuthHeader(),
        },
        body: JSON.stringify({
          orderNumber: params.orderId,
          returnItems: params.items?.map(item => ({ itemId: item.itemId, quantity: item.quantity, reason: item.reason })),
          reason: params.reason,
        }),
      });
      if (!response.ok) {
        const errorBody = await response.text();
        return { success: false, error: `楽天返品処理エラー (${response.status}): ${errorBody}` };
      }
      const result = await response.json() as { returnId?: string };
      return { success: true, returnId: result.returnId || `ret_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返品処理に失敗しました" };
    }
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    try {
      const refundUrl = `${this.baseUrl}/orderRefund`;
      const response = await fetch(refundUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": this.getAuthHeader(),
        },
        body: JSON.stringify({
          orderNumber: params.orderId,
          refundAmount: params.amount,
          currency: params.currency || "JPY",
          reason: params.reason,
        }),
      });
      if (!response.ok) {
        const errorBody = await response.text();
        return { success: false, error: `楽天返金処理エラー (${response.status}): ${errorBody}` };
      }
      const result = await response.json() as { refundId?: string };
      return { success: true, refundId: result.refundId || `ref_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返金処理に失敗しました" };
    }
  }

  private formatDatetime(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }
}

export class RakutenApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "RakutenApiError";
  }
}

export function createRakutenClient(credentials: RakutenCredentials): RakutenApiClient {
  return new RakutenApiClient(credentials);
}

export function mapRakutenProductToInternal(item: {
  itemName?: string;
  itemNumber?: string;
  genreName?: string;
  price?: number;
  itemCaption?: string;
  itemUrl?: string;
}): PlatformProduct {
  return {
    name: item.itemName || "",
    sku: item.itemNumber || null,
    janCode: null,
    category: item.genreName || null,
    unitPrice: item.price != null ? String(item.price) : null,
    costPrice: null,
    description: item.itemCaption || null,
    imageUrl: null,
  };
}

export function mapRakutenOrderToInternal(
  rakutenOrder: RakutenOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "rakuten";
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
  switch (rakutenOrder.orderProgress) {
    case 100:
      status = "processing";
      break;
    case 300:
      status = "shipped";
      break;
    case 500:
      status = "cancelled";
      break;
    default:
      status = "pending";
      break;
  }

  const sender = rakutenOrder.senderModel;
  const shippingAddress = sender
    ? [sender.prefecture, sender.city, sender.subAddress].filter(Boolean).join(" ")
    : null;

  const items: {
    productName: string;
    sku: string | null;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
  }[] = [];

  for (const pkg of rakutenOrder.packageModelList || []) {
    for (const item of pkg.itemModelList || []) {
      items.push({
        productName: item.itemName,
        sku: item.itemNumber || null,
        quantity: item.units,
        unitPrice: String(item.price),
        totalPrice: String(item.price * item.units),
      });
    }
  }

  return {
    order: {
      storeId,
      externalOrderId: rakutenOrder.orderNumber,
      platform: "rakuten",
      status,
      customerName: rakutenOrder.ordererModel?.fullName || "Unknown",
      customerEmail: rakutenOrder.ordererModel?.emailAddress || null,
      customerPhone: rakutenOrder.ordererModel?.phoneNumber1 || null,
      shippingAddress: shippingAddress || null,
      shippingPostalCode: sender?.zipCode || null,
      shippingCity: sender?.city || null,
      shippingCountry: "JP",
      totalAmount: String(rakutenOrder.totalPrice),
      currency: rakutenOrder.currency || "JPY",
      orderDate: new Date(rakutenOrder.orderDatetime),
    },
    items,
  };
}
