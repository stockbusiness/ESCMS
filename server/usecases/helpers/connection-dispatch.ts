import { createAmazonClient } from "../../services/amazon-sp-api";
import { createShopifyClient } from "../../services/shopify-api";

type PlatformType = string;

export async function testPlatformConnection(
  platform: PlatformType,
  creds: Record<string, string>,
): Promise<void> {
  switch (platform) {
    case "amazon_jp":
    case "amazon_us": {
      const client = createAmazonClient(platform, {
        clientId: creds.clientId,
        clientSecret: creds.clientSecret,
        refreshToken: creds.refreshToken,
        awsAccessKeyId: creds.awsAccessKeyId,
        awsSecretAccessKey: creds.awsSecretAccessKey,
        sellerId: creds.sellerId,
      });
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      await client.getOrders({ maxResultsPerPage: 1, createdAfter: oneDayAgo });
      break;
    }
    case "shopify": {
      const client = createShopifyClient({
        shopDomain: creds.shopDomain,
        clientId: creds.clientId,
        clientSecret: creds.clientSecret,
      });
      await client.testConnection();
      break;
    }
    case "wix": {
      const { createWixClient } = await import("../../services/wix-api");
      const client = createWixClient({
        siteId: creds.siteId,
        accessToken: creds.accessToken,
      });
      await client.getOrders({ limit: 1 });
      break;
    }
    case "rakuten": {
      const { createRakutenClient } = await import("../../services/rakuten-api");
      const client = createRakutenClient({ serviceSecret: creds.serviceSecret, licenseKey: creds.licenseKey });
      await client.testConnection();
      break;
    }
    case "yahoo_shopping": {
      const { createYahooShoppingClient } = await import("../../services/yahoo-shopping-api");
      const client = createYahooShoppingClient({ accessToken: creds.accessToken, sellerId: creds.sellerId });
      await client.testConnection();
      break;
    }
    case "base": {
      const { createBaseClient } = await import("../../services/base-api");
      const client = createBaseClient({ clientId: creds.clientId, clientSecret: creds.clientSecret, accessToken: creds.accessToken, refreshToken: creds.refreshToken || "" });
      await client.testConnection();
      break;
    }
    case "color_me": {
      const { createColorMeClient } = await import("../../services/colorme-api");
      const client = createColorMeClient({ accessToken: creds.accessToken, clientId: creds.clientId || "", clientSecret: creds.clientSecret || "" });
      await client.testConnection();
      break;
    }
    case "qoo10": {
      const { createQoo10Client } = await import("../../services/qoo10-api");
      const client = createQoo10Client({ apiKey: creds.apiKey, userInfo: creds.userInfo || "" });
      await client.testConnection();
      break;
    }
    case "ebay": {
      const { createEbayClient } = await import("../../services/ebay-api");
      const client = createEbayClient({ clientId: creds.clientId, clientSecret: creds.clientSecret, refreshToken: creds.refreshToken });
      await client.testConnection();
      break;
    }
    case "etsy": {
      const { createEtsyClient } = await import("../../services/etsy-api");
      const client = createEtsyClient({ apiKey: creds.apiKey, accessToken: creds.accessToken, shopId: creds.shopId });
      await client.testConnection();
      break;
    }
    case "makeshop": {
      const { createMakeShopClient } = await import("../../services/makeshop-api");
      const client = createMakeShopClient({ shopId: creds.shopId, authToken: creds.authToken });
      await client.testConnection();
      break;
    }
    case "au_pay": {
      const { createAuPayClient } = await import("../../services/aupay-api");
      const client = createAuPayClient({ shopId: creds.shopId, accessToken: creds.accessToken, apiKey: creds.apiKey || "" });
      await client.testConnection();
      break;
    }
    case "mercari_shops": {
      const { createMercariClient } = await import("../../services/mercari-api");
      const client = createMercariClient({ shopId: creds.shopId, accessToken: creds.accessToken });
      await client.testConnection();
      break;
    }
    case "stores_jp": {
      const { createStoresClient } = await import("../../services/stores-api");
      const client = createStoresClient({ accessToken: creds.accessToken, storeId: creds.storeId });
      await client.testConnection();
      break;
    }
    case "futureshop": {
      const { createFutureshopClient } = await import("../../services/futureshop-api");
      const client = createFutureshopClient({ shopId: creds.shopId, apiKey: creds.apiKey });
      await client.testConnection();
      break;
    }
    default:
      throw new Error(`未対応のプラットフォーム: ${platform}`);
  }
}
