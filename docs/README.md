# ESCMS ドキュメント一覧

## 📁 sales/ — 営業・サービス資料

| ファイル | 内容 |
|---------|------|
| [FEATURES.md](sales/FEATURES.md) | 全機能一覧（Free/Standard/Pro別） |
| [ESCMS_ECデータ統合基盤_営業資料.md](sales/ESCMS_ECデータ統合基盤_営業資料.md) | 営業向けサービス紹介資料 |
| [ESCMS_ECデータ統合基盤_機能資料.md](sales/ESCMS_ECデータ統合基盤_機能資料.md) | 機能詳細資料（EC Data OS） |

## 📁 technical/ — 技術・設計ドキュメント

| ファイル | 内容 |
|---------|------|
| [ESCMS_技術ドキュメント.md](technical/ESCMS_技術ドキュメント.md) | システム全体の技術仕様 |
| [ESCMS_ディレクトリ構造とテーブル設計書.md](technical/ESCMS_ディレクトリ構造とテーブル設計書.md) | ディレクトリ構造・DB設計 |
| [ESCMS_現状システム把握_回答書.md](technical/ESCMS_現状システム把握_回答書.md) | システム全体像のQ&A形式まとめ |
| [design_guidelines.md](technical/design_guidelines.md) | UIデザインガイドライン |

## 📁 migration/ — Replit脱却・移行資料

| ファイル | 内容 |
|---------|------|
| [クライアント向け_移行先準備手順.md](migration/クライアント向け_移行先準備手順.md) | 非エンジニア向けのアカウント・権限・支払い・ドメイン準備手順 |
| [スマートフォン用PDF版](../output/pdf/ESCMS_クライアント向け_移行先準備手順.pdf) | スマートフォンで閲覧・保存・共有できるPDF版 |
| [PHASE1_RESULT.md](migration/PHASE1_RESULT.md) | Phase 1の調査・実装結果 |
| [PHASE2_STARTUP_AND_SUPABASE.md](migration/PHASE2_STARTUP_AND_SUPABASE.md) | Phase 2の技術移行手順 |

## 📄 機能仕様書

| ファイル | 内容 |
|---------|------|
| [feature-unlock-spec.md](feature-unlock-spec.md) | 機能公開ロードマップ仕様書（Phase 1 + Phase 2 アンロック仕様） |
| [roadmap-competitive-features.md](roadmap-competitive-features.md) | 競合分析に基づく追加実装ロードマップ |
| [upsell-monitor-guide.md](upsell-monitor-guide.md) | アップセルモニター運用ガイド |
| [yupuri-exe-escms-integration-spec.md](yupuri-exe-escms-integration-spec.md) | ゆうプリR EXE連携仕様 |
| [comparison-smaregi-ec.md](comparison-smaregi-ec.md) | スマレジ・EC比較分析 |
| [competitive-analysis.md](competitive-analysis.md) | 競合分析ドキュメント |
| [developer-setup-guide.md](developer-setup-guide.md) | 開発者向けセットアップガイド |
| [commitrev-webhook-guide.md](commitrev-webhook-guide.md) | CommitRev Webhook連携ガイド |

## 📁 api-setup/ — ECプラットフォームAPI設定マニュアル

| ファイル | 内容 |
|---------|------|
| [amazon-sp-api-setup.md](api-setup/amazon-sp-api-setup.md) | Amazon SP-API 設定手順 |
| [shopify-api-setup.md](api-setup/shopify-api-setup.md) | Shopify Admin API 設定手順 |
| [wix-api-setup.md](api-setup/wix-api-setup.md) | WIX eCommerce API 設定手順 |

## 📁 os-engine/ — EC判断OS 設計・運用

| ファイル | 内容 |
|---------|------|
| [判断エンジン_ロジック設計書.md](os-engine/判断エンジン_ロジック設計書.md) | 判断エンジンのロジック仕様 |
| [OS_責務境界定義.md](os-engine/OS_責務境界定義.md) | OS Engine の責務範囲定義 |
| [DecisionOS_段階的分離戦略.md](os-engine/DecisionOS_段階的分離戦略.md) | DecisionOS 分離の全体戦略 |
| [DecisionOS_Phase1_実行固定ルール.md](os-engine/DecisionOS_Phase1_実行固定ルール.md) | Phase1 開発の実行ルール |
| [ESCMS_OS分離設計_現状分析と改善計画.md](os-engine/ESCMS_OS分離設計_現状分析と改善計画.md) | OS分離の現状分析・改善計画 |
| [ESCMS_OS分離_開発者議事録.md](os-engine/ESCMS_OS分離_開発者議事録.md) | OS分離に関する設計判断の議事録 |
| [os-consulting-manual.md](os-engine/os-consulting-manual.md) | コンサルティングマニュアル（社内向け） |

## 📁 partner/ — パートナー連携

| ファイル | 内容 |
|---------|------|
| [commitrev-api-guide.md](partner/commitrev-api-guide.md) | CommitRev API連携ガイド |
| [commitrev-setup-guide.md](partner/commitrev-setup-guide.md) | CommitRev テナント設定ガイド |

---

### 整理方針

- **重複削除**: `ESCMS_サービス資料.md`（営業資料の簡易版）と `機能一覧.md`（FEATURES.mdの簡易版）を統合・削除
- **用途別分類**: 営業 / 技術 / API設定 / 機能仕様 / OS設計 / パートナー連携の6カテゴリ
- **正本**: システム全体の設定・状態は `replit.md`（プロジェクトルート）を参照
