# 機能公開ロードマップ仕様書（Phase 1 + Phase 2 + Phase 3）

## 概要

ESCMSは「段階的アンロック」モデルを採用し、ユーザーの利用状況に応じて機能を順次解放する。
登録直後は9つの基盤機能（Phase 1）が即座に利用可能となり、日常の業務操作を通じて8つの高度な機能（Phase 2）が自動的にアンロックされる。
さらに、アクティブ組織数の達成を起点に7つの機能（Phase 3）が全ユーザーに一斉解放される。

**基本方針**: EC統合は無料、経営判断は有料

- Phase 1 + Phase 2 + Phase 3 の全24機能は無料プランに含まれる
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
| `manual`      | マニュアル・FAQ    | 6カテゴリ50セクション超・29件のFAQ           |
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

## アンロックチェックのトリガータイミング

### 方式: バックエンドのアクティビティ記録時に自動チェック

**採用理由**:
- フロントエンドが毎ページ遷移でAPIを叩く方式と比較して、サーバー負荷が予測しやすい
- ユーザー操作の直後にチェックが走るため、アンロック通知のリアルタイム性が担保される
- フロントエンドの実装変更が不要で、バックエンド側に処理を集中させられる

### 処理フロー

```
① アクティビティ発生（例: 出荷登録・注文同期・ページ訪問）
② activity_tracking テーブルの count をインクリメント / first_occurred_at を記録
③ そのアクティビティタイプに関連する featureKey を特定（ACTIVITY_FEATURE_MAP）
④ checkAndUnlockByActivity() を呼び出し（対象 featureKey のみ評価）
⑤ evaluateCondition() で条件判定 → 達成していれば feature_unlocks に INSERT
⑥ app_notifications に通知を作成 → サイドバーのベルアイコンに表示
```

### ACTIVITY_FEATURE_MAP（アクティビティ → チェック対象機能の対応表）

アクティビティ記録時に全 featureKey を評価するのではなく、関連する featureKey のみを絞り込んでチェックする。

| activityType       | チェック対象 featureKey                  | 備考                                   |
|--------------------|------------------------------------------|----------------------------------------|
| `order_sync`       | customers, analytics, email_automation   | 注文同期件数・100件を参照する機能      |
| `dashboard_visit`  | reports                                  | ダッシュボード訪問10回                 |
| `analytics_visit`  | csv_export                               | 分析ページ訪問3回                      |
| `shipment_created` | carrier                                  | 出荷登録10件                           |
| `store_connected`  | analytics, sku_mappings                  | モール接続数2つ以上を参照する機能      |
| `product_synced`   | sku_mappings, alerts                     | 商品同期あり・SKU数10以上              |
| `daily_check`      | analytics, alerts                        | 日次スケジューラ。days_since_first_sync を参照する機能の定期チェック |

### エンドポイントの役割分担

| エンドポイント                   | 用途                                              |
|----------------------------------|---------------------------------------------------|
| `POST /api/activity/track`       | アクティビティ記録 + 自動アンロックチェック（通常利用） |
| `POST /api/feature-unlocks/check`| 手動再評価（管理者デバッグ・初期データ修正用）     |
| `GET /api/feature-unlocks/progress` | 進捗取得（FeatureGate のロック画面表示用）      |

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
| `store_count`            | 接続済みストアの数                         | `stores` テーブル（直接参照）|
| `days_since_first_sync`  | 初回同期からの経過日数                     | `activity_tracking` テーブルの `order_sync` レコードの `first_occurred_at` |
| `has_synced_products`    | 商品データが1件以上存在するか              | `products` テーブル          |
| `product_count`          | 登録済み商品数（SKU数）                    | `products` テーブル          |

### `days_since_first_sync` の参照基準

| 項目         | 定義                                                                      |
|--------------|---------------------------------------------------------------------------|
| 参照テーブル | `activity_tracking`                                                       |
| 参照レコード | `activity_type = "order_sync"` の行                                       |
| 参照カラム   | `first_occurred_at`（初回注文同期日時）                                   |
| 計算式       | `CURRENT_TIMESTAMP - first_occurred_at ≥ 7日`                            |
| 注意点       | `order_sync` レコードが存在しない場合は条件未達成として扱う（null safe） |

