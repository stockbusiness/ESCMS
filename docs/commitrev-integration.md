# CommitRev 連携 設計・設定ガイド

## 概要

CommitRevは、ESCMSの営業フロー（資料請求→面談→成約→ASP接続）を計測・追跡するための外部SaaS連携です。  
ESCMSで発生したユーザーアクション（注文・成約・プランアップグレード等）をイベントとしてCommitRevのAPIへ送信し、営業キャンペーンの成果計測や成果報酬の自動算出に利用します。

---

## アーキテクチャ

```
ESCMSイベント発生
  │
  ▼
sendCommitRevEvent(eventType, idempotencyKey, payload)
  │
  ├─ アクティブなconfigを取得
  │
  ├─ キャンペーン照合
  │     ├─ マッチあり → 各キャンペーンのproductCodeで送信（複数可）
  │     └─ マッチなし → 従来のenabledEventsチェック → デフォルトproductCode "escms" で送信
  │
  └─ CommitRev API POST /event
```

---

## データモデル

### `commitrev_configs`（基本設定・組織ごと）

| カラム | 型 | 説明 |
|---|---|---|
| `id` | varchar (UUID) | 主キー |
| `organizationId` | varchar | 組織ID（FK） |
| `endpointUrl` | text | CommitRev APIエンドポイント |
| `tenantId` | text | CommitRevテナントID |
| `hmacSecret` | text | HMAC署名シークレット（暗号化保存） |
| `enabledEvents` | text[] | 有効イベント一覧（レガシー用） |
| `upsellProductCode` | text | アップセル用プロダクトコード（任意） |
| `isActive` | boolean | 連携の有効/無効 |

### `commitrev_campaigns`（キャンペーン・複数設定対応）

| カラム | 型 | 説明 |
|---|---|---|
| `id` | varchar (UUID) | 主キー |
| `configId` | varchar | 親configのID（FK・cascade） |
| `name` | text | キャンペーン名（表示用） |
| `productCode` | text | CommitRevプロダクトコード |
| `enabledEvents` | text[] | このキャンペーンが対象とするイベント一覧 |
| `isActive` | boolean | キャンペーンの有効/無効 |

### `commitrev_event_logs`（送信ログ）

| カラム | 型 | 説明 |
|---|---|---|
| `id` | varchar (UUID) | 主キー |
| `organizationId` | varchar | 組織ID |
| `eventType` | text | 送信したイベント種別 |
| `idempotencyKey` | text | 冪等キー |
| `statusCode` | integer | HTTP応答コード |
| `responseBody` | text | CommitRevからの応答 |
| `createdAt` | timestamp | 送信日時 |

---

## イベント一覧

| イベント名 | 発火タイミング | 実装場所 |
|---|---|---|
| `lead_created` | 資料請求フォーム送信時 | `application-routes.ts` / `platform-routes.ts` |
| `contract_signed` | 案件ステータスが `contracted` に変更時 | `application-routes.ts` / `lp-routes.ts` |
| `activation` | 初回ストア接続完了時（組織ごとに1回のみ） | `store-routes.ts` |
| `plan_conversion` | プランアップグレード時（Free→Standard/Pro等） | `platform-routes.ts` / `admin-routes.ts` / `stripe-service.ts` |
| `order.completed` | 受注確定・同期完了時 | `commitrev-service.ts` |
| `order.refunded` | 返金処理完了時 | `commitrev-service.ts` / `return-refund-service.ts` |

---

## イベント送信ロジック（`commitrev-helper.ts`）

```
sendCommitRevEvent(eventType, idempotencyKey, payload, options?)
```

### 処理フロー

1. **アクティブな設定を検索**  
   `commitrev_configs` から `isActive = true` の設定を1件取得。存在しない場合は何もしない。

2. **キャンペーン照合**  
   そのconfigに紐づく `commitrev_campaigns` を全件取得。  
   `isActive = true` かつ `enabledEvents` に指定イベントが含まれるキャンペーンを抽出。

3. **送信先の決定**
   - **キャンペーンあり** → マッチしたキャンペーン全件に対して個別送信  
     - idempotencyKeyは `{元のキー}_{campaignId}` で一意性を確保  
     - 各キャンペーンの `productCode` を使用
   - **キャンペーンなし（レガシー動作）**  
     - `options.checkEnabledEvents = true` の場合、configの `enabledEvents` をチェック  
     - デフォルトproductCode `"escms"` で送信

### 冪等性

同一の `idempotencyKey` で重複送信されてもCommitRev側で1回として処理されます。  
キャンペーン複数マッチ時は `{key}_{campaignId}` でキャンペーンごとに独立した冪等キーを使います。

---

## API リファレンス

すべてのエンドポイントは認証必須（セッション）。ベースパス `/api`。

### 基本設定

