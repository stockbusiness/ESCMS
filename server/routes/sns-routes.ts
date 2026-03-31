import { Router } from "express";
import { db } from "../db";
import { getUserOrgId } from "../middleware";
import { encryptToken, decryptToken } from "../encryption";
import {
  snsAccounts, snsPosts, snsPostMetrics, attributionLinks, conversionEvents, snsSyncJobs,
} from "@shared/schema";
import { eq, and, desc, sql, count, sum } from "drizzle-orm";
import crypto from "crypto";

const router = Router();

// ─── SNSアカウント管理 ────────────────────────────────────────

// アカウント一覧取得
router.get("/sns/accounts", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const accounts = await db
      .select({
        id: snsAccounts.id,
        platform: snsAccounts.platform,
        accountId: snsAccounts.accountId,
        accountName: snsAccounts.accountName,
        status: snsAccounts.status,
        lastSyncedAt: snsAccounts.lastSyncedAt,
        createdAt: snsAccounts.createdAt,
      })
      .from(snsAccounts)
      .where(eq(snsAccounts.organizationId, orgId))
      .orderBy(desc(snsAccounts.createdAt));

    res.json(accounts);
  } catch (e) {
    res.status(500).json({ error: "取得に失敗しました" });
  }
});

// アカウント手動登録（アクセストークン直接入力）
router.post("/sns/accounts", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const { platform, accountId, accountName, accessToken } = req.body;
    if (!platform || !accountId || !accountName || !accessToken) {
      return res.status(400).json({ error: "platform / accountId / accountName / accessToken は必須です" });
    }

    const encrypted = encryptToken(accessToken) as string;

    const [account] = await db.insert(snsAccounts).values({
      organizationId: orgId,
      platform,
      accountId,
      accountName,
      accessToken: encrypted,
      status: "active",
    }).returning();

    res.json({ id: account.id, accountName: account.accountName, platform: account.platform, status: account.status });
  } catch (e) {
    res.status(500).json({ error: "登録に失敗しました" });
  }
});

// アカウント削除
router.delete("/sns/accounts/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const accountId = parseInt(req.params.id);
    await db.delete(snsAccounts).where(and(eq(snsAccounts.id, accountId), eq(snsAccounts.organizationId, orgId)));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "削除に失敗しました" });
  }
});

// ─── 投稿管理 ────────────────────────────────────────────────

// 投稿一覧（メトリクス付き）
router.get("/sns/posts", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const limit = Math.min(parseInt(req.query.limit as string || "50"), 200);
    const offset = parseInt(req.query.offset as string || "0");
    const accountId = req.query.accountId ? parseInt(req.query.accountId as string) : null;

    const conditions = [eq(snsPosts.organizationId, orgId)];
    if (accountId) conditions.push(eq(snsPosts.snsAccountId, accountId));

    const posts = await db
      .select({
        id: snsPosts.id,
        snsAccountId: snsPosts.snsAccountId,
        externalPostId: snsPosts.externalPostId,
        content: snsPosts.content,
        mediaType: snsPosts.mediaType,
        mediaUrl: snsPosts.mediaUrl,
        thumbnailUrl: snsPosts.thumbnailUrl,
        permalink: snsPosts.permalink,
        publishedAt: snsPosts.publishedAt,
        syncedAt: snsPosts.syncedAt,
        likeCount: snsPostMetrics.likeCount,
        commentCount: snsPostMetrics.commentCount,
        shareCount: snsPostMetrics.shareCount,
        savedCount: snsPostMetrics.savedCount,
        reachCount: snsPostMetrics.reachCount,
        impressionCount: snsPostMetrics.impressionCount,
        clickCount: snsPostMetrics.clickCount,
      })
      .from(snsPosts)
      .leftJoin(snsPostMetrics, eq(snsPostMetrics.snsPostId, snsPosts.id))
      .where(and(...conditions))
      .orderBy(desc(snsPosts.publishedAt))
      .limit(limit)
      .offset(offset);

    res.json(posts);
  } catch (e) {
    res.status(500).json({ error: "取得に失敗しました" });
  }
});

// 投稿手動追加
router.post("/sns/posts", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const { snsAccountId, externalPostId, content, mediaType, mediaUrl, thumbnailUrl, permalink, publishedAt } = req.body;
    if (!snsAccountId || !externalPostId) {
      return res.status(400).json({ error: "snsAccountId / externalPostId は必須です" });
    }

    const [account] = await db.select({ id: snsAccounts.id })
      .from(snsAccounts)
      .where(and(eq(snsAccounts.id, snsAccountId), eq(snsAccounts.organizationId, orgId)));
    if (!account) return res.status(403).json({ error: "アカウントが見つかりません" });

    const [post] = await db.insert(snsPosts).values({
      organizationId: orgId,
      snsAccountId,
      externalPostId,
      content,
      mediaType,
      mediaUrl,
      thumbnailUrl,
      permalink,
      publishedAt: publishedAt ? new Date(publishedAt) : null,
    }).returning();

    // 初期メトリクス行を作成
    if (req.body.metrics) {
      const m = req.body.metrics;
      await db.insert(snsPostMetrics).values({
        snsPostId: post.id,
        likeCount: m.likeCount || 0,
        commentCount: m.commentCount || 0,
        shareCount: m.shareCount || 0,
        savedCount: m.savedCount || 0,
        reachCount: m.reachCount || 0,
        impressionCount: m.impressionCount || 0,
        clickCount: m.clickCount || 0,
      });
    }

    res.json(post);
  } catch (e) {
    res.status(500).json({ error: "追加に失敗しました" });
  }
});

