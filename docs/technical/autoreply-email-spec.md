# 自動返信メール技術仕様書

**対象モジュール**: 申し込み・相談フォーム自動返信メール  
**最終更新**: 2026-03-08  
**対象ファイル**:
- `server/routes/application-routes.ts` — フォーム受付 + メール送信ロジック
- `server/routes/platform-routes.ts` — テンプレート管理API
- `server/services/email-service.ts` — `EmailService.sendSystemEmail()`
- `server/encryption.ts` — SMTPパスワード復号
- `server/storage.ts` — `getSystemSetting()` / `setSystemSetting()`
- `shared/schema.ts` — `system_settings` テーブル定義
- `client/src/pages/admin.tsx` — テンプレート編集UI

---

## 1. アーキテクチャ概要

```
┌──────────────┐     POST /api/applications      ┌──────────────────────┐
│  申し込み     │ ──────────────────────────────→ │  application-routes  │
│  フォーム     │                                  │  (Express Router)    │
│  (React)     │ ←── 201 Created ──────────────── │                      │
└──────────────┘                                   └──────────┬───────────┘
                                                              │
                                              ┌───────────────┼───────────────┐
                                              │ 1. Zodバリデーション            │
                                              │ 2. storage.createApplication() │
                                              │ 3. CommitRevイベント送信        │
                                              │ 4. 自動返信メール送信           │
                                              │    (非同期・ノンブロッキング)    │
                                              └───────────────┼───────────────┘
                                                              │
                                    ┌─────────────────────────┴─────────────────────────┐
                                    │               テンプレート解決                      │
                                    │                                                    │
                                    │  storage.getSystemSetting(subjectKey) ──→ カスタム? │
                                    │  storage.getSystemSetting(bodyKey)    ──→ カスタム? │
                                    │       │                                    │       │
                                    │       │ 値あり → replaceVars() → 使用     │       │
                                    │       │ 値なし → デフォルトテンプレート     │       │
                                    └───────┼────────────────────────────────────┼───────┘
                                            │                                    │
                                            ▼                                    ▼
                                 ┌──────────────────┐              ┌─────────────────────┐
                                 │ EmailService      │              │ system_settings      │
                                 │ .sendSystemEmail() │              │ テーブル (PostgreSQL) │
                                 └────────┬─────────┘              └─────────────────────┘
                                          │
                                          ▼
                                 ┌──────────────────┐
                                 │ SMTP送信          │
                                 │ (nodemailer)      │
                                 └──────────────────┘
```

---

## 2. データモデル

### 2.1 `system_settings` テーブル

```sql
CREATE TABLE system_settings (
  key       VARCHAR PRIMARY KEY,
  value     TEXT,
  is_encrypted BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);
```

#### Drizzle スキーマ定義 (`shared/schema.ts`)

```typescript
export const systemSettings = pgTable("system_settings", {
  key: varchar("key").primaryKey(),
  value: text("value"),
  isEncrypted: boolean("is_encrypted").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
```

### 2.2 テンプレート用キー

| key | 用途 | isEncrypted | 例 |
|-----|------|-------------|-----|
| `autoreply_application_subject` | 申し込み自動返信 件名 | `false` | `【ESCMS】{{会社名}} 様 お申し込み受付` |
| `autoreply_application_body` | 申し込み自動返信 本文(HTML) | `false` | `<p>{{担当者名}} 様...</p>` |
| `autoreply_consultation_subject` | 相談自動返信 件名 | `false` | `【ESCMS】ご相談を受け付けました` |
| `autoreply_consultation_body` | 相談自動返信 本文(HTML) | `false` | `<p>{{担当者名}} 様...</p>` |

> テンプレート本文は平文保存（`isEncrypted: false`）。HTMLコンテンツであり暗号化の必要性なし。

### 2.3 SMTP設定キー（関連）

