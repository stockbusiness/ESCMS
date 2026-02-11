# Amazon SP-API 設定マニュアル（システム管理者向け）

このドキュメントでは、ESCMSにAmazon SP-APIを連携するための設定手順を説明します。

ESCMSでは、**システム管理者がアプリを1つ登録**し、**ユーザー（出品者）はそのアプリを認可するだけ**で接続が完了する仕組みを採用しています。

---

## 目次

1. [全体の流れ](#全体の流れ)
2. [前提条件](#前提条件)
3. [ステップ1: Amazon開発者アカウントの登録](#ステップ1-amazon開発者アカウントの登録)
4. [ステップ2: AWS IAMの設定](#ステップ2-aws-iamの設定)
5. [ステップ3: SP-APIアプリの登録](#ステップ3-sp-apiアプリの登録)
6. [ステップ4: ESCMSへの環境変数設定](#ステップ4-escmsへの環境変数設定)
7. [ユーザー側の操作（出品者向け）](#ユーザー側の操作出品者向け)
8. [トラブルシューティング](#トラブルシューティング)
9. [注意事項](#注意事項)
10. [参考リンク](#参考リンク)

---

## 全体の流れ

```
┌───────────────────────────────────────────────────┐
│  システム管理者（1回だけ実施）                       │
│                                                     │
│  1. Amazon開発者アカウントを登録                      │
│  2. AWSでIAMユーザー・ロールを作成                   │
│  3. Seller Centralでアプリを登録                     │
│  4. ESCMSに環境変数（認証情報）を設定                │
└───────────────────────────────────────────────────┘
                        ↓
┌───────────────────────────────────────────────────┐
│  ユーザー（出品者）の操作                            │
│                                                     │
│  1. ESCMSの店舗設定画面で「Amazonと連携する」を押す   │
│  2. Amazonのログイン画面で許可する                    │
│  3. 自動的にESCMSに戻り、接続完了                    │
└───────────────────────────────────────────────────┘
```

---

## 前提条件

### システム管理者に必要なもの

- **Amazon セラーアカウント**（大口出品 / プロフェッショナルプラン）
- **AWSアカウント**（IAM設定用）
- **ESCMSの管理者権限**（環境変数の設定用）

### 確認すべきポリシー

登録前に以下のAmazonポリシーを確認・同意してください：

- Acceptable Use Policy（AUP）- 利用規約
- Data Protection Policy（DPP）- データ保護ポリシー

---

## ステップ1: Amazon開発者アカウントの登録

### 1-1. セラーセントラルにログイン

| マーケットプレイス | URL |
|---|---|
| 日本（Amazon.co.jp） | https://sellercentral.amazon.co.jp |
| 米国（Amazon.com） | https://sellercentral.amazon.com |

### 1-2. 開発者プロファイルの作成

1. メニューから **「アプリとサービス」→「アプリの開発」** をクリック
2. 初回は開発者プロファイルの入力を求められます

入力項目：

| 項目 | 入力内容 |
|---|---|
| 連絡先情報 | 組織名・担当者名・メールアドレス |
| データアクセス | **「プライベート開発者: 自社のアプリケーションを開発」** を選択 |
| ロール | **Orders API**（注文管理に必須）を選択 |
| ユースケース | SP-APIの使用目的を記載（例：「複数ECプラットフォームの注文を一元管理するため」） |
| セキュリティ管理 | セキュリティに関する質問に回答 |

3. ポリシーに同意して **「登録」** をクリック

### 1-3. 審査プロセス

- Amazonが開発者プロファイルを審査します
- 追加の文書を求められる場合があります
- **5日以内に対応**しないとケースがクローズされるのでご注意ください
- 審査完了後、アプリの登録が可能になります

---

## ステップ2: AWS IAMの設定

SP-APIの呼び出しにはAWS IAM認証が必要です。

### 2-1. AWSマネジメントコンソールにログイン

https://console.aws.amazon.com/

### 2-2. IAMポリシーの作成

1. **「IAM」→「ポリシー」→「ポリシーを作成」** をクリック
2. 「JSON」タブを選択し、以下を貼り付け：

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

3. ポリシー名を入力（例：`sp-api-policy`）して保存

### 2-3. IAMユーザーの作成

1. **「IAM」→「ユーザー」→「ユーザーを追加」** をクリック
2. ユーザー名を入力（例：`escms-sp-api`）
3. **「プログラムによるアクセス」** を選択
4. 先ほど作成したポリシー（`sp-api-policy`）をアタッチ
5. 作成完了後、以下の2つを **安全に保存** してください：

| 取得する情報 | 説明 |
|---|---|
| **AWS Access Key ID** | `AKIA...` で始まる文字列 |
| **AWS Secret Access Key** | 一度しか表示されないので必ず控えてください |

### 2-4. IAMロールの作成

1. **「IAM」→「ロール」→「ロールを作成」** をクリック
2. 信頼されたエンティティとして **「別のAWSアカウント」** を選択
3. アカウントIDとして **自分のAWSアカウントID** を入力
4. 先ほど作成したポリシー（`sp-api-policy`）をアタッチ
5. ロール名を入力（例：`escms-sp-api-role`）して保存
6. 作成されたロールの **ARN** を記録

ARNの形式：`arn:aws:iam::123456789012:role/escms-sp-api-role`

---

## ステップ3: SP-APIアプリの登録

### 3-1. アプリの新規作成

1. セラーセントラルに戻り、**「アプリとサービス」→「アプリの開発」** をクリック
2. **「新しいアプリクライアントを追加」** をクリック

### 3-2. アプリ情報の入力

| 項目 | 入力内容 |
|---|---|
| アプリ名 | 識別しやすい名前（例：`ESCMS受注管理`） |
| APIタイプ | **SP-API** を選択 |
| IAM ARN | ステップ2-4で取得したロールARN |

### 3-3. OAuth設定（重要）

ユーザーがボタン1つで連携できるようにするため、**OAuthリダイレクトURI** を設定します。

| 項目 | 設定値 |
|---|---|
| OAuth Login URI | `https://escms.work/api/amazon/oauth/initiate` |
| OAuth Redirect URI | `https://escms.work/api/amazon/oauth/callback` |

### 3-4. 認証情報の取得

登録完了後、以下の2つが発行されます：

| 取得する情報 | 形式 |
|---|---|
| **LWA Client ID** | `amzn1.application-oa2-client.xxxxx` |
| **LWA Client Secret** | `amzn1.oa2-cs.v1.xxxxx` |

---

## ステップ4: ESCMSへの環境変数設定

以下の4つの認証情報をESCMSの環境変数（シークレット）として設定します。

| 環境変数名 | 値 | 取得元 |
|---|---|---|
| `SP_API_CLIENT_ID` | LWA Client ID | ステップ3-4 |
| `SP_API_CLIENT_SECRET` | LWA Client Secret | ステップ3-4 |
| `SP_API_AWS_ACCESS_KEY` | AWS Access Key ID | ステップ2-3 |
| `SP_API_AWS_SECRET_KEY` | AWS Secret Access Key | ステップ2-3 |

### 設定方法

Replitの場合：
1. プロジェクトの **「Secrets」** タブを開く
2. 上記4つのキーと値をそれぞれ追加
3. 保存後、アプリケーションを再起動

---

## ユーザー側の操作（出品者向け）

システム管理者がアプリ登録と環境変数の設定を完了すれば、ユーザー（出品者）の操作は非常にシンプルです。

### 手順

1. ESCMSにログインする
2. サイドバーから **「店舗管理」** をクリック
3. **「店舗を追加」** でAmazon JP または Amazon US の店舗を作成
4. 店舗設定画面で **「Amazonと連携する」** ボタンをクリック
5. Amazonのログイン画面が表示される
6. 自分の出品者アカウントでログインし、**「許可」** をクリック
7. 自動的にESCMSに戻り、接続完了

### ユーザーが入力する情報

| 項目 | 説明 |
|---|---|
| Seller ID | セラーセントラルの「アカウント情報」で確認できる出品者ID |
| マーケットプレイスID | 日本: `A1VC38T7YXB528` / 米国: `ATVPDKIKX0DER` |

---

## トラブルシューティング

### よくあるエラー

#### 「InvalidGrant」エラー
- **原因**: Refresh Tokenが無効または期限切れ
- **対処**: ユーザーに再度「Amazonと連携する」ボタンから認可をやり直してもらう

#### 「AccessDenied」エラー
- **原因**: IAM権限が不足
- **対処**: IAMポリシーに `execute-api:Invoke` 権限があることを確認

#### 「InvalidSignature」エラー
- **原因**: AWS認証情報が正しくない
- **対処**: 環境変数 `SP_API_AWS_ACCESS_KEY` と `SP_API_AWS_SECRET_KEY` を再確認

#### 「Unauthorized」エラー
- **原因**: LWA認証情報が正しくない
- **対処**: 環境変数 `SP_API_CLIENT_ID` と `SP_API_CLIENT_SECRET` を再確認

#### OAuth画面で「アプリが見つかりません」
- **原因**: アプリの審査がまだ完了していない、またはOAuth URIの設定ミス
- **対処**: セラーセントラルでアプリの状態とOAuth URIを確認

### サポートリソース

- [Amazon SP-API公式ドキュメント](https://developer-docs.amazon.com/sp-api/)
- [セラーセントラル ヘルプ](https://sellercentral.amazon.co.jp/help)
- [AWS IAMドキュメント](https://docs.aws.amazon.com/iam/)

---

## 注意事項

- **セキュリティ**: 環境変数に設定した認証情報は暗号化されて保存されます。第三者と共有しないでください
- **料金**: 2026年1月31日より、サードパーティ開発者にはSP-API利用料が適用される場合があります
- **レート制限**: APIにはリクエスト制限があります。ESCMSは自動的にリトライ・バックオフ処理を行います
- **トークン管理**: ユーザーのRefresh Tokenは暗号化してDBに保存され、Access Tokenは自動更新されます
- **マーケットプレイス対応**: 日本（Amazon.co.jp）と米国（Amazon.com）の両方に対応しています

---

## 参考リンク

- [SP-API登録の概要](https://developer-docs.amazon.com/sp-api/docs/sp-api-registration-overview)
- [アプリケーションの登録](https://developer-docs.amazon.com/sp-api/docs/registering-your-application)
- [OAuth認可の仕組み](https://developer-docs.amazon.com/sp-api/docs/authorizing-selling-partner-api-applications)
- [Webサイト認可ワークフロー](https://developer-docs.amazon.com/sp-api/docs/website-authorization-workflow)
- [GitHub - SP-API Docs](https://github.com/amzn/selling-partner-api-docs)
