import { Router } from "express";
import crypto from "crypto";
import { storage } from "../storage";
import { decryptToken } from "../encryption";

const router = Router();

function verifyHubsrevSignature(rawBody: string, signature: string, signingSecret: string): boolean {
  try {
    const expected = "sha256=" + crypto
      .createHmac("sha256", signingSecret)
      .update(rawBody)
      .digest("hex");
    if (signature.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

router.post("/webhooks/hubsrev", async (req, res) => {
  try {
    const signingSecretSetting = await storage.getSystemSetting("hubsrev_signing_secret");
    const encryptedSecret = signingSecretSetting?.value;

    if (encryptedSecret) {
      const signingSecret = decryptToken(encryptedSecret);
      const signature = req.headers["x-hubsrev-signature"] as string | undefined;

      if (!signature) {
        console.warn("[hubsrev-webhook] Missing X-Hubsrev-Signature header");
        return res.status(401).json({ error: "署名ヘッダーが必要です" });
      }

      const rawBody = JSON.stringify(req.body);
      if (!verifyHubsrevSignature(rawBody, signature, signingSecret || "")) {
        console.warn("[hubsrev-webhook] Invalid signature");
        return res.status(401).json({ error: "署名が無効です" });
      }
    }

    const { event, timestamp, data } = req.body as { event: string; timestamp: string; data: Record<string, unknown> };

    console.log(`[hubsrev-webhook] Received event: ${event}`, { timestamp, data });

    switch (event) {
      case "ticket.created":
        console.log(`[hubsrev-webhook] New ticket created: ${data?.ticketNo}`);
        break;
      case "ticket.replied":
        console.log(`[hubsrev-webhook] Ticket replied: ${data?.ticketNo}`);
        break;
      case "ticket.status_changed":
        console.log(`[hubsrev-webhook] Ticket status changed: ${data?.ticketNo}`);
        break;
      case "ticket.resolved":
        console.log(`[hubsrev-webhook] Ticket resolved: ${data?.ticketNo}`);
        break;
      case "inbox.item_created":
        console.log(`[hubsrev-webhook] Inbox item created: ${data?.inboxNo}`);
        break;
      case "test":
        console.log(`[hubsrev-webhook] Test event received`);
        break;
      default:
        console.log(`[hubsrev-webhook] Unknown event: ${event}`);
    }

    res.status(200).json({ received: true });
  } catch (error: any) {
    console.error("[hubsrev-webhook] Error processing webhook:", error.message);
    res.status(500).json({ error: "Webhookの処理に失敗しました" });
  }
});

export default router;
