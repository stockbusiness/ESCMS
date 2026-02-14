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

## 6. 影響を受けるインポートパス

| ファイル | 変更内容 |
|---------|---------|
| `server/routes/os-routes.ts` | `../usecases/*` → `../os/usecases/*` |
| `server/routes/analytics-routes.ts` | `../usecases/get-profit-analysis` → `../os/usecases/get-profit-analysis` |
| `server/os/engines/insight-engine.ts` | `./engine-config` → `./engine-config`（同階層、変更なし） |
| `server/os/usecases/run-decision-engine.ts` | `../services/*` → `../engines/*` |
| `server/os/usecases/run-insight-engine.ts` | `../services/*` → `../engines/*` |
| `server/os/usecases/calculate-dependency.ts` | `../services/*` → `../engines/*` |
| `server/os/usecases/get-profit-analysis.ts` | `../storage` → `../../storage`、`../db` → `../../db` |
