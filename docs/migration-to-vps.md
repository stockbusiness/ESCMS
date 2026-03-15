# ESCMS — Replit から AWS / DigitalOcean への移行手順

> 作成日: 2026-03  
> 対象バージョン: ESCMS v1.x  
> 想定移行先: AWS EC2 / DigitalOcean Droplet (Ubuntu 22.04 LTS)

---

## 目次

1. [移行前の準備](#1-移行前の準備)
2. [サーバー初期設定](#2-サーバー初期設定)
3. [PostgreSQL のセットアップ](#3-postgresql-のセットアップ)
4. [アプリのデプロイ](#4-アプリのデプロイ)
5. [環境変数の設定](#5-環境変数の設定)
6. [Nginx リバースプロキシ設定](#6-nginx-リバースプロキシ設定)
7. [SSL 証明書（Let's Encrypt）](#7-ssl-証明書lets-encrypt)
8. [PM2 でプロセス管理](#8-pm2-でプロセス管理)
9. [Replit からのデータ移行](#9-replit-からのデータ移行)
10. [Stripe Webhook の更新](#10-stripe-webhook-の更新)
11. [動作確認チェックリスト](#11-動作確認チェックリスト)
12. [ロールバック手順](#12-ロールバック手順)

---

## 1. 移行前の準備

### 1-1. Replit からソースコードを取得

```bash
# GitHub 連携している場合
git clone https://github.com/<your-org>/escms.git

# または Replit からダウンロード（zip）して展開
unzip escms.zip -d escms/
cd escms/
```

### 1-2. Replit の PostgreSQL からデータをエクスポート

Replit の Shell で実行：

```bash
# DATABASE_URL は Replit の環境変数から確認
pg_dump $DATABASE_URL \
  --format=custom \
  --no-owner \
  --no-acl \
  -f escms_backup_$(date +%Y%m%d).dump

# ローカルにダウンロード（Replit ファイルタブから）
```

### 1-3. 必要な環境変数を書き出す

Replit の Secrets タブから以下を控えておく：

| キー | 用途 |
|------|------|
| `SESSION_SECRET` | セッション署名キー（必ず同じ値を使う） |
| `ENCRYPTION_KEY` | DB暗号化キー（必ず同じ値を使う） |
| `ADMIN_EMAIL` | 初期管理者メール |
| `ADMIN_PASSWORD` | 初期管理者パスワード |
| `STRIPE_SECRET_KEY` | Stripe 秘密キー |
| `STRIPE_PUBLISHABLE_KEY` | Stripe 公開キー |
| `OPENAI_API_KEY` | OpenAI API キー |

> ⚠️ **重要**: `SESSION_SECRET` と `ENCRYPTION_KEY` を変更すると既存の暗号化データ（Stripe キー等）が復号できなくなります。必ず同じ値を引き継いでください。

---

## 2. サーバー初期設定

### AWS EC2 の場合

```bash
# インスタンス推奨スペック
# t3.medium (2vCPU / 4GB RAM) 以上
# ストレージ: 30GB SSD 以上
# セキュリティグループ: 22(SSH), 80(HTTP), 443(HTTPS) を開放

# SSH 接続
ssh -i your-key.pem ubuntu@<EC2-IP>
```

### DigitalOcean Droplet の場合

```bash
# 推奨: Basic / 2GB RAM / 2 vCPU / $18/月
# OS: Ubuntu 22.04 LTS

ssh root@<DROPLET-IP>
```

### 共通の初期設定

```bash
# システム更新
sudo apt update && sudo apt upgrade -y

# 必要パッケージインストール
sudo apt install -y git curl wget nginx certbot python3-certbot-nginx ufw

# Node.js 20.x インストール
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# バージョン確認
node --version  # v20.x.x
npm --version   # 10.x.x

# PM2 インストール（プロセス管理）
sudo npm install -g pm2

# ファイアウォール設定
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

---

## 3. PostgreSQL のセットアップ

```bash
# PostgreSQL 16 インストール
sudo apt install -y postgresql postgresql-contrib

# PostgreSQL 起動・自動起動設定
sudo systemctl start postgresql
sudo systemctl enable postgresql

# データベース・ユーザー作成
sudo -u postgres psql << 'EOF'
CREATE USER escms_user WITH PASSWORD '強力なパスワード';
CREATE DATABASE escms_db OWNER escms_user;
GRANT ALL PRIVILEGES ON DATABASE escms_db TO escms_user;
\q
EOF

# 接続確認
psql -U escms_user -d escms_db -h localhost -c "SELECT version();"
```

---

## 4. アプリのデプロイ

```bash
# アプリ用ユーザー作成（セキュリティのため）
sudo useradd -m -s /bin/bash escms
sudo su - escms

# ソースコード配置
git clone https://github.com/<your-org>/escms.git /home/escms/app
cd /home/escms/app

# 依存パッケージインストール
npm ci --production=false

# フロントエンド・バックエンドをビルド
npm run build

# ビルド確認
ls dist/  # index.cjs が存在すること
```

---

## 5. 環境変数の設定

```bash
# .env ファイルを作成（本番用）
cat > /home/escms/app/.env << 'EOF'
NODE_ENV=production
PORT=5000

# データベース
DATABASE_URL=postgresql://escms_user:パスワード@localhost:5432/escms_db

# セキュリティ（Replit の値を引き継ぐ）
SESSION_SECRET=Replitと同じ値
ENCRYPTION_KEY=Replitと同じ値

# 管理者
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=初期パスワード

# Stripe（本番キー）
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_PUBLISHABLE_KEY=pk_live_xxx

# OpenAI
OPENAI_API_KEY=sk-xxx
EOF

# パーミッション設定（オーナーのみ読み取り可能）
chmod 600 /home/escms/app/.env
```

アプリ側で `.env` を読み込むよう `server/index.ts` に追記が必要な場合：

```bash
npm install dotenv
```

`server/index.ts` の先頭に追加：

```typescript
import "dotenv/config";
```

---

## 6. Nginx リバースプロキシ設定

```bash
sudo nano /etc/nginx/sites-available/escms
```

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # クライアント最大アップロードサイズ
    client_max_body_size 50M;

    # タイムアウト設定
    proxy_read_timeout 300s;
    proxy_connect_timeout 75s;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Stripe Webhook は raw body が必要
    location /api/stripe/webhook {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
# 有効化
sudo ln -s /etc/nginx/sites-available/escms /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 7. SSL 証明書（Let's Encrypt）

```bash
# ドメインを DNS で VPS の IP に向けておくこと（事前作業）

sudo certbot --nginx -d your-domain.com

# 自動更新の確認
sudo certbot renew --dry-run

# 自動更新タイマー確認
sudo systemctl status certbot.timer
```

---

## 8. PM2 でプロセス管理

```bash
# PM2 設定ファイル作成
cat > /home/escms/app/ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'escms',
    script: './dist/index.cjs',
    cwd: '/home/escms/app',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env_file: '/home/escms/app/.env',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    error_file: '/home/escms/logs/error.log',
    out_file: '/home/escms/logs/out.log',
  }]
};
EOF

# ログディレクトリ作成
mkdir -p /home/escms/logs

# 起動
cd /home/escms/app
pm2 start ecosystem.config.js

# サーバー再起動時に自動起動
pm2 startup
pm2 save

# 動作確認
pm2 status
pm2 logs escms --lines 50
```

---

## 9. Replit からのデータ移行

### データベースの移行

```bash
# VPS 上で実行
# ダウンロードした .dump ファイルを VPS に転送
scp escms_backup_20260315.dump ubuntu@<VPS-IP>:/home/escms/

# リストア
pg_restore \
  -U escms_user \
  -d escms_db \
  -h localhost \
  --no-owner \
  --no-acl \
  /home/escms/escms_backup_20260315.dump

# テーブル確認
psql -U escms_user -d escms_db -h localhost -c "\dt"
```

### アップロードファイルの移行

```bash
# Replit の uploads/ ディレクトリをコピー
# （Replit Shell で zip 圧縮してからダウンロード）
zip -r uploads_backup.zip uploads/
scp uploads_backup.zip ubuntu@<VPS-IP>:/home/escms/app/
cd /home/escms/app && unzip uploads_backup.zip

# backups/ ディレクトリも同様
zip -r backups_backup.zip backups/
scp backups_backup.zip ubuntu@<VPS-IP>:/home/escms/app/
```

---

## 10. Stripe Webhook の更新

Stripe ダッシュボードで Webhook エンドポイントを新しいドメインに更新します。

1. [Stripe ダッシュボード](https://dashboard.stripe.com) → 開発者 → Webhook
2. 既存の Replit エンドポイントを削除、または新規追加
3. エンドポイント URL: `https://your-domain.com/api/stripe/webhook`
4. 購読するイベント:
   - `checkout.session.completed`
   - `checkout.session.expired`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
5. Signing Secret を取得して、管理画面 → API設定 に入力

---

## 11. 動作確認チェックリスト

```bash
# ヘルスチェック API
curl https://your-domain.com/api/health

# 期待するレスポンス
# {"status":"ok","uptime":xxx,"timestamp":"...","db":"ok"}
```

| 確認項目 | 確認方法 |
|----------|----------|
| ログインできる | ブラウザで `/auth` を開く |
| ダッシュボードが表示される | 受注数・売上が表示される |
| データ（受注・顧客・在庫）が移行されている | 各ページを確認 |
| SMTP メール送信 | 設定 → メール設定 → テスト送信 |
| Stripe チェックアウト | プランページからアップグレードを試みる |
| Stripe Webhook | Stripe ダッシュボードで Webhook ログを確認 |
| 2FA 動作 | 設定 → 2FAをセットアップして確認 |
| SSL 証明書 | `https://` でアクセスできる |

---

## 12. ロールバック手順

移行後に問題が発生した場合、Replit に戻す手順：

1. Replit の「Deploy」タブから再デプロイ
2. Stripe Webhook を Replit の URL に戻す
3. VPS の PostgreSQL データを Replit にインポートする場合：

```bash
# VPS から最新データをダンプ
pg_dump -U escms_user -d escms_db -f rollback.dump

# Replit の DATABASE_URL に接続してリストア
pg_restore -d $REPLIT_DATABASE_URL --no-owner --no-acl rollback.dump
```

---

## 参考: 推奨インフラ構成（本格運用）

```
                    ┌─────────────────┐
 ユーザー ──────────▶│  CloudFlare CDN │
                    │  (WAF / DDoS保護)│
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │   Nginx (SSL)   │
                    │   VPS / EC2     │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  ESCMS App      │
                    │  (PM2 / Node)   │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
    ┌─────────▼──────┐ ┌─────▼──────┐ ┌──▼──────────┐
    │  PostgreSQL    │ │  S3 / R2   │ │  SendGrid   │
    │  (RDS / local) │ │ (ファイル)  │ │  (メール)   │
    └────────────────┘ └────────────┘ └─────────────┘
```
