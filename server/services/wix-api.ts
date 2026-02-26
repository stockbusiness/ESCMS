interface WixCredentials {
  siteId: string;
  accessToken: string;
}

interface WixOrder {
  id: string;
  number: number;
  createdDate: string;
  updatedDate: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  priceSummary: {
    subtotal?: { amount: string };
    shipping?: { amount: string };
    tax?: { amount: string };
    discount?: { amount: string };
    total: { amount: string };
  };
  buyerInfo: {
    id?: string;
    contactId?: string;
    memberId?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    identityType?: string;
  };
  shippingInfo?: {
    shipmentDetails?: {
      address?: {
        addressLine?: string;
        addressLine1?: string;
        addressLine2?: string;
        city?: string;
        subdivision?: string;
        country?: string;
        postalCode?: string;
        zipCode?: string;
        streetAddress?: {
          name?: string;
          number?: string;
        };
      };
      contactDetails?: {
        firstName?: string;
        lastName?: string;
        phone?: string;
        company?: string;
      };
    };
  };
  billingInfo?: {
    address?: {
      addressLine?: string;
      addressLine1?: string;
      addressLine2?: string;
      city?: string;
      subdivision?: string;
      country?: string;
      postalCode?: string;
      zipCode?: string;
    };
    contactDetails?: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      company?: string;
    };
  };
  recipientInfo?: {
    address?: {
      addressLine?: string;
      addressLine1?: string;
      addressLine2?: string;
      city?: string;
      subdivision?: string;
      country?: string;
      postalCode?: string;
      zipCode?: string;
      streetAddress?: {
        name?: string;
        number?: string;
      };
    };
    contactDetails?: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      company?: string;
    };
  };
  lineItems: WixLineItem[];
}

interface WixLineItem {
  id: string;
  productName: { original: string };
  catalogReference?: {
    catalogItemId: string;
  };
  quantity: number;
  price: { amount: string };
  totalPriceAfterTax: { amount: string };
}

interface WixFulfillment {
  id: string;
  orderId: string;
  fulfillmentStatus: string;
  trackingInfo?: {
    shippingProvider: string;
    trackingNumber: string;
    trackingLink?: string;
  };
  createdDate: string;
}

