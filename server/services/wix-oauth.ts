import crypto from "crypto";

export interface WixOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface WixOAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

const WIX_AUTH_URL = "https://www.wix.com/installer/install";
const WIX_TOKEN_URL = "https://www.wixapis.com/oauth/access";

export function generateWixAuthUrl(
  config: WixOAuthConfig,
  state: string
): string {
  const params = new URLSearchParams({
    appId: config.clientId,
    redirectUrl: config.redirectUri,
    state: state,
  });

  return `${WIX_AUTH_URL}?${params.toString()}`;
}

export async function exchangeWixCode(
  code: string,
  config: WixOAuthConfig
): Promise<WixOAuthTokens> {
  const response = await fetch(WIX_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      grant_type: "authorization_code",
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code: code,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`WIX OAuth token exchange failed: ${errorText}`);
  }

  const data = await response.json();
  
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
  };
}

export async function refreshWixToken(
  refreshToken: string,
  config: WixOAuthConfig
): Promise<WixOAuthTokens> {
  const response = await fetch(WIX_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      grant_type: "refresh_token",
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`WIX OAuth token refresh failed: ${errorText}`);
  }

  const data = await response.json();
  
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresIn: data.expires_in,
  };
}

export function generateStateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export interface WixInstanceData {
  instanceId: string;
  siteId: string;
}

export function parseWixInstance(instanceToken: string, secret: string): WixInstanceData | null {
  try {
    const [signature, data] = instanceToken.split(".");
    
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(data)
      .digest("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    if (signature !== expectedSignature) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(data, "base64").toString("utf-8"));
    
    return {
      instanceId: decoded.instanceId,
      siteId: decoded.siteId,
    };
  } catch {
    return null;
  }
}