| key | 用途 | isEncrypted |
|-----|------|-------------|
| `smtp_host` | SMTPサーバーホスト | `false` |
| `smtp_port` | ポート番号 | `false` |
| `smtp_secure` | SSL/TLS使用 (`"true"`/`"false"`) | `false` |
| `smtp_username` | 認証ユーザー名 | `false` |
| `smtp_password` | 認証パスワード | **`true`** |
| `smtp_from_email` | 送信元メールアドレス | `false` |
| `smtp_from_name` | 送信者名 | `false` |

> `smtp_password` は AES-256-GCM で暗号化保存。復号には `server/encryption.ts` の `decryptToken()` を使用。

---

## 3. APIエンドポイント

### 3.1 テンプレート取得

```
GET /api/admin/settings/autoreply-templates
```

**認証**: `requireAuth` + `requireSystemAdmin`

**レスポンス** (200):
```json
{
  "autoreply_application_subject": "【ESCMS】{{会社名}} 様 お申し込み受付",
  "autoreply_application_body": "<p>{{担当者名}} 様、ご申し込みありがとうございます。</p>",
  "autoreply_consultation_subject": "",
  "autoreply_consultation_body": ""
}
```

> 値が未設定の場合は空文字 `""` を返す。空文字 = デフォルトテンプレート使用。

### 3.2 テンプレート保存

```
PUT /api/admin/settings/autoreply-templates
```

**認証**: `requireAuth` + `requireSystemAdmin`

**リクエストボディ**:
```json
{
  "autoreply_application_subject": "カスタム件名 {{担当者名}} 様",
  "autoreply_application_body": "<div>カスタムHTML本文</div>",
  "autoreply_consultation_subject": "相談受付 {{受付番号}}",
  "autoreply_consultation_body": "<p>ご相談ありがとうございます</p>"
}
```

**処理ロジック**:
```typescript
for (const key of AUTOREPLY_KEYS) {
  if (req.body[key] !== undefined) {
    // 空文字の場合 → null を保存（デフォルトに戻す）
    await storage.setSystemSetting(key, req.body[key] || null, false);
  }
}
```

**レスポンス** (200):
```json
{ "success": true }
```

### 3.3 申し込みフォーム送信

```
POST /api/applications
```

**認証**: 不要（公開API）  
**レート制限**: 15分あたり5リクエスト（`express-rate-limit`）

**リクエストボディ** (Zod検証):
```typescript
const applicationFormSchema = z.object({
  companyName: z.string().min(1),
  contactName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  platforms: z.array(z.string()).optional().nullable(),
  monthlyOrderVolume: z.string().optional().nullable(),
  message: z.string().optional().nullable(),
  inquiryType: z.enum(["application", "consultation"]).optional().default("application"),
});
```

**レスポンス** (201): 作成されたApplicationオブジェクト

---

## 4. テンプレート変数置換ロジック

### 4.1 利用可能な変数

| 変数 | 値のソース | HTMLエスケープ | 備考 |
|------|-----------|--------------|------|
| `{{担当者名}}` | `application.contactName` | 適用 | 必須入力 |
| `{{会社名}}` | `application.companyName` | 適用 | 必須入力 |
| `{{メールアドレス}}` | `application.email` | 適用 | 必須入力 |
| `{{電話番号}}` | `application.phone` | 適用 | 未入力時は空文字 |
| `{{受付番号}}` | `application.id` | 適用 | UUID（auto-generated） |
| `{{種別}}` | `"お申し込み"` / `"ご相談"` | なし（固定値） | `inquiryType` から導出 |

### 4.2 HTMLエスケープ関数

```typescript
const esc = (s: string) =>
  s.replace(/&/g, "&amp;")
   .replace(/</g, "&lt;")
   .replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;");
```

**エスケープ対象**: ユーザー入力値（`contactName`, `companyName`, `email`, `phone`, `id`）  
**エスケープ非対象**: テンプレート本体のHTML（管理者が入力するHTML）

> セキュリティ判断: テンプレートは `requireSystemAdmin` 権限を持つ管理者のみが編集可能であるため、テンプレート本体のHTMLサニタイズは行わない。変数に代入されるユーザー入力値のみエスケープすることで、XSS（HTMLインジェクション）を防止。

