# ESCMS OS Engine 責務境界定義

最終更新: 2026-02-14

---

## 1. OS Engine の定義

OS Engine（EC Data OS）は、ECプラットフォーム横断のデータを正規化・蓄積・集計・分析し、
意思決定に必要な「資産」として提供するエンジンです。

UI/UX やテナント管理といったフロントSaaS固有の関心事からは独立し、
安定したデータ処理パイプラインとAPIを提供します。

---

## 2. OS Engine の責務（スコープ）

| カテゴリ | 責務 | 具体例 |
|---------|------|--------|
| データ正規化 | モール別の注文・商品データを統一フォーマットに変換 | 16モールのAPIレスポンス → InsertOrder / InsertOrderItem |
| データ取り込み | 外部モールAPIから定期的にデータを同期 | sync-service による15分間隔自動同期 |
| 履歴化 | 日次スナップショットの記録 | inventory_snapshots, change_history |
| 集計 | 日次/月次の利益・売上集計、事前計算 | os_profit_summaries, daily_summaries, product_performance |
| 利益計算 | SKU別・プラットフォーム別の利益分析 | getProfitAnalysisUseCase（差分戦略） |
| 意思決定ロジック | ルールベースアラート + 統計的異常検知 | decision-engine v1, insight-engine v2.2 |
| 依存度分析 | モール依存度、SKU集中度、HHIの計算 | dependency-analysis |
| エンジン設定 | 検知閾値・パラメータの管理 | engine-config |

---

## 3. フロントSaaS の責務（OS Engine 外）

| カテゴリ | 責務 | 具体例 |
|---------|------|--------|
| UI/UX | 画面表示・操作・ナビゲーション | React コンポーネント、ページ |
| 認証・認可 | ユーザーログイン、セッション管理 | auth.ts, middleware.ts |
| テナント管理 | 組織作成・メンバー管理・ロール制御 | admin-routes.ts, members |
| プラン管理 | 課金・プランアップグレード・利用制限 | platform-routes.ts（plan系エンドポイント） |
| 設定UI | 店舗接続ウィザード、プラグイン設定 | connection-wizard, plugin-settings |
| ワークフロー | 手動の受注処理、出荷登録、CSV入出力 | order-routes.ts, store-routes.ts |
| 自動化ルール | ノーコードルール設定・実行 | automation-engine.ts, automation-routes.ts |
| サポート | チケット管理、クレジット管理 | support-routes.ts |
| Webhook | 外部通知の登録・配信 | webhook-service.ts |

---

## 4. 境界ルール

### 4.1 依存方向の原則

```
フロントSaaS → OS Engine（参照可）
OS Engine → フロントSaaS（参照不可）
```

OS Engine はフロントSaaSの実装に依存してはならない。
OS Engine のコードは storage（DBアクセス）と shared/schema（型定義）のみに依存する。

### 4.2 データフロー

```
[モールAPI] → [sync-service] → [正規化DB]
                                    ↓
                              [集計バッチ] → [os_profit_summaries]
                                    ↓
                         [決定/インサイトエンジン] → [alerts / insights]
                                    ↓
                            [フロントSaaS] → [UI表示]
```

### 4.3 ファイル配置ルール

| ディレクトリ | 所属 | 内容 |
|-------------|------|------|
| `server/os/engines/` | OS Engine | 分析・検知エンジン |
| `server/os/usecases/` | OS Engine | OSビジネスロジック |
| `server/os/sync/` | OS Engine | 同期・取り込み（将来移動対象） |
| `server/routes/` | フロントSaaS | HTTPルートハンドラ |
| `server/usecases/` | フロントSaaS | フロント側ビジネスロジック |
| `server/services/` | フロントSaaS | フロント側外部連携 |
| `shared/schema.ts` | 共有 | 型定義・DB定義 |
| `server/storage.ts` | 共有 | DBアクセス層 |

---

## 5. 移動対象ファイル（Phase 4）

### 5.1 services → os/engines

| 移動元 | 移動先 | 説明 |
|--------|--------|------|
| `server/services/decision-engine.ts` | `server/os/engines/decision-engine.ts` | 決定エンジンv1 |
| `server/services/decision-engine-v2.ts` | `server/os/engines/insight-engine.ts` | INSIGHTエンジンv2.2 |
| `server/services/dependency-analysis.ts` | `server/os/engines/dependency-analysis.ts` | 依存度分析 |
| `server/services/engine-config.ts` | `server/os/engines/engine-config.ts` | エンジン設定管理 |
| `server/services/inventory-history.ts` | `server/os/engines/inventory-history.ts` | 在庫スナップショット |

