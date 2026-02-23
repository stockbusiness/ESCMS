# WIX eCommerce API 設定マニュアル

このドキュメントでは、受注一元管理システムでWIX eCommerce APIを使用するための設定手順を説明します。

## 目次

1. [前提条件](#前提条件)
2. [WIXアプリの作成](#wixアプリの作成)
3. [OAuth認証の設定](#oauth認証の設定)
4. [アクセストークンの取得](#アクセストークンの取得)
5. [システムへの設定](#システムへの設定)
6. [トラブルシューティング](#トラブルシューティング)

---

## 前提条件

### 必要な条件

- **WIXアカウント**: 有効なWIXアカウント
- **WIXストア**: eCommerce機能が有効になっているWIXサイト
- **WIX Premiumプラン**: API機能を利用するにはプレミアムプランが必要です

### API機能

WIX eCommerce APIで利用できる機能：

| 機能 | 説明 |
|------|------|
| 注文取得 | 注文一覧・詳細の取得 |
| 注文更新 | 注文ステータスの更新 |
| フルフィルメント | 出荷情報の登録 |
| トランザクション | 支払い情報の取得 |

---

## WIXアプリの作成

### ステップ 1: WIX開発者センターにアクセス

1. **開発者センターにログイン**
   - https://dev.wix.com/

2. **アプリダッシュボードを開く**
   - 「Create New App」または「アプリを作成」をクリック

### ステップ 2: アプリを作成

1. **アプリ情報を入力**
   - **アプリ名**: 識別しやすい名前（例: 「受注管理システム連携」）
   - **アプリの説明**: 用途を簡潔に記載

2. **OAuth設定**
   - 「OAuth」セクションでリダイレクトURLを設定

### ステップ 3: 必要な権限を設定

eCommerce機能に必要な権限（Permissions）：

| 権限スコープ | 説明 |
|-------------|------|
| `WIX_STORES.READ_ORDERS` | 注文情報の読み取り |
| `WIX_STORES.MANAGE_ORDERS` | 注文の管理 |
| `WIX_STORES.READ_PRODUCTS` | 商品情報の読み取り |

権限の設定方法：
1. アプリ設定の「Permissions」セクションを開く
2. 必要な権限を選択
3. 「Save」をクリック

---

## OAuth認証の設定

### ステップ 1: クライアント情報の取得

1. **OAuth設定を開く**
   - アプリダッシュボードの「OAuth」タブをクリック

2. **認証情報を取得**
   - **App ID**: アプリのユニークID
   - **App Secret Key**: アプリのシークレットキー（安全に保管）

### ステップ 2: リダイレクトURLの設定

1. **リダイレクトURLを追加**
   - OAuth認証完了後にリダイレクトされるURL
   - 例: `https://your-domain.com/callback`

---

## アクセストークンの取得

### 方法 1: OAuth 2.0フロー（推奨）

1. **認可リクエストを送信**

```
https://www.wix.com/installer/install?
  token=YOUR_TOKEN&
  appId=YOUR_APP_ID&
  redirectUrl=YOUR_REDIRECT_URL
```

2. **認可コードを受信**
   - ユーザーが認可すると、リダイレクトURLに認可コードが送られます

3. **アクセストークンを取得**

```javascript
POST https://www.wixapis.com/oauth/access

{
  "grant_type": "authorization_code",
  "client_id": "YOUR_APP_ID",
  "client_secret": "YOUR_APP_SECRET",
  "code": "AUTHORIZATION_CODE"
}
```

4. **レスポンス例**

```json
{
  "access_token": "xxxxx",
  "refresh_token": "xxxxx",
  "expires_in": 3600
}
```

### 方法 2: API キー（簡易版）

WIXダッシュボードからAPIキーを直接生成することも可能です：

1. **サイト設定を開く**
   - WIXダッシュボード → 設定 → 高度な設定

2. **APIキーを生成**
   - 「APIキーを生成」をクリック
   - 必要な権限を選択
   - キーをコピーして安全に保管

---

## システムへの設定

### 必要な認証情報一覧

受注一元管理システムに設定する情報：

| 項目 | 説明 | 例 |
|------|------|-----|
| Site ID | WIXサイトのID | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| Access Token | OAuth認証で取得したトークン | `xxxxx` |

### Site IDの確認方法

1. **WIXダッシュボードにログイン**
2. **ダッシュボードのURLを確認**
   - URL形式: `https://manage.wix.com/dashboard/SITE_ID/...`
   - `SITE_ID`の部分がサイトIDです

3. **または設定から確認**
   - サイト設定 → サイト情報 → サイトID

### 設定手順

1. **店舗一覧ページを開く**
   - サイドバーの「店舗管理」をクリック

2. **WIX店舗を追加**
   - 「店舗追加」ボタンをクリック
   - プラットフォームで「WIX」を選択

3. **認証情報を入力**
   - **Site ID**: WIXサイトのID
   - **Access Token**: 取得したアクセストークン

4. **接続テストを実行**
   - 「接続テスト」ボタンで設定が正しいか確認

5. **保存**
   - 「保存」ボタンで設定を保存

---

## トラブルシューティング

### よくあるエラー

#### "Unauthorized" (401) エラー
- **原因**: アクセストークンが無効または期限切れ
- **対処**: 
  - トークンが正しくコピーされているか確認
  - リフレッシュトークンを使用して新しいアクセストークンを取得

#### "Forbidden" (403) エラー
- **原因**: 必要な権限が設定されていない
- **対処**: 
  - アプリの権限設定を確認
  - `WIX_STORES.READ_ORDERS`と`WIX_STORES.MANAGE_ORDERS`が有効か確認

#### "Not Found" (404) エラー
- **原因**: Site IDが正しくない
- **対処**: 
  - サイトIDがUUID形式（xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx）か確認
  - WIXダッシュボードのURLからサイトIDを再確認

#### レート制限エラー (429)
- **原因**: APIリクエストが多すぎる
- **対処**: 
  - WIX APIは200リクエスト/分の制限があります
  - リクエスト間隔を空けてください

### トークンの更新

アクセストークンには有効期限があります。期限切れ前にリフレッシュが必要です：

```javascript
POST https://www.wixapis.com/oauth/access

{
  "grant_type": "refresh_token",
  "client_id": "YOUR_APP_ID",
  "client_secret": "YOUR_APP_SECRET",
  "refresh_token": "YOUR_REFRESH_TOKEN"
}
```

---

## APIレート制限

WIX APIには以下の制限があります：

| 制限 | 値 |
|------|-----|
| リクエスト/分 | 200 |
| 同時接続数 | 制限あり |

### ベストプラクティス

- 可能な限りバッチ処理を使用
- キャッシュを活用
- エラー時は指数バックオフでリトライ

---

## セキュリティに関する注意事項

### トークンの取り扱い

- アクセストークンはパスワードと同様に扱ってください
- 公開リポジトリやクライアントサイドのコードに含めないでください
- 本システムではトークンは暗号化して保存されます

### App Secretの保護

- App Secretは絶対に公開しないでください
- サーバーサイドでのみ使用してください

---

## 参考リンク

- [WIX Developer Center](https://dev.wix.com/)
- [WIX eCommerce API Documentation](https://dev.wix.com/docs/rest/business-solutions/e-commerce/orders/introduction)
- [WIX OAuth Documentation](https://dev.wix.com/docs/build-apps/develop-your-app/api-integrations/rest)
- [WIX API Reference](https://dev.wix.com/docs/api-reference)
