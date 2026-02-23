# ESCMS OS分離 開発者議事録（保守性優先版）

**作成日**: 2026-02-14
**目的**: OS分離に関する設計判断を、保守性・開発効率を最優先に整理する。

---

## 1. OSの責務定義

### 現状回答

OS Engine の責務は `docs/OS_責務境界定義.md` で明確に定義済。以下8カテゴリ:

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

フロントSaaS（OS Engine外）: UI/UX、認証・認可、テナント管理、プラン管理、ワークフロー（受注処理・出荷登録・CSV入出力）、自動化ルール（automation-engine）、サポート、Webhook

### 決定事項

Phase 4にて論理分離を完了。OS Engineコードは `server/os/`（engines/usecases/jobs/logger.ts）に物理配置。フロントSaaSコードは `server/routes/`・`server/usecases/`・`server/services/` に配置。

### 宿題／追加検討

- sync-service が現在 `server/services/` にあり、OS Engineへの移管は Phase 5 で対応予定
- automation-engine は OS 的な性格もあるが、ノーコードルール設定というUI密結合の性質上 Front SaaS に分類

---

## 2. 依存方向（循環依存の有無）

### 現状回答

依存方向の原則は確立済:

```
フロントSaaS → OS Engine（参照可）
OS Engine → フロントSaaS（参照不可）
```

OS Engine のコードは `storage.ts`（DBアクセス）と `shared/schema.ts`（型定義）のみに依存。Front SaaS の routes/usecases/services への逆参照は一切なし。チェック項目 1-1〜1-3 は全て OK。

### 決定事項

循環依存なし。Phase 4 で確認済（チェック項目 1-2: OK）。os-routes.ts は `../os/usecases/*` を経由して OS Engine を呼び出す一方向フロー。

### 宿題／追加検討

- `storage.ts` が共有層として両方から参照されている点は、物理分離時に IOSDataProvider インターフェース導入（C-10）で解消が必要
- `db` オブジェクトの直接使用箇所（dependency-analysis.ts, insight-engine.ts 等）も物理分離時に統一が必要

---

## 3. routesの責務（計算ロジックの有無）

### 現状回答

Phase 2-3 で解決済。routes.ts は42行のエントリポイント（認証セットアップ + `registerSplitRoutes()` 呼び出しのみ）。10ドメイン別ルートファイルに分割済。

ルートハンドラの責務は「バリデーション + UseCase呼出 + レスポンス」のシンパターン。計算ロジックはルートに一切含まれない。

### 決定事項

- os-routes.ts → `server/os/usecases/*` を呼び出し
- store-routes.ts → `server/usecases/store-usecases.ts` を呼び出し
- order-routes.ts → `server/usecases/order-usecases.ts` を呼び出し

### 宿題／追加検討

- analytics-routes.ts のみ UseCase 層未導入で `storage.ts` を直接参照している。将来的にUseCase化を検討

---

## 4. OSとstorageの結合度（Repository Interfaceの導入可否）

### 現状回答

現在は `storage.ts`（単一ファイル・全テーブルのデータアクセス）を OS Engine と Front SaaS の両方が直接参照。インターフェースは未導入。

チェック項目 1-4 の評価: 「部分的」。OS Engine は `server/os/` に物理分離済だが、`storage.ts` への直接依存が残る。さらに OS Engine 内の一部ファイルは `db` オブジェクトを直接使用して SQL を実行。

### 決定事項

Phase 4 の範囲では Repository Interface 導入は見送り。現段階では論理分離（ディレクトリ分離 + APIバージョニング）を優先した。

### 宿題／追加検討

- 課題 C-10: IOSDataProvider / IOSResultConsumer インターフェースの設計（Phase 5-6で対応）
- チェックリスト D-09: インターフェース導入範囲 → 推奨はデータアクセス層のみ（最小限で効果大）
- 物理分離時は同一プロセス内ではダイレクト実装、分離後は HTTP/gRPC 実装に差し替え可能な構造を目指す

---

## 5. テーブル書き込み責務表（OS / UI / Sync）

### 現状回答

