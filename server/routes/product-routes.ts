import { Router, type Request, type Response } from "express";
import { storage } from "../storage";
import { requireAuth, requireOrgAdmin, getUserOrgId, getUserOrgPlan } from "../middleware";
import { insertProductSchema, insertSkuMappingSchema, insertCustomerIdentifierSchema } from "@shared/schema";
import { z } from "zod";
import { pushInventoryToStores } from "../services/inventory-push-service";

const router = Router();

// Products & Inventory
router.get("/products", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { search, category, lowStock } = req.query;
    const products = await storage.getProducts({
      search: search as string,
      category: category as string,
      lowStock: lowStock === "true",
      organizationId: orgId,
    });
    res.json(products);
  } catch (error) {
    console.error("Failed to get products:", error);
    res.status(500).json({ error: "商品情報の取得に失敗しました" });
  }
});

router.get("/products/stats", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const stats = await storage.getInventoryStats(orgId);
    res.json(stats);
  } catch (error) {
    console.error("Failed to get inventory stats:", error);
    res.status(500).json({ error: "在庫統計の取得に失敗しました" });
  }
});

router.get("/products/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const product = await storage.getProduct(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    if (orgId && product.organizationId !== orgId) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    res.json(product);
  } catch (error) {
    console.error("Failed to get product:", error);
    res.status(500).json({ error: "商品情報の取得に失敗しました" });
  }
});

