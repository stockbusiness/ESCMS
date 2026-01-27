import crypto from "crypto";

export interface ShopifyOAuthConfig {
  clientId: string;
  clientSecret: string;
  scopes: string[];
  redirectUri: string;
}

export interface ShopifyOAuthTokens {
  accessToken: string;
  scope: string;
}

const SHOPIFY_API_VERSION = "2024-01";

export function generateShopifyAuthUrl(
  shopDomain: string,
  config: ShopifyOAuthConfig,
  state: string
): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    scope: config.scopes.join(","),
    redirect_uri: config.redirectUri,
    state: state,
  });

  return `https://${shopDomain}/admin/oauth/authorize?${params.toString()}`;
}

export async function exchangeShopifyCode(
  shopDomain: string,
  code: string,
  config: ShopifyOAuthConfig
): Promise<ShopifyOAuthTokens> {
  const url = `https://${shopDomain}/admin/oauth/access_token`;
  
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code: code,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Shopify OAuth token exchange failed: ${errorText}`);
  }

  const data = await response.json();
  
  return {
    accessToken: data.access_token,
    scope: data.scope,
  };
}

export function verifyShopifyHmac(
  query: Record<string, string>,
  clientSecret: string
): boolean {
  const hmac = query.hmac;
  if (!hmac) return false;

  const params = { ...query };
  delete params.hmac;

  const sortedParams = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  const calculatedHmac = crypto
    .createHmac("sha256", clientSecret)
    .update(sortedParams)
    .digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(hmac, "hex"),
    Buffer.from(calculatedHmac, "hex")
  );
}

export function generateStateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function validateShopDomain(domain: string): boolean {
  const shopifyDomainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;
  return shopifyDomainRegex.test(domain);
}