### 5.2 usecases → os/usecases

| 移動元 | 移動先 | 説明 |
|--------|--------|------|
| `server/usecases/run-decision-engine.ts` | `server/os/usecases/run-decision-engine.ts` | 決定エンジン実行 |
| `server/usecases/run-insight-engine.ts` | `server/os/usecases/run-insight-engine.ts` | インサイト実行 |
| `server/usecases/calculate-dependency.ts` | `server/os/usecases/calculate-dependency.ts` | 依存度計算 |
| `server/usecases/get-profit-analysis.ts` | `server/os/usecases/get-profit-analysis.ts` | 利益分析 |

### 5.3 将来の移動候補（今回は対象外）

| ファイル | 理由 | 移動時期 |
|---------|------|---------|
| `server/services/sync-service.ts` | フロント側UseCaseからも直接呼ばれている | 同期ジョブ化時に移動 |
| `server/services/scheduler.ts` | sync-service + バッチに依存 | ジョブ基盤確定時に移動 |
| モール別APIクライアント（16ファイル） | sync-serviceに結合 | sync-service移動時に一括移動 |

---

## 6. データ責務テーブル（テーブル所属定義）

各テーブルのOS Engine / Front SaaS所属を定義する。
共有層（storage/schema）はどちらからも参照可。

### 6.1 OS Engine 所属テーブル

OS Engine が生成・更新・参照する分析・集計データ。

| テーブル | 用途 | 書き込み元 |
|---------|------|-----------|
| `os_profit_summaries` | 日次/月次利益集計（事前計算） | scheduler バッチ |
| `alerts` | 決定エンジンv1 アラート | decision-engine |
| `insights` | INSIGHTエンジンv2.2 異常検知結果 | insight-engine |
| `dependency_metrics` | 依存度分析（HHI、集中度） | dependency-analysis |
| `daily_inventory_data` | 日次在庫データ（INSIGHTエンジン用） | insight-engine |
| `mad_cache` | MADキャッシュ（異常検知高速化） | insight-engine |
| `engine_config` | エンジンパラメータ設定 | ユーザー操作（os-routes経由） |
| `inventory_snapshots` | 在庫日次スナップショット | inventory-history |
| `inventory_stockouts` | 欠品検出レコード | inventory-history |
| `daily_summaries` | 日次売上サマリ | scheduler バッチ |
| `product_performance` | 商品パフォーマンス集計 | scheduler バッチ |

### 6.2 Front SaaS 所属テーブル

テナント管理・ワークフロー・ユーザー操作に関するデータ。

| テーブル | 用途 | 書き込み元 |
|---------|------|-----------|
| `users` | ユーザーアカウント | auth |
| `organizations` | テナント組織 | admin-routes |
| `organization_members` | 組織メンバーシップ | admin-routes |
| `stores` | EC店舗設定 | store-routes |
| `connections` | 店舗接続情報（暗号化クレデンシャル） | store-routes |
| `orders` | 注文データ | sync-service, import |
| `order_items` | 注文明細 | sync-service, import |
| `customers` | 顧客データ | sync-service, import |
| `shipments` | 出荷データ | order-routes |
| `sync_logs` | 同期ログ | sync-service, scheduler |
| `products` | 商品マスタ | product-routes |
| `inventory` | 在庫データ（店舗別現在庫数） | product-routes |
| `plugins` | プラグインマスタ | platform-routes |
| `organization_plugins` | 組織別プラグイン有効化 | platform-routes |
| `automation_rules` | 自動化ルール | automation-routes |
| `email_templates` | メールテンプレート | automation-routes |
| `system_settings` | システム設定 | admin-routes |
| `subscriptions` | サブスクリプション（課金） | platform-routes (Stripe) |
| `sku_mappings` | SKUマッピング | product-routes |
| `customer_identifiers` | 顧客識別子（クロスモール） | product-routes |
| `change_history` | 変更履歴 | product-routes |
| `inquiries` | 問い合わせ | platform-routes |
| `usage_counters` | 利用カウンタ（CSV行数等） | platform-routes |
| `billing_events` | 課金イベント | platform-routes |
| `api_keys` | APIキー | platform-routes |
| `api_key_usage` | APIキー使用ログ | middleware |
| `webhook_subscriptions` | Webhook登録 | platform-routes |
| `webhook_deliveries` | Webhook配信ログ | webhook-service |
| `support_tickets` | サポートチケット | support-routes |
| `ticket_replies` | チケット返信 | support-routes |
| `ticket_credits` | チケットクレジット | support-routes |