router.post("/products/import-csv", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }

    const { products: rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: "インポートデータがありません" });
    }

    if (rows.length > 5000) {
      return res.status(400).json({ error: "一度にインポートできるのは5000件までです" });
    }

    let imported = 0;
    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        if (!row.name || String(row.name).trim() === "") {
          skipped++;
          continue;
        }

        const productData: any = {
          name: String(row.name).trim(),
          organizationId: orgId,
        };
        if (row.sku) productData.sku = String(row.sku).trim();
        if (row.janCode) productData.janCode = String(row.janCode).trim();
        if (row.category) productData.category = String(row.category).trim();
        if (row.description) productData.description = String(row.description).trim();

        if (row.unitPrice) {
          const price = String(row.unitPrice).replace(/[¥￥,、]/g, "").trim();
          const parsed = parseFloat(price);
          if (!isNaN(parsed)) productData.unitPrice = String(parsed);
        }
        if (row.costPrice) {
          const cost = String(row.costPrice).replace(/[¥￥,、]/g, "").trim();
          const parsed = parseFloat(cost);
          if (!isNaN(parsed)) productData.costPrice = String(parsed);
        }

        const quantityValue = row.quantity !== undefined && row.quantity !== null && String(row.quantity).trim() !== ""
          ? parseInt(String(row.quantity).replace(/[,、]/g, "").trim(), 10)
          : null;

        if (productData.sku) {
          const match = await storage.getProductBySkuAndOrg(productData.sku, orgId);
          if (match) {
            const { organizationId, ...updateData } = productData;
            await storage.updateProduct(match.id, updateData);
            if (quantityValue !== null && !isNaN(quantityValue) && quantityValue >= 0) {
              await storage.updateInventory(match.id, null, quantityValue);
            }
            updated++;
            continue;
          }
        }

        const newProduct = await storage.createProduct(productData);
        if (quantityValue !== null && !isNaN(quantityValue) && quantityValue >= 0) {
          await storage.updateInventory(newProduct.id, null, quantityValue);
        }
        imported++;
      } catch (err) {
        errors.push(`行${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    if (imported > 0) {
      try {
        await storage.recalculateUsageCounts(orgId);
      } catch {}
    }

    res.json({ imported, updated, skipped, errors });
  } catch (error) {
    console.error("Failed to import products via CSV:", error);
    res.status(500).json({ error: "商品CSVインポートに失敗しました" });
  }
});

router.post("/products", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const planInfo = await getUserOrgPlan(req);
    if (planInfo) {
      const usage = await storage.recalculateUsageCounts(orgId);
      if (planInfo.limits.skuLimit !== -1 && usage.currentSkuCount >= planInfo.limits.skuLimit) {
        return res.status(403).json({ error: "SKU登録数の上限に達しました。プランをアップグレードしてください。", limitReached: true, limitType: "sku" });
      }
    }
    const validated = insertProductSchema.parse(req.body);
    (validated as any).organizationId = orgId;
    const product = await storage.createProduct(validated);
    await storage.incrementSkuCount(orgId);
    res.status(201).json(product);
  } catch (error) {
    console.error("Failed to create product:", error);
    res.status(400).json({ error: "商品の作成に失敗しました" });
  }
});

router.patch("/products/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const existing = await storage.getProduct(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    if (orgId && existing.organizationId !== orgId) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    const updated = await storage.updateProduct(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    res.json(updated);
  } catch (error) {
    console.error("Failed to update product:", error);
    res.status(400).json({ error: "商品の更新に失敗しました" });
  }
});

router.delete("/products/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const existing = await storage.getProduct(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    if (orgId && existing.organizationId !== orgId) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    const deleted = await storage.deleteProduct(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete product:", error);
    res.status(500).json({ error: "商品の削除に失敗しました" });
  }
});

router.put("/products/:productId/inventory", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const product = await storage.getProduct(req.params.productId);
    if (!product) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    if (orgId && product.organizationId !== orgId) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    const { storeId, quantity } = req.body;
    const existingInv = await storage.getInventory(req.params.productId);
    const previousQty = existingInv.find(i => i.storeId === (storeId || null))?.quantity;
    const inv = await storage.updateInventory(req.params.productId, storeId || null, quantity);
    if (orgId && product.sku && previousQty !== quantity) {
      pushInventoryToStores(orgId, req.params.productId, product.sku, quantity, previousQty).catch(err => {
        console.error("在庫プッシュ同期エラー:", err);
      });
    }
    res.json(inv);
  } catch (error) {
    console.error("Failed to update inventory:", error);
    res.status(400).json({ error: "在庫の更新に失敗しました" });
  }
});

router.post("/products/bulk-inventory-update", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }

    const { rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: "更新データがありません" });
    }

    if (rows.length > 5000) {
      return res.status(400).json({ error: "一度に更新できるのは5000件までです" });
    }

    const stores = await storage.getStores(orgId);
    let success = 0;
    let skipped = 0;
    let failed = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        const sku = String(row.sku || "").trim();
        if (!sku) {
          skipped++;
          continue;
        }

        const quantity = parseInt(String(row.quantity), 10);
        if (isNaN(quantity) || quantity < 0) {
          errors.push(`行${i + 1}: 数量が不正です（SKU: ${sku}）`);
          failed++;
          continue;
        }

        const product = await storage.getProductBySkuAndOrg(sku, orgId);
        if (!product) {
          errors.push(`行${i + 1}: SKU「${sku}」に一致する商品が見つかりません`);
          failed++;
          continue;
        }

        let storeId: string | null = null;
        const storeName = String(row.storeName || "").trim();
        if (storeName) {
          const matchedStore = stores.find(
            (s) => s.name === storeName || s.name.toLowerCase() === storeName.toLowerCase()
          );
          if (!matchedStore) {
            errors.push(`行${i + 1}: 店舗「${storeName}」が見つかりません（SKU: ${sku}）`);
            failed++;
            continue;
          }
          storeId = matchedStore.id;
        }

        await storage.updateInventory(product.id, storeId, quantity);
        success++;
      } catch (err) {
        errors.push(`行${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
        failed++;
      }
    }

    res.json({ success, skipped, failed, errors });
  } catch (error) {
    console.error("Failed to bulk update inventory:", error);
    res.status(500).json({ error: "在庫一括更新に失敗しました" });
  }
});

// SKU Mappings - Get by productId
router.get("/sku-mappings", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { productId } = req.query;
    if (!productId || typeof productId !== "string") {
      return res.status(400).json({ error: "productIdは必須です" });
    }
    if (orgId) {
      const product = await storage.getProduct(productId);
      if (!product || product.organizationId !== orgId) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
    }
    const mappings = await storage.getSkuMappings(productId);
    res.json(mappings);
  } catch (error) {
    console.error("Failed to get SKU mappings:", error);
    res.status(500).json({ error: "SKUマッピングの取得に失敗しました" });
  }
});

// SKU Mappings - Get all for user's organization
router.get("/sku-mappings/org", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    if (memberships.length === 0) {
      return res.json([]);
    }
    const orgId = memberships[0].organizationId;
    const mappings = await storage.getSkuMappingsByOrg(orgId);
    res.json(mappings);
  } catch (error) {
    console.error("Failed to get org SKU mappings:", error);
    res.status(500).json({ error: "組織のSKUマッピング取得に失敗しました" });
  }
});

