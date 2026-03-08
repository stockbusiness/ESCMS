# 機能公開ロードマップ仕様書（Phase 1 + Phase 2）

## 概要

ESCMSは「段階的アンロック」モデルを採用し、ユーザーの利用状況に応じて機能を順次解放する。
登録直後は9つの基盤機能（Phase 1）が即座に利用可能となり、日常の業務操作を通じて8つの高度な機能（Phase 2）が自動的にアンロックされる。

**基本方針**: EC統合は無料、経営判断は有料

- Phase 1 + Phase 2 の全17機能は無料プランに含まれる
- 有料プラン（Standard / Pro）は経営判断支援レイヤーを追加提供
- マルチテナント管理はアンロック対象外（開放しない方針）

---

## Phase 1 — 登録直後に即時解放（9機能）

アカウント作成と同時に `initializeNewOrganizationFeatures()` により自動解放される。

| featureKey    | 機能名             | 説明                                       |
|---------------|--------------------|--------------------------------------------|
| `dashboard`   | ダッシュボード     | 売上推移・注文数・在庫状況をリアルタイム表示 |
| `orders`      | 受注管理           | 16プラットフォームの注文を一元管理           |
| `connections` | マルチチャネル接続 | 各ECプラットフォームとのAPI接続・データ同期   |
| `shipments`   | 出荷管理           | 個別・一括で出荷登録、ECへ自動通知           |
| `products`    | 在庫管理・CSV取込  | 商品マスター・在庫追跡・CSV一括取込          |
| `members`     | メンバー管理       | 4段階ロールでアクセス権限を最適化            |
| `support`     | サポートチケット   | アプリ内からサポートに問い合わせ             |
| `manual`      | マニュアル・FAQ    | 30セクション以上の包括的なガイド             |
| `sync_logs`   | 同期ログ           | データ同期の実行履歴・エラーを確認           |

---

## Phase 2 — 行動ベースのアンロック（8機能）

ユーザーの日常操作が自動的にアンロック条件のトリガーとなる。条件達成時にアプリ内通知で知らせる。

| featureKey         | 機能名           | アンロック条件                            | 条件タイプ       |
|--------------------|------------------|-------------------------------------------|------------------|
| `customers`        | 顧客管理・名寄せ | 注文データ同期 50件以上                   | activity_count   |
| `analytics`        | 利益分析・LTV    | モール接続 2つ以上 & 同期 7日経過         | compound         |
| `reports`          | 高度な分析・レポート | ダッシュボード訪問 10回以上            | activity_count   |
| `sku_mappings`     | SKUマッピング    | 接続モール 2つ以上 & 商品同期あり         | compound         |
| `csv_export`       | CSVエクスポート   | 分析ページ訪問 3回以上                   | activity_count   |
| `carrier`          | 送り状連携       | 出荷登録 10件以上                         | activity_count   |
| `email_automation` | メール自動配信   | 注文同期 100件以上                        | activity_count   |
| `alerts`           | アラートシステム | 同期 14日継続 & 商品数 10SKU以上          | compound         |

### 対象外

| featureKey      | 機能名           | 方針               |
|-----------------|------------------|--------------------|
| `multi_tenant`  | マルチテナント管理 | アンロック対象外。開放しない |

---

## アンロック条件の詳細

### 条件タイプ

#### `activity_count`（単一条件）
指定されたアクティビティタイプの累積カウントが閾値を超えたかを判定。

```
例: customers → order_sync の回数 ≥ 50
```

#### `compound`（複合条件）
複数のサブ条件を全て満たす必要がある（AND条件）。

```
例: analytics → store_count ≥ 2 AND days_since_first_sync ≥ 7
```

### サブ条件タイプ

| サブ条件タイプ           | 判定内容                                   | 取得元                       |
|--------------------------|--------------------------------------------|------------------------------|
| `activity_count`         | 特定アクティビティの累積回数               | `activity_tracking` テーブル |
| `store_count`            | 接続済みストアの数                         | `stores` テーブル            |
| `days_since_first_sync`  | 初回同期からの経過日数                     | `activity_tracking.firstOccurredAt` |
| `has_synced_products`    | 商品データが1件以上存在するか              | `products` テーブル          |
| `product_count`          | 登録済み商品数（SKU数）                    | `products` テーブル          |

