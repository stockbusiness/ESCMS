# ESCMS → ConnectRev Webhook連携 開発指示書

## 概要

ESCMSはShopify・BASE・楽天・Yahoo!ショッピングなど複数のECプラットフォームの注文・在庫・顧客データを一元管理するEC統合管理ツールである。ConnectRevはパートナー（紹介者）への報酬計算・支払い管理を自動化するアフィリエイト管理基盤である。

ESCMSがすでに全ECプラットフォームの注文データを集約しているため、**ESCMSからConnectRevへ一本だけ連携するだけで、複数店舗・複数プラットフォームの購入をすべてアフィリエイト管理できる**。各ECプラットフォームに個別でWebhookを設定する必要がなくなる点が最大のメリットである。

### 利用イメージ

```
Shopify店舗 ─┐
BASE店舗   ─┼─→ ESCMS（注文データ集約）─→ ConnectRev（報酬自動計算）
楽天店舗   ─┘
```

### ESCMSユーザーにとっての価値

ESCMSを利用するECショップ事業者が、自社の販売商品に対してパートナー（紹介アフィリエイター・インフルエンサー等）を設定し、販売のたびに報酬を自動計算・支払いできるようになる。ESCMSの管理画面からConnectRevの接続を設定するだけで、EC運営とアフィリエイト管理を一体化できる。

---

## 対象イベント

ESCMS側で以下2つのタイミングにWebhookを送信する。

| イベント | 送信タイミング | event_type 値 |
|---------|-------------|--------------|
| 注文完了 | 決済完了時（支払い確定後） | `order.completed` |
| 返金処理 | 返金処理完了時 | `order.refunded` |

---

## 送信先エンドポイント

```
POST https://{ConnectRevドメイン}/v1/webhooks/escms
```

- `{ConnectRevドメイン}` はテナントごとに異なる（ConnectRev側の設定画面で確認可能）
- Content-Type: `application/json`
- 文字エンコーディング: UTF-8

---

## 認証方式（HMAC-SHA256）

### ヘッダー

すべてのWebhookリクエストに以下のHTTPヘッダーを付与する。

| ヘッダー名 | 値 | 説明 |
|-----------|---|------|
| `Content-Type` | `application/json` | 固定 |
| `X-Tenant-Id` | テナントID（数値） | ConnectRev側のテナント識別子 |
| `X-Signature` | HMAC-SHA256署名（hex） | リクエストボディの署名 |
| `X-Event-Type` | `order.completed` または `order.refunded` | イベント種別 |

### 署名の生成方法

```
HMAC-SHA256(secret, requestBody)
```

- **アルゴリズム**: HMAC-SHA256
- **secret**: テナントごとのHMACシークレット（ConnectRev管理画面で発行される文字列）
- **対象データ**: HTTPリクエストボディ全体（JSON文字列そのまま）
- **出力**: 16進数（hex）文字列

### 署名生成の実装例

#### Node.js
```javascript
const crypto = require('crypto');

function generateSignature(secret, body) {
  return crypto
    .createHmac('sha256', secret)
    .update(body) // bodyはJSON.stringify()済みの文字列
    .digest('hex');
}

// 使用例
const body = JSON.stringify(payload);
const signature = generateSignature(hmacSecret, body);
// ヘッダーに X-Signature: {signature} を設定
```

#### PHP
```php
function generateSignature(string $secret, string $body): string {
    return hash_hmac('sha256', $body, $secret);
}

// 使用例
$body = json_encode($payload, JSON_UNESCAPED_UNICODE);
$signature = generateSignature($hmacSecret, $body);
// ヘッダーに X-Signature: $signature を設定
```

#### Python
```python
import hmac
import hashlib
import json

def generate_signature(secret: str, body: str) -> str:
    return hmac.new(
        secret.encode('utf-8'),
        body.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()

# 使用例
body = json.dumps(payload, ensure_ascii=False)
signature = generate_signature(hmac_secret, body)
# ヘッダーに X-Signature: {signature} を設定
```

