import { google, type drive_v3 } from "googleapis";
import { storage } from "../storage";
import { decryptToken } from "../encryption";

const SCOPES = ["https://www.googleapis.com/auth/drive.file"];

let cachedCredentials: { clientId: string; clientSecret: string; redirectUri: string } | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 60 * 1000;

async function loadGoogleCredentials(): Promise<{ clientId: string; clientSecret: string; redirectUri: string } | null> {
  if (cachedCredentials && Date.now() - cacheTimestamp < CACHE_TTL) {
    return cachedCredentials;
  }

  const envClientId = process.env.GOOGLE_CLIENT_ID;
  const envClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const envRedirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (envClientId && envClientSecret) {
    cachedCredentials = { clientId: envClientId, clientSecret: envClientSecret, redirectUri: envRedirectUri || "" };
    cacheTimestamp = Date.now();
    return cachedCredentials;
  }

  const [dbClientId, dbClientSecret, dbRedirectUri] = await Promise.all([
    storage.getSystemSetting("GOOGLE_CLIENT_ID"),
    storage.getSystemSetting("GOOGLE_CLIENT_SECRET"),
    storage.getSystemSetting("GOOGLE_REDIRECT_URI"),
  ]);

  if (dbClientId?.value && dbClientSecret?.value) {
    const secret = dbClientSecret.isEncrypted ? decryptToken(dbClientSecret.value) : dbClientSecret.value;
    if (secret) {
      cachedCredentials = {
        clientId: dbClientId.value,
        clientSecret: secret,
        redirectUri: dbRedirectUri?.value || "",
      };
      cacheTimestamp = Date.now();
      return cachedCredentials;
    }
  }

  return null;
}

export function clearGoogleCredentialsCache() {
  cachedCredentials = null;
  cacheTimestamp = 0;
}

function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth credentials not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.");
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri || "");
}

async function getOAuth2ClientAsync() {
  const creds = await loadGoogleCredentials();
  if (!creds) {
    throw new Error("Google OAuth credentials not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.");
  }
  return new google.auth.OAuth2(creds.clientId, creds.clientSecret, creds.redirectUri);
}

export async function generateGoogleAuthUrl(state: string): Promise<string> {
  const client = await getOAuth2ClientAsync();
  return client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    state,
    prompt: "consent",
  });
}

export async function exchangeGoogleCode(code: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
}> {
  const client = await getOAuth2ClientAsync();
  const { tokens } = await client.getToken(code);

  if (!tokens.access_token || !tokens.refresh_token) {
    throw new Error("Failed to get tokens from Google");
  }

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : new Date(Date.now() + 3600 * 1000),
  };
}

export async function refreshGoogleToken(refreshToken: string): Promise<{
  accessToken: string;
  expiresAt: Date;
}> {
  const client = await getOAuth2ClientAsync();
  client.setCredentials({ refresh_token: refreshToken });
  const { credentials } = await client.refreshAccessToken();

  if (!credentials.access_token) {
    throw new Error("Failed to refresh Google access token");
  }

  return {
    accessToken: credentials.access_token,
    expiresAt: credentials.expiry_date ? new Date(credentials.expiry_date) : new Date(Date.now() + 3600 * 1000),
  };
}

export async function getDriveClient(accessToken: string): Promise<drive_v3.Drive> {
  const client = await getOAuth2ClientAsync();
  client.setCredentials({ access_token: accessToken });
  return google.drive({ version: "v3", auth: client });
}

export async function isGoogleDriveConfigured(): Promise<boolean> {
  const creds = await loadGoogleCredentials();
  return creds !== null;
}