// SKU Mappings - Create
router.post("/sku-mappings", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const parsed = insertSkuMappingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
    }
    if (orgId) {
      const product = await storage.getProduct(parsed.data.productId);
      if (!product || product.organizationId !== orgId) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
    }
    const mapping = await storage.createSkuMapping(parsed.data);
    res.status(201).json(mapping);
  } catch (error) {
    console.error("Failed to create SKU mapping:", error);
    res.status(500).json({ error: "SKUマッピングの作成に失敗しました" });
  }
});

// SKU Mappings - Update
router.patch("/sku-mappings/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (orgId) {
      const existing = await storage.getSkuMappingById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "SKUマッピングが見つかりません" });
      }
      const product = await storage.getProduct(existing.productId);
      if (!product || product.organizationId !== orgId) {
        return res.status(404).json({ error: "SKUマッピングが見つかりません" });
      }
    }
    const updated = await storage.updateSkuMapping(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ error: "SKUマッピングが見つかりません" });
    }
    res.json(updated);
  } catch (error) {
    console.error("Failed to update SKU mapping:", error);
    res.status(500).json({ error: "SKUマッピングの更新に失敗しました" });
  }
});

// SKU Mappings - Delete
router.delete("/sku-mappings/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (orgId) {
      const existing = await storage.getSkuMappingById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "SKUマッピングが見つかりません" });
      }
      const product = await storage.getProduct(existing.productId);
      if (!product || product.organizationId !== orgId) {
        return res.status(404).json({ error: "SKUマッピングが見つかりません" });
      }
    }
    const deleted = await storage.deleteSkuMapping(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "SKUマッピングが見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete SKU mapping:", error);
    res.status(500).json({ error: "SKUマッピングの削除に失敗しました" });
  }
});

const VALID_PLATFORMS = [
  "amazon_jp", "amazon_us", "shopify", "wix", "rakuten", "yahoo_shopping",
  "base", "stores_jp", "color_me", "makeshop", "futureshop", "qoo10",
  "ebay", "etsy", "au_pay", "mercari_shops",
];

function parseCsvLine(line: string): string[] {
  const cols: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        cols.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
  }
  cols.push(current.trim());
  return cols;
}

router.post("/sku-mappings/bulk-import", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    if (memberships.length === 0) return res.status(403).json({ error: "組織に所属していません" });
    const orgId = memberships[0].organizationId;

    const { csvText } = req.body;
    if (!csvText || typeof csvText !== "string") {
      return res.status(400).json({ error: "CSVデータが必要です" });
    }

    const lines = csvText.split("\n").map(l => l.trim()).filter(l => l && !l.startsWith("#"));
    if (lines.length === 0) return res.status(400).json({ error: "CSVデータが空です" });

    const firstLine = lines[0].toLowerCase();
    const hasHeader = firstLine.includes("sku") || firstLine.includes("プラットフォーム") || firstLine.includes("platform");
    const dataLines = hasHeader ? lines.slice(1) : lines;

    let created = 0;
    let skipped = 0;
    const errors: string[] = [];
    const stores = await storage.getStores(orgId);

    for (let i = 0; i < dataLines.length; i++) {
      const cols = parseCsvLine(dataLines[i]);
      if (cols.length < 3) {
        errors.push(`行${i + 1}: 列が不足しています（内部SKU, プラットフォーム, 外部SKU が必要）`);
        continue;
      }

      const [internalSku, platform, externalSku, externalProductName] = cols;

      if (!internalSku || !platform || !externalSku) {
        errors.push(`行${i + 1}: 必須項目が空です`);
        continue;
      }

      if (!VALID_PLATFORMS.includes(platform)) {
        errors.push(`行${i + 1}: プラットフォーム「${platform}」は無効です`);
        continue;
      }

      const product = await storage.getProductBySkuAndOrg(internalSku, orgId);
      if (!product) {
        errors.push(`行${i + 1}: 内部SKU「${internalSku}」に一致する商品が見つかりません`);
        continue;
      }

      const matchingStore = stores.find(s => s.platform === platform);
      const existing = await storage.findSkuMappingExact(product.id, platform, externalSku, matchingStore?.id || null);
      if (existing) {
        skipped++;
        continue;
      }

      await storage.createSkuMapping({
        productId: product.id,
        platform: platform as any,
        externalSku,
        storeId: matchingStore?.id || null,
        externalProductName: externalProductName || null,
      });
      created++;
    }

    res.json({ success: true, created, skipped, errorCount: errors.length, errors });
  } catch (error) {
    console.error("Failed to bulk import SKU mappings:", error);
    res.status(500).json({ error: "CSV一括インポートに失敗しました" });
  }
});

