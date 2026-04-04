# CommitRev 連携ガイド

> 最終更新: 2026-04-05  
> 対象システム: ESCMS（Ecommerce Strategic Control Management System）

---

## 目次

1. [CommitRevとは（ESCMSとの関係）](#1-commitrevとはescmsとの関係)
2. [CommitRevに設定すべきプロダクト・料金・報酬率](#2-commitrevに設定すべきプロダクト料金報酬率)
3. [ESCMS管理画面での設定項目](#3-escms管理画面での設定項目)
4. [ESCMSが送信するWebhookヘッダー仕様](#4-escmsが送信するwebhookヘッダー仕様)
5. [全イベント一覧とペイロード構造](#5-全イベント一覧とペイロード構造)
6. [報酬フロー（無料登録→ストア接続→有料プラン移行）](#6-報酬フロー無料登録ストア接続有料プラン移行)
7. [キャンペーン別プロダクトコードの運用](#7-キャンペーン別プロダクトコードの運用)
8. [注意事項](#8-注意事項)
9. [アーキテクチャ詳細・実装ファイル一覧](#9-アーキテクチャ詳細実装ファイル一覧)
10. [CommitRev APIエンドポイントリファレンス](#10-commitrev-apiエンドポイントリファレンス)
11. [CommitRevテナント設定手順](#11-commitrevテナント設定手順)
12. [トラブルシューティング](#12-トラブルシューティング)

---

## 1. CommitRevとは（ESCMSとの関係）

CommitRevはパートナー紹介（アフィリエイト）のトラッキングと報酬管理を行う外部SaaSです。ESCMSは注文完了・プランアップグレード・資料請求など、報酬に関連するイベントが発生した際にCommitRevへWebhookで通知します。

```
[ESCMS] → Webhook（POST）→ [CommitRev]
          イベント発生時に自動送信
```

送信はESCMSの管理画面（CommitRev連携ページ）で設定・有効化します。

---

## 2. CommitRevに設定すべきプロダクト・料金・報酬率

### プラン料金（ESCMSの現行価格）

| プラン | 月額（税別） | 備考 |
|---|---|---|
| Freeプラン | ¥0 | 24機能すべて無料 |
| **Standardプラン** | **¥9,800** | 詳細利益分析・LTV・在庫最適化など |
| **Proプラン** | **¥29,800** | Decision OS・AI分析・シミュレーション含む |

> ソース: `server/services/stripe-service.ts` の `PLAN_PRICES_JPY`

---

### アフィリエイト報酬設定（CommitRevに登録する値）

#### 成果報酬（一回限り）

| 条件 | 報酬額 |
|---|---|
| ASP接続完了（1件） | **¥10,000** |

#### 継続報酬（毎月）

紹介先が有料プランを継続している限り、毎月末締めで発生。

| プラン | 月額 | 継続報酬（月額の20%） |
|---|---|---|
| Standardプラン | ¥9,800/月 | **¥1,960/月** |
| Proプラン | ¥29,800/月 | **¥5,960/月** |

- 支払いサイクル: **毎月末締め・翌々月10日払い**
- 最低支払額: **¥15,000以上**（未達分は翌月繰越）

#### 達成ボーナス（累計承認件数ベース、各1回限り）

各マイルストーン到達時に1回限り支払われます。月間リセットなし。

| 累計承認件数 | 通常報酬（累計） | ボーナス | 累計合計 |
|---|---|---|---|
| 3件 ★ | ¥30,000 | **¥5,000** | ¥35,000 |
| 5件 ★★ | ¥50,000 | **¥10,000** | ¥65,000 |
| 10件 ★★★ | ¥100,000 | **¥30,000** | ¥145,000 |
| 20件 ★★★★ | ¥200,000 | **¥100,000** | ¥345,000 |

> 累計合計はすべてのボーナスを含む累積値。例: 20件到達時 = 通常報酬¥200,000 + 全ボーナス合計¥145,000 = ¥345,000

#### キャンペーン特典（初年度継続報酬 50%上乗せ）

キャンペーン期間中に初回無料登録が完了した案件は、**初年度の継続報酬が50%増しで適用**されます。

| 条件 | 適用 |
|---|---|
| 対象パートナー | 新規・既存どちらも対象 |
| 帰属時点 | 初回無料登録時点で帰属固定 |
| 初年度継続報酬（Standard） | ¥2,940/月（通常¥1,960の1.5倍） |
| 初年度継続報酬（Pro） | ¥8,940/月（通常¥5,960の1.5倍） |
| 2年目以降 | 通常継続報酬（¥1,960/月 または ¥5,960/月）に移行 |

> CommitRev側でプロダクトコードごとに継続報酬率を設定する運用。キャンペーン期間・対象プロダクトコードはCommitRev管理画面で管理します。

---

### CommitRevに登録するプロダクトコード例

| 用途 | プロダクトコード（推奨） | 備考 |
|---|---|---|
| 汎用（デフォルト） | `escms` | キャンペーン未設定時の自動フォールバック |
| Standardプランアップセル | `escms_standard` | plan_conversionイベント用 |
| Proプランアップセル | `escms_pro` | plan_conversionイベント用 |

> プロダクトコードは任意の文字列で構いません。ESCMS管理画面の「アップセル用プロダクトコード」に入力した値がそのまま`plan_conversion`イベントで送信されます。

---

## 3. ESCMS管理画面での設定項目

管理画面の **CommitRev連携ページ**（サイドバー → システム → CommitRev連携）で以下を設定します。

| 設定項目 | 値・説明 |
|---|---|
| エンドポイントURL | `https://commitrev.com/v1/webhooks/escms`（デフォルト値） |
| テナントID | CommitRevのダッシュボード/URLから確認 |
| HMAC秘密鍵 | CommitRevの「APIキー管理」からコピー（AES-256-GCMで暗号化保存） |
| 連携有効/無効 | 無効にするとすべてのイベント送信が停止 |
| 送信対象イベント | 下記イベント一覧から選択（チェックボックス） |
| アップセル用プロダクトコード | `plan_conversion`イベントを有効にした場合のみ表示 |

---

## 4. ESCMSが送信するWebhookヘッダー仕様

ESCMSにはイベントの種類によって**2つの送信経路**があり、付与されるHTTPヘッダーが異なります。

### 経路A: `/v1/webhooks/escms`（注文系イベント）

`order.completed` / `order.refunded` で使用されます。

| ヘッダー名 | 内容 |
|---|---|
| `Content-Type` | `application/json` |
| `X-Signature` | HMAC-SHA256署名（リクエストボディのハッシュ値） |
| `X-Tenant-Id` | ESCMS管理画面で設定したテナントID |
| `X-Event-Type` | イベント種別（例: `order.completed`） |

### 経路B: `/v1/events`（その他イベント）

`plan_conversion` / `lead_created` / `contract_signed` / `activation` で使用されます。

| ヘッダー名 | 内容 |
|---|---|
| `Content-Type` | `application/json` |
| `X-Signature` | HMAC-SHA256署名（リクエストボディのハッシュ値） |
| `X-Tenant-Id` | ESCMS管理画面で設定したテナントID |

> **注意**: 経路Bには `X-Event-Type` ヘッダーは付与されません。イベント種別はボディの `event_type` フィールドで識別します。

---

### HMAC署名の生成方法

```
signature = HMAC-SHA256(hmac_secret, JSON.stringify(request_body))
```

`Authorization: Bearer` ヘッダーは使用しません。認証はHMAC署名で行います。

---

## 5. 全イベント一覧とペイロード構造

### イベント一覧

| イベント名 | 送信経路 | 発火タイミング | デフォルト送信 | 実装ファイル |
|---|---|---|---|---|
| `order.completed` | `/v1/webhooks/escms` | Stripe決済完了時 | ✅ | `stripe-service.ts` |
| `order.refunded` | `/v1/webhooks/escms` | 返金処理時 | ✅ | `stripe-service.ts` |
| `plan_conversion` | `/v1/events` | Standard/Proへのアップグレード時 | — | `stripe-service.ts`, `admin-routes.ts`, `platform-routes.ts` |
| `lead_created` | `/v1/events` | ① 申込みフォーム送信時（全種別）<br>② 問い合わせフォームの type が `document_request`（資料請求）の場合のみ | — | `application-routes.ts`, `platform-routes.ts` |
| `contract_signed` | `/v1/events` | ① 管理者が申込みを承認してアカウントを作成した時<br>② LP問い合わせのステータスを `contracted` に変更した時 | — | `application-routes.ts`, `lp-routes.ts` |
| `activation` | `/v1/events` | 初回ストア接続・アクティベーション時 | — | `store-routes.ts` |

> **`lead_created` の注意**: 問い合わせフォームからの送信は type が `document_request`（資料請求）の場合のみ発火します。通常のお問い合わせ（`consultation` など）では発火しません。
>
> **`contract_signed` の注意**: 問い合わせ・申込みの送信時には発火しません。管理者が明示的に「成約」操作を行った時のみ送信されます。

---

### 各イベントのペイロード

#### `order.completed`（経路A: `/v1/webhooks/escms`）

```json
{
  "event_type": "order.completed",
  "order": {
    "order_id": "ord_xxxxxxxx",
    "product_code": "escms",
    "customer": {
      "email": "customer@example.com",
      "name": "山田 太郎"
    },
    "total_amount": 9800,
    "currency": "JPY",
    "promo_code": null
  }
}
```

#### `order.refunded`（経路A: `/v1/webhooks/escms`）

```json
{
  "event_type": "order.refunded",
  "refund": {
    "refund_id": "ref_xxxxxxxx",
    "product_code": "escms",
    "customer": {
      "email": "customer@example.com"
    },
    "refund_amount": 9800,
    "original_order_id": "ord_xxxxxxxx",
    "reason": "顧客都合による返金"
  }
}
```

#### `plan_conversion`（経路B: `/v1/events`）

```json
{
  "event_type": "plan_conversion",
  "idempotency_key": "plan_org-id_1712345678900",
  "event_time": "2026-04-04T00:00:00.000Z",
  "product_code": "escms_pro",
  "payload": {
    "plan_type": "pro",
    "previous_plan_type": "free"
  }
}
```

#### `lead_created`（経路B: `/v1/events`）

```json
{
  "event_type": "lead_created",
  "idempotency_key": "app_12345",
  "event_time": "2026-04-04T00:00:00.000Z",
  "product_code": "escms",
  "payload": {
    "application_id": "12345",
    "company_name": "株式会社サンプル",
    "email": "contact@example.com"
  }
}
```

#### `contract_signed`（経路B: `/v1/events`）

**① 申込みフォームから管理者がアカウント作成（成約）した場合**

```json
{
  "event_type": "contract_signed",
  "idempotency_key": "contract_12345",
  "event_time": "2026-04-04T00:00:00.000Z",
  "product_code": "escms",
  "payload": {
    "application_id": "12345",
    "company_name": "株式会社サンプル",
    "email": "contact@example.com",
    "organization_id": "org-xxxx",
    "user_id": "user-xxxx"
  }
}
```

**② LP問い合わせのステータスを `contracted` に変更した場合**

```json
{
  "event_type": "contract_signed",
  "idempotency_key": "inquiry_contract_12345",
  "event_time": "2026-04-04T00:00:00.000Z",
  "product_code": "escms",
  "payload": {
    "inquiry_id": "12345",
    "company_name": "株式会社サンプル",
    "email": "contact@example.com",
    "contact_name": "山田 太郎",
    "contracted_at": "2026-04-04T00:00:00.000Z"
  }
}
```

#### `activation`（経路B: `/v1/events`）

```json
{
  "event_type": "activation",
  "idempotency_key": "activation_org-xxxx",
  "event_time": "2026-04-04T00:00:00.000Z",
  "product_code": "escms",
  "payload": {
    // ストア情報など
  }
}
```

---

### リトライ仕様（経路Aのみ）

自動リトライは経路A（`/v1/webhooks/escms`）の `order.completed` / `order.refunded` にのみ実装されています。経路B（`/v1/events`）のイベントには自動リトライはありません。

| リトライ回数 | 待機時間 |
|---|---|
| 1回目 | 1秒後 |
| 2回目 | 4秒後 |
| 3回目 | 16秒後 |

4xx エラー（クライアントエラー）は即座に失敗とみなし、リトライしません。

### 手動再送

管理画面の「送信ログ」から手動再送が可能です。ただし、**手動再送は管理画面で設定したエンドポイントURL（デフォルト: `/v1/webhooks/escms`）経由で送信されます**。経路Bのイベント（`plan_conversion` / `lead_created` / `contract_signed` / `activation`）をログから再送する場合も、実際の送信先は設定済みエンドポイントURL（通常 `/v1/webhooks/escms`）になります。エンドポイントURLをカスタマイズしている場合はその設定値が使われます。

---

## 6. 報酬フロー（無料登録→ストア接続→有料プラン移行）

### イベント発火タイミングの整理

| ユーザー/管理者の行動 | CommitRevへ送信されるイベント | 実装箇所 |
|---|---|---|
| 会員登録（無料） | **なし** | — |
| 初回ストア接続 | `activation` | `store-routes.ts` |
| 申込みフォーム送信（全種別） | `lead_created` | `application-routes.ts` |
| 問い合わせフォーム送信（`document_request` 型のみ） | `lead_created` | `platform-routes.ts` |
| 問い合わせフォーム送信（通常お問い合わせ/`consultation`） | **なし** | — |
| 管理者が申込みを承認・アカウント作成 | `contract_signed` | `application-routes.ts` |
| 管理者がLP問い合わせを `contracted` に変更 | `contract_signed` | `lp-routes.ts` |
| Standard/Proへのアップグレード（Stripe） | `plan_conversion` | `stripe-service.ts`（Webhook） |
| 管理者が手動でプラン変更 | `plan_conversion` | `admin-routes.ts`, `platform-routes.ts` |

### 報酬フローの全体像

```
[ アフィリエイターが紹介リンクを共有 ]
          ↓
[ 紹介先が無料登録 ]
          → CommitRevイベントは発生しない
          ↓
[ 初回ストア接続（activation）]
          → CommitRevへ activation イベント送信
          → ※ CommitRevがactivationに報酬を設定している場合のみ報酬発生
          ↓
[ 資料請求フォーム送信（lead_created）]
          → CommitRevへ lead_created イベント送信
          ↓
[ 管理者が成約処理（contract_signed）]
          → CommitRevへ contract_signed イベント送信
          → ASP接続完了確認 → 成果報酬 ¥10,000 発生（CommitRev側で管理）
          ↓
[ Standard/Proにアップグレード（plan_conversion）]
          → CommitRevへ plan_conversion イベント送信
          → CommitRevが継続報酬の計算を開始
          ↓
[ 毎月末締め ]
          → Standard継続: ¥1,960/月
          → Pro継続: ¥5,960/月
          → 翌々月10日払い
          ↓
[ プランをFreeに変更 or 解約 ]
          → 継続報酬終了（復活なし）
```

---

## 7. キャンペーン別プロダクトコードの運用

ESCMS管理画面では**キャンペーン**を複数登録できます。キャンペーンごとに異なるプロダクトコードと対象イベントを設定することで、アフィリエイター別・施策別のトラッキングが可能です。

### 対象イベント（重要）

キャンペーンのプロダクトコード振り分けは、`sendCommitRevEvent` 関数を経由するイベントのみに適用されます。

| イベント | キャンペーン対象 | 備考 |
|---|---|---|
| `activation` | ✅ 対象 | |
| `lead_created` | ✅ 対象 | |
| `contract_signed` | ✅ 対象 | |
| `plan_conversion` | ❌ **対象外** | `sendPlanConversionEvent` 関数を使用。管理画面の「アップセル用プロダクトコード」が直接使われる |
| `order.completed` | ❌ **対象外** | `sendOrderCompletedWebhook` 関数を使用。経路A固定 |
| `order.refunded` | ❌ **対象外** | `sendOrderRefundedWebhook` 関数を使用。経路A固定 |

### 優先順位（対象イベントのみ）

```
キャンペーン設定あり（マッチするキャンペーンが存在する場合）
  → キャンペーンのプロダクトコードを使用して /v1/events に送信
  → 複数キャンペーンがマッチした場合は全件送信

キャンペーン設定なし（マッチするキャンペーンがない場合）
  → フォールバックとして product_code: "escms" を使用して /v1/events に送信
```

### キャンペーン設定例

| キャンペーン名 | プロダクトコード | 対象イベント |
|---|---|---|
| 一般紹介キャンペーン2026 | `escms_2026_q2` | `activation`, `lead_created`, `contract_signed` |
| プランアップセル | `escms_pro` | `plan_conversion` |

---

## 8. 注意事項

### CommitRev設定前に発生したイベントは送信されない

**設定完了以前に起きたイベント（ストア接続、資料請求など）は、後から遡って送信されません。**

例:
- ユーザーが無料登録 → ストア接続（`activation`） → その後CommitRev設定
  - → `activation` イベントは送信されていないため報酬の計算対象外

CommitRevの設定は**できるだけ早い段階で完了させてください。**

---

### `contract_signed` の発火条件について

`contract_signed` は問い合わせ・申込みの**送信時には発火しません**。以下の操作を管理者が行った時のみ送信されます：

- 申込み管理画面 → 申込みを承認してアカウントを作成（組織・ユーザー作成）
- LP問い合わせ管理 → 問い合わせのステータスを `contracted`（成約）に変更

---

### HMAC秘密鍵の取り扱い

- ESCMS内部でAES-256-GCMにより暗号化保存されます
- CommitRev管理画面の「APIキー管理」から取得した値を設定してください
- 秘密鍵は変更後の確認画面では再表示されません（設定済みバッジのみ表示）

---

### テスト送信

設定保存後は必ず「Webhookテスト送信」ボタンで疎通確認を行ってください。  
テスト送信は `order.completed` イベント（ダミーデータ）を経路A（`/v1/webhooks/escms`）で送信します。

---

### `plan_conversion` の注意点

- `plan_conversion` イベントを有効にした場合、**アップセル用プロダクトコード**の入力が必須です
- プロダクトコードが未設定の場合、イベントは送信されません（エラーログに記録）
- Stripe Webhook・管理者による手動プラン変更・管理画面からの直接変更、いずれの経路でも `plan_conversion` が発火します

---

## 9. アーキテクチャ詳細・実装ファイル一覧

### イベント送信フロー

```
ESCMSイベント発生
  │
  ▼
sendCommitRevEvent(eventType, idempotencyKey, payload)
  │
  ├─ アクティブなconfigを取得（isActive=true の commitrev_configs）
  │
  ├─ キャンペーン照合
  │     ├─ マッチあり → 各キャンペーンの productCode で送信（複数可）
  │     │               idempotencyKey は {元のキー}_{campaignId} で一意化
  │     └─ マッチなし → enabledEvents チェック → デフォルト productCode "escms" で送信
  │
  └─ CommitRev API POST /v1/events
```

### データモデル

#### `commitrev_configs`（基本設定・組織ごと）

| カラム | 型 | 説明 |
|---|---|---|
| `id` | varchar (UUID) | 主キー |
| `organizationId` | varchar | 組織ID（FK） |
| `endpointUrl` | text | CommitRev APIエンドポイント |
| `tenantId` | text | CommitRevテナントID |
| `hmacSecret` | text | HMAC署名シークレット（AES-256-GCM暗号化保存） |
| `enabledEvents` | text[] | 有効イベント一覧（レガシー用フォールバック） |
| `upsellProductCode` | text | plan_conversion 用プロダクトコード |
| `isActive` | boolean | 連携の有効/無効 |

#### `commitrev_campaigns`（キャンペーン・複数設定対応）

| カラム | 型 | 説明 |
|---|---|---|
| `id` | varchar (UUID) | 主キー |
| `configId` | varchar | 親configのID（FK・cascade） |
| `name` | text | キャンペーン名（表示用） |
| `productCode` | text | CommitRevプロダクトコード |
| `enabledEvents` | text[] | このキャンペーンが対象とするイベント一覧 |
| `isActive` | boolean | キャンペーンの有効/無効 |

#### `commitrev_event_logs`（送信ログ）

| カラム | 型 | 説明 |
|---|---|---|
| `id` | varchar (UUID) | 主キー |
| `organizationId` | varchar | 組織ID |
| `eventType` | text | 送信したイベント種別 |
| `idempotencyKey` | text | 冪等キー |
| `statusCode` | integer | HTTP応答コード |
| `responseBody` | text | CommitRevからの応答 |
| `createdAt` | timestamp | 送信日時 |

### 実装ファイル一覧

| ファイル | 役割 |
|---|---|
| `shared/schema.ts` | DBスキーマ定義（commitrev_configs / commitrev_campaigns / commitrev_event_logs） |
| `server/lib/commitrev-helper.ts` | イベント送信共通ヘルパー（キャンペーン照合ロジック） |
| `server/services/commitrev-service.ts` | CommitRev API呼び出し・Webhook送信・ログ記録 |
| `server/routes/commitrev-routes.ts` | 設定・キャンペーン・ログ管理のAPIルート |
| `server/storage.ts` | DB CRUD（getCommitrevCampaigns / createCommitrevCampaign 等） |
| `client/src/pages/commitrev-settings.tsx` | 管理UI（設定・キャンペーン管理・送信ログ） |

### 冪等性

同一の `idempotencyKey` で重複送信されてもCommitRev側で1回として処理されます。キャンペーン複数マッチ時は `{key}_{campaignId}` でキャンペーンごとに独立した冪等キーを使います。

---

## 10. CommitRev APIエンドポイントリファレンス

CommitRevが提供するAPIエンドポイント（ESCMS側から呼び出す先）の仕様です。

### POST `/v1/track` — クリックトラッキング

パートナー紹介のクリックを記録します。

| フィールド | 必須/任意 | 説明 |
|---|---|---|
| `token` | 必須 | パートナー紹介トークン |
| `tenant_id` | 任意 | テナントID |
| `landing_url` | 任意 | ランディングURL |

### POST `/v1/events` — イベント記録（経路B）

`plan_conversion` / `lead_created` / `contract_signed` / `activation` で使用。

| フィールド | 必須/任意 | 説明 |
|---|---|---|
| `event_type` | 必須 | イベント種別 |
| `idempotency_key` | 必須 | 重複防止キー（文字列） |
| `product_code` | 必須 | CommitRevプロダクトコード |
| `event_time` | 任意 | ISO8601形式 |
| `payload` | 任意 | イベント固有データ（JSON） |

### POST `/v1/webhooks/{systemCode}` — Webhook受信（経路A）

`order.completed` / `order.refunded` で使用。`systemCode` は通常 `escms`。

### HMAC-SHA256 署名検証コード例

#### Node.js

```typescript
import crypto from "crypto";
const signature = crypto
  .createHmac("sha256", HMAC_SECRET)
  .update(JSON.stringify(body))
  .digest("hex");
// X-Signature ヘッダーと比較
```

#### Python

```python
import hmac, hashlib, json
body_str = json.dumps(payload)
signature = hmac.new(SECRET_KEY.encode(), body_str.encode(), hashlib.sha256).hexdigest()
```

#### curl（テスト用）

```bash
SIGNATURE=$(echo -n '{"event_type":"activation"}' | openssl dgst -sha256 -hmac "$HMAC_SECRET" | awk '{print $2}')
curl -X POST https://commitrev.com/v1/events \
  -H "Content-Type: application/json" \
  -H "X-Signature: $SIGNATURE" \
  -H "X-Tenant-Id: $TENANT_ID" \
  -d '{"event_type":"activation","idempotency_key":"test_001","product_code":"escms"}'
```

### ESCMS管理画面 APIルート

| メソッド | パス | 説明 |
|---|---|---|
| `GET` | `/api/commitrev/config` | 現在の設定を取得 |
| `PUT` | `/api/commitrev/config` | 設定を保存・更新 |
| `DELETE` | `/api/commitrev/config` | 設定を削除 |
| `POST` | `/api/commitrev/test` | 接続テスト（ダミーイベント送信） |
| `POST` | `/api/commitrev/test-webhook` | Webhookテスト |
| `GET` | `/api/commitrev/logs` | 送信ログ一覧（最大200件） |
| `POST` | `/api/commitrev/retry/:logId` | 失敗ログの手動再送 |
| `GET` | `/api/commitrev/campaigns` | キャンペーン一覧 |
| `POST` | `/api/commitrev/campaigns` | キャンペーン作成 |
| `PUT` | `/api/commitrev/campaigns/:id` | キャンペーン更新 |
| `DELETE` | `/api/commitrev/campaigns/:id` | キャンペーン削除 |

---

## 11. CommitRevテナント設定手順

ESCMSをCommitRevに登録する際の手順です。

### ステップ1: テナント企業登録

CommitRev管理画面 `/tenant` にシステム管理者のメールアドレスとパスワードでログインします。ダッシュボードでプロダクト数・パートナー数・報酬合計額を確認できます。

### ステップ2: APIキーの確認

1. サイドバー「APIキー管理」を開く
2. HMAC秘密鍵をコピーし、ESCMS管理画面の「HMAC秘密鍵」欄に貼り付ける
3. 鍵が漏洩した場合は「再生成」（レート制限: 1時間に5回まで）

### ステップ3: プロダクト登録

「プロダクト管理」からESCMSを登録します。

| 設定項目 | 推奨値 |
|---|---|
| プロダクト名 | ESCMS（またはESCMS Standard / ESCMS Pro） |
| 初回報酬額 | ¥10,000 |
| 継続報酬率 | 20%（Standard: ¥1,960/月、Pro: ¥5,960/月） |
| キャンペーン中の継続報酬率 | 30%（初年度50%上乗せ適用時） |
| プロダクトコード | `escms`（汎用）、`escms_standard`、`escms_pro` |

### ステップ4: Webhook設定

「Webhook設定」から新規作成します。

| 設定項目 | 値 |
|---|---|
| システム名 | ESCMS |
| システムコード | `escms` |
| エンドポイントURL | 自動設定: `/v1/webhooks/escms` |

### ステップ5: フィールドマッピング設定

| ソースイベント | ターゲットイベント | productCode マッピング |
|---|---|---|
| `order.completed` | `order.completed` | `$.order.product_code` → `product_code` |
| `order.refunded` | `order.refunded` | `$.refund.product_code` → `product_code` |

### ステップ6: テスト送信

ESCMS管理画面「CommitRev連携」→「Webhookテスト送信」でダミーの `order.completed` が送信されます。CommitRevのWebhookログで受信を確認します。

---

## 12. トラブルシューティング

### Webhookが送信されない

| 確認事項 | 確認方法 |
|---|---|
| CommitRev連携が有効か | ESCMS管理画面「CommitRev連携」→ 有効スイッチがONか |
| 対象イベントが有効か | 送信対象イベントにチェックが入っているか |
| `plan_conversion` のプロダクトコード | アップセル用プロダクトコードが空でないか |
| ストア接続済みか（activation） | 組織が初回ストア接続を完了しているか（2回目以降は送信されない） |

### テスト送信が失敗する

| HTTPステータス | 原因 | 対処法 |
|---|---|---|
| 401 | HMAC秘密鍵またはテナントIDが不正 | CommitRev管理画面で正しい値を確認 |
| 400 | ペイロードの形式が不正 | ESCMS最新バージョンかを確認 |
| 500 | CommitRev側のサーバーエラー | 時間をおいて再試行 |
| タイムアウト | ネットワーク接続の問題 | エンドポイントURLのドメインを確認 |

### ログの見方

ESCMS管理画面「CommitRev連携」下部の送信ログで確認できます。

| 列 | 説明 |
|---|---|
| 日時 | 送信日時（JST） |
| イベント種別 | order.completed / lead_created 等 |
| ステータス | 成功（緑）/ 失敗（赤） |
| HTTPステータス | CommitRevからの応答コード |
| 再送 | 失敗ログの手動再送ボタン |

> **注意**: 手動再送は設定済みエンドポイントURL（通常 `/v1/webhooks/escms`）経由で送信されます。経路Bのイベントをログから再送する場合も、実際の送信先は `/v1/webhooks/escms` になります。

### 不正対策・帰属ルール

| ルール | 内容 |
|---|---|
| 帰属固定 | 初回無料登録時点で帰属パートナーを固定。以降の変更不可 |
| 重複登録 | 同一企業の2回目以降の登録は報酬対象外（`activation` の2回目は送信されない） |
| 自己申込み | パートナー本人またはその関係者の申込みは承認取消対象 |
| 既存顧客 | すでにESCMSと接点がある企業は報酬対象外 |
| 不正発覚時 | 支払済み報酬も返還請求の対象となります |