### アクティビティトラッキング対象

| activityType       | トリガー箇所                       | 備考                                                     |
|--------------------|------------------------------------|----------------------------------------------------------|
| `order_sync`       | 注文データ同期処理                 | 同期された注文件数を count に加算                        |
| `dashboard_visit`  | ダッシュボードページ訪問           | フロントエンドから POST /api/activity/track で記録       |
| `analytics_visit`  | 分析ページ訪問                     | フロントエンドから POST /api/activity/track で記録       |
| `shipment_created` | 出荷登録                           | 出荷API成功時にバックエンドで自動記録                    |
| `member_invited`   | メンバー招待                       | 招待API成功時に記録（現在アンロック対象外）               |
| `store_connected`  | `POST /api/stores` 成功時          | count はインクリメント、store_count 条件は stores テーブル直接参照 |
| `product_synced`   | 商品データ同期処理完了時           | has_synced_products / product_count 条件に使用           |
| `daily_check`      | 日次スケジューラ（24時間ごと）     | days_since_first_sync を参照する analytics / alerts の定期チェック |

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

| メソッド | パス                            | 説明                                                          |
|----------|---------------------------------|---------------------------------------------------------------|
| GET      | `/api/feature-unlocks`          | 現在のアンロック状態を取得                                    |
| GET      | `/api/feature-unlocks/progress` | Phase 2 各機能の進捗状況を取得                                |
| POST     | `/api/feature-unlocks/check`    | アンロック条件を再評価し、新規アンロックを実行（手動/デバッグ）|
| POST     | `/api/activity/track`           | アクティビティ記録 + 関連機能の自動アンロックチェック          |
| GET      | `/api/activity/tracking`        | 組織のアクティビティトラッキング一覧を取得                    |

### `POST /api/activity/track` のリクエスト・レスポンス

**リクエスト**:
```json
{
  "activityType": "order_sync",
  "count": 5
}
```

**レスポンス**:
| フィールド       | 型       | 説明                                                            |
|------------------|----------|-----------------------------------------------------------------|
| `newUnlocks`     | string[] | 今回新たにアンロックされた featureKey の配列（空 = 新規なし）   |
| `notifications`  | object[] | 作成された通知の配列（title, message, featureKey）               |
| `currentUnlocks` | string[] | 組織の全アンロック済み featureKey の配列（現在の全解放状態）     |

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
  "action": "unlock"
}
```
- `action`: `"unlock"` | `"lock"`

---

## アンロック通知文（app_notifications）

### 設計原則

1. タイトルは「{機能名}が使えるようになりました」で統一
2. メッセージは「何の条件を達成したか」+「何ができるようになるか」の2文構成
3. 「機能が追加された」ではなく「あなたの使い方が進化した」というトーンを維持

### featureKey 別通知文

| featureKey         | title                                        | message                                                                                                        |
|--------------------|----------------------------------------------|-----------------------------------------------------------------------------------------------------------------|
| `customers`        | 顧客管理・名寄せが使えるようになりました     | 注文データが50件に達しました。複数モールにまたがる顧客を自動で名寄せし、リピーター分析が可能になります。         |
| `analytics`        | 利益分析・LTVが使えるようになりました         | 2つ目のモール接続から7日が経過しました。クロスプラットフォームの利益率・顧客LTVを確認できます。                 |
| `reports`          | 高度な分析・レポートが使えるようになりました | ダッシュボードを10回確認されました。プラットフォーム比較・売上トレンド・売れ筋ランキングの詳細分析が使えます。   |
| `sku_mappings`     | SKUマッピングが使えるようになりました         | 複数モールの商品データが揃いました。異なるプラットフォーム間のSKUを紐付け、横断管理できます。                   |
| `csv_export`       | CSVエクスポートが使えるようになりました       | 分析ページを3回確認されました。注文・商品・分析データをCSVで自由に出力できます。                               |
| `carrier`          | 送り状連携が使えるようになりました           | 出荷登録が10件を超えました。ヤマト・佐川・日本郵便の送り状を自動出力し、追跡番号を一括登録できます。           |
| `email_automation` | メール自動配信が使えるようになりました       | 注文データが100件に達しました。注文確認・発送通知・フォローアップメールを自動化できます。                       |
| `alerts`           | アラートシステムが使えるようになりました     | 14日間のデータが蓄積されました。利益率低下・売上急減・欠品リスクを自動検知してお知らせします。                 |

通知文は `shared/schema.ts` の `phase2NotificationMessages` に定義。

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
- 未アンロック時はロック画面を表示
- **system_admin はバイパス**（全機能アクセス可能）

### FeatureGate ロック画面の表示仕様

| 項目         | 仕様                                                                            |
|--------------|---------------------------------------------------------------------------------|
| 表示条件     | 該当 featureKey が feature_unlocks に存在しない、かつ system_admin ではない      |
| 表示内容①   | 機能名と説明（何ができるか）                                                    |
| 表示内容②   | 現在の進捗（例: 出荷登録 3 / 10件）をプログレスバーで表示                       |
| 表示内容③   | 残りの条件（あと◯件・◯日）をテキストで表示                                     |
| 表示内容④   | 「どうすれば解放されるか」のアクション誘導文                                    |
| system_admin | featureKey を無視してコンテンツをそのまま表示（バイパス）                        |
| 進捗データ   | `GET /api/feature-unlocks/progress` のレスポンスを利用                           |

**表示例（carrier / 送り状連携）**:
```
🔒 送り状連携

