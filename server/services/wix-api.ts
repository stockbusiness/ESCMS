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
          let errorMessage = errorBody;
          
          try {
            const errorData = JSON.parse(errorBody) as WixApiErrorResponse;
            errorMessage = errorData.message || errorData.details?.applicationError?.description || errorBody;
          } catch {
            // Use raw error body
          }
          
          throw new WixApiError(
            response.status,
            `WIX API Error (${response.status}): ${errorMessage}`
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

  async testConnection(): Promise<boolean> {
    try {
      await this.getOrders({ limit: 1 });
      return true;
    } catch {
      return false;
    }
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