### 6.3 境界を跨ぐデータフロー

| データ | 書き込み側 | 読み取り側 | 方向 |
|--------|-----------|-----------|------|
| `orders` | Front SaaS (sync/import) | OS Engine (利益計算、依存度分析) | Front→OS (読み取りのみ) |
| `order_items` | Front SaaS (sync/import) | OS Engine (SKU分析) | Front→OS (読み取りのみ) |
| `stores` | Front SaaS | OS Engine (プラットフォーム判定) | Front→OS (読み取りのみ) |
| `products` / `inventory` | Front SaaS | OS Engine (在庫スナップショット) | Front→OS (読み取りのみ) |
| `alerts` / `insights` | OS Engine | Front SaaS (UI表示、ステータス更新) | OS→Front (表示+ステータス更新) |
| `engine_config` | Front SaaS (UI設定) | OS Engine (閾値参照) | Front→OS (読み取りのみ) |

---

## 7. Sync/Aggregation ジョブ戦略

### 7.1 現在のジョブ構成

| ジョブ | 所属 | ファイル | 実行間隔 |
|--------|------|---------|---------|
| 店舗同期（sync） | Front SaaS | `server/services/scheduler.ts` | 15分間隔 |
| 日次利益集計（batch） | OS Engine | `server/os/jobs/profit-aggregation.ts` | JST 03:00 |
| 月次確定 | OS Engine | `server/os/jobs/profit-aggregation.ts` | 毎月1日 JST 03:00 |

### 7.2 責務分離

- **scheduler.ts**（Front SaaS）: 同期オーケストレーション専用。sync-serviceを呼び出し、sync_logsに記録。
- **profit-aggregation.ts**（OS Engine）: 日次/月次の利益集計バッチ。os_profit_summariesに書き込み。scheduler.tsから `scheduleDailyBatch()` として起動される。

### 7.3 将来のOS移行方針

```
現状: scheduler.ts → profit-aggregation.ts（関数呼び出し）
目標: [独立ジョブプロセス] → profit-aggregation.ts（独立実行可能）
```

移行ステップ:
1. **Phase 4（現在）**: 集計ロジックを `server/os/jobs/` に分離完了。scheduler.tsはオーケストレーターとして薄く維持。
2. **Phase 5（将来）**: sync-service を `server/os/sync/` に移動。同期ロジックもOS Engine側に集約。
3. **Phase 6（将来）**: scheduler.ts を完全に解体。各ジョブを独立したワーカーとして起動。ジョブキュー基盤（BullMQ等）の導入を検討。

### 7.4 Observability 標準

| レイヤー | ログプレフィックス | 例 |
|---------|-------------------|-----|
| OS Engine | `[os-engine][module]` | `[os-engine][profit-aggregation] Running daily...` |
| Front SaaS | `[front-saas][module]` | `[front-saas][scheduler-sync] Syncing store...` |

ロガー実装: `server/os/logger.ts`（`osLogger()`, `saasLogger()`）

---

## 8. 影響を受けるインポートパス

| ファイル | 変更内容 |
|---------|---------|
| `server/routes/os-routes.ts` | `../usecases/*` → `../os/usecases/*` |
| `server/routes/analytics-routes.ts` | `../usecases/get-profit-analysis` → `../os/usecases/get-profit-analysis` |
| `server/os/engines/insight-engine.ts` | `./engine-config` → `./engine-config`（同階層、変更なし） |
| `server/os/usecases/run-decision-engine.ts` | `../services/*` → `../engines/*` |
| `server/os/usecases/run-insight-engine.ts` | `../services/*` → `../engines/*` |
| `server/os/usecases/calculate-dependency.ts` | `../services/*` → `../engines/*` |
| `server/os/usecases/get-profit-analysis.ts` | `../storage` → `../../storage`、`../db` → `../../db` |
