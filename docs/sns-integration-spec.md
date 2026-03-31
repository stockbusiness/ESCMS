# ESCMS向け SNS連携 実装仕様書

目的・対象範囲・共通基盤との関係・実装優先順位

---

## 1. 目的

本仕様書は、ESCMSに対してInstagram / Facebook連携機能を実装し、SNS上の反応とECサイト内の行動・売上・継続を接続して可視化するための目的と仕様を整理したものです。

- SNS投稿・反応データを取得し、EC成果と結び付ける。
- 投稿別・導線別に、閲覧から購入までの転換を見える化する。
- 既存の共通SNS基盤を活用し、Commitrev / Telluu / megruu と同じ設計思想で実装する。
- ESCMSでは特に「売上」「購入率」「再購入」「商品別成果」を重視して表示する。

---

## 2. 基本方針

ESCMS向け実装は、個別に独立したSNS機能を作るのではなく、既に整理済みの共通SNS基盤を利用し、その上にESCMS向けの集計・画面・指標を載せる方式で進めます。

- **共通化するもの**: SNS接続、投稿取得、メトリクス取得、紐付け、同期履歴、エラーログ。
- **ESCMS固有で作るもの**: EC向け成果定義、商品・カテゴリ別分析、購入・再購入の可視化、売上指標。
- 同一基盤のため、実装コストは「新規プロダクト一本」ではなく「共通基盤＋ESCMS表示層追加」に近い。

---

## 3. ESCMSで可視化したい価値

| 観点 | 見たい内容 | 主な指標 |
|---|---|---|
| 投稿単位 | どの投稿が売上につながったか | クリック数 / 購入数 / 売上 / 購入率 |
| 導線単位 | プロフィールリンク・LP・商品ページのどれが強いか | link click / cart / purchase |
| 商品単位 | どの商品がSNS経由で売れているか | 商品別購入数 / 売上 / 粗利 |
| 顧客単位 | 新規獲得か既存再購入か | 新規購入数 / 再購入数 / 継続率 |
| 運用評価 | 反応は多いが売れない投稿の把握 | 反応数と購入率の差 |

---

## 4. 対象範囲

| 区分 | 今回の対象 | 備考 |
|---|---|---|
| 対象SNS | Instagram / Facebook | 共通基盤と同じ |
| 対象機能 | 接続、投稿同期、メトリクス取得、紐付け、分析画面 | 初期リリース対象 |
| 対象成果 | クリック、カート投入、購入、再購入、売上 | ESCMS向けに重点定義 |
| 対象ユーザー | EC運営者、管理者、必要に応じて代理店 | 権限で表示制御 |
| 後回し | 自動候補、AI分析、他SNS、詳細Webhook最適化 | 第2段階で追加 |

---

## 5. 共通基盤との関係

ESCMS向け実装は、既存の共通SNS基盤を再利用します。取得・保存・同期の層は共通化し、集計ロジックとダッシュボードだけをESCMS向けに最適化します。

| 層 | 共通 / 個別 | 内容 |
|---|---|---|
| 接続層 | 共通 | Instagram / Facebook OAuth、接続状態、再接続、解除 |
| 取得層 | 共通 | 投稿取得、メトリクス取得、同期ジョブ、エラー記録 |
| 保存層 | 共通 | sns_accounts / sns_posts / sns_post_metrics / attribution_links など |
| 成果層 | ESCMS個別 | 購入、売上、再購入、商品別成果を conversion_events に接続 |
| 表示層 | ESCMS個別 | EC運営向けダッシュボード、商品別分析、売上分析 |

---

## 6. ESCMSで定義する成果イベント

ESCMSでは、SNS起点で生じたEC行動を `conversion_events` に共通形式で保存します。