### アクティビティトラッキング対象

| activityType       | トリガー箇所                       |
|--------------------|------------------------------------|
| `order_sync`       | 注文データ同期処理                 |
| `dashboard_visit`  | ダッシュボードページ訪問           |
| `analytics_visit`  | 分析ページ訪問                     |
| `shipment_created` | 出荷登録                           |
| `member_invited`   | メンバー招待（対象外機能のため参考）|

---

## データベーススキーマ

### `feature_unlocks` テーブル

| カラム            | 型          | 説明                                      |
|-------------------|-------------|-------------------------------------------|
| `id`              | serial (PK) | 自動採番                                  |
| `organization_id` | varchar     | 組織ID（FK → organizations）              |
| `feature_key`     | text        | 機能キー                                  |
| `unlocked_at`     | timestamp   | アンロック日時                             |
| `unlocked_by`     | text        | `"system"` or `"admin"`                   |
| `admin_user_id`   | integer     | 管理者手動アンロック時の管理者ユーザーID   |

- ユニーク制約: `(organization_id, feature_key)`

### `activity_tracking` テーブル

| カラム              | 型          | 説明                                      |
|---------------------|-------------|-------------------------------------------|
| `id`                | serial (PK) | 自動採番                                  |
| `organization_id`   | varchar     | 組織ID（FK → organizations）              |
| `activity_type`     | text        | アクティビティタイプ                       |
| `count`             | integer     | 累積回数                                  |
| `first_occurred_at` | timestamp   | 初回発生日時                               |
| `last_occurred_at`  | timestamp   | 最終発生日時                               |

- ユニーク制約: `(organization_id, activity_type)`

### `app_notifications` テーブル

| カラム            | 型          | 説明                                      |
|-------------------|-------------|-------------------------------------------|
| `id`              | serial (PK) | 自動採番                                  |
| `organization_id` | varchar     | 組織ID（FK → organizations）              |
| `user_id`         | integer     | 対象ユーザーID（null = 組織全体）          |
| `type`            | text        | 通知タイプ（`feature_unlock`, `system`等） |
| `title`           | text        | 通知タイトル                               |
| `message`         | text        | 通知本文                                   |
| `metadata`        | jsonb       | 追加情報（featureKey等）                   |
| `is_read`         | boolean     | 既読フラグ                                 |
| `created_at`      | timestamp   | 作成日時                                   |

---

## API エンドポイント

### テナント向け（認証必須）

| メソッド | パス                            | 説明                                         |
|----------|---------------------------------|----------------------------------------------|
| GET      | `/api/feature-unlocks`          | 現在のアンロック状態を取得                    |
| GET      | `/api/feature-unlocks/progress` | Phase 2 各機能の進捗状況を取得                |
| POST     | `/api/feature-unlocks/check`    | アンロック条件を再評価し、新規アンロックを実行 |

### 管理者向け（system_admin 権限必須）

| メソッド | パス                                           | 説明                                        |
|----------|------------------------------------------------|---------------------------------------------|
| GET      | `/api/admin/feature-unlocks/:orgId`            | 指定組織の進捗・アンロック・アクティビティ取得 |
| POST     | `/api/admin/feature-unlocks/:orgId`            | 手動アンロック / ロック操作                   |
| POST     | `/api/admin/feature-unlocks/:orgId/unlock-all` | 全機能を一括アンロック                        |
| POST     | `/api/admin/feature-unlocks/:orgId/initialize` | Phase 1 を初期化（再アンロック）              |

### 手動アンロック / ロック操作のリクエストボディ

```json
{
  "featureKey": "analytics",
  "action": "unlock"   // "unlock" | "lock"
}
```

---

## フロントエンド実装

### コンポーネント