### 4.3 変数置換処理

```typescript
const replaceVars = (text: string) => {
  let result = text;
  for (const [key, value] of Object.entries(variables)) {
    // {{}} のブレースをエスケープして正規表現パターンを生成
    result = result.replace(
      new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'),
      value
    );
  }
  return result;
};
```

**処理順序**:
1. 変数マップ構築（エスケープ済み値）
2. 件名に対して `replaceVars()` 適用
3. 本文に対して `replaceVars()` 適用
4. 全出現箇所を一括置換（`'g'` フラグ）

### 4.4 テンプレート解決フロー

```
customSubject = storage.getSystemSetting(subjectKey)
customBody    = storage.getSystemSetting(bodyKey)

if (customSubject?.value) {
  subject = replaceVars(customSubject.value)   // カスタムテンプレート使用
} else {
  subject = defaultSubject                      // ハードコード済みデフォルト
}

if (customBody?.value) {
  bodyHtml = replaceVars(customBody.value)      // カスタムテンプレート使用
} else {
  bodyHtml = defaultBody                        // ハードコード済みデフォルトHTML
}
```

> **件名と本文は独立して解決される**。件名のみカスタム・本文はデフォルト、またはその逆の組み合わせも可能。

---

## 5. `EmailService.sendSystemEmail()` 仕様

### 5.1 シグネチャ

```typescript
static async sendSystemEmail(
  to: string,
  subject: string,
  bodyHtml: string
): Promise<{ success: boolean; reason?: string }>
```

### 5.2 SMTP設定取得フロー

```
1. storage.getSystemSetting("smtp_host")
2. storage.getSystemSetting("smtp_port")
3. storage.getSystemSetting("smtp_secure")
4. storage.getSystemSetting("smtp_username")
5. storage.getSystemSetting("smtp_password")   ← 暗号化済み
6. storage.getSystemSetting("smtp_from_email")
7. storage.getSystemSetting("smtp_from_name")
```

### 5.3 判定ロジック

```
host?.value && username?.value && password?.value が全てtruthy?
├── NO  → return { success: false, reason: "no_smtp" }
└── YES → nodemailer.createTransport() → sendMail()
            ├── 成功 → return { success: true }
            └── 失敗 → console.error() → return { success: false, reason: error.message }
```

### 5.4 `sendEmail()` との違い

| 項目 | `sendEmail()` | `sendSystemEmail()` |
|------|---------------|---------------------|
| 引数 | `orgId` 必須 | `orgId` 不要 |
| SMTP解決 | テナントSMTP → システムSMTPの2段階 | システムSMTPのみ |
| エラー時 | throw（呼び出し元で処理） | `{ success: false }` を返す |
| メールログ | `email_logs` テーブルに記録 | 記録なし |
| 用途 | テナント向けメール | システム全体（フォーム自動返信等） |

### 5.5 SMTPパスワード復号

```typescript
const { decryptToken } = await import("../encryption");
// ...
pass: decryptToken(password.value),  // AES-256-GCM復号（同期関数）
```

`decryptToken()` は同期関数（`await` 不要）。暗号化フォーマット: `{iv_hex}:{authTag_hex}:{encrypted_hex}`

---

## 6. ノンブロッキング設計

### 6.1 フォーム送信とメール送信の分離

```typescript
router.post("/applications", async (req, res) => {
  // 1. バリデーション → 2. DB保存 → 3. CommitRevイベント

  try {
    // 4. 自動返信メール（try-catch で囲む）
    await EmailService.sendSystemEmail(to, subject, body);
  } catch (err) {
    // メール失敗はログのみ → レスポンスに影響しない
    console.error("Auto-reply email failed (non-critical):", err);
  }

  // 5. 常に 201 を返す
  res.status(201).json(application);
});
```

### 6.2 失敗パターンとレスポンス