router.post("/sku-mappings/auto-match", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    if (memberships.length === 0) return res.status(403).json({ error: "組織に所属していません" });
    const orgId = memberships[0].organizationId;

    const allProducts = await storage.getProducts({ organizationId: orgId });
    const stores = await storage.getStores(orgId);
    const productsWithSku = allProducts.filter(p => p.sku && p.sku.trim() !== "");

    let created = 0;
    let skipped = 0;

    for (const store of stores) {
      const platform = store.platform;
      for (const product of productsWithSku) {
        const sku = product.sku!.trim();
        const existing = await storage.findSkuMappingExact(product.id, platform, sku, store.id);
        if (existing) {
          skipped++;
          continue;
        }

        await storage.createSkuMapping({
          productId: product.id,
          platform: platform as any,
          externalSku: sku,
          storeId: store.id,
          externalProductName: product.name || null,
        });
        created++;
      }
    }

    res.json({ success: true, created, skipped });
  } catch (error) {
    console.error("Failed to auto-match SKU mappings:", error);
    res.status(500).json({ error: "自動マッチングに失敗しました" });
  }
});

// Customer Identifiers - Get for a customer
router.get("/customers/:customerId/identifiers", requireAuth, async (req, res) => {
  try {
    const identifiers = await storage.getCustomerIdentifiers(req.params.customerId);
    res.json(identifiers);
  } catch (error) {
    console.error("Failed to get customer identifiers:", error);
    res.status(500).json({ error: "顧客識別子の取得に失敗しました" });
  }
});

// Customer Identifiers - Create
router.post("/customers/:customerId/identifiers", requireAuth, async (req, res) => {
  try {
    const parsed = insertCustomerIdentifierSchema.safeParse({
      ...req.body,
      customerId: req.params.customerId,
    });
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
    }
    const identifier = await storage.createCustomerIdentifier(parsed.data);
    res.status(201).json(identifier);
  } catch (error) {
    console.error("Failed to create customer identifier:", error);
    res.status(500).json({ error: "顧客識別子の作成に失敗しました" });
  }
});

// Customer Identifiers - Delete
router.delete("/customer-identifiers/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const identifier = await storage.getCustomerIdentifierById(req.params.id);
    if (!identifier) {
      return res.status(404).json({ error: "顧客識別子が見つかりません" });
    }
    if (orgId) {
      const customer = await storage.getCustomer(identifier.customerId);
      if (!customer || customer.organizationId !== orgId) {
        return res.status(404).json({ error: "顧客識別子が見つかりません" });
      }
    }
    const deleted = await storage.deleteCustomerIdentifier(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "顧客識別子が見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete customer identifier:", error);
    res.status(500).json({ error: "顧客識別子の削除に失敗しました" });
  }
});

// Change History - Get for an entity
router.get("/change-history/:entityType/:entityId", requireAuth, async (req, res) => {
  try {
    const history = await storage.getChangeHistory(req.params.entityType, req.params.entityId);
    res.json(history);
  } catch (error) {
    console.error("Failed to get change history:", error);
    res.status(500).json({ error: "変更履歴の取得に失敗しました" });
  }
});

// Order Profit - Update profit fields
router.patch("/orders/:id/profit", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (orgId) {
      const order = await storage.getOrder(req.params.id);
      if (!order) return res.status(404).json({ error: "注文が見つかりません" });
      const store = await storage.getStore(order.storeId);
      if (!store || store.organizationId !== orgId) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }
    }

    const profitSchema = z.object({
      platformFee: z.string().nullable().optional(),
      shippingCost: z.string().nullable().optional(),
      costTotal: z.string().nullable().optional(),
      profit: z.string().nullable().optional(),
    });

    const parsed = profitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
    }

    const cleanData: Record<string, string | null> = {};
    for (const [key, value] of Object.entries(parsed.data)) {
      cleanData[key] = value === "" ? null : (value ?? null);
    }

    const updated = await storage.updateOrderProfit(req.params.id, cleanData as any);
    if (!updated) {
      return res.status(404).json({ error: "注文が見つかりません" });
    }
    res.json(updated);
  } catch (error) {
    console.error("Failed to update order profit:", error);
    res.status(500).json({ error: "利益情報の更新に失敗しました" });
  }
});

export default router;