| event_type | 意味 | ESCMSでの例 |
|---|---|---|
| click | リンククリック | 商品LPクリック、商品詳細遷移 |
| visit | 訪問 | 商品ページ閲覧、カテゴリページ閲覧 |
| cart | カート投入 | 商品をカートに追加 |
| purchase | 購入 | 注文完了 |
| repeat_purchase | 再購入 | 既存顧客の再注文 |
| conversion | 成果 | 販売成果として集計する最終イベント |

---

## 7. 主要画面仕様

### 7-1. 共通画面

- **SNS連携設定画面**: Instagram / Facebook の接続開始、取得データ説明、連携メリット表示。
- **接続済みアカウント一覧**: 接続状態、最終同期、エラー有無、再接続。
- **投稿一覧画面**: 投稿日時、投稿URL、反応数、紐付け状態、成果有無。
- **投稿詳細画面**: メトリクス履歴、紐付け情報、関連成果イベント。

### 7-2. ESCMS固有画面

- **ESCMS SNSダッシュボード**: 投稿数、反応数、クリック数、購入数、売上、購入率、再購入数。
- **投稿別売上分析画面**: 投稿単位で売上・購入率・商品別成果を表示。
- **商品別SNS成果画面**: 商品別にSNS起点売上を比較。
- **導線別分析画面**: プロフィールリンク、LP、商品ページ別の転換率を比較。

---

## 8. 主要API仕様（概要）

| API | 役割 | 主に使うテーブル |
|---|---|---|
| `POST /api/sns/connect/start` | 接続開始 | sns_accounts（保存はcallback時） |
| `POST /api/sns/accounts/{id}/sync-posts` | 投稿同期ジョブ起動 | sns_accounts / sns_posts / sync_jobs |
| `GET /api/sns/posts` | 投稿一覧取得 | sns_posts / sns_post_metrics / attribution_links |
| `POST /api/attribution-links` | 投稿とEC導線の紐付け | attribution_links |
| `GET /api/escms/sns/dashboard` | ESCMS向けダッシュボード集計 | sns_posts / sns_post_metrics / conversion_events |
| `GET /api/escms/sns/posts/results` | 投稿別売上分析 | sns_posts / attribution_links / conversion_events |

---

## 9. DB利用方針

- **共通テーブルを利用する**: `sns_accounts` / `sns_posts` / `sns_post_metrics` / `attribution_links` / `conversion_events` / `sync_jobs` / `sns_errors`
- ESCMSのイベントは `conversion_events.source_service = "escms"` で区別する。
- 既存ECデータから `purchase` / `repeat_purchase` を `conversion_events` に接続する。
- ダッシュボード高速化が必要な段階で `analytics_daily_aggregates` を追加する。

---

## 10. 実装優先順位

| 優先度 | 実装項目 | 目的 |
|---|---|---|
| P0 | 共通DB・モデル・SNS接続 | 接続と保存の土台を作る |
| P1 | 投稿同期・メトリクス同期・投稿一覧 | 投稿を取得して見える状態にする |
| P1 | 紐付け機能・EC成果接続 | 投稿と売上を結び付ける |
| P1 | ESCMS簡易ダッシュボード | 最初の価値検証を行う |
| P2 | 商品別分析・導線別分析 | EC運営向けの実務価値を強化する |
| P3 | 自動候補・AI分析・他SNS | 運用高度化 |

---

## 11. 初期リリースの完成条件

- Instagram / Facebook を接続できる。
- 投稿が取得され、一覧表示できる。
- 投稿に `tracking_code` / `landing_url` などを紐付けできる。
- ESCMSの購入イベントを `conversion_events` に接続できる。
- ダッシュボードで、投稿数・反応数・クリック数・購入数・売上・購入率が見える。

---

## 12. 今後の拡張案

- 商品カテゴリ別・ブランド別の売上分析
- 新規顧客獲得と既存顧客再購入の分離表示
- 反応数に対して売上が弱い投稿の自動抽出
- 広告運用データやメール配信データとの統合
- AgencyOSや他基盤と同じSNS連携モジュールの横展開
