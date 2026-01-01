# Amazon SP-API 設定マニュアル

このドキュメントでは、受注一元管理システムでAmazon SP-APIを使用するための設定手順を説明します。

## 目次

1. [前提条件](#前提条件)
2. [開発者登録](#開発者登録)
3. [AWS IAM設定](#aws-iam設定)
4. [アプリケーション登録](#アプリケーション登録)
5. [認証情報の取得](#認証情報の取得)
6. [システムへの設定](#システムへの設定)

---

## 前提条件

### 必要なアカウント

- **Amazon セラーアカウント**: 大口出品（プロフェッショナル）アカウントが必要です（小口出品は対象外）
- **AWSアカウント**: IAMユーザーとロールの作成に必要です

### 確認すべきポリシー

登録前に以下のポリシーを確認してください：

- Acceptable Use Policy (AUP) - 利用規約
- Data Protection Policy (DPP) - データ保護ポリシー
- Solution Provider Agreement - ソリューションプロバイダー契約

---

## 開発者登録

### ステップ 1: 開発者プロファイルの作成

1. **セラーセントラルにログイン**
   - 日本: https://sellercentral.amazon.co.jp
   - 米国: https://sellercentral.amazon.com

2. **開発者ページへ移動**
   - 「アプリ＆サービス」→「アプリの開発」をクリック

3. **開発者プロファイルを入力**
   - **連絡先情報**: 組織の詳細を入力
   - **データアクセス**: 「プライベート開発者: 自社のアプリケーションを開発」を選択
   - **ロール**: 必要なAPIロールを選択（注文管理には「Orders API」が必要）
   - **ユースケース**: SP-APIの使用目的を500文字以内で記載
   - **セキュリティ管理**: セキュリティに関する質問に回答

4. **登録を完了**
   - ポリシーに同意して「登録」をクリック

### ステップ 2: 審査プロセス

- Amazonが開発者プロファイルを評価し、サポートケースを作成します
- 追加の文書が求められる場合があります
- **5日以内に対応**しないとケースがクローズされます

---

## AWS IAM設定

SP-APIを呼び出すためにAWS IAM認証が必要です。

### ステップ 1: IAMユーザーの作成

1. **AWSマネジメントコンソールにログイン**
   - https://console.aws.amazon.com/

2. **IAMコンソールに移動**
   - 「サービス」→「IAM」を選択

3. **ユーザーを作成**
   - 「ユーザー」→「ユーザーを追加」をクリック
   - ユーザー名を入力（例: `sp-api-user`）
   - 「プログラムによるアクセス」を選択

4. **アクセスキーを取得**
   - 作成完了後、以下を安全に保存:
     - **AWS Access Key ID**
     - **AWS Secret Access Key**

### ステップ 2: IAMポリシーの作成

1. **ポリシーを作成**
   - 「ポリシー」→「ポリシーを作成」をクリック

2. **以下のJSONを使用**:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "execute-api:Invoke",
      "Resource": "arn:aws:execute-api:*:*:*"
    }
  ]
}
```

3. **ポリシーをIAMユーザーにアタッチ**

### ステップ 3: IAMロールの作成（オプション）

自己認証の場合はIAMロールも必要です：

1. **ロールを作成**
   - 「ロール」→「ロールを作成」をクリック
   - 「別のAWSアカウント」を選択
   - アカウントIDとして自分のAWSアカウントIDを入力

2. **信頼ポリシーを設定**
3. **ロールARNを記録**

---

## アプリケーション登録

### ステップ 1: アプリの登録

1. **セラーセントラルに戻る**
   - 「アプリ＆サービス」→「アプリの開発」

2. **新しいアプリを追加**
   - 「新しいアプリクライアントを追加」をクリック

3. **アプリ情報を入力**
   - **アプリ名**: 識別しやすい名前（例: 「受注管理システム」）
   - **APIタイプ**: SP-APIを選択
   - **IAM ARN**: 作成したIAMロールのARNを入力

4. **登録を完了**

### ステップ 2: 認証情報の取得

登録完了後、以下の情報が発行されます：

- **LWA Client ID**: `amzn1.application-oa2-client.xxxxx`
- **LWA Client Secret**: `amzn1.oa2-cs.v1.xxxxx`

---

## 認証情報の取得

### 自己認証用Refresh Tokenの取得

1. **セラーセントラルで認証**
   - 「アプリ＆サービス」→「アプリの開発」→「認証」

2. **自分のアプリを認証**
   - 登録したアプリを選択して認証

3. **Refresh Tokenを取得**
   - 認証成功後、Refresh Tokenが発行されます
   - このトークンは**一度しか表示されない**ため、安全に保存してください

---

## システムへの設定

### 必要な認証情報一覧

受注一元管理システムに設定する情報：

| 項目 | 説明 | 例 |
|------|------|-----|
| Client ID | LWAクライアントID | `amzn1.application-oa2-client.xxxxx` |
| Client Secret | LWAクライアントシークレット | `amzn1.oa2-cs.v1.xxxxx` |
| Refresh Token | 自己認証用リフレッシュトークン | `Atzr\|xxxxx` |
| AWS Access Key ID | IAMユーザーのアクセスキー | `AKIAIOSFODNN7EXAMPLE` |
| AWS Secret Access Key | IAMユーザーのシークレットキー | `wJalrXUtnFEMI/K7MDENG/...` |
| Seller ID | 出品者ID（セラーセントラルで確認） | `A1B2C3D4E5F6G7` |

### 設定手順

1. **店舗一覧ページを開く**
   - サイドバーの「店舗管理」をクリック

2. **店舗の設定を開く**
   - 対象のAmazon店舗の「設定」ボタンをクリック

3. **認証情報を入力**
   - 上記の認証情報をすべて入力

4. **接続テストを実行**
   - 「接続テスト」ボタンで設定が正しいか確認

5. **保存**
   - 「保存」ボタンで設定を保存

---

## トラブルシューティング

### よくあるエラー

#### "InvalidGrant" エラー
- **原因**: Refresh Tokenが無効または期限切れ
- **対処**: セラーセントラルで新しいRefresh Tokenを取得

#### "AccessDenied" エラー
- **原因**: IAM権限が不足
- **対処**: IAMポリシーに `execute-api:Invoke` 権限があることを確認

#### "InvalidSignature" エラー
- **原因**: AWS認証情報が正しくない
- **対処**: Access Key IDとSecret Access Keyを再確認

#### "Unauthorized" エラー
- **原因**: LWA認証情報が正しくない
- **対処**: Client IDとClient Secretを再確認

### サポートリソース

- [Amazon SP-API公式ドキュメント](https://developer-docs.amazon.com/sp-api/)
- [セラーセントラル ヘルプ](https://sellercentral.amazon.co.jp/help)
- [AWS IAMドキュメント](https://docs.aws.amazon.com/iam/)

---

## 注意事項

- **セキュリティ**: 認証情報は安全に管理し、第三者と共有しないでください
- **料金**: 2026年1月31日より、サードパーティ開発者にはSP-API利用料が適用されます
- **レート制限**: APIにはリクエスト制限があります。過度なリクエストは避けてください
- **トークン更新**: Refresh Tokenを使用してAccess Tokenを自動更新します（システムが自動処理）

---

## 参考リンク

- [SP-API登録の概要](https://developer-docs.amazon.com/sp-api/docs/sp-api-registration-overview)
- [アプリケーションの登録](https://developer-docs.amazon.com/sp-api/docs/registering-your-application)
- [プライベート開発者登録](https://developer-docs.amazon.com/sp-api/docs/register-as-a-private-developer)
- [GitHub - SP-API Docs](https://github.com/amzn/selling-partner-api-docs)