| 失敗箇所 | レスポンス | ユーザー影響 |
|----------|-----------|-------------|
| Zodバリデーション | 400 | フォーム送信失敗 |
| DB保存失敗 | 500 | フォーム送信失敗 |
| SMTP未設定 | **201** | なし（メールは送られない） |
| SMTP接続失敗 | **201** | なし（メールは送られない） |
| テンプレート取得失敗 | **201** | なし（デフォルトでフォールバック） |
| メール送信失敗 | **201** | なし（ログに記録のみ） |

---

## 7. レート制限

```typescript
const applicationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15分間
  max: 5,                     // 最大5リクエスト
  standardHeaders: true,      // RateLimit-* ヘッダー返却
  legacyHeaders: false,
  message: { error: "申し込みの送信回数が上限に達しました。しばらくお待ちください。" },
});
```

> IPアドレスベースの制限。リバースプロキシ使用時は `trust proxy` 設定に注意。

---

## 8. 管理画面UI仕様

### 8.1 配置場所

`/admin/settings` （システム設定タブ） → 「デフォルトSMTP設定」カードの直下

### 8.2 UIコンポーネント構成

```
Card: 自動返信メールテンプレート
├── 利用可能な変数一覧（Badge表示）
├── Tabs（申し込み / 相談）
│   ├── TabsContent: 申し込み
│   │   ├── Input: 件名 (data-testid="input-autoreply-app-subject")
│   │   └── Textarea: 本文HTML (data-testid="input-autoreply-app-body", rows=12)
│   └── TabsContent: 相談
│       ├── Input: 件名 (data-testid="input-autoreply-cons-subject")
│       └── Textarea: 本文HTML (data-testid="input-autoreply-cons-body", rows=12)
├── Button: テンプレートを保存 (data-testid="button-save-autoreply")
└── Button: デフォルトに戻す (data-testid="button-reset-autoreply")
```

### 8.3 データフロー

```
ページ読み込み
  └→ useQuery("/api/admin/settings/autoreply-templates")
      └→ レスポンス取得後、ローカルstateを初期化 (arLoaded フラグで1回のみ)

保存ボタン
  └→ PUT /api/admin/settings/autoreply-templates
      └→ { autoreply_application_subject, autoreply_application_body, ... }
          └→ onSuccess: キャッシュ無効化 + トースト表示

デフォルトに戻す
  └→ ローカルstate全クリア → PUTで全キー空文字送信
      └→ サーバー側で null 保存 → 次回メール送信時はデフォルトテンプレート使用
```

### 8.4 状態管理

```typescript
const [arAppSubject, setArAppSubject] = useState("");   // 申し込み件名
const [arAppBody, setArAppBody] = useState("");         // 申し込み本文
const [arConsSubject, setArConsSubject] = useState("");  // 相談件名
const [arConsBody, setArConsBody] = useState("");        // 相談本文
const [arPreviewType, setArPreviewType] = useState<"application" | "consultation">("application");
const [arLoaded, setArLoaded] = useState(false);         // 初回ロード済みフラグ
```

**初回ロードロジック**:
```typescript
if (autoreplyTemplates && !arLoaded) {
  setArAppSubject(autoreplyTemplates.autoreply_application_subject || "");
  setArAppBody(autoreplyTemplates.autoreply_application_body || "");
  setArConsSubject(autoreplyTemplates.autoreply_consultation_subject || "");
  setArConsBody(autoreplyTemplates.autoreply_consultation_body || "");
  setArLoaded(true);
}
```

---

## 9. デフォルトテンプレート

### 9.1 デフォルト件名

| 種別 | デフォルト件名 |
|------|---------------|
| 申し込み | `【ESCMS】お申し込みを受け付けました` |
| 相談 | `【ESCMS】ご相談を受け付けました` |

### 9.2 デフォルト本文HTML構造

