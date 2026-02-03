# Shopify Admin API 設定マニュアル

このドキュメントでは、受注一元管理システムでShopify Admin APIを使用するための設定手順を説明します。

**更新日: 2026年2月**（新Dev Dashboard対応版 - Client Credentials方式）

## 目次

1. [前提条件](#前提条件)
2. [Dev Dashboardでアプリを作成](#dev-dashboardでアプリを作成)
3. [APIスコープの設定](#apiスコープの設定)
4. [ストアへのインストール](#ストアへのインストール)
5. [Client IDとSecretの取得](#client-idとsecretの取得)
6. [システムへの設定](#システムへの設定)
7. [トラブルシューティング](#トラブルシューティング)

---

## 前提条件

### 必要な条件

- **Shopifyストア**: 有効なShopifyストアアカウント
- **Shopify Partnersアカウント**: [partners.shopify.com](https://partners.shopify.com) でアカウント作成
- **管理者権限**: ストアの管理者権限

### 重要な変更点（2026年1月〜）

2026年1月1日以降、Shopify管理画面からの新規レガシーカスタムアプリ作成はできなくなりました。
**Dev Dashboard**を使用し、**Client Credentials**方式で認証する必要があります。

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
   - **App URL**: `https://escms.work`
   - 「Create app」をクリック

---

## APIスコープの設定

### ステップ 1: Configuration タブを開く

1. 作成したアプリの詳細画面で「**Configuration**」をクリック

2. 「**Configure**」をクリック

### ステップ 2: Access scopes を設定

受注一元管理システムに必要なスコープ：

| スコープ | 説明 |
|---------|------|
| `read_orders` | 注文情報の読み取り（必須） |
| `write_fulfillments` | 出荷情報の書き込み（必須） |
| `read_products` | 商品情報の読み取り（推奨） |
| `read_customers` | 顧客情報の読み取り（推奨） |

3. 「**Save**」をクリック

---

## ストアへのインストール

### ステップ 1: Distribution タブを開く

1. アプリ詳細画面で「**Distribution**」タブをクリック

### ステップ 2: インストール方法を選択

1. **Single-merchant install**: 自分のストア専用
   - 「**Select store**」で対象ストアを選択

### ステップ 3: インストールを実行

1. 対象ストアを選択（例: `flawlessresinbtob.myshopify.com`）

2. 「**Install**」をクリック

3. 権限を確認して「**Install app**」をクリック

---

## Client IDとSecretの取得

### ステップ 1: Settings タブを開く

1. Dev Dashboard のアプリ詳細画面で「**Settings**」タブをクリック

### ステップ 2: Client credentials をコピー

1. **Client ID** をコピー
   - 形式: `cf3f8f301542d027e670fd3376f6568c`

2. **Client Secret** の「**Show**」をクリックしてコピー
   - 形式: `shpss_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

### 重要な注意事項

- Client Secretは安全に保管してください
- ESCMSではClient Secretは暗号化して保存されます
- システムは自動的にアクセストークンを取得します（有効期限24時間）

---

## システムへの設定

### 必要な認証情報一覧

受注一元管理システムに設定する情報：

| 項目 | 説明 | 例 |
|------|------|-----|
| Shop Domain | Shopifyストアのドメイン | `flawlessresinbtob.myshopify.com` |
| Client ID | アプリのClient ID | `cf3f8f301542d027e670fd3376f6568c` |
| Client Secret | アプリのClient Secret | `shpss_xxxxxxxxxx` |

### 設定手順

1. **ESCMSにログイン**
   - https://escms.work にアクセス

2. **店舗設定ページを開く**
   - サイドバーの「店舗設定」をクリック

3. **Shopify店舗を追加または編集**
   - 「店舗追加」または既存店舗の「接続ウィザード」をクリック

4. **認証情報を入力**
   - **Shop Domain**: `your-store.myshopify.com`形式で入力
   - **Client ID**: Dev Dashboardからコピー
   - **Client Secret**: Dev Dashboardからコピー

5. **接続テストを実行**
   - 「接続をテスト」ボタンで設定が正しいか確認

6. **完了**
   - 接続成功後、注文の同期が開始されます

---

## トラブルシューティング

### よくあるエラー

#### "AUTH_FAILED" エラー
- **原因**: Client IDまたはClient Secretが正しくない
- **対処**: 
  - Dev DashboardでClient IDとSecretを再確認
  - 正しくコピーされているか確認

#### "Forbidden" (403) エラー
- **原因**: 必要なAPIスコープが設定されていない
- **対処**: 
  - Dev DashboardでConfigurationタブを確認
  - `read_orders`と`write_fulfillments`が有効か確認
  - スコープ変更後はアプリの再インストールが必要

#### "Not Found" (404) エラー
- **原因**: Shop Domainが正しくない
- **対処**: 
  - ドメインが`your-store.myshopify.com`形式か確認
  - `https://`は含めない

#### 注文が取得できない
- **原因**: アプリがストアにインストールされていない
- **対処**: 
  - Dev DashboardのDistributionタブでインストール状況を確認
  - 必要に応じて再インストール

### アプリの再インストール

1. ストア管理画面 → 設定 → アプリと販売チャネル
2. アプリを選択 → アンインストール
3. Dev Dashboard → Distribution → 再インストール

---

## APIバージョン

### 現在のバージョン

- **安定版**: 2024-01

Shopifyは四半期ごとに新しいAPIバージョンをリリースします。

### 本システムでの対応

本システムは安定版APIを使用するよう設計されています。APIバージョンの更新は自動的に処理されます。

---

## セキュリティに関する注意事項

### 認証情報の取り扱い

- Client Secretはパスワードと同様に扱ってください
- 公開リポジトリやクライアントサイドのコードに含めないでください
- 本システムでは認証情報はAES-256-GCMで暗号化して保存されます

### 最小権限の原則

- 必要なスコープのみを有効にしてください
- 不要な書き込み権限は避けてください

---

## 参考リンク

- [Shopify Partners Dashboard](https://partners.shopify.com)
- [Client Credentials Grant](https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant)
- [Shopify Admin API公式ドキュメント](https://shopify.dev/docs/api/admin)
- [APIスコープ一覧](https://shopify.dev/docs/api/usage/access-scopes)
