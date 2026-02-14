# ESCMS OS分離設計 — 現状分析と改善計画

**作成日**: 2026年2月14日
**対象**: ESCMS（EC受注一元管理システム）
**目的**: 「利益改善OS」と「フロント（UI）」の分離設計について、現状を評価し段階的改善計画を策定する

---

## 目次

1. [概要](#1-概要)
2. [現在のアーキテクチャ構造](#2-現在のアーキテクチャ構造)
3. [チェック項目別 現状評価](#3-チェック項目別-現状評価)
4. [課題一覧と優先度](#4-課題一覧と優先度)
5. [段階的改善計画（ロードマップ）](#5-段階的改善計画ロードマップ)
6. [将来の物理分離判断基準](#6-将来の物理分離判断基準)

---

## 1. 概要

ESCMSは現在モノリス構成（Express.js + React）で稼働している。将来的に「利益改善OS（エンジン部分）」を独立サービスとして切り出す可能性を見据え、現段階から論理分離を進める方針である。

### 対象範囲の定義

| 区分 | 範囲 | 説明 |
|---|---|---|
| **利益改善OS** | スコア計算、異常検知、依存度分析、在庫分析、ベンチマーク | データを受け取り、分析結果を返す「エンジン」 |
| **フロント（UI）** | ダッシュボード、注文管理、店舗管理、設定画面 | ユーザーが操作するUI＋基本CRUD |
| **共有基盤** | 認証、マルチテナント、EC同期、データ取込 | OS・フロント両方が依存する基盤レイヤー |

---

## 2. 現在のアーキテクチャ構造

### 2.1 全体構成

```
ESCMS（モノリス）
├── client/src/          ... フロントエンド（React + TypeScript）
│   ├── pages/
│   │   ├── analytics.tsx       ... 売上・利益分析画面
│   │   ├── alerts.tsx          ... Decision Engine v1 アラート画面
│   │   ├── insights.tsx        ... Decision Engine v2 インサイト画面
│   │   ├── dependency-analysis.tsx ... 依存度分析画面
│   │   └── engine-config.tsx   ... エンジン設定画面
│   └── hooks/
│       └── use-plan.ts         ... プラン制限管理
│
├── server/
│   ├── routes.ts               ... APIルート（全機能混在）
│   ├── storage.ts              ... データアクセス層（全テーブル混在）
│   ├── api-v1.ts               ... 公開API v1
│   └── services/               ... ビジネスロジック
│       ├── decision-engine.ts      ... v1: 利益率低下・売上急落・依存リスク検知
│       ├── decision-engine-v2.ts   ... v2: MAD/robust_z統計的異常検知
│       ├── dependency-analysis.ts  ... モール依存度・SKU集中度・HHI計算
│       ├── inventory-history.ts    ... 在庫スナップショット・回転率計算
│       ├── engine-config.ts        ... エンジンパラメータ管理
│       ├── automation-engine.ts    ... 自動化ルールエンジン
│       └── （EC API連携サービス群）
│
└── shared/
    └── schema.ts               ... DBスキーマ定義（全テーブル一括）
```

### 2.2 OS関連サービスの機能一覧

| サービスファイル | 主要関数 | OS/フロント |
|---|---|---|
| `decision-engine.ts` | `runDecisionEngine()`, `detectProfitMarginDecline()`, `detectRevenueSuddenDecline()`, `detectDependencyRisk()` | OS |
| `decision-engine-v2.ts` | `runInsightEngine()`, `runDemandAnomalyDetection()`, `runStockoutDetection()`, `calculateRobustZ()`, `calculateBaselineAvg()`, `collectDailyInventoryData()` | OS |
| `dependency-analysis.ts` | `calculateDependencyMetrics()` | OS |
| `inventory-history.ts` | `generateInventorySnapshots()`, `getInventoryTrend()` | OS |
| `engine-config.ts` | `getEngineParams()`, `getParamMeta()` | OS |
| `automation-engine.ts` | `evaluateRulesForOrder()`, `onOrderCreated()` | OS（自動化） |

### 2.3 OS関連テーブル（現存）

| テーブル名 | 用途 | OS区分 |
|---|---|---|
| `daily_summaries` | 日次売上集計 | OS入力データ |
| `product_performance` | 商品パフォーマンス | OS入力データ |
| `alerts` | Decision Engine v1 アラート | OS出力 |
| `insights` | Decision Engine v2 インサイト | OS出力 |
| `dependency_metrics` | 依存度分析結果 | OS出力 |
| `inventory_snapshots` | 在庫スナップショット | OS入出力 |
| `inventory_stockouts` | 欠品検知記録 | OS出力 |
| `daily_inventory_data` | 日次在庫データ | OS入力データ |
| `mad_cache` | MAD計算キャッシュ | OS内部 |
| `engine_config` | エンジン設定 | OS設定 |
| `automation_rules` | 自動化ルール | OS設定 |

### 2.4 フロント側テーブル

| テーブル名 | 用途 |
|---|---|
| `organizations`, `organization_members` | マルチテナント |
| `stores`, `connections` | EC店舗接続 |
| `orders`, `order_items` | 注文データ |
| `customers`, `customer_identifiers` | 顧客データ |
| `products`, `inventory` | 商品・在庫 |
| `shipments` | 出荷管理 |
| `subscriptions`, `usage_counters`, `billing_events` | 課金・プラン管理 |
| `api_keys`, `api_key_usage` | 公開API管理 |
| `support_tickets`, `ticket_replies` | サポート |

---

## 3. チェック項目別 現状評価

### 3.1 アーキテクチャ境界

| # | チェック項目 | 状態 | 詳細 |
|---|---|---|---|
| 1-1 | フロントがOSの内部ロジックを直接参照していないか | OK | フロントは全て`/api/*`経由。`server/services`の直接importなし |
| 1-2 | OSからフロント側のController/Viewを参照していないか | OK | 循環依存なし。OS系サービスはUI層に一切依存していない |
| 1-3 | OS⇄フロント間の呼び出しが内部API層経由か | 要改善 | `routes.ts`内で直接`import("./services/decision-engine")`しており、UseCase層が存在しない。APIルートがビジネスロジック呼び出しを直接担当 |
| 1-4 | OS部分を別サーバに切り出せる構造か | 要改善 | OS系サービスは`server/services/`に集約されているが、`storage.ts`（データアクセス層）と密結合。`storage`のメソッドを直接呼んでおり、インターフェース分離が未完了 |

### 3.2 データベース設計の分離可能性

| # | チェック項目 | 状態 | 詳細 |
|---|---|---|---|
| 2-1 | OS関連テーブルが明確に分離されているか | 要改善 | 機能的にはOS系テーブルが存在するが、命名規則（`os_`プレフィックス等）による明示的区別なし。`schema.ts`内で全テーブルが混在定義 |
| 2-2 | フロントがOSテーブルを直接更新していないか | OK | フロントはAPI経由のみでDBにアクセス。OSテーブルへの書き込みはサーバー側サービスに限定 |
| 2-3 | フロントとOSの間で必須JOIN構造になっていないか | 注意 | `getProfitAnalysis()`が`orders`+`stores`テーブルをJOIN集計。OS側分析にフロント側テーブルのデータが必要な構造。分離時はデータ連携インターフェースが必要 |
| 2-4 | 月次スナップショット（確定値）と暫定値が区別されているか | 未実装 | `daily_summaries`に確定/暫定フラグなし。月末締め後の確定処理が未設計 |
| 2-5 | 同一期間の再計算に耐える冪等設計になっているか | 部分的 | Decision Engine v1はアラート重複チェックあり。v2（insight）も同様。ただしスコア実行履歴テーブルがないため、再計算の追跡が不可 |

### 3.3 スコア計算ロジックの独立性

| # | チェック項目 | 状態 | 詳細 |
|---|---|---|---|
| 3-1 | スコア算出処理がバッチとして独立しているか | 部分的 | `runDecisionEngine()`/`runInsightEngine()`は独立関数として存在。ただしAPIリクエスト起動のみで、定期バッチジョブとしての自律実行基盤は`scheduler.ts`のSync処理のみ |
| 3-2 | スコアバージョン（score_version）を保持しているか | 未実装 | スコア計算アルゴリズムのバージョン管理なし。計算ロジック変更時の旧スコアとの比較不可 |
| 3-3 | ベンチマーク（P50/P75/P90）が独立テーブルで管理されているか | 未実装 | 業界ベンチマークテーブル未作成。現在は固定閾値（利益率低下15%、売上急落30%等）をコード内にハードコード |
| 3-4 | 最低サンプル数制限や外れ値処理が実装可能な構造か | 部分的 | v2エンジンでMAD（中央絶対偏差）による外れ値検知あり。`engine_config`テーブルで閾値調整可能。ただしサンプル数下限は`confidenceMinDataDays=14`のみ |

### 3.4 改善余地イベント設計

| # | チェック項目 | 状態 | 詳細 |
|---|---|---|---|
| 4-1 | 改善余地をイベントテーブルとして保持しているか | 部分的 | `alerts`テーブル（v1）と`insights`テーブル（v2）で検知結果を保存。ただし汎用的な`opportunity_events`テーブルは未実装 |
| 4-2 | 通知機能とイベント生成ロジックが分離されているか | 要改善 | 現在はアラート検知→DB保存が一体化。通知送信ロジックが分離されていない |
| 4-3 | 将来Slack/メール等へ拡張できる構造か | 要改善 | Webhook基盤（`webhook_subscriptions`/`webhook_deliveries`）は外部向けに存在するが、内部イベント→通知チャネルへのパイプラインは未整備 |

### 3.5 スケーラビリティ

| # | チェック項目 | 状態 | 詳細 |
|---|---|---|---|
| 5-1 | UI表示時にリアルタイム集計を行っていないか | 注意 | `getProfitAnalysis()`はリクエスト毎に`orders`テーブルをSUM集計。データ量増加に伴いレスポンス劣化の可能性大 |
| 5-2 | OS計算が高負荷時でもUIが影響を受けない設計か | 要改善 | 同一Node.jsプロセス・同一DB接続のため、OS計算（特にv2のMAD計算）がUIレスポンスに直接影響する |
| 5-3 | OS部分のみスケールアウト可能な構造か | 要改善 | モノリス構造のため不可。ワーカープロセス分離すら未実装 |

---

## 4. 課題一覧と優先度

### 凡例
- **P1（高）**: 現時点で性能・保守性に影響。早期対応推奨
- **P2（中）**: 分離準備として中期的に対応
- **P3（低）**: 物理分離フェーズで対応

| # | 課題 | 優先度 | 影響範囲 | 対応フェーズ |
|---|---|---|---|---|
| C-01 | 利益分析のリアルタイム集計（性能リスク） | **P1** | スケーラビリティ | Phase 1 |
| C-02 | UseCase層の不在（routes.ts肥大化） | **P1** | 保守性 | Phase 1 |
| C-03 | OS系テーブルの命名規則不統一 | **P2** | 分離準備 | Phase 2 |
| C-04 | スコアバージョン管理の不在 | **P2** | 分析品質 | Phase 2 |
| C-05 | ベンチマークテーブルの不在 | **P2** | 分析機能 | Phase 2 |
| C-06 | スコア実行履歴テーブルの不在 | **P2** | 監査・冪等性 | Phase 2 |
| C-07 | 月次確定値/暫定値の区別なし | **P2** | データ品質 | Phase 2 |
| C-08 | 通知パイプライン未整備 | **P2** | 拡張性 | Phase 2 |
| C-09 | 汎用イベントテーブル未実装 | **P3** | 拡張性 | Phase 3 |
| C-10 | OS専用データアクセスインターフェース | **P3** | 物理分離 | Phase 3 |
| C-11 | ワーカープロセス分離 | **P3** | 物理分離 | Phase 3 |

---

## 5. 段階的改善計画（ロードマップ）

### Phase 1: 基盤整備（推定: 2-3週間）

**目標**: 性能ボトルネック解消と保守性向上。現行機能を壊さず内部構造を改善する。

#### 1-1. 利益分析の事前集計テーブル導入（C-01）

**現状**: `getProfitAnalysis()`がリクエスト毎に`orders`テーブルをフルスキャンSUM集計。

**改善案**:
```
新テーブル: os_profit_summaries
├── organization_id
├── period_type (daily / monthly)
├── period_date
├── platform
├── total_revenue, total_profit, total_cost
├── platform_fees, shipping_cost
├── order_count
├── profit_margin
├── is_finalized (確定フラグ → C-07も同時解決)
└── calculated_at
```

- 日次バッチで前日分を集計・保存
- UI表示時は事前集計テーブルから読み取り
- 当日分のみリアルタイム集計（差分計算）

#### 1-2. UseCase層の導入（C-02）

**現状**: `routes.ts`が3,400行超でAPIルート定義とビジネスロジック呼び出しが混在。

**改善案**:
```
server/
├── routes/
│   ├── os-routes.ts        ... OS系APIルート定義のみ
│   ├── order-routes.ts     ... 注文系
│   ├── store-routes.ts     ... 店舗系
│   └── admin-routes.ts     ... 管理系
├── usecases/
│   ├── run-decision-engine.ts    ... エンジン実行ユースケース
│   ├── get-profit-analysis.ts    ... 利益分析取得
│   ├── calculate-dependency.ts   ... 依存度計算
│   └── manage-automation.ts      ... 自動化管理
└── services/               ... 既存のまま（純粋なドメインロジック）
```

- ルートは入力バリデーション＋UseCase呼び出しのみ
- UseCaseがサービス間の調整を担当
- UseCase層がOS/フロントの境界を明確化

---

### Phase 2: OS層の独立性強化（推定: 3-4週間）

**目標**: OS関連のデータ構造・ロジックを独立させ、将来の切り出しに備える。

#### 2-1. OS専用テーブルの追加（C-04, C-05, C-06）

```sql
-- スコア実行履歴
os_score_runs
├── id
├── organization_id
├── engine_type (v1_decision / v2_insight / dependency / automation)
├── score_version (varchar: "v1.0", "v2.2" 等)
├── started_at, completed_at
├── status (running / completed / failed)
├── result_summary (jsonb: new/resolved counts等)
├── error_message
└── triggered_by (manual / scheduler / webhook)

-- 業界ベンチマーク
os_benchmarks
├── id
├── category (ec_general / fashion / electronics 等)
├── metric_type (profit_margin / turnover_rate / dependency_ratio 等)
├── p50, p75, p90 (decimal)
├── sample_count
├── period (月次更新)
└── updated_at

-- 改善余地イベント（汎用）
os_opportunity_events
├── id
├── organization_id
├── source_engine (v1 / v2 / dependency / custom)
├── source_alert_id / source_insight_id (nullable: 元アラートへの参照)
├── event_type (profit_decline / stockout_risk / dependency_warning 等)
├── severity (info / warning / critical)
├── title, description
├── estimated_impact (jsonb: 推定影響額等)
├── recommended_actions (jsonb: 推奨アクションリスト)
├── status (open / acknowledged / resolved / dismissed)
├── notified_at, resolved_at
└── created_at
```

#### 2-2. OS系テーブル命名規則の統一（C-03）

既存テーブルに`os_`プレフィックスを適用（エイリアス/ビュー方式で段階移行）:

| 現テーブル名 | 新テーブル名 | 方式 |
|---|---|---|
| `alerts` | `os_alerts` | 新名でビュー作成→段階移行 |
| `insights` | `os_insights` | 同上 |
| `dependency_metrics` | `os_dependency_metrics` | 同上 |
| `daily_summaries` | `os_daily_summaries` | 同上 |
| `mad_cache` | `os_mad_cache` | 同上 |
| `engine_config` | `os_engine_config` | 同上 |
| `daily_inventory_data` | `os_daily_inventory_data` | 同上 |
| `inventory_snapshots` | `os_inventory_snapshots` | 同上 |
| `inventory_stockouts` | `os_inventory_stockouts` | 同上 |

#### 2-3. 通知パイプライン設計（C-08）

```
イベント発生（検知エンジン）
    ↓
os_opportunity_events テーブルに記録
    ↓
通知ディスパッチャー（新規実装）
    ├── UI内通知（既存: alerts/insights画面）
    ├── Webhook送信（既存: webhook-service.ts 活用）
    ├── メール通知（将来拡張ポイント）
    └── Slack通知（将来拡張ポイント）
```

#### 2-4. 月次確定値の仕組み導入（C-07）

- `os_profit_summaries`に`is_finalized`フラグ追加（Phase 1で同時対応可能）
- 月初に前月分を「確定」としてマーク
- 確定後の値は再計算対象外（冪等性保証）

---

### Phase 3: 物理分離準備（推定: 4-6週間）

**目標**: OS部分を独立マイクロサービスとして切り出せる状態にする。

#### 3-1. OS専用データアクセスインターフェース（C-10）

```typescript
// server/os/os-data-interface.ts
interface IOSDataProvider {
  // OS側が必要とするフロント側データの取得（読み取り専用）
  getOrdersForAnalysis(orgId: string, dateRange: DateRange): Promise<OrderSummary[]>;
  getInventoryLevels(orgId: string): Promise<InventoryLevel[]>;
  getStoreList(orgId: string): Promise<StoreInfo[]>;
}

interface IOSResultConsumer {
  // OS側の計算結果をフロント側に公開
  getAlerts(orgId: string, filters: AlertFilter): Promise<Alert[]>;
  getInsights(orgId: string, filters: InsightFilter): Promise<Insight[]>;
  getDependencyMetrics(orgId: string): Promise<DependencyMetric>;
  getProfitSummary(orgId: string, period: PeriodFilter): Promise<ProfitSummary>;
}
```

- 現在の`storage.ts`のメソッドをインターフェース経由に切り替え
- 同一プロセス内ではダイレクト実装、分離後はHTTP/gRPC実装に差し替え

#### 3-2. ワーカープロセス分離（C-11）

```
メインプロセス（Express.js）
├── UI用APIルート
├── 認証・セッション管理
└── OS結果取得（os_*テーブル読み取り）

ワーカープロセス（新規）
├── Decision Engine v1/v2 実行
├── 依存度分析
├── 在庫分析
├── 日次集計バッチ
└── スケジューラー
```

- メインプロセスから重い計算処理を分離
- Node.js Worker Threads または別プロセスとして実行
- ジョブキュー（BullMQ等）で実行管理

#### 3-3. OS専用API Gateway（物理分離時）

```
将来的な構成:

[フロントエンド] ←→ [ESCMS API (UI)] ←→ [PostgreSQL (フロント)]
                                ↕ (内部API / gRPC)
                    [ESCMS OS Engine] ←→ [PostgreSQL (OS)]
```

- OSエンジンが独自のAPI / DB を持つ
- フロント側はOS APIを呼んで結果を取得
- OSエンジンはフロント側からデータフィードを受ける

---

## 6. 将来の物理分離判断基準

物理分離（OSエンジンを別サービス化）に踏み切るトリガー条件:

| 判断基準 | 指標 | 現状 |
|---|---|---|
| 性能限界 | 日次スコア更新が5分以上かかる | 未到達（データ量少） |
| デプロイ頻度 | OSロジックの更新が週2回以上 | 未到達 |
| マルチプロダクト | 他サービスへOSエンジン提供の具体計画 | 未定 |
| テナント数 | 100組織以上で同時スコア計算 | 未到達 |
| チーム分離 | OS専任チーム（2名以上）の編成 | 未編成 |

**推奨**: Phase 2まで完了した段階で再評価。上記トリガーのいずれか2つ以上に該当した場合、Phase 3の物理分離を実行に移す。

---

## 付録: 現状の依存関係マップ

```
フロントエンド（React）
    │
    │ HTTP API (/api/*)
    ▼
APIルート（routes.ts）─────── 全機能混在（3,400行超）
    │
    ├── 直接呼び出し ──→ storage.ts（データアクセス層・全テーブル混在）
    │                         │
    │                         ▼
    │                    PostgreSQL（単一DB・テーブル混在）
    │
    └── 動的import ──→ services/
                          ├── decision-engine.ts ──→ storage.ts
                          ├── decision-engine-v2.ts ──→ storage.ts + db直接
                          ├── dependency-analysis.ts ──→ storage.ts + db直接
                          ├── inventory-history.ts ──→ db直接
                          ├── engine-config.ts ──→ storage.ts
                          └── automation-engine.ts ──→ storage.ts
```

**注**: 一部のOS系サービスが`storage.ts`経由ではなく`db`オブジェクトを直接使用してSQLを実行している点は、分離時に統一が必要。

---

*本書は開発の進行に合わせて定期的に更新する。各Phase完了時に進捗を反映し、次Phase の詳細設計を追加する。*