---

## ペイロード仕様

### 注文完了（order.completed）

```json
{
  "event_type": "order.completed",
  "order": {
    "order_id": "ORD-20260301-001",
    "product_code": "PRODUCT_A",
    "customer": {
      "email": "customer@example.com",
      "name": "山田 太郎"
    },
    "total_amount": 12800,
    "currency": "JPY",
    "promo_code": "PARTNER123"
  }
}
```

| フィールド | 型 | 必須 | 説明 |
|-----------|---|------|------|
| `event_type` | string | ○ | 固定値 `order.completed` |
| `order.order_id` | string | ○ | 注文ID（ユニーク。冪等性キーとして使用） |
| `order.product_code` | string | ○ | 商品コード（ConnectRev側のプロダクトコードと一致させる） |
| `order.customer.email` | string | ○ | 顧客メールアドレス（パートナー帰属の照合に使用） |
| `order.customer.name` | string | △ | 顧客名（任意だが推奨） |
| `order.total_amount` | number | ○ | 注文金額（税込、整数。単位: 円） |
| `order.currency` | string | △ | 通貨コード（デフォルト: JPY） |
| `order.promo_code` | string | △ | プロモコード（パートナーのプロモコード経由の帰属に使用） |

### 返金処理（order.refunded）

```json
{
  "event_type": "order.refunded",
  "refund": {
    "refund_id": "REF-20260305-001",
    "product_code": "PRODUCT_A",
    "customer": {
      "email": "customer@example.com"
    },
    "refund_amount": 12800,
    "original_order_id": "ORD-20260301-001",
    "reason": "商品不良"
  }
}
```

| フィールド | 型 | 必須 | 説明 |
|-----------|---|------|------|
| `event_type` | string | ○ | 固定値 `order.refunded` |
| `refund.refund_id` | string | ○ | 返金ID（ユニーク。冪等性キーとして使用） |
| `refund.product_code` | string | ○ | 商品コード |
| `refund.customer.email` | string | ○ | 顧客メールアドレス |
| `refund.refund_amount` | number | ○ | 返金金額（整数。単位: 円） |
| `refund.original_order_id` | string | ○ | 元の注文ID（注文と返金の紐付けに使用） |
| `refund.reason` | string | △ | 返金理由（任意） |

---

## ESCMS側の必要な設定項目（管理画面）

ESCMS管理画面にWebhook送信設定UIを追加する。テナント（ECショップ）ごとに以下を設定可能にする。

| 設定項目 | 型 | 説明 |
|---------|---|------|
| Webhook URL | string | 送信先URL（例: `https://xxx.replit.app/v1/webhooks/escms`） |
| HMAC Secret | string | 署名用シークレット（ConnectRevから発行） |
| テナントID | number | ConnectRev側のテナントID |
| 有効/無効 | boolean | Webhook送信のON/OFF |
| 送信対象イベント | checkbox | `order.completed` / `order.refunded` |

---

## 実装要件

### 1. Webhook送信処理

- 注文完了時・返金処理時に非同期でHTTP POSTを送信する
- メインの注文処理・返金処理をブロックしないこと（非同期 or キュー処理）
- タイムアウト: 10秒
- リトライ: 失敗時に最大3回、指数バックオフ（1秒→4秒→16秒）

### 2. 送信ログ

以下をDBに記録する。

| カラム | 型 | 説明 |
|-------|---|------|
| id | serial | 主キー |
| tenant_id | integer | テナントID |
| event_type | varchar | イベント種別 |
| order_id | varchar | 注文ID or 返金ID |
| webhook_url | text | 送信先URL |
| request_body | jsonb | 送信したペイロード |
| response_status | integer | HTTPステータスコード（null=送信失敗） |
| response_body | text | レスポンスボディ |
| error_message | text | エラーメッセージ（失敗時） |
| retry_count | integer | リトライ回数 |
| sent_at | timestamp | 送信日時 |