```html
<div style="font-family: 'Helvetica Neue', Arial, 'Hiragino Kaku Gothic ProN',
            'Hiragino Sans', Meiryo, sans-serif;
            max-width: 600px; margin: 0 auto; color: #333;">
  <!-- ヘッダー（青背景） -->
  <div style="background: #2563eb; padding: 24px; border-radius: 8px 8px 0 0;">
    <h1 style="color: #fff;">ESCMS</h1>
    <p style="color: #dbeafe;">Ecommerce Strategic Control Management System</p>
  </div>
  <!-- 本文 -->
  <div style="padding: 32px 24px; border: 1px solid #e5e7eb; ...">
    <h2>{heading}</h2>                    <!-- "ご相談の受付完了" / "お申し込みの受付完了" -->
    <p>{contactName} 様</p>
    <p>この度は{typeLabel}いただき...</p>
    <!-- 受付情報テーブル -->
    <div style="background: #f9fafb; ...">
      <table>
        <tr><td>受付番号</td><td>{id}</td></tr>
        <tr><td>会社名</td><td>{companyName}</td></tr>
        <tr><td>ご担当者名</td><td>{contactName}</td></tr>
        <tr><td>メールアドレス</td><td>{email}</td></tr>
        <tr><td>電話番号</td><td>{phone}</td></tr>  <!-- phone入力時のみ表示 -->
      </table>
    </div>
    <p>担当者より<strong>2営業日以内</strong>にご連絡いたします。</p>
    <hr />
    <p>このメールはESCMSの{typeLabel}フォームから自動送信されています。</p>
  </div>
</div>
```

> デフォルト本文では変数 `{{}}` 構文は使用せず、テンプレートリテラル（`${}` ）でエスケープ済み値を直接埋め込む。カスタムテンプレートのみ `{{変数名}}` 構文を使用。

---

## 10. セキュリティ考慮事項

### 10.1 HTMLインジェクション防止

| 攻撃ベクトル | 対策 | 状態 |
|-------------|------|------|
| ユーザー入力 → メール本文 | `esc()` によるHTMLエスケープ | 対策済み |
| テンプレートへの悪意あるHTML | `requireSystemAdmin` 権限制限 | 許容（管理者信頼） |
| 変数名への攻撃 | 固定キーのみ（ユーザー指定不可） | 対策済み |

### 10.2 認証・認可

| エンドポイント | 認証 | 認可 |
|---------------|------|------|
| `POST /api/applications` | 不要 | 公開（レート制限あり） |
| `GET /api/admin/settings/autoreply-templates` | `requireAuth` | `requireSystemAdmin` |
| `PUT /api/admin/settings/autoreply-templates` | `requireAuth` | `requireSystemAdmin` |

### 10.3 SMTPパスワード保護

- 保存: `encryptToken()` → AES-256-GCM暗号化
- 取得: `decryptToken()` → 復号（APIレスポンスには含めない）
- 暗号化キー: 環境変数 `ENCRYPTION_KEY` （本番必須）
- フォーマット: `{iv_hex}:{authTag_hex}:{ciphertext_hex}`

---

## 11. エラーハンドリング一覧

| 処理 | エラー条件 | 挙動 |
|------|-----------|------|
| フォーム送信 | Zodバリデーション失敗 | 400 + 最初のエラーメッセージ |
| フォーム送信 | DB保存失敗 | 500 + `"申し込みの送信に失敗しました"` |
| 自動返信送信 | SMTP未設定 | `{ success: false, reason: "no_smtp" }` → ログのみ |
| 自動返信送信 | SMTP接続/送信失敗 | `{ success: false, reason: error.message }` → ログのみ |
| テンプレート取得API | DB読み取り失敗 | 500 + `"自動返信テンプレートの取得に失敗しました"` |
| テンプレート保存API | DB書き込み失敗 | 500 + `"自動返信テンプレートの保存に失敗しました"` |

---

## 12. テスト確認項目

### 12.1 単体テスト相当の確認ポイント

