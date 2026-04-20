import crypto from "crypto";

interface AmazonCredentials {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  awsAccessKeyId: string;
  awsSecretAccessKey: string;
  roleArn?: string;
  region: "us-east-1" | "eu-west-1" | "us-west-2";
  marketplaceId: string;
  sellerId: string;
}

interface AmazonTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

interface AmazonOrder {
  AmazonOrderId: string;
  PurchaseDate: string;
  LastUpdateDate: string;
  OrderStatus: string;
  FulfillmentChannel: string;
  SalesChannel: string;
  OrderTotal?: {
    CurrencyCode: string;
    Amount: string;
  };
  NumberOfItemsShipped: number;
  NumberOfItemsUnshipped: number;
  ShippingAddress?: {
    Name: string;
    AddressLine1: string;
    AddressLine2?: string;
    City: string;
    StateOrRegion: string;
    PostalCode: string;
    CountryCode: string;
    Phone?: string;
  };
  BuyerInfo?: {
    BuyerEmail?: string;
    BuyerName?: string;
  };
}

interface AmazonOrderItem {
  ASIN: string;
  SellerSKU: string;
  OrderItemId: string;
  Title: string;
  QuantityOrdered: number;
  QuantityShipped: number;
  ItemPrice?: {
    CurrencyCode: string;
    Amount: string;
  };
}

interface AmazonApiError {
  code: string;
  message: string;
  details?: string;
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

const AMAZON_ENDPOINTS = {
  "us-east-1": "https://sellingpartnerapi-na.amazon.com",
  "eu-west-1": "https://sellingpartnerapi-eu.amazon.com",
  "us-west-2": "https://sellingpartnerapi-fe.amazon.com",
};

const LWA_ENDPOINT = "https://api.amazon.com/auth/o2/token";
const SERVICE = "execute-api";
const MAX_RETRIES = 5;
const INITIAL_BACKOFF_MS = 1000;
const RATE_LIMIT_BACKOFF_MS = 60000;

export class AmazonSpApiClient {
  private credentials: AmazonCredentials;
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor(credentials: AmazonCredentials) {
    this.credentials = credentials;
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken;
    }

    const response = await fetch(LWA_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: this.credentials.refreshToken,
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new AmazonSpApiError("AUTH_FAILED", `Amazon LWA authentication failed: ${error}`);
    }

    const data = (await response.json()) as AmazonTokenResponse;
    this.accessToken = data.access_token;
    this.tokenExpiry = new Date(Date.now() + (data.expires_in - 60) * 1000);
    
    return this.accessToken;
  }

  private getEndpoint(): string {
    return AMAZON_ENDPOINTS[this.credentials.region];
  }

  private sha256(data: string): string {
    return crypto.createHash("sha256").update(data, "utf8").digest("hex");
  }

  private hmacSha256(key: Buffer | string, data: string): Buffer {
    return crypto.createHmac("sha256", key).update(data, "utf8").digest();
  }

  private getSignatureKey(dateStamp: string): Buffer {
    const kDate = this.hmacSha256(`AWS4${this.credentials.awsSecretAccessKey}`, dateStamp);
    const kRegion = this.hmacSha256(kDate, this.credentials.region);
    const kService = this.hmacSha256(kRegion, SERVICE);
    const kSigning = this.hmacSha256(kService, "aws4_request");
    return kSigning;
  }

  private createCanonicalRequest(
    method: string,
    path: string,
    queryString: string,
    headers: Record<string, string>,
    signedHeaders: string,
    payloadHash: string
  ): string {
    const canonicalHeaders = Object.keys(headers)
      .sort()
      .map((key) => `${key.toLowerCase()}:${headers[key].trim()}`)
      .join("\n");

    return [
      method,
      path,
      queryString,
      canonicalHeaders + "\n",
      signedHeaders,
      payloadHash,
    ].join("\n");
  }

