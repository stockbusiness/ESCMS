# CommitRev API連携ガイド

> 開発者向け — CommitRev REST APIの認証方法・エンドポイント仕様・Webhook連携について解説します。

---

## 目次

1. [概要](#概要)
2. [認証（HMAC署名）](#認証hmac署名)
3. [エンドポイント一覧](#エンドポイント一覧)
4. [イベントタイプ](#イベントタイプ)
5. [フィールドマッピング（アダプター層）](#フィールドマッピングアダプター層)
6. [エラーコード](#エラーコード)
7. [ベストプラクティス](#ベストプラクティス)

---

## 概要

CommitRevは、パートナー紹介のトラッキングとコンバージョンイベントの処理のためのREST APIエンドポイントを提供します。

本番環境では、HMAC-SHA256署名によるリクエスト認証を強く推奨します。署名ヘッダーが付与されたリクエストのみ署名検証が実行されます。

---

## 認証（HMAC署名）

### 認証パラメータ

| 項目 | 値 |
|------|-----|
| **ヘッダー** | `x-signature` — リクエストボディのHMAC-SHA256 hex digest |
| **ヘッダー** | `x-tenant-id` — テナントID（数値） |
| **アルゴリズム** | SHA-256 |
| **署名方式** | テナントのhmacSecretを使用してリクエストボディのJSONをHMAC署名 |
| **検証方式** | サーバー側でタイミングセーフ比較を使用 |

> **注意:** 署名ヘッダー（`x-signature`）が付与されたリクエストに対してのみ検証が実行されます。署名なしのリクエストも受け付けますが、本番環境では必ずHMAC署名を付与してください。

### コード例

#### Node.js

```javascript
const crypto = require('crypto');
const body = JSON.stringify(payload);
const signature = crypto.createHmac('sha256', SECRET_KEY).update(body).digest('hex');
// Set headers: { 'x-signature': signature, 'x-tenant-id': tenantId, 'Content-Type': 'application/json' }
```

#### Python

```python
import hmac, hashlib, json
body = json.dumps(payload)
signature = hmac.new(SECRET_KEY.encode(), body.encode(), hashlib.sha256).hexdigest()
```

#### curl

```bash
SIGNATURE=$(echo -n '{"event_type":"..."}' | openssl dgst -sha256 -hmac "$SECRET_KEY" | awk '{print $2}')
curl -X POST https://commitrev.com/v1/events \
  -H "Content-Type: application/json" \
  -H "x-signature: $SIGNATURE" \
  -H "x-tenant-id: $TENANT_ID" \
  -d '{"event_type":"..."}'
```

---

## エンドポイント一覧

### POST `/v1/track` — クリックトラッキング

パートナー紹介のクリックを記録します。

**リクエストボディ:**

| フィールド | 必須/任意 | 説明 |
|-----------|----------|------|
| `token` | **必須** | パートナー紹介トークン |
| `tenant_id` | 任意 | テナントID |
| `landing_url` | 任意 | ランディングURL |

**レスポンス例:**

```json
{
  "click_id": 123,
  "partner_id": 45,
  "ip_hash": "abc...",
  "created_at": "2025-01-01T00:00:00Z"
}
```

---

### POST `/v1/events` — イベント記録

コンバージョンイベント（登録、支払いなど）を記録します。

**リクエストボディ:**

| フィールド | 必須/任意 | 説明 |
|-----------|----------|------|
| `event_type` | **必須** | イベント種別 |
| `idempotency_key` | **必須** | 冪等キー（重複防止） |
| `event_time` | **必須** | イベント発生日時 |
| `product_code` | **必須** | プロダクトコード |
| `tenant_id` | 任意 | テナントID |
| `payload` | 任意 | 追加イベントデータ |

**冪等性:** 同じ `idempotency_key` で再送信した場合、既存のイベントが返されます（重複登録なし）。

---

### POST `/v1/webhooks/:systemCode` — 汎用Webhook

外部システムからのイベントを受信し、フィールドマッピングにより自動変換して処理します。

**パスパラメータ:**

| フィールド | 必須/任意 | 説明 |
|-----------|----------|------|
| `systemCode` | **必須** | Webhook設定で定義したシステムコード |

**ヘッダー:**

| フィールド | 必須/任意 | 説明 |
|-----------|----------|------|
| `x-signature` | **必須** | HMAC署名 |
| `x-tenant-id` | **必須** | テナントID |

**ボディ:**

| フィールド | 説明 |
|-----------|------|
| `event_type` | ボディまたはヘッダー `x-event-type` で指定 |

---

## イベントタイプ

| イベントタイプ | 説明 |
|--------------|------|
| `click_recorded` | クリック記録 |
| `lead_created` | リード獲得（無料登録など） |
| `contract_signed` | 契約成立 |
| `payment_received` | 支払い受領 |
| `refund_issued` | 返金処理 |

---

## フィールドマッピング（アダプター層）

Webhookで受信した外部システムのJSONペイロードを、CommitRevの標準フォーマットに変換するアダプター機能です。JSONPathベースのフィールドマッピングにより、任意のデータ構造をサポートします。

### 仕様

| 項目 | 値 |
|------|-----|
| **方式** | JSONPathベース（例: `$.user.email` → `email`） |
| **設定単位** | Webhook設定 + ソースイベントタイプごと |

### 変換後の必須フィールド

| フィールド | 必須/任意 | 説明 |
|-----------|----------|------|
| `product_code` | **必須** | プロダクトコード |
| `idempotency_key` | **必須** | 冪等キー |
| `event_time` | 任意 | 未指定時は現在時刻 |

### マッピング例

**外部システムからのペイロード:**

```json
{
  "user": {
    "id": "usr_abc123",
    "email": "test@example.com"
  },
  "plan": "premium",
  "signed_at": "2025-06-01T10:00:00Z"
}
```

**フィールドマッピング設定:**

```json
{
  "idempotency_key": "$.user.id",
  "product_code": "$.plan",
  "event_time": "$.signed_at",
  "email": "$.user.email"
}
```

**変換後のペイロード:**

```json
{
  "idempotency_key": "usr_abc123",
  "product_code": "premium",
  "event_time": "2025-06-01T10:00:00Z",
  "email": "test@example.com"
}
```

---

## エラーコード

| ステータス | 説明 |
|-----------|------|
| `200` | 成功（重複 idempotency_key の場合は既存イベントを返却） |
| `400` | 必須フィールド不足 / マッピングエラー |
| `401` | 署名が無効 / テナントが見つからない |

---

## ベストプラクティス

- イベント送信時には必ず冪等キー（`idempotency_key`）を設定してください
- 本番環境ではHTTPSを使用してください
- 秘密鍵は安全な場所に保管し、ソースコードにハードコーディングしないでください
- Webhookログを定期的に確認し、エラーを早期に検出してください
- 本番運用開始前に、Webhook設定画面のテスト送信機能で動作確認を行ってください
