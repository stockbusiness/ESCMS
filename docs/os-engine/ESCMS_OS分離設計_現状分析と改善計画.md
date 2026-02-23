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
7. [開発者確認チェックリスト](#7-開発者確認チェックリスト)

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

## 2. 現在のアーキテクチャ構造（Phase 4完了後）

### 2.1 全体構成

```
ESCMS（モノリス・論理分離済）
├── client/src/          ... フロントエンド（React + TypeScript）
│   ├── pages/
│   │   ├── analytics.tsx       ... 売上・利益分析画面
│   │   ├── alerts.tsx          ... Decision Engine v1 アラート画面（/api/os/v1/*）
│   │   ├── insights.tsx        ... Decision Engine v2 インサイト画面（/api/os/v1/*）
│   │   ├── dependency-analysis.tsx ... 依存度分析画面（/api/os/v1/*）
│   │   └── engine-config.tsx   ... エンジン設定画面（/api/os/v1/*）
│   └── hooks/
│       └── use-plan.ts         ... プラン制限管理
│
├── server/
│   ├── routes.ts               ... APIエントリポイント（42行、認証 + registerSplitRoutes）
│   ├── routes/                 ... ドメイン別ルートハンドラ（10ファイル）
│   │   ├── index.ts                ... ルート登録（registerSplitRoutes）
│   │   ├── os-routes.ts            ... OS Engine API（/api/os/v1/*）
│   │   ├── store-routes.ts         ... 店舗管理
│   │   ├── order-routes.ts         ... 受注管理
│   │   ├── analytics-routes.ts     ... 分析（/api/analytics）
│   │   └── ...（6ファイル）
│   ├── os/                     ... OS Engine（分析・検知・集計）
│   │   ├── engines/                ... 分析・検知エンジン（5ファイル）
│   │   │   ├── decision-engine.ts
│   │   │   ├── insight-engine.ts
│   │   │   ├── dependency-analysis.ts
│   │   │   ├── engine-config.ts
│   │   │   └── inventory-history.ts
│   │   ├── usecases/               ... OSビジネスロジック（4ファイル）
│   │   ├── jobs/                   ... バッチジョブ
│   │   │   └── profit-aggregation.ts
│   │   └── logger.ts              ... 構造化ロガー
│   ├── usecases/               ... Front SaaS ビジネスロジック
│   │   ├── store-usecases.ts
│   │   ├── order-usecases.ts
│   │   ├── import-export-usecases.ts
│   │   └── helpers/（4ファイル）
│   ├── services/               ... 外部API連携・同期（EC API 16ファイル等）
│   ├── middleware.ts           ... 認証・組織ミドルウェア
│   ├── storage.ts              ... データアクセス層
│   └── api-v1.ts               ... 公開API v1
│
└── shared/
    └── schema.ts               ... DBスキーマ定義（全テーブル一括）
```

### 2.2 OS関連サービスの機能一覧

| ファイル（現在のパス） | 主要関数 | 所属 |
|---|---|---|
| `server/os/engines/decision-engine.ts` | `runDecisionEngine()`, `detectProfitMarginDecline()`, `detectRevenueSuddenDecline()`, `detectDependencyRisk()` | OS Engine |
| `server/os/engines/insight-engine.ts` | `runInsightEngine()`, `runDemandAnomalyDetection()`, `runStockoutDetection()`, `calculateRobustZ()`, `calculateBaselineAvg()`, `collectDailyInventoryData()` | OS Engine |
| `server/os/engines/dependency-analysis.ts` | `calculateDependencyMetrics()` | OS Engine |
| `server/os/engines/inventory-history.ts` | `generateInventorySnapshots()`, `getInventoryTrend()` | OS Engine |
| `server/os/engines/engine-config.ts` | `getEngineParams()`, `getParamMeta()` | OS Engine |
| `server/services/automation-engine.ts` | `evaluateRulesForOrder()`, `onOrderCreated()` | Front SaaS |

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
| `automation_rules` | 自動化ルール | Front SaaS |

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
| 1-1 | フロントがOSの内部ロジックを直接参照していないか | OK | フロントは全て`/api/os/v1/*`経由。`server/os/`の直接importなし |
| 1-2 | OSからフロント側のController/Viewを参照していないか | OK（Phase 4確認済） | OS Engine（`server/os/`）はstorage/db/schemaのみに依存。Front SaaSへの逆参照なし |
| 1-3 | OS⇄フロント間の呼び出しが内部API層経由か | OK（Phase 3-4で解決） | ルートハンドラ → OS UseCase → OS Engineの階層構造確立。`os-routes.ts`は`server/os/usecases/*`を経由してOS Engineを呼び出し |
| 1-4 | OS部分を別サーバに切り出せる構造か | 部分的（Phase 4で改善） | OS Engine（`server/os/`）は物理的に分離済。ただし`storage.ts`のメソッドを直接呼んでおり、インターフェース分離は将来Phase |

### 3.2 データベース設計の分離可能性

| # | チェック項目 | 状態 | 詳細 |
|---|---|---|---|
| 2-1 | OS関連テーブルが明確に分離されているか | OK（Phase 4で解決） | `docs/OS_責務境界定義.md` section 6にて全40+テーブルをOS Engine（11テーブル）/ Front SaaS（30+テーブル）に分類。`os_profit_summaries`は`os_`プレフィックス付き |
| 2-2 | フロントがOSテーブルを直接更新していないか | OK | フロントはAPI経由のみでDBにアクセス。OSテーブルへの書き込みはOS Engine側に限定 |
| 2-3 | フロントとOSの間で必須JOIN構造になっていないか | 注意（軽減済） | `getProfitAnalysisUseCase`は事前集計テーブル（os_profit_summaries）を優先使用。当日分のみライブクエリ。境界を跨ぐデータフローは文書化済 |
| 2-4 | 月次スナップショット（確定値）と暫定値が区別されているか | OK（Phase 1で解決） | `os_profit_summaries.is_finalized`フラグで確定/暫定を区別。月初1日に前月分を確定 |
| 2-5 | 同一期間の再計算に耐える冪等設計になっているか | 部分的 | Decision Engine v1/v2はアラート重複チェックあり。利益集計はUPSERT方式。ただしスコア実行履歴テーブル（os_score_runs）は未実装 |

### 3.3 スコア計算ロジックの独立性

| # | チェック項目 | 状態 | 詳細 |
|---|---|---|---|
| 3-1 | スコア算出処理がバッチとして独立しているか | OK（Phase 4で改善） | エンジン実行は`server/os/usecases/`にUseCase化済。利益集計バッチは`server/os/jobs/profit-aggregation.ts`で独立。scheduler.tsは同期オーケストレーターに特化 |
| 3-2 | スコアバージョン（score_version）を保持しているか | 未実装 | スコア計算アルゴリズムのバージョン管理なし。計算ロジック変更時の旧スコアとの比較不可 |
| 3-3 | ベンチマーク（P50/P75/P90）が独立テーブルで管理されているか | 未実装 | 業界ベンチマークテーブル未作成。現在は固定閾値（利益率低下15%、売上急落30%等）を`engine_config`テーブルで管理 |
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
| 5-1 | UI表示時にリアルタイム集計を行っていないか | OK（Phase 1で改善） | `getProfitAnalysisUseCase`は事前集計テーブル（os_profit_summaries）を優先使用。当日分のみライブクエリ。フォールバック時のみフルスキャン |
| 5-2 | OS計算が高負荷時でもUIが影響を受けない設計か | 部分的（Phase 4で改善） | OS Engineは`server/os/`に論理分離済。構造化ログで負荷の可視化が可能。ただし同一Node.jsプロセスのため物理分離は将来Phase |
| 5-3 | OS部分のみスケールアウト可能な構造か | 部分的（Phase 4で改善） | OS Engine（`server/os/`）の論理分離完了。ジョブ分離も完了。物理的なワーカープロセス分離は将来Phase 6で対応予定 |

---

## 4. 課題一覧と優先度

### 凡例
- **P1（高）**: 現時点で性能・保守性に影響。早期対応推奨
- **P2（中）**: 分離準備として中期的に対応
- **P3（低）**: 物理分離フェーズで対応

| # | 課題 | 優先度 | 影響範囲 | 対応フェーズ | 状態 |
|---|---|---|---|---|---|
| C-01 | 利益分析のリアルタイム集計（性能リスク） | **P1** | スケーラビリティ | Phase 1 | 解決済 |
| C-02 | UseCase層の不在（routes.ts肥大化） | **P1** | 保守性 | Phase 1-3 | 解決済 |
| C-03 | OS系テーブルの命名規則不統一 | **P2** | 分離準備 | Phase 4 | 解決済（分類完了） |
| C-04 | スコアバージョン管理の不在 | **P2** | 分析品質 | 将来 | 未対応 |
| C-05 | ベンチマークテーブルの不在 | **P2** | 分析機能 | 将来 | 未対応 |
| C-06 | スコア実行履歴テーブルの不在 | **P2** | 監査・冪等性 | 将来 | 未対応 |
| C-07 | 月次確定値/暫定値の区別なし | **P2** | データ品質 | Phase 1 | 解決済 |
| C-08 | 通知パイプライン未整備 | **P2** | 拡張性 | 将来 | 未対応 |
| C-09 | 汎用イベントテーブル未実装 | **P2** | 拡張性 | 将来 | 未対応 |
| C-10 | OS専用データアクセスインターフェース | **P3** | 物理分離 | 将来 | 未対応 |
| C-11 | ワーカープロセス分離 | **P3** | 物理分離 | Phase 6（将来） | 未対応 |

---

## 5. 段階的改善計画（ロードマップ）

### Phase 1: 基盤整備 [完了]

**成果**: 利益事前集計テーブル（os_profit_summaries）導入、ミドルウェア共通化、UseCase層新設、利益差分戦略実装。

- C-01（利益リアルタイム集計）: os_profit_summariesテーブル + 日次/月次バッチ + 当日差分戦略
- C-02（UseCase層）: 初期導入（Phase 2-3で完成）
- C-07（確定値/暫定値）: is_finalizedフラグで解決

### Phase 2: ルート分割 [完了]

**成果**: routes.ts（3,071行→42行）を10ドメイン別ルートファイルに分割。OS APIを/api/os/v1/*にバージョニング。

### Phase 3: サービス層リファクタ [完了]

**成果**: ビジネスロジックをルートからUseCaseに抽出。共有ヘルパー4種新設。ルートハンドラが「バリデーション + UseCase呼出 + レスポンス」のシンパターンに。

### Phase 4: OS Engine分離 [完了]

**成果**: server/os/新設（engines/usecases/jobs/logger.ts）。OS Engineの物理ディレクトリ分離、APIバージョニング、構造化ロガー、ジョブ分離を完了。

---

### 将来Phase: 残存課題と拡張計画

以下は Phase 4 完了後に残る課題。物理分離の必要性が生じた場合に対応する。

#### 未対応課題（C-04〜C-11）

| 課題 | 概要 | 対応方針 |
|---|---|---|
| C-04 スコアバージョン管理 | アルゴリズム変更時の旧スコア比較不可 | os_score_runsテーブルにscore_versionカラム追加 |
| C-05 ベンチマークテーブル | 業界ベンチマーク（P50/P75/P90）基準値なし | os_benchmarksテーブル新設 |
| C-06 スコア実行履歴 | 計算実行の監査証跡なし | os_score_runsテーブル新設 |
| C-08 通知パイプライン | 内部イベント→通知チャネルの自動配信なし | os_opportunity_events + ディスパッチャー |
| C-09 汎用イベントテーブル | アラート/インサイト以外の改善余地イベント未対応 | os_opportunity_eventsテーブル新設 |
| C-10 OS専用データIF | storage.tsを直接参照（物理分離時の障壁） | IOSDataProvider/IOSResultConsumerインターフェース |
| C-11 ワーカープロセス分離 | 同一Node.jsプロセスでOS計算実行 | BullMQ + Worker Threads/別プロセス |

#### Phase 5（将来）: sync-serviceのOS移管

- `server/services/sync-service.ts` を `server/os/sync/` に移動
- 同期ロジックをOS Engine側に集約

#### Phase 6（将来）: ジョブ独立化・物理分離

- scheduler.ts解体、BullMQジョブキュー基盤導入
- OS Engine専用ワーカープロセス
- OS専用データアクセスインターフェース（C-10）実装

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

**推奨**: Phase 4完了により論理分離は達成済。上記トリガーのいずれか2つ以上に該当した場合、Phase 5-6の物理分離を実行に移す。

---

## 付録: 現状の依存関係マップ（Phase 4完了後）

```
フロントエンド（React）
    │
    │ HTTP API
    ├── /api/*           ... Front SaaS API
    ├── /api/os/v1/*     ... OS Engine API
    ├── /api/analytics   ... 分析API
    ▼
routes.ts（42行・エントリポイント）
    │
    └── registerSplitRoutes() ──→ routes/
        ├── os-routes.ts ──→ server/os/usecases/* ──→ server/os/engines/*
        ├── store-routes.ts ──→ server/usecases/store-usecases.ts
        ├── order-routes.ts ──→ server/usecases/order-usecases.ts
        ├── analytics-routes.ts ──→ storage.ts（UseCase未導入・将来対応）
        └── ...（6ファイル）

server/os/（OS Engine）
    ├── engines/ ──→ storage.ts（読取）+ db（集計クエリ）
    ├── usecases/ ──→ engines/ + storage.ts
    ├── jobs/profit-aggregation.ts ──→ db + storage.ts
    └── logger.ts

server/usecases/（Front SaaS）
    ├── store-usecases.ts ──→ storage.ts + services/
    ├── order-usecases.ts ──→ storage.ts
    └── helpers/ ──→ storage.ts + encryption.ts

storage.ts ──→ PostgreSQL（単一DB）
```

**注**: OS Engine内の一部ファイル（dependency-analysis.ts, insight-engine.ts等）が`storage.ts`経由ではなく`db`オブジェクトを直接使用してSQLを実行している。物理分離時にはOS専用データアクセスインターフェース（C-10）で統一が必要。

---

## 7. 開発者確認チェックリスト（Phase 5-6 物理分離向け）

Phase 4（論理分離）は完了済。以下はPhase 5-6の物理分離を実行する場合に開発チームで合意すべき論点。

| # | 確認事項 | 選択肢 | 推奨 |
|---|---|---|---|
| D-04 | OS結果の正本テーブル | A: alerts/insights/dependency_metrics（現行のまま） / B: os_opportunity_eventsに統一 | **A**（現行テーブルが正本。os_opportunity_eventsは統合レイヤーとして参照のみ） |
| D-07 | ワーカー分離方式 | A: Node Worker Threads / B: 別プロセス / C: コンテナ分離 | **A**（最小構成。B/CはPhysical分離時に検討） |
| D-08 | ジョブキュー採用 | A: BullMQ（Redis依存） / B: pg-boss（PostgreSQL依存） / C: 自前実装 | **B**（追加インフラ不要。PostgreSQLのみで完結） |
| D-09 | インターフェース導入範囲 | A: OS全サービスに適用 / B: データアクセス層のみ / C: 外部公開APIのみ | **B**（最小限のインターフェースで効果が高い） |

---

## 付録B: 無料/有料プランとOS設計の関係

OS分離設計と課金（Freemium）設計が誤結合しないための設計指針。

| 設計要素 | 指針 | 理由 |
|---|---|---|
| `usage_counters` | "制限"ではなく"監視/将来の根拠データ"として扱う | 無料プランでの「接続先無制限」「SKU無制限」を維持するため |
| `organization_plugins` | 機能フラグ（ON/OFF）の管理に限定 | プラン変更時に個別テーブル修正が不要な疎結合設計 |
| `engine_config` | プラン情報を直接参照しない | エンジンパラメータとプラン制限は別レイヤーで管理 |
| プラン判定 | UseCaseレイヤーで`organizations.plan`を参照し、OS呼び出し前にゲートする | OSエンジン自体はプランを意識しない（呼ばれたら計算する） |

---

*本書は開発の進行に合わせて定期的に更新する。各Phase完了時に進捗を反映し、次Phase の詳細設計を追加する。*
