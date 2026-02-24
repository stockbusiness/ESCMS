interface ColorMeCredentials {
  accessToken: string;
  clientId: string;
  clientSecret: string;
}

interface ColorMeCustomer {
  name?: string;
  mail?: string;
  tel?: string;
}

interface ColorMeDelivery {
  name?: string;
  zip?: string;
  pref_name?: string;
  address1?: string;
  address2?: string;
  tel?: string;
}

interface ColorMeLineItem {
  product_name: string;
  product_id: number;
  product_num: number;
  price: number;
  subtotal_price: number;
}

interface ColorMeOrder {
  id: number;
  make_date: string;
  update_date: string;
  accepted: boolean;
  delivered: boolean;
  cancelled: boolean;
  paid: boolean;
  total_price: number;
  customer: ColorMeCustomer;
  delivery: ColorMeDelivery;
  details: ColorMeLineItem[];
}

interface ColorMeApiErrorResponse {
  errors?: string[];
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

export class ColorMeApiClient {
  private credentials: ColorMeCredentials;
  private baseUrl = "https://api.shop-pro.jp/v1";

  constructor(credentials: ColorMeCredentials) {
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

        const options: RequestInit = {
          method,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${this.credentials.accessToken}`,
          },
        };

        if (body) {
          options.body = JSON.stringify(body);
        }

        const response = await fetch(url, options);

        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get("Retry-After") || "2", 10);
          await this.sleep(retryAfter * 1000);
          continue;
        }

        if (!response.ok) {
          const errorBody = await response.text();
          let errorMessage = errorBody;

          try {
            const errorData = JSON.parse(errorBody) as ColorMeApiErrorResponse;
            errorMessage = errorData.errors?.join(", ") || errorData.message || errorBody;
          } catch {
          }

          throw new ColorMeApiError(
            response.status,
            `ColorMe API Error (${response.status}): ${errorMessage}`
          );
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        if (error instanceof ColorMeApiError) {
          throw error;
        }
        if (attempt < MAX_RETRIES - 1) {
          await this.sleep(INITIAL_BACKOFF_MS * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || new Error("ColorMe API request failed after retries");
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
  } = {}): Promise<ColorMeOrder[]> {
    const { limit = 50, offset = 0, createdAfter } = options;

    const params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("offset", String(offset));

    if (createdAfter) {
      params.set("after", createdAfter.toISOString());
    }

    const response = await this.makeRequest<{
      sales: ColorMeOrder[];
      meta: { total: number; limit: number; offset: number };
    }>("GET", `/sales.json?${params.toString()}`);

    return response.sales || [];
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 50;

    const params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("offset", "0");

    const response = await this.makeRequest<{
      products: Array<{
        name?: string;
        model_number?: string;
        category?: { name?: string };
        sell_price?: number;
        expl?: string;
      }>;
      meta?: { total: number };
    }>("GET", `/products.json?${params.toString()}`);

    return (response.products || []).map(product => mapColorMeProductToInternal(product));
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;

    const params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("offset", "0");

    const response = await this.makeRequest<{
      products: Array<{
        name?: string;
        model_number?: string;
        stocks?: number;
      }>;
      meta?: { total: number };
    }>("GET", `/products.json?${params.toString()}`);

    return (response.products || []).map(product => ({
      sku: product.model_number || "",
      quantity: product.stocks || 0,
      reservedQuantity: 0,
      productName: product.name || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    try {
      const productsResp = await this.makeRequest<{
        products: Array<{ id: number; model_number?: string }>;
      }>("GET", `/products.json?model_number=${encodeURIComponent(params.sku)}&limit=1`);
      const product = productsResp.products?.[0];
      if (!product) {
        return { success: false, error: `商品が見つかりません: ${params.sku}` };
      }
      await this.makeRequest<object>("PUT", `/products/${product.id}.json`, {
        product: { stocks: params.quantity },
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
      const response = await this.makeRequest<{ product: { id?: number } }>("POST", "/products.json", {
        product: {
          name: params.title,
          model_number: params.sku || "",
          sell_price: params.price,
          stocks: params.quantity ?? 0,
          expl: params.description || "",
        },
      });
      return { success: true, externalProductId: response.product?.id ? String(response.product.id) : undefined };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      const productsResp = await this.makeRequest<{
        products: Array<{ id: number; model_number?: string }>;
      }>("GET", `/products.json?model_number=${encodeURIComponent(params.sku)}&limit=1`);
      const product = productsResp.products?.[0];
      if (!product) {
        return { success: false, error: `商品が見つかりません: ${params.sku}` };
      }
      await this.makeRequest<object>("PUT", `/products/${product.id}.json`, {
        product: { sell_price: params.price },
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

    const params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("offset", "0");

    const response = await this.makeRequest<{
      customers: Array<{
        name?: string;
        mail?: string;
        tel?: string;
        address?: string;
      }>;
    }>("GET", `/customers.json?${params.toString()}`);

    return (response.customers || []).map(c => ({
      name: c.name || "",
      email: c.mail || null,
      phone: c.tel || null,
      address: c.address || null,
      postalCode: null,
      city: null,
      country: null,
    }));
  }

  async getShipments(options?: { limit?: number }): Promise<PlatformShipment[]> {
    return [];
  }

  async createShipment(params: {
    saleId: number;
    trackingNumber: string;
  }): Promise<void> {
    await this.makeRequest<object>("PUT", `/sales/${params.saleId}.json`, {
      sale: {
        delivered: true,
        delivery_slip_number: params.trackingNumber,
      },
    });
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return { success: false, error: "カラーミーショップの管理画面からメッセージを送信してください" };
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: false, error: "カラーミーショップのメッセージングAPIには対応していません" };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "カラーミーショップのレビュー管理APIには対応していません" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "カラーミーショップの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    return { success: false, error: "カラーミーショップの返品管理APIには対応していません。管理画面から処理してください" };
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    return { success: false, error: "カラーミーショップの返金管理APIには対応していません。管理画面から処理してください" };
  }
}

export class ColorMeApiError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "ColorMeApiError";
  }
}

export function createColorMeClient(credentials: ColorMeCredentials): ColorMeApiClient {
  return new ColorMeApiClient(credentials);
}

export function mapColorMeProductToInternal(product: {
  name?: string;
  model_number?: string;
  category?: { name?: string };
  sell_price?: number;
  expl?: string;
}): PlatformProduct {
  return {
    name: product.name || "",
    sku: product.model_number || null,
    janCode: null,
    category: product.category?.name || null,
    unitPrice: product.sell_price != null ? String(product.sell_price) : null,
    costPrice: null,
    description: product.expl || null,
    imageUrl: null,
  };
}

export function mapColorMeOrderToInternal(
  colorMeOrder: ColorMeOrder,
  storeId: string
): {
  order: {
    storeId: string;
    externalOrderId: string;
    platform: "color_me";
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
  if (colorMeOrder.cancelled) {
    status = "cancelled";
  } else if (colorMeOrder.delivered) {
    status = "shipped";
  } else if (colorMeOrder.accepted && colorMeOrder.paid) {
    status = "processing";
  }

  const delivery = colorMeOrder.delivery;
  const shippingAddress = delivery
    ? [delivery.pref_name, delivery.address1, delivery.address2].filter(Boolean).join(" ")
    : null;

  return {
    order: {
      storeId,
      externalOrderId: String(colorMeOrder.id),
      platform: "color_me",
      status,
      customerName: colorMeOrder.customer?.name || "Unknown",
      customerEmail: colorMeOrder.customer?.mail || null,
      customerPhone: colorMeOrder.customer?.tel || null,
      shippingAddress: shippingAddress || null,
      shippingPostalCode: delivery?.zip || null,
      shippingCity: delivery?.pref_name || null,
      shippingCountry: "JP",
      totalAmount: String(colorMeOrder.total_price),
      currency: "JPY",
      orderDate: new Date(colorMeOrder.make_date),
    },
    items: (colorMeOrder.details || []).map(item => ({
      productName: item.product_name,
      sku: item.product_id ? String(item.product_id) : null,
      quantity: item.product_num,
      unitPrice: String(item.price),
      totalPrice: String(item.subtotal_price),
    })),
  };
}