ヤマト・佐川・日本郵便の送り状を自動出力し、追跡番号を一括登録できます。

解放条件: 出荷登録 10件
現在の進捗: ████████░░  8 / 10件
             あと 2件

→ 出荷管理ページから出荷を登録すると、自動的に解放されます。
```

### アクション誘導文（featureKey別）

| featureKey         | アクション誘導文                                                 |
|--------------------|------------------------------------------------------------------|
| `customers`        | 受注管理ページで注文を同期すると、自動的に解放されます。         |
| `analytics`        | マルチチャネル接続ページから2つ目のモールを接続してください。     |
| `reports`          | ダッシュボードを定期的に確認してください。                       |
| `sku_mappings`     | 2つ目のモールを接続し、商品データを同期してください。             |
| `csv_export`       | 分析ページを確認してください。                                   |
| `carrier`          | 出荷管理ページから出荷を登録すると、自動的に解放されます。       |
| `email_automation` | 注文の同期を続けてください。100件に達すると自動的に解放されます。 |
| `alerts`           | データ同期を継続し、商品を10SKU以上登録してください。             |

アクション誘導文は `shared/schema.ts` の `phase2ActionGuides` に定義。

### 進捗 API レスポンス仕様（GET /api/feature-unlocks/progress）

| フィールド      | 型       | 内容                                                   |
|-----------------|----------|--------------------------------------------------------|
| `featureKey`    | string   | 機能キー                                               |
| `label`         | string   | 機能名（日本語）                                       |
| `isUnlocked`    | boolean  | アンロック済みかどうか                                 |
| `unlockedBy`    | string?  | `"system"` or `"admin"`                                |
| `unlockedAt`    | Date?    | アンロック日時                                         |
| `condition`     | string   | アンロック条件の説明文                                 |
| `benefit`       | string   | 機能の利用メリット                                     |
| `progress[]`    | array    | 各条件の進捗配列                                       |
| `progress.label`   | string | 条件の説明文（例: 出荷登録 10件）                   |
| `progress.current` | number | 現在値（例: 8）                                     |
| `progress.required`| number | 目標値（例: 10）                                    |
| `progress.met`     | boolean| この条件を満たしているか                             |

### サイドバーの動作

- 各メニュー項目に `featureKey` を設定
- 未アンロックの機能はサイドバーから非表示（`filterItems` で除外）
- Phase 1 の機能は常に表示

### アクティビティトラッキングの埋め込み箇所（フロントエンド）

| ページ         | activityType      | 実装ファイル                        |
|----------------|-------------------|-------------------------------------|
| ダッシュボード | `dashboard_visit` | `client/src/pages/dashboard.tsx`    |
| 分析ページ     | `analytics_visit` | `client/src/pages/analytics.tsx`    |

### アクティビティトラッキングの埋め込み箇所（バックエンド）

| トリガー操作       | activityType       | 実装ファイル                            |
|--------------------|--------------------|-----------------------------------------|
| 注文同期           | `order_sync`       | `server/routes/store-routes.ts`         |
| 出荷登録           | `shipment_created` | `server/routes/order-routes.ts`         |
| メンバー招待       | `member_invited`   | `server/routes/platform-routes.ts`      |
| ストア作成         | `store_connected`  | `server/routes/store-routes.ts`         |
| 商品同期           | `product_synced`   | `server/routes/store-routes.ts`         |
| スケジューラ注文同期| `order_sync`      | `server/services/scheduler.ts`          |

---

## エンジン処理フロー

### アクティビティ起点のアンロックチェック（`checkAndUnlockByActivity`）

通常利用で使用される関数。ACTIVITY_FEATURE_MAP で関連する featureKey のみ評価する。

```
1. ACTIVITY_FEATURE_MAP から activityType に関連する featureKey を取得
2. 関連する featureKey がなければ空配列を返却
3. 組織の既存アンロックを取得
4. 関連 featureKey のみループ
5. 既にアンロック済みならスキップ
6. evaluateCondition() で条件を評価
7. 条件達成 →
   a. feature_unlocks テーブルに INSERT
   b. app_notifications テーブルに通知を作成（phase2NotificationMessages の文面を使用）
   c. 新規アンロックリストに追加