// 投稿メトリクス更新
router.patch("/sns/posts/:id/metrics", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const postId = parseInt(req.params.id);
    const [post] = await db.select({ id: snsPosts.id })
      .from(snsPosts)
      .where(and(eq(snsPosts.id, postId), eq(snsPosts.organizationId, orgId)));
    if (!post) return res.status(404).json({ error: "投稿が見つかりません" });

    const { likeCount, commentCount, shareCount, savedCount, reachCount, impressionCount, clickCount } = req.body;

    // 既存メトリクスを更新、なければ挿入
    const existing = await db.select({ id: snsPostMetrics.id }).from(snsPostMetrics).where(eq(snsPostMetrics.snsPostId, postId));
    if (existing.length > 0) {
      await db.update(snsPostMetrics).set({
        likeCount: likeCount ?? 0,
        commentCount: commentCount ?? 0,
        shareCount: shareCount ?? 0,
        savedCount: savedCount ?? 0,
        reachCount: reachCount ?? 0,
        impressionCount: impressionCount ?? 0,
        clickCount: clickCount ?? 0,
        recordedAt: new Date(),
      }).where(eq(snsPostMetrics.snsPostId, postId));
    } else {
      await db.insert(snsPostMetrics).values({
        snsPostId: postId,
        likeCount: likeCount ?? 0,
        commentCount: commentCount ?? 0,
        shareCount: shareCount ?? 0,
        savedCount: savedCount ?? 0,
        reachCount: reachCount ?? 0,
        impressionCount: impressionCount ?? 0,
        clickCount: clickCount ?? 0,
      });
    }

    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "更新に失敗しました" });
  }
});

// ─── アトリビューションリンク ────────────────────────────────

// リンク一覧
router.get("/sns/attribution-links", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const links = await db
      .select()
      .from(attributionLinks)
      .where(eq(attributionLinks.organizationId, orgId))
      .orderBy(desc(attributionLinks.createdAt));

    res.json(links);
  } catch (e) {
    res.status(500).json({ error: "取得に失敗しました" });
  }
});

// リンク作成
router.post("/sns/attribution-links", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const { snsPostId, landingUrl, description, utmSource, utmMedium, utmCampaign } = req.body;
    if (!landingUrl) return res.status(400).json({ error: "landingUrl は必須です" });

    const trackingCode = crypto.randomBytes(6).toString("hex");

    const [link] = await db.insert(attributionLinks).values({
      organizationId: orgId,
      snsPostId: snsPostId || null,
      trackingCode,
      landingUrl,
      description: description || null,
      utmSource: utmSource || null,
      utmMedium: utmMedium || null,
      utmCampaign: utmCampaign || null,
    }).returning();

    res.json(link);
  } catch (e) {
    res.status(500).json({ error: "作成に失敗しました" });
  }
});

// リンク削除
router.delete("/sns/attribution-links/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const linkId = parseInt(req.params.id);
    await db.delete(attributionLinks).where(and(eq(attributionLinks.id, linkId), eq(attributionLinks.organizationId, orgId)));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "削除に失敗しました" });
  }
});

// ─── コンバージョンイベント ──────────────────────────────────

// イベント記録（外部トラッキング用）
router.post("/sns/conversion", async (req, res) => {
  try {
    const { trackingCode, eventType, sessionId, revenue, currency, metadata } = req.body;
    if (!trackingCode || !eventType) return res.status(400).json({ error: "trackingCode / eventType は必須です" });

    const [link] = await db.select().from(attributionLinks).where(eq(attributionLinks.trackingCode, trackingCode));
    if (!link) return res.status(404).json({ error: "トラッキングコードが見つかりません" });

    // クリック数カウント
    if (eventType === "click") {
      await db.update(attributionLinks)
        .set({ clickCount: sql`${attributionLinks.clickCount} + 1` })
        .where(eq(attributionLinks.id, link.id));
    }

    await db.insert(conversionEvents).values({
      organizationId: link.organizationId,
      attributionLinkId: link.id,
      eventType,
      sourceService: "escms",
      sessionId: sessionId || null,
      revenue: revenue || null,
      currency: currency || "JPY",
      metadata: metadata || null,
    });

    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "記録に失敗しました" });
  }
});

// ─── SNSダッシュボード ───────────────────────────────────────