| # | 確認項目 | 期待結果 |
|---|---------|---------|
| 1 | カスタム件名保存 → フォーム送信 | カスタム件名で送信される |
| 2 | カスタム本文保存 → フォーム送信 | カスタム本文で送信される |
| 3 | 件名のみカスタム、本文はデフォルト | 件名=カスタム、本文=デフォルト |
| 4 | テンプレート未設定でフォーム送信 | デフォルト件名・本文で送信 |
| 5 | `{{担当者名}}` に `<script>` を含む値 | `&lt;script&gt;` にエスケープ |
| 6 | `{{電話番号}}` が未入力 | 空文字に置換 |
| 7 | 同一変数が複数箇所で使用 | 全箇所が置換される（`'g'` フラグ） |
| 8 | SMTP未設定でフォーム送信 | 201返却（メール送信スキップ） |
| 9 | SMTP設定あり・接続失敗 | 201返却（ログにエラー出力） |
| 10 | デフォルトに戻す実行後にフォーム送信 | デフォルトテンプレートで送信 |

### 12.2 結合テスト確認ポイント

| # | シナリオ | 確認方法 |
|---|---------|---------|
| 1 | 管理者ログイン → 設定ページ → テンプレート編集 → 保存 | UIトースト + API 200 |
| 2 | テンプレート保存 → 申し込みフォーム送信 → メール受信 | メール内容がカスタムテンプレート |
| 3 | デフォルトに戻す → 申し込みフォーム送信 | メール内容がデフォルト |
| 4 | 非管理者でテンプレートAPI呼び出し | 403 Forbidden |
| 5 | 15分間に6回フォーム送信 | 6回目でレート制限エラー |

### 12.3 data-testid 一覧

| data-testid | 要素 | 操作 |
|-------------|------|------|
| `tab-autoreply-application` | タブ切替ボタン | 申し込みテンプレート表示 |
| `tab-autoreply-consultation` | タブ切替ボタン | 相談テンプレート表示 |
| `input-autoreply-app-subject` | テキスト入力 | 申し込み件名入力 |
| `input-autoreply-app-body` | テキストエリア | 申し込み本文入力 |
| `input-autoreply-cons-subject` | テキスト入力 | 相談件名入力 |
| `input-autoreply-cons-body` | テキストエリア | 相談本文入力 |
| `button-save-autoreply` | ボタン | テンプレート保存 |
| `button-reset-autoreply` | ボタン | デフォルトに戻す |
| `badge-var-{{変数名}}` | バッジ | 変数一覧表示 |

---

## 13. 依存関係

### 13.1 npm パッケージ

| パッケージ | バージョン | 用途 |
|-----------|-----------|------|
| `nodemailer` | ^6.x | SMTP送信 |
| `zod` | ^3.x | リクエストバリデーション |
| `express-rate-limit` | ^7.x | レート制限 |
| `drizzle-orm` | ^0.x | DB操作 |

### 13.2 内部モジュール依存

```
application-routes.ts
├── storage (getSystemSetting, createApplication)
├── email-service.ts (EmailService.sendSystemEmail)
├── encryption.ts (decryptToken - email-service経由)
├── middleware.ts (requireAuth, requireSystemAdmin)
└── commitrev-service.ts (sendEvent)

platform-routes.ts (テンプレートAPI部分)
├── storage (getSystemSetting, setSystemSetting)
└── middleware.ts (requireAuth, requireSystemAdmin)
```

---

## 14. 制約事項・既知の制限

1. **メールログ未記録**: `sendSystemEmail()` はテナントに紐付かないため `email_logs` テーブルへの記録を行わない。送信結果はサーバーログ（`console.error`）のみ。
2. **テンプレートバージョン管理なし**: 変更履歴は保存されない。`updated_at` カラムで最終更新日時のみ追跡可能。
3. **テンプレートサイズ制限なし**: `text` 型カラムに保存するため、理論上は無制限。巨大なHTMLテンプレートが保存可能。
4. **プレビュー機能なし**: 管理画面にリアルタイムプレビュー（レンダリング表示）は未実装。テキストエリアでのHTML直接編集のみ。
5. **添付ファイル非対応**: 自動返信メールには添付ファイルを含められない。
6. **マルチパートメール非対応**: HTML形式のみ。テキストパートは自動生成されない（nodemailerのデフォルト動作による簡易テキスト変換のみ）。