8. 新規アンロックされた featureKey のリストを返却
```

### 日次定期チェック（`runDailyUnlockCheck`）

`days_since_first_sync` を参照する analytics / alerts は、ユーザーが該当日にアクティビティを発火しなくてもアンロックされるべきである。
日次スケジューラが全組織に対して `daily_check` をトリガーすることで、この問題を解決する。

```
1. スケジューラが24時間ごとに runDailyUnlockCheck() を起動
2. 全組織をループ
3. 各組織に対して checkAndUnlockByActivity(orgId, "daily_check") を実行
4. daily_check の ACTIVITY_FEATURE_MAP → analytics, alerts を評価
5. days_since_first_sync ≥ 7 / ≥ 14 が満たされていればアンロック
6. 各組織のエラーは個別にキャッチ（1組織の失敗が他に影響しない）
7. 結果ログ: "Daily unlock check: N orgs checked, M unlocked"
```

### 全 featureKey チェック（`checkAndUnlockFeatures`）

管理者デバッグ・手動再評価用。Phase 2 の全 featureKey を評価する。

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
| 7日目    | 注文同期50件達成、ダッシュボード頻繁確認     | 顧客管理・名寄せ、高度なレポート、利益分析（※日次チェックで自動検知）  |
| 10日目   | 出荷10件以上登録、分析ページ確認             | 送り状連携、CSVエクスポート       |
| 14日目   | 同期2週間継続、商品10SKU以上                 | アラートシステム                  |
| 30日目   | 注文同期100件達成                             | 売上・利益分析、メール自動配信    |

---

## 関連ファイル一覧

| ファイル                                        | 内容                                            |
|-------------------------------------------------|-------------------------------------------------|
| `shared/schema.ts`                              | featureKey定義、テーブル定義、通知文、誘導文     |
| `server/services/feature-unlock-engine.ts`      | アンロックエンジン本体（ACTIVITY_FEATURE_MAP含む）|
| `server/routes/feature-unlock-routes.ts`        | 機能アンロックAPIエンドポイント                  |
| `server/routes/activity-routes.ts`              | アクティビティ記録 + 自動アンロックAPI           |
| `server/routes/store-routes.ts`                 | ストア作成・商品同期時のトリガー埋め込み         |
| `server/routes/order-routes.ts`                 | 出荷登録時のトリガー埋め込み                     |
| `server/routes/platform-routes.ts`              | メンバー招待時のトリガー埋め込み                 |
| `server/services/scheduler.ts`                  | スケジューラ注文同期時のトリガー + 日次アンロックチェック |
| `client/src/components/feature-gate.tsx`         | ページレベルアクセス制御（ロック画面含む）        |
| `client/src/components/app-sidebar.tsx`          | サイドバーフィルタリング                         |
| `client/src/hooks/use-feature-unlocks.ts`        | アンロック状態取得フック                         |
| `client/src/pages/landing.tsx`                   | LP（Phase 1+2+3 説明）                          |
| `server/services/global-trigger-engine.ts`       | Phase 3 全体トリガーエンジン                     |
| `server/routes/global-trigger-routes.ts`         | Phase 3 APIエンドポイント                        |

---

## Phase 3: 全体トリガー（グローバルアンロック）

### 概要

Phase 1・2の個別アンロックとは独立したエンジン。アクティブ組織数の達成（100/300/500/1,000社）を起点に、全ユーザーへ機能を一斉解放する。

### アクティブ組織数の定義

| 項目 | 定義 |
|------|------|
| カウント対象 | アクティブ組織数（accounts_active） |
| 定義 | モール接続済み（stores テーブルに1件以上）かつ直近30日以内にログインあり |
| 除外対象 | アカウント作成のみでモール未接続の組織・30日以上ログインなしの休眠組織 |
| キャッシュ | 1時間ごとに集計バッチを実行してキャッシュ値を更新 |

### トリガー定義

| trigger_key | 閾値 | 解放機能 | featureKey |
|-------------|------|----------|------------|
| trigger_100 | 100社 | 異常検知（INSIGHT） | `insights` |
| trigger_300 | 300社 | 依存度分析、在庫履歴・回転率 | `dependency_analysis`, `inventory_history` |
| trigger_500 | 500社 | 倉庫連携、出荷自動化パイプライン | `warehouses` |
| trigger_1000 | 1,000社 | 出品テンプレート、発注・仕入管理、顧客マージ | `listing_templates`, `purchase_orders`, `customer_merge` |

### データベーステーブル

- `global_triggers`: トリガーの定義・達成状況・告知状況を管理
- `org_phase3_unlocks`: Phase 3の解放をPhase 2の feature_unlocks と分離して管理（不可逆）

### 解放の不可逆性

- 一度 triggered_at が記録されたトリガーは再評価しない（社数が下回っても再ロックしない）
- org_phase3_unlocks テーブルへの DELETE は禁止

### エンジン処理フロー

1. 1時間ごとのバッチ処理が起動（または管理者手動実行）
2. アクティブ組織数を集計
3. 未達成トリガー（triggered_at IS NULL）を取得
4. active_org_count ≥ threshold を満たすトリガーを特定
5. 対象トリガーの feature_keys を全組織に一括解放（org_phase3_unlocks に INSERT）
6. triggered_at を更新
7. 全組織の全ユーザーに app_notifications を作成（type: "global_feature_unlock"）
8. announcement_sent_at を更新
9. 72時間告知インターバルルール適用

### 告知設計

- アプリ内通知: type: "global_feature_unlock"
- 72時間インターバル: 複数トリガーが短期間に連続達成した場合の通知疲れ防止
- ダッシュボードバナー: 解放後7日間表示

### ダッシュボードカウンターUI

- 表示位置: ダッシュボード上部（統計カードの上）
- 表示内容: 「次の機能解放まで あと ◯社」+ 次に解放される機能名
- 紹介ボタン: 「紹介リンクをコピー」+ クリップボードコピー機能
- 全トリガー達成後: カウンター非表示

### APIエンドポイント

| METHOD | パス | 説明 |
|--------|------|------|
| GET | `/api/global-triggers/current` | カウンター表示用データ（次トリガー・アクティブ組織数） |
| GET | `/api/global-triggers` | 全トリガーの一覧・達成状況 |
| POST | `/api/admin/global-triggers/check` | 管理者手動チェック実行 |
| GET | `/api/admin/global-stats` | アクティブ組織数・トリガー状況（管理者用） |

### FeatureGate拡張

- Phase 3のfeatureKeyの場合、ロック画面に「全体トリガーで解放予定」のメッセージを表示
- Globe アイコンで視覚的にPhase 2（Lock）と区別
- 「ESCMSの利用者数が増えると自動的に解放されます」の案内文を表示

### 管理者UI

- 管理画面 `/admin/global-triggers` に全体トリガー管理セクション
- アクティブ組織数表示、手動チェック実行ボタン
- 各トリガーの閾値・解放機能・進捗・達成日時・告知送信日時を一覧表示