| コンポーネント / フック        | ファイル                                   | 役割                                  |
|-------------------------------|--------------------------------------------|---------------------------------------|
| `FeatureGate`                 | `client/src/components/feature-gate.tsx`    | ページレベルのアクセス制御ラッパー     |
| `NotificationBell`            | サイドバー内                               | アンロック通知の表示                   |
| `useFeatureUnlocks`           | `client/src/hooks/use-feature-unlocks.ts`  | アンロック状態の取得フック             |

### FeatureGate の動作

- `featureKey` を受け取り、該当機能がアンロック済みかチェック
- 未アンロック時はロック画面を表示（条件と進捗を表示）
- **system_admin はバイパス**（全機能アクセス可能）

### サイドバーの動作

- 各メニュー項目に `featureKey` を設定
- 未アンロックの機能はサイドバーから非表示（`filterItems` で除外）
- Phase 1 の機能は常に表示

### アクティビティトラッキングの埋め込み箇所

| ページ         | activityType      | 実装ファイル                        |
|----------------|-------------------|-------------------------------------|
| ダッシュボード | `dashboard_visit` | `client/src/pages/dashboard.tsx`    |
| 分析ページ     | `analytics_visit` | `client/src/pages/analytics.tsx`    |

---

## エンジン処理フロー

### アンロックチェック（`checkAndUnlockFeatures`）

```
1. 組織の既存アンロックを取得
2. Phase 2 の各 featureKey をループ
3. 既にアンロック済みならスキップ
4. evaluateCondition() で条件を評価
5. 条件達成 →
   a. feature_unlocks テーブルに INSERT
   b. app_notifications テーブルに通知を作成
   c. 新規アンロックリストに追加
6. 新規アンロックされた featureKey のリストを返却
```

### 進捗取得（`getFeatureProgress`）

```
1. 組織の既存アンロックを取得
2. Phase 2 の各 featureKey について:
   a. アンロック済みか判定
   b. evaluateCondition() で現在の進捗を計算
   c. 条件のラベル・現在値・目標値・達成フラグを返却
```

---

## 管理者機能

### 管理者パネル（admin.tsx）

- テナント詳細画面に「機能アンロック管理」セクション
- Phase 2 の各機能についてトグルスイッチで手動アンロック / ロックが可能
- 各機能の進捗状況（現在値 / 目標値）を表示
- 一括操作ボタン:
  - 「全機能アンロック」: Phase 1 + Phase 2 の全機能をアンロック
  - 「Phase 1 初期化」: Phase 1 の9機能を再アンロック

### 手動アンロック時の記録

- `unlocked_by`: `"admin"` として記録
- `admin_user_id`: 操作した管理者のユーザーIDを記録

---

## 想定アンロックタイムライン

| 経過日数 | ユーザーの操作                               | アンロックされる機能              |
|----------|----------------------------------------------|-----------------------------------|
| 1日目    | EC接続、注文同期開始                         | —                                 |
| 3日目    | 2つ目のモール接続、商品同期                  | SKUマッピング                     |
| 7日目    | 注文同期50件達成、ダッシュボード頻繁確認     | 顧客管理・名寄せ、高度なレポート  |
| 10日目   | 出荷10件以上登録、分析ページ確認             | 送り状連携、CSVエクスポート       |
| 14日目   | 同期2週間継続、商品10SKU以上                 | アラートシステム                  |
| 30日目   | 注文同期100件達成                             | 売上・利益分析、メール自動配信    |

---

## 関連ファイル一覧

| ファイル                                        | 内容                                 |
|-------------------------------------------------|--------------------------------------|
| `shared/schema.ts`                              | featureKey定義、テーブル定義         |
| `server/services/feature-unlock-engine.ts`      | アンロックエンジン本体               |
| `server/routes/feature-unlock-routes.ts`        | APIエンドポイント                    |
| `server/routes/activity-routes.ts`              | アクティビティ記録API                |
| `client/src/components/feature-gate.tsx`        | ページレベルアクセス制御              |
| `client/src/components/app-sidebar.tsx`         | サイドバーフィルタリング              |
| `client/src/hooks/use-feature-unlocks.ts`       | アンロック状態取得フック              |
| `client/src/pages/landing.tsx`                  | LP（Phase 1+2 説明）                 |