`docs/OS_責務境界定義.md` section 6 で全40+テーブルの書き込み責務を定義済。

**OS Engine 書き込みテーブル（11テーブル）:**

| テーブル | 書き込み元 |
|---------|-----------|
| `os_profit_summaries` | scheduler バッチ（profit-aggregation.ts） |
| `alerts` | decision-engine |
| `insights` | insight-engine |
| `dependency_metrics` | dependency-analysis |
| `daily_inventory_data` | insight-engine |
| `mad_cache` | insight-engine |
| `engine_config` | ユーザー操作（os-routes経由） |
| `inventory_snapshots` | inventory-history |
| `inventory_stockouts` | inventory-history |
| `daily_summaries` | scheduler バッチ |
| `product_performance` | scheduler バッチ |

**Front SaaS 書き込みテーブル（30+テーブル）:**

users, organizations, stores, connections, orders, order_items, customers, shipments, products, inventory, automation_rules, subscriptions, api_keys 等

**Sync 書き込み:**

orders, order_items, customers, sync_logs（sync-service 経由）

### 決定事項

書き込み責務表は文書化済。境界を跨ぐデータフローも section 6.3 で定義済（例: orders は Front SaaS が書き込み、OS Engine は読み取りのみ）。

### 宿題／追加検討

- alerts/insights テーブルの「ステータス更新」は Front SaaS（UI操作）から行われる。これはOS→Frontの例外的な書き込みフロー
- sync-service の所属が曖昧（現在 Front SaaS、将来 OS Engine に移管予定）

---

## 6. 同期データの正（source of truth）の定義

### 現状回答

データフローは以下の通り:

```
[モールAPI] → [sync-service] → [正規化DB（orders/products等）]
                                    ↓
                              [集計バッチ] → [os_profit_summaries]
                                    ↓
                         [決定/インサイトエンジン] → [alerts/insights]
                                    ↓
                            [フロントSaaS] → [UI表示]
```

source of truth の定義:

| データ種別 | 正本 | 補足 |
|-----------|------|------|
| 注文データ | 外部モールAPI が原本、ESCMS内 `orders` テーブルが正規化済みの正本 | sync-service が取り込み |
| 利益集計 | `os_profit_summaries` が日次/月次の正 | `is_finalized=true` で確定後は再計算対象外 |
| アラート/インサイト | `alerts`/`insights` テーブルが正 | OS Engine が生成、Front SaaS が表示・ステータス更新 |

### 決定事項

- D-04: OS結果の正本は alerts/insights/dependency_metrics（現行のまま）。os_opportunity_events は将来の統合レイヤーとして参照のみ
- 確定ポリシー: is_finalized フラグで管理。月初1日に前月分を確定

### 宿題／追加検討

- 手動再計算UI（is_finalized を false に戻す機能）は将来対応
- 外部モールAPIとESCMS内データの整合性チェック（差分検知）は未実装

---

## 7. 計算処理のジョブ化状況

### 現状回答

Phase 4 でジョブ分離完了。

| ジョブ | 所属 | ファイル | 実行間隔 |
|--------|------|---------|---------|
| 店舗同期（sync） | Front SaaS | `scheduler.ts` | 15分間隔 |
| 日次利益集計 | OS Engine | `os/jobs/profit-aggregation.ts` | JST 03:00 |
| 月次確定 | OS Engine | `os/jobs/profit-aggregation.ts` | 毎月1日 JST 03:00 |

scheduler.ts は同期オーケストレーターに特化。利益集計バッチは `scheduleDailyBatch()` として scheduler.ts から起動されるが、ロジック本体は `server/os/jobs/profit-aggregation.ts` に分離済。

### 決定事項

- Decision Engine v1/v2、依存度分析はまだAPIリクエスト起動のみ（バッチ化未対応）
- 利益集計のみバッチジョブとして自律実行

### 宿題／追加検討

- Phase 6: scheduler.ts 解体、BullMQ/pg-boss によるジョブキュー基盤導入
- D-08: ジョブキュー推奨は pg-boss（PostgreSQL依存・追加インフラ不要）
- Decision Engine/Insight Engine の定期バッチ化も Phase 6 の対象

