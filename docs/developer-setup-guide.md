# ECプラットフォーム 開発者登録・API設定ガイド

このガイドは、ESCMSシステム管理者がOAuth連携に必要なAPI資格情報を取得し、管理画面に設定するための手順をまとめたものです。

> **対象**: ESCMSシステム管理者  
> **前提**: ESCMSが稼働中で、管理画面（`/admin/settings`）にアクセスできること

---

## 目次

1. [Amazon SP-API](#1-amazon-sp-api)
2. [Shopify](#2-shopify)
3. [BASE](#3-base)
4. [eBay](#4-ebay)
5. [Etsy](#5-etsy)
6. [カラーミーショップ](#6-カラーミーショップ)

---

## 1. Amazon SP-API

### 前提条件
- Amazon Seller Centralのアカウント
- Amazon Developer Central（https://developer.amazonservices.jp/）への登録

### 取得が必要な情報
| 項目 | 説明 |
|------|------|
| Client ID | SP-APIアプリのLWA Client ID |
| Client Secret | SP-APIアプリのLWA Client Secret |
| AWS Access Key ID | IAMユーザーのアクセスキー |
| AWS Secret Access Key | IAMユーザーのシークレットキー |
| Application ID | SP-APIアプリのApplication ID（OAuth認可に必要） |

### 手順

#### ステップ1: Developer Centralでアプリを登録

1. https://developer.amazonservices.jp/ にアクセス
2. 「デベロッパーセントラル」にログイン
3. 上部メニュー「アプリとサービス」→「アプリの登録」をクリック
4. 以下の情報を入力:
   - **アプリ名**: `ESCMS連携`（任意の名前）
   - **APIの種類**: `SP-API`
   - **OAuth リダイレクトURI**: `{あなたのESCMS URL}/api/amazon/oauth/callback`
     - 例: `https://your-escms.replit.app/api/amazon/oauth/callback`
5. 「登録」をクリック

#### ステップ2: LWA資格情報を取得

1. 登録したアプリの詳細画面を開く
2. 「LWA資格情報」セクションを確認
3. 以下をメモ:
   - **Client ID**: `amzn1.application-oa2-client.xxxxxxxx` の形式
   - **Client Secret**: 「表示」をクリックしてコピー
4. 「アプリID」もメモ（amzn1.sp.solution.xxxxx の形式）

#### ステップ3: IAMユーザーを作成

1. AWS Management Console（https://console.aws.amazon.com/iam/）にアクセス
2. 「ユーザー」→「ユーザーを追加」
3. ユーザー名: `escms-sp-api`（任意）
4. 「アクセスキー - プログラムによるアクセス」にチェック
5. 以下のポリシーを選択（またはインラインポリシーを作成）:
   - `AmazonSPAPIExecutionRole`（Amazon提供のロール）
6. 作成後、**Access Key ID** と **Secret Access Key** をメモ
   - **注意**: Secret Access Keyはこの画面でしか表示されません

#### ステップ4: ESCMSに設定

1. ESCMSの管理画面 `/admin/settings` を開く
2. 「Amazon SP-API設定」セクションを見つける
3. 以下を入力:
   - Client ID
   - Client Secret
   - AWS Access Key ID
   - AWS Secret Access Key
   - Application ID
4. 「設定を保存」をクリック

#### 設定後の動作
- テナントがAmazon JP/USストアを追加すると、Seller IDを入力するだけでOAuth認可画面が表示されます
- テナントがAmazonのログイン画面で許可すると、Refresh Tokenが自動取得されます

---

## 2. Shopify

### 前提条件
- Shopify Partnersアカウント（https://partners.shopify.com/）

### 取得が必要な情報
| 項目 | 説明 |
|------|------|
| Client ID | Shopifyアプリの Client ID |
| Client Secret | Shopifyアプリの Client Secret |

### 手順

#### ステップ1: Shopify Partnersでアプリを作成

1. https://partners.shopify.com/ にログイン
2. 左メニュー「Apps」をクリック
3. 「Create app」ボタンをクリック
4. 「Create app manually」を選択
5. アプリ名に `ESCMS連携` と入力して「Create」をクリック

#### ステップ2: URLの設定

1. 作成したアプリの詳細画面を開く
2. 「Configuration」タブをクリック
3. 「URLs」セクションで以下を設定:
   - **App URL**: `{あなたのESCMS URL}`
     - 例: `https://your-escms.replit.app`
   - **Allowed redirection URL(s)**: `{あなたのESCMS URL}/api/shopify/oauth/callback`
     - 例: `https://your-escms.replit.app/api/shopify/oauth/callback`
4. 「Save and release」をクリック

#### ステップ3: APIスコープの設定

1. 「Configuration」タブの「Access scopes」セクションを探す
2. 「Configure」または「スコープを選択」をクリックすると、スコープ選択ダイアログが開く
3. ダイアログ上部のAPI種類フィルターで **「Admin API」** を選択（Customer Account APIやStorefront APIではありません）
4. 検索ボックスを使って以下のスコープを検索し、**Admin API** の列にチェックを入れてください:

| 検索キーワード | 選択するスコープ（Admin API） | 用途 |
|---|---|---|
| `products` | `read_products`, `write_products` | 商品情報の読み書き |
| `orders` | `read_orders`, `write_orders` | 注文情報の読み書き |
| `customers` | `read_customers` | 顧客情報の読み取り |
| `inventory` | `read_inventory`, `write_inventory` | 在庫情報の読み書き |
| `shipping` | `read_shipping`, `write_shipping` | 配送情報の読み書き |
| `fulfillments` | `read_fulfillments`, `write_fulfillments` | フルフィルメント情報の読み書き |

> **重要**: スコープ選択ダイアログでは「Admin API」「Customer Account API」「Storefront API」の3種類が表示されます。ESCMSが使用するのは **Admin API** のスコープのみです。間違えて他のAPIのスコープを選択しないようご注意ください。

5. すべてのスコープにチェックを入れたら「完了」をクリック
6. 「Save and release」をクリックして設定を保存

> **注意**: 一部のスコープは、バージョンに含める前にShopifyの許可が必要な場合があります。「アクセスをリクエスト」リンクが表示された場合は、リンクからリクエストを送信してください。

#### ステップ4: API資格情報を取得

1. 「Overview」タブに戻る
2. 「Client credentials」セクションを確認
3. 以下をメモ:
   - **Client ID**: 英数字の文字列
   - **Client Secret**: 「Show」をクリックしてコピー

#### ステップ5: ESCMSに設定

1. ESCMSの管理画面 `/admin/settings` を開く
2. 「Shopify API設定」セクションを見つける
3. 以下を入力:
   - API Key（Client ID）
   - API Secret Key（Client Secret）
4. 「設定を保存」をクリック

#### 設定後の動作
- テナントがShopifyストアを追加すると、Shop Domain（例: `your-store.myshopify.com`）を入力するだけで「Shopifyで認可する」ボタンが表示されます
- テナントがShopifyの認可画面で許可すると、Access Tokenが自動取得されます

---

## 3. BASE

### 前提条件
- BASE Developersアカウント（https://developers.thebase.in/）

### 取得が必要な情報
| 項目 | 説明 |
|------|------|
| Client ID | BASEアプリのClient ID |
| Client Secret | BASEアプリのClient Secret |

### 手順

#### ステップ1: BASE Developersでアプリを作成

1. https://developers.thebase.in/ にアクセス
2. ログインまたは新規登録
3. 「マイアプリ」→「新規アプリ作成」をクリック
4. 以下の情報を入力:
   - **アプリ名**: `ESCMS連携`
   - **アプリの説明**: `EC統合管理システムとの連携`
   - **コールバックURL**: `{あなたのESCMS URL}/api/base/oauth/callback`
     - 例: `https://your-escms.replit.app/api/base/oauth/callback`
   - **権限**: 以下にチェック:
     - `read_orders` - 注文情報の読み取り
     - `read_items` - 商品情報の読み取り
     - `write_items` - 商品情報の書き込み
     - `read_users` - ショップ情報の読み取り
5. 「作成」をクリック

#### ステップ2: API資格情報を取得

1. 作成したアプリの詳細画面を開く
2. 以下をメモ:
   - **Client ID**: 英数字の文字列
   - **Client Secret**: 英数字の文字列

#### ステップ3: ESCMSに設定

1. ESCMSの管理画面 `/admin/settings` を開く
2. 「BASE API設定」セクションを見つける
3. 以下を入力:
   - Client ID
   - Client Secret
4. 「設定を保存」をクリック

#### 設定後の動作
- テナントがBASEストアを追加すると、「BASEで認可する」ボタンが表示されます
- テナントがBASEの認可画面で許可すると、Access TokenとRefresh Tokenが自動取得されます

---

## 4. eBay

### 前提条件
- eBay Developer Programアカウント（https://developer.ebay.com/）

### 取得が必要な情報
| 項目 | 説明 |
|------|------|
| App ID（Client ID） | eBayアプリのApplication ID |
| Cert ID（Client Secret） | eBayアプリのCertificate ID |
| RuName | eBayアプリのRedirect URL Name |

### 手順

#### ステップ1: eBay Developer Programに登録

1. https://developer.ebay.com/ にアクセス
2. 「Join」または「Sign In」をクリック
3. eBayアカウントでログイン（なければ新規作成）

#### ステップ2: アプリケーションを作成

1. ログイン後、「Hi [ユーザー名]」→「Application access keys」をクリック
2. または https://developer.ebay.com/my/keys にアクセス
3. 「Create a keyset」をクリック
4. 以下を設定:
   - **Application Title**: `ESCMS連携`
   - **Environment**: `Production`（本番環境）
     - ※ テスト時は `Sandbox` を選択
5. 作成後、以下をメモ:
   - **App ID (Client ID)**: 英数字の文字列
   - **Cert ID (Client Secret)**: 英数字の文字列
   - **Dev ID**: メモしておく（APIコールで必要になる場合あり）

#### ステップ3: RuName（Redirect URL Name）を作成

1. Application access keys画面で、Production keysetの行にある「User Tokens」リンクをクリック
2. 「Get a Token from eBay via Your Application」セクションを見つける
3. 「Add eBay Redirect URL」をクリック
4. 以下を入力:
   - **Your auth accepted URL（Accept URL）**: `{あなたのESCMS URL}/api/ebay/oauth/callback`
     - 例: `https://your-escms.replit.app/api/ebay/oauth/callback`
   - **Your auth declined URL**: `{あなたのESCMS URL}/api/ebay/oauth/callback`（同じURLで可）
   - **Your privacy policy URL**: 自社のプライバシーポリシーURL
5. 「Save」をクリック
6. 生成された **RuName** をメモ（例: `Your_Company-YourApp-PRD-xxxxxxxx-xxxxxxxx`）

#### ステップ4: OAuth Scopeを確認

ESCMSが使用するeBay APIスコープ:
- `https://api.ebay.com/oauth/api_scope/sell.fulfillment` - フルフィルメント管理
- `https://api.ebay.com/oauth/api_scope/sell.inventory` - 在庫管理
- `https://api.ebay.com/oauth/api_scope/sell.account` - アカウント管理
- `https://api.ebay.com/oauth/api_scope/sell.marketing` - マーケティング

これらのスコープはESCMSが自動的にOAuth認可URLに含めます。

#### ステップ5: ESCMSに設定

1. ESCMSの管理画面 `/admin/settings` を開く
2. 「eBay API設定」セクションを見つける
3. 以下を入力:
   - App ID（Client ID）
   - Cert ID（Client Secret）
   - RuName
4. 「設定を保存」をクリック

#### 設定後の動作
- テナントがeBayストアを追加すると、「eBayで認可する」ボタンが表示されます
- テナントがeBayの認可画面で許可すると、Refresh Tokenが自動取得されます

#### 手動設定（OAuthが利用できない場合）
システムレベルの資格情報が未設定の場合、テナントは手動でAPI資格情報を入力できます:
- **Client ID（App ID）**: テナント自身のeBay Developer Programで取得したApp ID
- **Client Secret（Cert ID）**: テナント自身のCert ID
- **Refresh Token**: eBay User Token Tool等で取得した長期間有効なRefresh Token

### 注意事項
- eBayのProduction Keyは申請と審査が必要な場合があります。Sandbox環境でのテストを先に行ってください
- RuNameのAccept URLは、ESCMSのドメインが変更された場合に更新が必要です

---

## 5. Etsy

### 前提条件
- Etsyアカウント
- Etsy Developer Portalへの登録（https://www.etsy.com/developers/）

### 取得が必要な情報
| 項目 | 説明 |
|------|------|
| API Keystring | EtsyアプリのKeystring（Client IDとしても使用） |

### 手順

#### ステップ1: Etsy Developer Portalに登録

1. https://www.etsy.com/developers/ にアクセス
2. Etsyアカウントでログイン
3. 「Register as a developer」をクリック（初回のみ）
4. 開発者規約に同意

#### ステップ2: アプリケーションを作成

1. 「Create a new app」をクリック
2. 以下の情報を入力:
   - **App Name**: `ESCMS連携`
   - **Description**: `EC統合管理システムとの連携アプリ`
3. 「Create App」をクリック

#### ステップ3: Callback URLを設定

1. 作成したアプリの設定画面を開く
2. 「Edit App」をクリック
3. 「Callback URL」に以下を入力:
   - `{あなたのESCMS URL}/api/etsy/oauth/callback`
     - 例: `https://your-escms.replit.app/api/etsy/oauth/callback`
4. 「Save Changes」をクリック

#### ステップ4: API Keystringを取得

1. アプリの詳細画面で「Keystring」をメモ
   - 英数字のランダムな文字列です

#### ステップ5: ESCMSに設定

1. ESCMSの管理画面 `/admin/settings` を開く
2. 「Etsy API設定」セクションを見つける
3. 以下を入力:
   - API Keystring
4. 「設定を保存」をクリック

#### 設定後の動作
- テナントがEtsyストアを追加すると、Shop ID入力欄と「Etsyで認可する」ボタンが表示されます
- テナントがEtsyの認可画面で許可すると、Access TokenとRefresh Tokenが自動取得されます
- Etsyは OAuth 2.0 with PKCE を使用しており、ESCMSが自動的にPKCE処理を行います

#### 手動設定（OAuthが利用できない場合）
システムレベルのAPI Keystringが未設定の場合、テナントは手動でAPI資格情報を入力できます。テナントが手動設定する場合に必要な情報:
- **API Keystring**: テナント自身のEtsyアプリのKeystring
- **Access Token**: Etsyアプリの認可後に取得したOAuth Access Token
- **Shop ID**: Etsyショップの数値ID（ショップURL等から確認可能）

#### OAuth Scope
ESCMSが使用するEtsy APIスコープ:
- `transactions_r` - 取引情報の読み取り
- `listings_r` - 出品情報の読み取り
- `listings_w` - 出品情報の書き込み
- `shops_r` - ショップ情報の読み取り

### 注意事項
- Etsyの本番APIキーの発行には審査が必要な場合があります
- アプリの利用規約を確認し、API利用ガイドラインに従ってください

---

## 6. カラーミーショップ

### 前提条件
- カラーミーショップ デベロッパーアカウント（https://api.shop-pro.jp/developers/）

### 取得が必要な情報
| 項目 | 説明 |
|------|------|
| Client ID | カラーミーアプリのClient ID |
| Client Secret | カラーミーアプリのClient Secret |

### 手順

#### ステップ1: デベロッパー登録

1. https://api.shop-pro.jp/developers/ にアクセス
2. 「新規登録」をクリック
3. 必要事項を入力してデベロッパーアカウントを作成

#### ステップ2: アプリケーションを作成

1. デベロッパー管理画面にログイン
2. 「アプリケーション一覧」→「新規作成」をクリック
3. 以下の情報を入力:
   - **アプリケーション名**: `ESCMS連携`
   - **アプリケーションの説明**: `EC統合管理システムとの連携`
   - **アプリURL**: `{あなたのESCMS URL}`
     - 例: `https://escms.work`
   - **リダイレクトURL**: `{あなたのESCMS URL}/api/colorme/oauth/callback`
     - 例: `https://escms.work/api/colorme/oauth/callback`
   - **アプリ設定ページ等URL**: `{あなたのESCMS URL}/apps/colorme`
     - 例: `https://escms.work/apps/colorme`
     - ※ カラーミーショップオーナーがアプリ詳細ページの「設定」ボタンを押した際に遷移するページです
   - **アプリのロゴ画像**: 120px×120px以上の正方形のESCMSロゴ画像
4. 「作成」をクリック

#### ステップ3: API資格情報を取得

1. 作成したアプリの詳細画面を開く
2. 以下をメモ:
   - **Client ID**: アプリケーションのID
   - **Client Secret**: 「表示」をクリックしてコピー

#### ステップ4: ESCMSに設定

1. ESCMSの管理画面 `/admin/settings` を開く
2. 「カラーミーショップ API設定」セクションを見つける
3. 以下を入力:
   - Client ID
   - Client Secret
4. 「設定を保存」をクリック

#### 設定後の動作
- テナントがカラーミーショップを追加すると、「カラーミーショップで認可する」ボタンが表示されます
- テナントがカラーミーの認可画面で許可すると、Access Tokenが自動取得されます

#### 手動設定（OAuthが利用できない場合）
システムレベルのClient ID/Secretが未設定の場合、テナントは手動でAccess Tokenを入力できます:
- **Access Token**: カラーミーショップの管理画面またはOAuth認可フローで取得したアクセストークン
- カラーミーショップ管理画面の「アプリ」→接続済みアプリから確認できます

#### OAuth Scope
ESCMSが使用するカラーミーショップ APIスコープ:
- `read_products` - 商品情報の読み取り
- `write_products` - 商品情報の書き込み
- `read_sales` - 売上情報の読み取り
- `write_sales` - 売上情報の書き込み

---

## トラブルシューティング

### よくある問題

#### 「OAuth認可URLの生成に失敗しました」と表示される
- ESCMSの管理画面でAPI資格情報が正しく保存されているか確認してください
- 特にClient Secret（暗号化されて保存されるため、入力ミスに注意）

#### テナントがOAuth認可ボタンを押してもエラーになる
- リダイレクトURL / コールバックURLが正しく設定されているか確認してください
- ESCMSのURLが変更された場合、各プラットフォームのリダイレクトURLも更新が必要です

#### 「接続テストに失敗しました」と表示される
- API資格情報が正しいか確認
- 各プラットフォームのAPI利用制限に達していないか確認
- プラットフォーム側でアプリが有効になっているか確認

### コールバックURL一覧

ESCMSのURLが `https://your-escms.example.com` の場合:

| プラットフォーム | コールバックURL |
|---|---|
| Amazon SP-API | `https://your-escms.example.com/api/amazon/oauth/callback` |
| Shopify | `https://your-escms.example.com/api/shopify/oauth/callback` |
| BASE | `https://your-escms.example.com/api/base/oauth/callback` |
| eBay | `https://your-escms.example.com/api/ebay/oauth/callback` |
| Etsy | `https://your-escms.example.com/api/etsy/oauth/callback` |
| カラーミーショップ | `https://your-escms.example.com/api/colorme/oauth/callback` |

> **重要**: ESCMSのドメインが変更された場合は、すべてのプラットフォームのリダイレクトURL設定を更新する必要があります。