### 3. 管理画面

- Webhook設定画面（URL・Secret・テナントIDの入力フォーム）
- 送信ログ一覧画面（直近100件、ステータスフィルタ）
- 手動再送ボタン（失敗した送信を再実行）
- テスト送信ボタン（ダミーデータで動作確認）

### 4. product_code のマッピング

- ESCMS内の商品にConnectRev側のプロダクトコードを紐付ける仕組みが必要
- 方法A: 商品マスタにproduct_code列を追加（推奨）
- 方法B: 別テーブルでマッピングを管理
- product_codeが未設定の商品はWebhook送信をスキップする

### 5. promo_code の送信

- 注文時にプロモコード（クーポンコード）が使用された場合、`order.promo_code` に設定して送信する
- プロモコードが未使用の場合は `null` またはフィールド自体を省略

---

## ConnectRev側の処理フロー（参考情報）

ESCMS開発者がConnectRev側の動作を理解するための参考情報。

```
ESCMS → POST /v1/webhooks/escms → ConnectRev

1. HMAC署名検証（X-Signature ヘッダー）
2. event_type に基づいてフィールドマッピングを適用
3. 冪等性チェック（order_id / refund_id で重複排除）
4. イベント登録（event_ledger テーブル）
5. パートナー帰属照合（customer.email またはpromo_code）
6. コミッション計算（テナント設定のルールに基づく）
7. 返金の場合: コミッションのクローバック（自動取消）
```

### 正常レスポンス（201 Created）
```json
{
  "event": { "id": 123, "eventType": "purchase_completed", ... },
  "attribution": { "partnerId": 5, ... },
  "commission": { "amount": 1280, ... }
}
```

### 重複レスポンス（200 OK）
```json
{
  "message": "重複イベント",
  "event": { "id": 123, ... }
}
```

### エラーレスポンス（400/401/500）
```json
{
  "message": "エラーメッセージ"
}
```

---

## テスト手順

### 1. 接続テスト

```bash
curl -X POST https://{ConnectRevドメイン}/v1/webhooks/escms \
  -H "Content-Type: application/json" \
  -H "X-Tenant-Id: {テナントID}" \
  -H "X-Event-Type: order.completed" \
  -H "X-Signature: {HMAC署名}" \
  -d '{
    "event_type": "order.completed",
    "order": {
      "order_id": "TEST-001",
      "product_code": "PRODUCT_A",
      "customer": {
        "email": "test@example.com",
        "name": "テストユーザー"
      },
      "total_amount": 5000,
      "currency": "JPY"
    }
  }'
```

期待されるレスポンス: `201 Created`

### 2. 冪等性テスト

同じ `order_id` で2回送信し、2回目が `200 OK`（重複イベント）になることを確認。

### 3. 返金テスト

注文完了後に対応する `original_order_id` で返金イベントを送信し、ConnectRev側でコミッションが取消されることを確認。

### 4. 署名検証テスト

不正な署名で送信し、`401 Unauthorized` が返ることを確認。

---

## スケジュール目安

| フェーズ | 内容 | 工数目安 |
|---------|------|---------|
| 1 | DB設計・Webhook送信基盤 | 2-3日 |
| 2 | 管理画面UI | 2-3日 |
| 3 | product_codeマッピング | 1日 |
| 4 | 結合テスト・動作確認 | 1-2日 |
| 合計 | | 6-9日 |

---

## 注意事項

- Webhook送信はメインの注文処理をブロックしないこと
- HMAC Secretは平文保存しない（暗号化保存を推奨）
- 本番環境ではHTTPS必須
- order_idの一意性を保証すること（ConnectRev側で冪等性キーとして使用）
- 金額は整数（円単位）で送信すること（小数点を含めない）
- テナントIDはConnectRev管理画面で発行される数値を使用