router.get("/sns/dashboard", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    // アカウント数
    const [accountsRow] = await db
      .select({ total: count() })
      .from(snsAccounts)
      .where(and(eq(snsAccounts.organizationId, orgId), eq(snsAccounts.status, "active")));

    // 投稿数
    const [postsRow] = await db
      .select({ total: count() })
      .from(snsPosts)
      .where(eq(snsPosts.organizationId, orgId));

    // 集計メトリクス（全投稿合計）
    const [metricsRow] = await db
      .select({
        totalLikes: sum(snsPostMetrics.likeCount),
        totalComments: sum(snsPostMetrics.commentCount),
        totalReach: sum(snsPostMetrics.reachCount),
        totalImpressions: sum(snsPostMetrics.impressionCount),
        totalClicks: sum(snsPostMetrics.clickCount),
      })
      .from(snsPostMetrics)
      .innerJoin(snsPosts, eq(snsPosts.id, snsPostMetrics.snsPostId))
      .where(eq(snsPosts.organizationId, orgId));

    // コンバージョン集計
    const [convRow] = await db
      .select({
        totalPurchases: count(),
        totalRevenue: sum(conversionEvents.revenue),
      })
      .from(conversionEvents)
      .where(and(
        eq(conversionEvents.organizationId, orgId),
        eq(conversionEvents.eventType, "purchase"),
      ));

    // 購入率計算
    const totalClicks = Number(metricsRow?.totalClicks || 0);
    const totalPurchases = Number(convRow?.totalPurchases || 0);
    const purchaseRate = totalClicks > 0 ? ((totalPurchases / totalClicks) * 100).toFixed(2) : "0.00";

    // 投稿別成果トップ5
    const topPosts = await db
      .select({
        id: snsPosts.id,
        content: snsPosts.content,
        permalink: snsPosts.permalink,
        publishedAt: snsPosts.publishedAt,
        likeCount: snsPostMetrics.likeCount,
        clickCount: snsPostMetrics.clickCount,
      })
      .from(snsPosts)
      .leftJoin(snsPostMetrics, eq(snsPostMetrics.snsPostId, snsPosts.id))
      .where(eq(snsPosts.organizationId, orgId))
      .orderBy(desc(snsPostMetrics.clickCount))
      .limit(5);

    res.json({
      accounts: Number(accountsRow?.total || 0),
      posts: Number(postsRow?.total || 0),
      totalLikes: Number(metricsRow?.totalLikes || 0),
      totalComments: Number(metricsRow?.totalComments || 0),
      totalReach: Number(metricsRow?.totalReach || 0),
      totalImpressions: Number(metricsRow?.totalImpressions || 0),
      totalClicks,
      totalPurchases,
      totalRevenue: Number(convRow?.totalRevenue || 0),
      purchaseRate,
      topPosts,
    });
  } catch (e) {
    res.status(500).json({ error: "取得に失敗しました" });
  }
});

// 投稿別売上分析
router.get("/sns/posts/results", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const posts = await db
      .select({
        id: snsPosts.id,
        content: snsPosts.content,
        permalink: snsPosts.permalink,
        publishedAt: snsPosts.publishedAt,
        mediaType: snsPosts.mediaType,
        thumbnailUrl: snsPosts.thumbnailUrl,
        likeCount: snsPostMetrics.likeCount,
        commentCount: snsPostMetrics.commentCount,
        clickCount: snsPostMetrics.clickCount,
        reachCount: snsPostMetrics.reachCount,
        impressionCount: snsPostMetrics.impressionCount,
      })
      .from(snsPosts)
      .leftJoin(snsPostMetrics, eq(snsPostMetrics.snsPostId, snsPosts.id))
      .where(eq(snsPosts.organizationId, orgId))
      .orderBy(desc(snsPosts.publishedAt))
      .limit(100);

    // 各投稿のコンバージョン数を結合
    const postIds = posts.map(p => p.id);
    const conversions = postIds.length > 0 ? await db
      .select({
        attributionLinkId: conversionEvents.attributionLinkId,
        eventType: conversionEvents.eventType,
        revenue: conversionEvents.revenue,
        snsPostId: attributionLinks.snsPostId,
      })
      .from(conversionEvents)
      .innerJoin(attributionLinks, eq(attributionLinks.id, conversionEvents.attributionLinkId))
      .where(eq(conversionEvents.organizationId, orgId)) : [];

    // 投稿ごとに集計
    const convByPost: Record<number, { purchases: number; revenue: number }> = {};
    for (const c of conversions) {
      if (!c.snsPostId) continue;
      if (!convByPost[c.snsPostId]) convByPost[c.snsPostId] = { purchases: 0, revenue: 0 };
      if (c.eventType === "purchase") {
        convByPost[c.snsPostId].purchases++;
        convByPost[c.snsPostId].revenue += Number(c.revenue || 0);
      }
    }

    const result = posts.map(p => ({
      ...p,
      purchases: convByPost[p.id]?.purchases || 0,
      revenue: convByPost[p.id]?.revenue || 0,
      purchaseRate: (p.clickCount || 0) > 0
        ? (((convByPost[p.id]?.purchases || 0) / (p.clickCount || 1)) * 100).toFixed(2)
        : "0.00",
    }));

    res.json(result);
  } catch (e) {
    res.status(500).json({ error: "取得に失敗しました" });
  }
});

export default router;