---

## 8. 結果ストアの統一方針

### 現状回答

OS Engine の計算結果は現在3つの別テーブルに分散保存:

| テーブル | 内容 | エンジン |
|---------|------|---------|
| `alerts` | Decision Engine v1 の検知結果 | decision-engine |
| `insights` | Insight Engine v2.2 の異常検知結果 | insight-engine |
| `dependency_metrics` | 依存度分析結果 | dependency-analysis |

汎用的な `os_opportunity_events` テーブルは未実装（課題 C-09）。

### 決定事項

D-04: 現行テーブル（alerts/insights/dependency_metrics）が正本。os_opportunity_events を将来導入しても統合レイヤー（ビュー的な参照）として扱い、正本を置換しない。

### 宿題／追加検討

- C-06: スコア実行履歴テーブル（os_score_runs）の新設 → 計算実行の監査証跡が取れるようにする
- C-04: score_version カラム追加 → アルゴリズム変更時の旧スコアとの比較を可能にする
- C-09: os_opportunity_events テーブル新設 → 異なるエンジンの結果を横串で参照可能にする

---

## 9. 冪等性および暫定/確定の扱い

### 現状回答

**暫定/確定の区別**: OK（Phase 1 で解決）

| 状態 | is_finalized | 動作 |
|------|-------------|------|
| 暫定 | `false` | 再計算可能。日次バッチ再実行で上書き |
| 確定 | `true` | 再計算しない（監査対応） |

**冪等性**: 部分的

| エンジン | 冪等性対策 | 状況 |
|---------|-----------|------|
| Decision Engine v1 | アラート重複チェックあり | OK |
| Insight Engine v2 | インサイト重複チェックあり | OK |
| 利益集計 | UPSERT 方式（同一 org+date+platform で上書き） | OK |
| スコア実行履歴 | os_score_runs テーブル未実装 | 未対応 |

### 決定事項

- 月次確定: 月初1日に前月分を is_finalized=true に設定。確定後は再計算対象外
- 日次集計: 毎日 JST 03:00 に前日分を集計。当日分は UI リクエスト時にライブ差分計算

### 宿題／追加検討

- C-06: os_score_runs テーブル導入で冪等性キー（`{org_id}:{engine_type}:{date}`）を管理
- 手動再計算機能（is_finalized を false に戻すUI）は将来対応

---

## 10. 将来の物理分離トリガー条件

### 現状回答

物理分離のトリガー条件は5項目定義済。いずれも現状未到達。

| 判断基準 | 指標 | 現状 |
|---|---|---|
| 性能限界 | 日次スコア更新が5分以上かかる | 未到達（データ量少） |
| デプロイ頻度 | OSロジックの更新が週2回以上 | 未到達 |
| マルチプロダクト | 他サービスへOSエンジン提供の具体計画 | 未定 |
| テナント数 | 100組織以上で同時スコア計算 | 未到達 |
| チーム分離 | OS専任チーム（2名以上）の編成 | 未編成 |

### 決定事項

Phase 4 完了により論理分離は達成済。上記トリガーのいずれか2つ以上に該当した場合、Phase 5-6 の物理分離を実行に移す。

### 宿題／追加検討

- Phase 5: sync-service の OS 移管
- Phase 6: scheduler.ts 解体 + ジョブキュー基盤導入 + ワーカープロセス分離

---

## 最終合意事項

### 今回の分離レベル: A（論理分離）

| 項目 | 内容 |
|------|------|
| ファイル分離 | `server/os/` ディレクトリによる物理的なファイル分離 |
| API分離 | `/api/os/v1/*` による API バージョニング |
| Observability | 構造化ロガー（`[os-engine]`/`[front-saas]`プレフィックス） |
| 依存方向 | Front SaaS → OS Engine のみ（逆方向禁止） |
| データ責務 | 40+テーブルの OS/Front SaaS 責務分類・文書化完了 |

### 次フェーズ開始条件

物理分離トリガー5条件のうち2つ以上に該当した場合、Phase 5-6（物理分離）を開始する。