| メソッド | パス | 説明 |
|---|---|---|
| `GET` | `/commitrev/config` | 現在の設定を取得 |
| `PUT` | `/commitrev/config` | 設定を保存・更新 |
| `DELETE` | `/commitrev/config` | 設定を削除 |
| `POST` | `/commitrev/test` | 接続テスト（テストイベント送信） |
| `POST` | `/commitrev/test-webhook` | Webhookテスト |
| `GET` | `/commitrev/logs` | 送信ログ一覧（最大200件） |
| `POST` | `/commitrev/retry/:logId` | 失敗ログの再送 |
| `POST` | `/commitrev/send-event` | 任意イベントの手動送信 |
| `POST` | `/commitrev/track` | トラッキングピクセル送信 |

#### `PUT /commitrev/config` リクエストボディ

```json
{
  "tenantId": "12345",
  "hmacSecret": "your-secret",
  "isActive": true,
  "enabledEvents": ["order.completed", "order.refunded", "lead_created", "contract_signed", "activation", "plan_conversion"],
  "upsellProductCode": "escms-upsell"
}
```

### キャンペーン管理

| メソッド | パス | 説明 |
|---|---|---|
| `GET` | `/commitrev/campaigns` | キャンペーン一覧取得 |
| `POST` | `/commitrev/campaigns` | キャンペーン新規作成 |
| `PUT` | `/commitrev/campaigns/:id` | キャンペーン更新 |
| `DELETE` | `/commitrev/campaigns/:id` | キャンペーン削除 |

#### `POST /commitrev/campaigns` リクエストボディ

```json
{
  "name": "ASP接続キャンペーン（¥10,000）",
  "productCode": "escms-asp-10k",
  "enabledEvents": ["activation"],
  "isActive": true
}
```

---

## 設定フロー

### 1. 基本設定（初回）

1. 管理画面 → **CommitRev設定** ページを開く
2. **テナントID**（CommitRevから払い出されたID）を入力
3. **HMAC秘密鍵**を入力（初回のみ必須、以降は変更時のみ）
4. **有効イベント**を選択（レガシーモード用）
5. 保存 → 接続テストで動作確認

### 2. キャンペーン設定

1. 「キャンペーン管理」セクションで **新規キャンペーン追加**
2. **キャンペーン名**（例: `ASP接続成果報酬`）
3. **プロダクトコード**（CommitRevで設定したコード、例: `escms-asp-10k`）
4. **対象イベント**（このキャンペーンで計測するイベントを選択）
5. 保存

---

## 設定例

### ケース1: ASP接続→成果報酬（¥10,000）

```json
{
  "name": "ASP接続キャンペーン",
  "productCode": "escms-asp-10k",
  "enabledEvents": ["activation"]
}
```
ストア初回接続時に `productCode: "escms-asp-10k"` でCommitRevへ通知。

### ケース2: 成約→成果報酬

```json
{
  "name": "成約キャンペーン",
  "productCode": "escms-contract",
  "enabledEvents": ["contract_signed"]
}
```

### ケース3: プランアップグレード計測

```json
{
  "name": "プランアップセル",
  "productCode": "escms-plan-upgrade",
  "enabledEvents": ["plan_conversion"]
}
```

### ケース4: 複数キャンペーン同時運用

同一イベントに複数キャンペーンをマッチさせることが可能。  
例: `activation` イベントが発生すると、マッチするすべてのアクティブキャンペーンに個別送信。

| キャンペーン名 | productCode | 対象イベント |
|---|---|---|
| ASP接続（10月） | `escms-oct-asp` | `activation` |
| 新規成約（10月） | `escms-oct-contract` | `contract_signed` |
| プランアップ計測 | `escms-plan` | `plan_conversion` |

---

## 実装ファイル一覧

| ファイル | 役割 |
|---|---|
| `shared/schema.ts` | DBスキーマ定義（commitrev_configs / commitrev_campaigns / commitrev_event_logs） |
| `server/lib/commitrev-helper.ts` | イベント送信共通ヘルパー（キャンペーン照合ロジック） |
| `server/services/commitrev-service.ts` | CommitRev API呼び出し・Webhook送信・ログ記録 |
| `server/routes/commitrev-routes.ts` | 設定・キャンペーン・ログ管理のAPIルート |
| `server/storage.ts` | DB CRUD（getCommitrevCampaigns / createCommitrevCampaign / updateCommitrevCampaign / deleteCommitrevCampaign） |
| `client/src/pages/commitrev-settings.tsx` | 管理UI（設定・キャンペーン管理・送信ログ） |

---

## 注意事項

- **HMAC秘密鍵**はAES-256-GCMで暗号化してDBに保存（`ENCRYPTION_KEY` シークレット依存）
- `ENCRYPTION_KEY` を変更・紛失するとHMAC秘密鍵が復号不能になる
- キャンペーンが1件もない場合はレガシーの `enabledEvents` チェックにフォールバック
- キャンペーンが存在してもそのイベントにマッチしない場合はレガシー動作
- `activation` イベントは組織ごとに**初回のみ**送信（ストア接続済みチェックあり）
- `plan_conversion` イベントはプラン変更があった場合のみ送信（変化なしはスキップ）