  private createStringToSign(
    timestamp: string,
    dateStamp: string,
    canonicalRequest: string
  ): string {
    const credentialScope = `${dateStamp}/${this.credentials.region}/${SERVICE}/aws4_request`;
    return [
      "AWS4-HMAC-SHA256",
      timestamp,
      credentialScope,
      this.sha256(canonicalRequest),
    ].join("\n");
  }

  private async signRequest(
    method: string,
    path: string,
    queryParams: Record<string, string> = {},
    body?: string
  ): Promise<Record<string, string>> {
    const accessToken = await this.getAccessToken();
    const endpoint = this.getEndpoint();
    const url = new URL(path, endpoint);

    const now = new Date();
    const timestamp = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = timestamp.slice(0, 8);

    const queryString = Object.keys(queryParams)
      .sort()
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(queryParams[key])}`)
      .join("&");

    const payloadHash = this.sha256(body || "");

    const headers: Record<string, string> = {
      host: url.hostname,
      "x-amz-access-token": accessToken,
      "x-amz-date": timestamp,
    };

    if (body) {
      headers["content-type"] = "application/json";
    }

    const signedHeaderKeys = Object.keys(headers).sort().join(";");

    const canonicalRequest = this.createCanonicalRequest(
      method,
      path,
      queryString,
      headers,
      signedHeaderKeys,
      payloadHash
    );

    const stringToSign = this.createStringToSign(timestamp, dateStamp, canonicalRequest);
    const signingKey = this.getSignatureKey(dateStamp);
    const signature = this.hmacSha256(signingKey, stringToSign).toString("hex");

    const credentialScope = `${dateStamp}/${this.credentials.region}/${SERVICE}/aws4_request`;
    const authorizationHeader = `AWS4-HMAC-SHA256 Credential=${this.credentials.awsAccessKeyId}/${credentialScope}, SignedHeaders=${signedHeaderKeys}, Signature=${signature}`;

    return {
      ...headers,
      Authorization: authorizationHeader,
    };
  }

  private async makeRequest<T>(
    method: string,
    path: string,
    queryParams: Record<string, string> = {},
    body?: object
  ): Promise<T> {
    const bodyString = body ? JSON.stringify(body) : undefined;
    
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const headers = await this.signRequest(method, path, queryParams, bodyString);

        const endpoint = this.getEndpoint();
        const queryString = Object.keys(queryParams)
          .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(queryParams[key])}`)
          .join("&");
        const fullUrl = queryString ? `${endpoint}${path}?${queryString}` : `${endpoint}${path}`;

        const response = await fetch(fullUrl, {
          method,
          headers,
          body: bodyString,
        });

        if (response.status === 429) {
          const retryAfterHeader = response.headers.get("Retry-After");
          const backoffMs = retryAfterHeader
            ? parseFloat(retryAfterHeader) * 1000
            : RATE_LIMIT_BACKOFF_MS;
          console.warn(`[amazon-sp-api] Rate limited (429), waiting ${Math.round(backoffMs / 1000)}s before retry ${attempt + 1}/${MAX_RETRIES}`);
          lastError = new AmazonSpApiError("REQUEST_THROTTLED", "Request throttled by Amazon SP-API", 429);
          await this.sleep(backoffMs);
          continue;
        }

        if (!response.ok) {
          const errorBody = await response.text();
          let errorData: { errors?: AmazonApiError[] } = {};
          try {
            errorData = JSON.parse(errorBody);
          } catch {
            // Not JSON, use raw text
          }

          const errorCode = errorData.errors?.[0]?.code || `HTTP_${response.status}`;
          const errorMessage = errorData.errors?.[0]?.message || errorBody;
          
          throw new AmazonSpApiError(errorCode, errorMessage, response.status);
        }

        return response.json() as Promise<T>;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        if (error instanceof AmazonSpApiError && !error.isRetryable()) {
          throw error;
        }
        
        if (attempt < MAX_RETRIES - 1) {
          const backoffMs = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
          await this.sleep(backoffMs);
        }
      }
    }

    throw lastError || new AmazonSpApiError("MAX_RETRIES_EXCEEDED", "Maximum retry attempts exceeded");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getOrders(options: {
    createdAfter?: Date;
    createdBefore?: Date;
    orderStatuses?: string[];
    maxResultsPerPage?: number;
    nextToken?: string;
  } = {}): Promise<{ orders: AmazonOrder[]; nextToken?: string }> {
    const queryParams: Record<string, string> = {
      MarketplaceIds: this.credentials.marketplaceId,
      dataElements: "buyerInfo,shippingAddress",
    };

    if (options.createdAfter) {
      queryParams.CreatedAfter = options.createdAfter.toISOString();
    }
    if (options.createdBefore) {
      queryParams.CreatedBefore = options.createdBefore.toISOString();
    }
    if (options.orderStatuses && options.orderStatuses.length > 0) {
      queryParams.OrderStatuses = options.orderStatuses.join(",");
    }
    if (options.maxResultsPerPage) {
      queryParams.MaxResultsPerPage = options.maxResultsPerPage.toString();
    }
    if (options.nextToken) {
      queryParams.NextToken = options.nextToken;
    }

    const response = await this.makeRequest<{
      payload: {
        Orders: AmazonOrder[];
        NextToken?: string;
      };
    }>("GET", "/orders/v0/orders", queryParams);

    return {
      orders: response.payload.Orders,
      nextToken: response.payload.NextToken,
    };
  }

  async getOrder(orderId: string): Promise<AmazonOrder> {
    const response = await this.makeRequest<{
      payload: AmazonOrder;
    }>("GET", `/orders/v0/orders/${orderId}`);

    return response.payload;
  }

  async getOrderItems(orderId: string): Promise<AmazonOrderItem[]> {
    const response = await this.makeRequest<{
      payload: {
        OrderItems: AmazonOrderItem[];
      };
    }>("GET", `/orders/v0/orders/${orderId}/orderItems`);

    return response.payload.OrderItems;
  }

  async getProducts(options: { limit?: number } = {}): Promise<PlatformProduct[]> {
    const limit = options.limit || 20;
    const queryParams: Record<string, string> = {
      marketplaceIds: this.credentials.marketplaceId,
      sellerId: this.credentials.sellerId,
      pageSize: String(limit),
      includedData: "summaries,identifiers,images",
    };

    const response = await this.makeRequest<{
      items: Array<{
        asin: string;
        summaries?: Array<{
          itemName?: string;
          marketplaceId?: string;
          browseClassification?: { displayName?: string };
        }>;
        identifiers?: Array<{
          identifiers?: Array<{
            identifier: string;
            identifierType: string;
          }>;
        }>;
        images?: Array<{
          images?: Array<{
            link?: string;
            variant?: string;
          }>;
        }>;
      }>;
    }>("GET", "/catalog/2022-04-01/items", queryParams);

    return (response.items || []).map(item => mapAmazonProductToInternal(item));
  }

  async getAdCosts(options?: { limit?: number }): Promise<PlatformAdCost[]> {
    return [];
  }

  async getCustomers(options?: { limit?: number }): Promise<PlatformCustomer[]> {
    return [];
  }

  async getShipments(options?: { limit?: number }): Promise<PlatformShipment[]> {
    return [];
  }

  async getInventory(options: { limit?: number } = {}): Promise<PlatformInventoryItem[]> {
    const limit = options.limit || 50;
    const queryParams: Record<string, string> = {
      details: "true",
      granularityType: "Marketplace",
      granularityId: this.credentials.marketplaceId,
      marketplaceIds: this.credentials.marketplaceId,
    };

    const response = await this.makeRequest<{
      payload: {
        inventorySummaries: Array<{
          sellerSku?: string;
          totalQuantity?: number;
          reservedQuantity?: { totalReservedQuantity?: number };
          productName?: string;
        }>;
      };
    }>("GET", "/fba/inventory/v1/summaries", queryParams);

    const summaries = response.payload?.inventorySummaries || [];
    return summaries.slice(0, limit).map(item => ({
      sku: item.sellerSku || "",
      quantity: item.totalQuantity || 0,
      reservedQuantity: item.reservedQuantity?.totalReservedQuantity || 0,
      productName: item.productName || null,
    }));
  }

  async updateInventory(params: { sku: string; quantity: number }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "Amazon FBA在庫はAmazonが管理するため、外部からの在庫更新はサポートされていません。MFN（自社出荷）商品の場合はセラーセントラルで管理してください。" };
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
    return { success: false, error: "Amazon商品出品はセラーセントラルから行ってください" };
  }

  async updatePrice(params: { sku: string; price: number; currency?: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "Amazon Seller Centralの管理画面から価格を更新してください" };
  }

  async confirmShipment(params: {
    orderId: string;
    packageDetails: {
      trackingNumber: string;
      carrierCode: string;
      carrierName?: string;
      shippingMethod?: string;
      shipDate: Date;
      orderItems: { orderItemId: string; quantity: number }[];
    };
  }): Promise<void> {
    const body = {
      marketplaceId: this.credentials.marketplaceId,
      codCollectionMethod: "DirectPayment",
      packageDetail: {
        packageReferenceId: `PKG-${Date.now()}`,
        carrierCode: params.packageDetails.carrierCode,
        carrierName: params.packageDetails.carrierName,
        shippingMethod: params.packageDetails.shippingMethod || "Standard",
        trackingNumber: params.packageDetails.trackingNumber,
        shipDate: params.packageDetails.shipDate.toISOString(),
        orderItems: params.packageDetails.orderItems.map((item) => ({
          orderItemId: item.orderItemId,
          quantity: item.quantity,
        })),
      },
    };

    await this.makeRequest(
      "POST",
      `/orders/v0/orders/${params.orderId}/shipmentConfirmation`,
      {},
      body
    );
  }

  static getCarrierCode(carrierName: string): string {
    const carrierMap: Record<string, string> = {
      yamato: "YAMATO",
      sagawa: "SAGAWA",
      japan_post: "JP_POST",
      fedex: "FEDEX",
      ups: "UPS",
      dhl: "DHL",
    };
    return carrierMap[carrierName] || carrierName.toUpperCase();
  }

  static getMarketplaceId(platform: string): string {
    const marketplaceMap: Record<string, string> = {
      amazon_jp: "A1VC38T7YXB528",
      amazon_us: "ATVPDKIKX0DER",
    };
    return marketplaceMap[platform] || "";
  }

  async sendMessage(params: { orderId: string; buyerEmail?: string; subject: string; body: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return { success: false, error: "Amazon Seller Centralのメッセージング機能から送信してください" };
  }

  async getMessages(params: { orderId?: string; limit?: number }): Promise<{ success: boolean; messages?: Array<{ messageId: string; orderId?: string; from: string; to: string; subject: string; body: string; sentAt: Date; direction: "inbound" | "outbound" }>; error?: string }> {
    return { success: false, error: "Amazon Seller CentralのメッセージングAPIには対応していません" };
  }

  async getReviews(params: { productId?: string; limit?: number }): Promise<{ success: boolean; reviews?: Array<{ reviewId: string; productId?: string; productName?: string; reviewer: string; rating: number; title?: string; body: string; reviewDate: Date; reply?: string; replyDate?: Date }>; error?: string }> {
    return { success: false, error: "Amazon Seller Centralのレビュー管理画面から確認してください" };
  }

  async replyToReview(params: { reviewId: string; body: string }): Promise<{ success: boolean; error?: string }> {
    return { success: false, error: "Amazon Seller Centralの管理画面からレビューに返信してください" };
  }

  async processReturn(params: { orderId: string; items?: Array<{ itemId: string; quantity: number; reason?: string }>; reason?: string }): Promise<{ success: boolean; returnId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ returnId?: string; id?: string }>("POST", `/fba/inbound/v0/returns`, {}, {
        orderId: params.orderId,
        items: params.items?.map(item => ({ sellerFulfillmentOrderItemId: item.itemId, quantity: item.quantity, reasonCode: item.reason })),
        reason: params.reason,
      });
      return { success: true, returnId: result.returnId || result.id || `ret_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返品処理に失敗しました" };
    }
  }

  async processRefund(params: { orderId: string; amount?: number; currency?: string; reason?: string }): Promise<{ success: boolean; refundId?: string; error?: string }> {
    try {
      const result = await this.makeRequest<{ refundId?: string; id?: string }>("POST", `/orders/v0/orders/${params.orderId}/refund`, {}, {
        amount: params.amount ? { CurrencyCode: params.currency || "JPY", Amount: String(params.amount) } : undefined,
        reason: params.reason,
      });
      return { success: true, refundId: result.refundId || result.id || `ref_${Date.now()}` };
    } catch (error: any) {
      return { success: false, error: error.message || "返金処理に失敗しました" };
    }
  }

  static getRegion(platform: string): "us-east-1" | "eu-west-1" | "us-west-2" {
    const regionMap: Record<string, "us-east-1" | "eu-west-1" | "us-west-2"> = {
      amazon_jp: "us-west-2",
      amazon_us: "us-east-1",
    };
    return regionMap[platform] || "us-east-1";
  }
}

export class AmazonSpApiError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;

  constructor(code: string, message: string, statusCode?: number) {
    super(message);
    this.name = "AmazonSpApiError";
    this.code = code;
    this.statusCode = statusCode;
  }

  isRetryable(): boolean {
    const retryableCodes = ["THROTTLED", "INTERNAL_ERROR", "SERVICE_UNAVAILABLE"];
    const retryableStatuses = [429, 500, 502, 503, 504];
    
    return (
      retryableCodes.includes(this.code) ||
      (this.statusCode !== undefined && retryableStatuses.includes(this.statusCode))
    );
  }
}

export function mapAmazonProductToInternal(item: {
  asin: string;
  summaries?: Array<{
    itemName?: string;
    browseClassification?: { displayName?: string };
  }>;
  identifiers?: Array<{
    identifiers?: Array<{
      identifier: string;
      identifierType: string;
    }>;
  }>;
  images?: Array<{
    images?: Array<{
      link?: string;
      variant?: string;
    }>;
  }>;
}): PlatformProduct {
  const summary = item.summaries?.[0];
  const identifiers = item.identifiers?.[0]?.identifiers || [];
  const asinId = identifiers.find(id => id.identifierType === "ASIN");
  const mainImage = item.images?.[0]?.images?.find(img => img.variant === "MAIN");

  return {
    name: summary?.itemName || "",
    sku: item.asin || null,
    janCode: asinId?.identifier || item.asin || null,
    category: summary?.browseClassification?.displayName || null,
    unitPrice: null,
    costPrice: null,
    description: null,
    imageUrl: mainImage?.link || item.images?.[0]?.images?.[0]?.link || null,
  };
}

export function createAmazonClient(
  platform: "amazon_jp" | "amazon_us",
  credentials: {
    clientId: string;
    clientSecret: string;
    refreshToken: string;
    awsAccessKeyId: string;
    awsSecretAccessKey: string;
    sellerId: string;
  }
): AmazonSpApiClient {
  return new AmazonSpApiClient({
    ...credentials,
    region: AmazonSpApiClient.getRegion(platform),
    marketplaceId: AmazonSpApiClient.getMarketplaceId(platform),
  });
}
