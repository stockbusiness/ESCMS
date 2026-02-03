# Shopify Admin API 設定マニュアル

このドキュメントでは、受注一元管理システムでShopify Admin APIを使用するための設定手順を説明します。

**更新日: 2026年2月**（新Dev Dashboard対応版）

## 目次

1. [前提条件](#前提条件)
2. [Dev Dashboardでアプリを作成](#dev-dashboardでアプリを作成)
3. [ストアへのインストール](#ストアへのインストール)
4. [アクセストークンの取得](#アクセストークンの取得)
5. [システムへの設定](#システムへの設定)
6. [トラブルシューティング](#トラブルシューティング)

---

## 前提条件

### 必要な条件

- **Shopifyストア**: 有効なShopifyストアアカウント
- **Shopify Partnersアカウント**: [partners.shopify.com](https://partners.shopify.com) でアカウント作成
- **管理者権限**: ストアの管理者権限

### 重要な変更点（2026年1月〜）

2026年1月1日以降、Shopify管理画面からの新規レガシーカスタムアプリ作成はできなくなりました。
**Dev Dashboard**を使用してアプリを作成する必要があります。

---

## Dev Dashboardでアプリを作成

### ステップ 1: Shopify Partners にアクセス

1. **Shopify Partners にログイン**
   - https://partners.shopify.com にアクセス
   - Shopifyアカウントでログイン（なければ新規作成）

2. **Appsセクションに移動**
   - 左メニューの「Apps」をクリック

### ステップ 2: 新しいアプリを作成

1. **「Create app」をクリック**

2. **アプリの種類を選択**
   - 「Create app manually」を選択

3. **アプリ情報を入力**
   - **App name**: 識別しやすい名前（例: 「ESCMS連携」）
   - **App URL**: 任意のURL（例: `https://escms.work`）
   - 「Create app」をクリック

### ステップ 3: APIスコープを設定

1. **Configuration タブを開く**
   - 作成したアプリの詳細画面で「Configuration」をクリック

2. **Access scopes を設定**
   - 「Configure」をクリック
   - 以下のスコープを追加：

   | スコープ | 説明 |
   |---------|------|
   | `read_orders` | 注文情報の読み取り（必須） |
   | `write_fulfillments` | 出荷情報の書き込み（必須） |
   | `read_products` | 商品情報の読み取り（推奨） |
   | `read_customers` | 顧客情報の読み取り（推奨） |

3. **「Save」をクリック**

---

## ストアへのインストール

### ステップ 1: 開発ストアまたは本番ストアを選択

1. **Distribution タブを開く**

2. **インストール方法を選択**
   - **Single-merchant install**: 自分のストア専用
   - 「Select store」で対象ストアを選択

### ステップ 2: インストールを実行

1. **対象ストアを選択**
   - 例: `flawlessresinbtob.myshopify.com`

2. **「Install」をクリック**

3. **権限を確認して承認**
   - 要求されるスコープを確認
   - 「Install app」をクリック

---

## アクセストークンの取得

### 方法A: インストール後のトークン取得（推奨）

1. **API credentials タブを開く**
   - Dev Dashboard のアプリ詳細画面

2. **「Reveal token once」をクリック**
   - Admin API access token セクション

3. **トークンをコピー**（重要）
   - **このトークンは一度しか表示されません**
   - すぐにコピーして安全に保存

### 方法B: 既存アプリからトークンを再取得

トークンを紛失した場合：

1. **アプリをアンインストール**
   - ストア管理画面 → 設定 → アプリと販売チャネル
   - アプリを選択 → アンインストール

2. **アプリを再インストール**
   - Dev Dashboard から再度インストール

3. **新しいトークンを取得**

### トークンの形式

アクセストークンは以下の形式です：
```
shpat_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## システムへの設定

### 必要な認証情報一覧

受注一元管理システムに設定する情報：

| 項目 | 説明 | 例 |
|------|------|-----|
| Shop Domain | Shopifyストアのドメイン | `flawlessresinbtob.myshopify.com` |
| Access Token | Admin APIアクセストークン | `shpat_xxxxxxxxxx` |

### 設定手順

1. **ESCMSにログイン**
   - https://escms.work にアクセス

2. **店舗設定ページを開く**
   - サイドバーの「店舗設定」をクリック

3. **Shopify店舗を追加または編集**
   - 「店舗追加」または既存店舗の「編集」をクリック

4. **認証情報を入力**
   - **プラットフォーム**: Shopify
   - **Shop Domain**: `your-store.myshopify.com`形式で入力
   - **Access Token**: 取得したアクセストークンを入力

5. **接続テストを実行**
   - 「接続テスト」ボタンで設定が正しいか確認

6. **保存**
   - 「保存」ボタンで設定を保存

---

## トラブルシューティング

### よくあるエラー

#### "Unauthorized" (401) エラー
- **原因**: アクセストークンが無効または期限切れ
- **対処**: 
  - トークンが正しくコピーされているか確認
  - アプリを再インストールして新しいトークンを取得

#### "Forbidden" (403) エラー
- **原因**: 必要なAPIスコープが設定されていない
- **対処**: 
  - Dev Dashboard でスコープ設定を確認
  - `read_orders`と`write_fulfillments`が有効か確認
  - スコープ変更後はアプリの再インストールが必要

#### "Not Found" (404) エラー
- **原因**: Shop Domainが正しくない
- **対処**: 
  - ドメインが`your-store.myshopify.com`形式か確認
  - `https://`は含めない

#### 注文が取得できない
- **原因**: スコープ不足または権限不足
- **対処**: 
  - `read_orders`スコープが有効か確認
  - アプリがストアにインストールされているか確認

### トークンのローテーション

新しいトークンを取得するには：

1. ストア管理画面でアプリをアンインストール
2. Dev Dashboard から再インストール
3. 新しいトークンを取得
4. ESCMSの設定を更新

**注意**: トークンを更新すると、古いトークンは即座に無効になります。

---

## APIバージョン

### 現在のバージョン

- **安定版**: 2025-01
- **プレビュー版**: 2025-04

Shopifyは四半期ごとに新しいAPIバージョンをリリースします。

### 本システムでの対応

本システムは最新の安定版APIを使用するよう設計されています。APIバージョンの更新は自動的に処理されます。

---

## セキュリティに関する注意事項

### トークンの取り扱い

- アクセストークンはパスワードと同様に扱ってください
- 公開リポジトリやクライアントサイドのコードに含めないでください
- 本システムではトークンは暗号化して保存されます

### 最小権限の原則

- 必要なスコープのみを有効にしてください
- 不要な書き込み権限は避けてください

---

## 参考リンク

- [Shopify Partners Dashboard](https://partners.shopify.com)
- [Shopify Admin API公式ドキュメント](https://shopify.dev/docs/api/admin)
- [アクセストークンの生成](https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens)
- [APIスコープ一覧](https://shopify.dev/docs/api/usage/access-scopes)