interface WixApiErrorResponse {
  message: string;
  details?: {
    applicationError?: {
      code: string;
      description: string;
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

export class WixApiClient {
  private credentials: WixCredentials;
  private baseUrl = "https://www.wixapis.com";

  constructor(credentials: WixCredentials) {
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
            "Authorization": this.credentials.accessToken,
            "wix-site-id": this.credentials.siteId,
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
          let errorMessage: string;
          
          const contentType = response.headers.get("content-type") || "";
          if (contentType.includes("text/html") || errorBody.trimStart().startsWith("<!DOCTYPE") || errorBody.trimStart().startsWith("<html")) {
            if (response.status === 404) {
              errorMessage = "APIエンドポイントが見つかりません。WIXアプリの権限設定を確認してください。";
            } else if (response.status === 403) {
              errorMessage = "APIアクセスが拒否されました。WIXアプリの権限設定を確認してください。";
            } else {
              errorMessage = `WIX APIからHTMLレスポンスが返されました（HTTP ${response.status}）。APIキーとサイトIDを確認してください。`;
            }
          } else {
            errorMessage = errorBody;
            try {
              const errorData = JSON.parse(errorBody) as WixApiErrorResponse;
              errorMessage = errorData.message || errorData.details?.applicationError?.description || errorBody;
            } catch {
            }
          }
          
          throw new WixApiError(
            response.status,
            errorMessage
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof WixApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("WIX API request failed after retries");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async getOrders(options: {
    limit?: number;
    createdAfter?: Date;
  } = {}): Promise<WixOrder[]> {
    const { limit = 50, createdAfter } = options;

    const query: {
      filter?: object;
      sort?: object[];
      paging?: { limit: number };
    } = {
      paging: { limit },
      sort: [{ fieldName: "createdDate", order: "DESC" }],
    };

    if (createdAfter) {
      query.filter = {
        createdDate: { $gte: createdAfter.toISOString() },
      };
    }

    const response = await this.makeRequest<{ orders: WixOrder[] }>(
      "POST",
      "/ecom/v1/orders/query",
      { query }
    );

    return response.orders || [];
  }

  async getOrder(orderId: string): Promise<WixOrder> {
    const response = await this.makeRequest<{ order: WixOrder }>(
      "GET",
      `/ecom/v1/orders/${orderId}`
    );

    return response.order;
  }

  async createFulfillment(
    orderId: string,
    trackingInfo: {
      carrier: string;
      trackingNumber: string;
      trackingUrl?: string;
    },
    lineItemIds: string[]
  ): Promise<WixFulfillment> {
    const fulfillment = {
      lineItems: lineItemIds.map(id => ({ id, quantity: 1 })),
      trackingInfo: {
        shippingProvider: trackingInfo.carrier,
        trackingNumber: trackingInfo.trackingNumber,
        trackingLink: trackingInfo.trackingUrl,
      },
    };

    const response = await this.makeRequest<{ fulfillment: WixFulfillment }>(
      "POST",
      `/ecom/v1/orders/${orderId}/fulfillments`,
      { fulfillment }
    );

    return response.fulfillment;
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 50;

    const response = await this.makeRequest<{
      products: Array<{
        name?: string;
        sku?: string;
        productType?: string;
        price?: { amount?: string };
        description?: string;
        media?: {
          mainMedia?: {
            image?: { url?: string };
          };
        };
      }>;
    }>("POST", "/stores/v1/products/query", {
      query: {
        paging: { limit },
      },
    });

    return (response.products || []).map(product => mapWixProductToInternal(product));
  }

  async getAdCosts(options?: { limit?: number }): Promise<PlatformAdCost[]> {
    return [];
  }

  async getCustomers(options?: { limit?: number }): Promise<PlatformCustomer[]> {
    const limit = options?.limit || 50;

    const response = await this.makeRequest<{
      contacts: Array<{
        info?: {
          name?: { first?: string; last?: string };
          emails?: Array<{ email?: string }>;
          phones?: Array<{ phone?: string }>;
          addresses?: Array<{
            address?: string;
            postalCode?: string;
            city?: string;
            country?: string;
          }>;
        };
      }>;
    }>("POST", "/contacts/v4/contacts/query", {
      query: {
        paging: { limit },
      },
    });

    return (response.contacts || []).map(c => ({
      name: [c.info?.name?.first, c.info?.name?.last].filter(Boolean).join(" ") || "",
      email: c.info?.emails?.[0]?.email || null,
      phone: c.info?.phones?.[0]?.phone || null,
      address: c.info?.addresses?.[0]?.address || null,
      postalCode: c.info?.addresses?.[0]?.postalCode || null,
      city: c.info?.addresses?.[0]?.city || null,
      country: c.info?.addresses?.[0]?.country || null,
    }));
  }

  async getShipments(options?: { limit?: number }): Promise<PlatformShipment[]> {
    const limit = options?.limit || 50;

    const response = await this.makeRequest<{
      fulfillments?: Array<{
        id?: string;
        orderId?: string;
        trackingInfo?: {
          shippingProvider?: string;
          trackingNumber?: string;
        };
        dateCreated?: string;
      }>;
    }>("POST", "/stores/v3/fulfillments/query", {
      query: {
        paging: { limit },
      },
    });

    return (response.fulfillments || []).map(f => ({
      externalOrderId: f.orderId || "",
      carrier: f.trackingInfo?.shippingProvider || "",
      trackingNumber: f.trackingInfo?.trackingNumber || "",
      shippedAt: f.dateCreated || null,
      externalFulfillmentId: f.id || null,
    }));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;

    const response = await this.makeRequest<{
      inventoryItems: Array<{
        variant?: { sku?: string };
        quantity?: number;
        productName?: string;
      }>;
    }>("POST", "/stores/v1/inventoryItems/query", {
      query: {
        paging: { limit },
      },
    });

    return (response.inventoryItems || []).map(item => ({
      sku: item.variant?.sku || "",
      quantity: item.quantity || 0,
      reservedQuantity: 0,
      productName: item.productName || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      const queryResp = await this.makeRequest<{
        inventoryItems: Array<{ id?: string; variant?: { sku?: string }; quantity?: number }>;
      }>("POST", "/stores/v1/inventoryItems/query", {
        query: { filter: JSON.stringify({ "variant.sku": params.sku }), paging: { limit: 1 } },
      });
      const item = queryResp.inventoryItems?.[0];
      if (!item?.id) {
        return { success: false, error: `在庫アイテムが見つかりません: ${params.sku}` };
      }
      const currentQty = item.quantity || 0;
      const diff = params.quantity - currentQty;
      if (diff === 0) return { success: true };
      await this.makeRequest<object>("POST", "/stores/v1/inventoryItems/increment", {
        inventoryItemId: item.id,
        incrementData: [{ variantId: item.id, quantity: diff }],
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
      const product: Record<string, unknown> = {
        name: params.title,
        description: params.description || "",
        priceData: {
          price: params.price,
          currency: params.currency || "JPY",
        },
        sku: params.sku || "",
      };
      if (params.weight != null) {
        product.weight = params.weight;
      }
      const response = await this.makeRequest<{ product: { id?: string } }>(
        "POST",
        "/stores/v1/products",
        { product }
      );
      return { success: true, externalProductId: response.product?.id || undefined };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      const queryResp = await this.makeRequest<{
        products: Array<{ id?: string; sku?: string }>;
      }>("POST", "/stores/v1/products/query", {
        query: { filter: JSON.stringify({ sku: params.sku }), paging: { limit: 1 } },
      });
      const product = queryResp.products?.[0];
      if (!product?.id) {
        return { success: false, error: `商品が見つかりません: ${params.sku}` };
      }
      await this.makeRequest<object>("PATCH", `/stores/v1/products/${product.id}`, {
        product: { priceData: { price: params.price } },
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.getOrders({ limit: 1 });
      return true;
    } catch {
      return false;
    }
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return { success: false, error: "WIXの管理画面からメッセージを送信してください" };
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: false, error: "WIXのメッセージングAPIには対応していません" };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "WIXのレビュー管理APIには対応していません" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "WIXの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    return { success: false, error: "WIXの返品管理APIには対応していません。管理画面から処理してください" };
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    return { success: false, error: "WIXの返金管理APIには対応していません。管理画面から処理してください" };
  }
}

export class WixApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "WixApiError";
  }
}

export function createWixClient(credentials: WixCredentials): WixApiClient {
  return new WixApiClient(credentials);
}

export function mapWixProductToInternal(product: {
  name?: string;
  sku?: string;
  productType?: string;
  price?: { amount?: string };
  description?: string;
  media?: {
    mainMedia?: {
      image?: { url?: string };
    };
  };
}): PlatformProduct {
  return {
    name: product.name || "",
    sku: product.sku || null,
    janCode: null,
    category: product.productType || null,
    unitPrice: product.price?.amount || null,
    costPrice: null,
    description: product.description || null,
    imageUrl: product.media?.mainMedia?.image?.url || null,
  };
}

export function mapWixOrderToInternal(
  wixOrder: WixOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "wix";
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
  const recipientContact = wixOrder.recipientInfo?.contactDetails;
  const shippingContact = wixOrder.shippingInfo?.shipmentDetails?.contactDetails;
  const billingContact = wixOrder.billingInfo?.contactDetails;

  const firstName = wixOrder.buyerInfo?.firstName || recipientContact?.firstName || shippingContact?.firstName || billingContact?.firstName;
  const lastName = wixOrder.buyerInfo?.lastName || recipientContact?.lastName || shippingContact?.lastName || billingContact?.lastName;
  const buyerName = [firstName, lastName].filter(Boolean).join(" ") || "Unknown";

  const buyerPhone = wixOrder.buyerInfo?.phone || recipientContact?.phone || shippingContact?.phone || billingContact?.phone || null;

  const recipientAddr = wixOrder.recipientInfo?.address;
  const shippingAddr = recipientAddr || wixOrder.shippingInfo?.shipmentDetails?.address;

  const addressLine = shippingAddr?.addressLine || shippingAddr?.addressLine1 || 
    (shippingAddr?.streetAddress ? [shippingAddr.streetAddress.number, shippingAddr.streetAddress.name].filter(Boolean).join(" ") : null);

  let status: "pending" | "processing" | "shipped" | "cancelled" = "pending";
  if (wixOrder.fulfillmentStatus === "FULFILLED") {
    status = "shipped";
  } else if (wixOrder.fulfillmentStatus === "PARTIALLY_FULFILLED") {
    status = "processing";
  } else if (wixOrder.paymentStatus === "PAID") {
    status = "processing";
  }

  return {
    order: {
      storeId,
      externalOrderId: wixOrder.id,
      platform: "wix",
      status,
      customerName: buyerName,
      customerEmail: wixOrder.buyerInfo?.email || null,
      customerPhone: buyerPhone,
      shippingAddress: shippingAddr
        ? [addressLine, shippingAddr.addressLine2].filter(Boolean).join(", ")
        : null,
      shippingPostalCode: shippingAddr?.postalCode || shippingAddr?.zipCode || null,
      shippingCity: shippingAddr?.city || null,
      shippingCountry: shippingAddr?.country || null,
      totalAmount: wixOrder.priceSummary.total.amount,
      currency: wixOrder.currency,
      orderDate: new Date(wixOrder.createdDate),
    },
    items: wixOrder.lineItems.map(item => ({
      productName: item.productName.original,
      sku: item.catalogReference?.catalogItemId || null,
      quantity: item.quantity,
      unitPrice: item.price.amount,
      totalPrice: item.totalPriceAfterTax.amount,
    })),
  };
}
