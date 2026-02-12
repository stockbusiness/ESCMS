import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Book, Key, Clock, Globe, AlertTriangle, Shield } from "lucide-react";

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="bg-muted rounded-md p-4 font-mono text-sm overflow-x-auto whitespace-pre-wrap break-all">
      {children}
    </pre>
  );
}

function EndpointSection({
  method,
  path,
  description,
  params,
  response,
  testId,
}: {
  method: string;
  path: string;
  description: string;
  params?: { name: string; type: string; required: boolean; description: string }[];
  response: string;
  testId: string;
}) {
  return (
    <div className="space-y-4" data-testid={testId}>
      <div className="flex items-center gap-3 flex-wrap">
        <Badge variant="default">{method}</Badge>
        <code className="font-mono text-sm font-semibold">{path}</code>
      </div>
      <p className="text-muted-foreground">{description}</p>
      {params && params.length > 0 && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>パラメータ</TableHead>
                <TableHead>型</TableHead>
                <TableHead>必須</TableHead>
                <TableHead>説明</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {params.map((param) => (
                <TableRow key={param.name}>
                  <TableCell className="font-mono text-sm">{param.name}</TableCell>
                  <TableCell className="text-muted-foreground">{param.type}</TableCell>
                  <TableCell>{param.required ? "はい" : "いいえ"}</TableCell>
                  <TableCell className="text-muted-foreground">{param.description}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <div>
        <p className="text-sm font-medium mb-2">レスポンス例:</p>
        <CodeBlock>{response}</CodeBlock>
      </div>
    </div>
  );
}

export default function ApiDocs() {
  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col gap-2" data-testid="section-header">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-semibold" data-testid="text-api-docs-title">API ドキュメント</h1>
          <Badge variant="secondary" data-testid="badge-version">v1.0</Badge>
        </div>
        <p className="text-muted-foreground">ESCMS Public REST API v1</p>
      </div>

      <Card data-testid="section-authentication">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-4 w-4" />
            認証
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            すべてのAPIリクエストには認証が必要です。APIキーは以下の2つの方法で送信できます。
          </p>
          <div className="space-y-2">
            <p className="text-sm font-medium">1. リクエストヘッダー（推奨）</p>
            <CodeBlock>{`X-API-Key: esc_xxxx_your_secret_key`}</CodeBlock>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">2. クエリパラメータ</p>
            <CodeBlock>{`?api_key=esc_xxxx_your_secret_key`}</CodeBlock>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">使用例:</p>
            <CodeBlock>{`curl -H "X-API-Key: esc_xxxx_your_secret_key" https://escms.work/api/v1/orders`}</CodeBlock>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="section-rate-limiting">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            レート制限
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            APIにはリクエスト数の制限があります。制限は分単位と日単位で適用されます。
          </p>
          <div className="space-y-2">
            <p className="text-sm font-medium">レスポンスヘッダー:</p>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ヘッダー</TableHead>
                    <TableHead>説明</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-mono text-sm">X-RateLimit-Limit-Minute</TableCell>
                    <TableCell className="text-muted-foreground">1分あたりのリクエスト上限</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-mono text-sm">X-RateLimit-Remaining-Minute</TableCell>
                    <TableCell className="text-muted-foreground">1分あたりの残りリクエスト数</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-mono text-sm">X-RateLimit-Limit-Day</TableCell>
                    <TableCell className="text-muted-foreground">1日あたりのリクエスト上限</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-mono text-sm">X-RateLimit-Remaining-Day</TableCell>
                    <TableCell className="text-muted-foreground">1日あたりの残りリクエスト数</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">429 エラーレスポンス:</p>
            <CodeBlock>{`{
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "リクエスト制限を超えました。しばらく待ってから再試行してください。"
}`}</CodeBlock>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="section-endpoints">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            エンドポイント
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          <EndpointSection
            testId="endpoint-get-orders"
            method="GET"
            path="/api/v1/orders"
            description="注文一覧取得。フィルタリングとページネーションに対応しています。"
            params={[
              { name: "status", type: "string", required: false, description: "注文ステータスでフィルタ" },
              { name: "platform", type: "string", required: false, description: "プラットフォームでフィルタ" },
              { name: "dateFrom", type: "string (YYYY-MM-DD)", required: false, description: "開始日" },
              { name: "dateTo", type: "string (YYYY-MM-DD)", required: false, description: "終了日" },
              { name: "page", type: "number", required: false, description: "ページ番号（デフォルト: 1）" },
              { name: "limit", type: "number", required: false, description: "1ページの件数（デフォルト: 50）" },
            ]}
            response={`{
  "data": [
    {
      "id": 1,
      "orderId": "ORD-001",
      "platform": "amazon_jp",
      "status": "shipped",
      "totalAmount": "12800",
      "orderDate": "2026-01-15T09:30:00Z",
      ...
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 248,
    "totalPages": 5
  }
}`}
          />

          <hr className="border-border" />

          <EndpointSection
            testId="endpoint-get-order-detail"
            method="GET"
            path="/api/v1/orders/:id"
            description="注文詳細取得。指定されたIDの注文情報を返します。"
            response={`{
  "id": 1,
  "orderId": "ORD-001",
  "platform": "amazon_jp",
  "status": "shipped",
  "customerName": "山田 太郎",
  "totalAmount": "12800",
  "shippingCost": "500",
  "platformFee": "1280",
  "orderDate": "2026-01-15T09:30:00Z",
  "items": [
    {
      "productName": "商品A",
      "quantity": 2,
      "unitPrice": "6400"
    }
  ]
}`}
          />

          <hr className="border-border" />

          <EndpointSection
            testId="endpoint-get-customers"
            method="GET"
            path="/api/v1/customers"
            description="顧客一覧取得。検索とページネーションに対応しています。"
            params={[
              { name: "search", type: "string", required: false, description: "名前・メールで検索" },
              { name: "page", type: "number", required: false, description: "ページ番号（デフォルト: 1）" },
              { name: "limit", type: "number", required: false, description: "1ページの件数（デフォルト: 50）" },
            ]}
            response={`{
  "data": [
    {
      "id": 1,
      "canonicalName": "山田 太郎",
      "email": "yamada@example.com",
      "totalOrders": 5,
      "totalSpent": "64000"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 120,
    "totalPages": 3
  }
}`}
          />

          <hr className="border-border" />

          <EndpointSection
            testId="endpoint-get-products"
            method="GET"
            path="/api/v1/products"
            description="商品一覧取得。ページネーションに対応しています。"
            params={[
              { name: "page", type: "number", required: false, description: "ページ番号（デフォルト: 1）" },
              { name: "limit", type: "number", required: false, description: "1ページの件数（デフォルト: 50）" },
            ]}
            response={`{
  "data": [
    {
      "id": 1,
      "name": "商品A",
      "sku": "SKU-001",
      "price": "6400",
      "costPrice": "3200"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 85,
    "totalPages": 2
  }
}`}
          />

          <hr className="border-border" />

          <EndpointSection
            testId="endpoint-get-analytics-profit"
            method="GET"
            path="/api/v1/analytics/profit"
            description="利益分析。指定期間の利益サマリーとプラットフォーム別内訳を返します。"
            params={[
              { name: "dateFrom", type: "string (YYYY-MM-DD)", required: false, description: "開始日" },
              { name: "dateTo", type: "string (YYYY-MM-DD)", required: false, description: "終了日" },
            ]}
            response={`{
  "summary": {
    "totalRevenue": "1280000",
    "totalProfit": "384000",
    "totalCost": "640000",
    "totalPlatformFees": "128000",
    "totalShippingCost": "48000",
    "profitMargin": 30.0,
    "orderCount": 248
  },
  "platforms": [
    {
      "platform": "amazon_jp",
      "totalRevenue": "640000",
      "totalProfit": "192000",
      "profitMargin": 30.0,
      "orderCount": 124
    }
  ]
}`}
          />

          <hr className="border-border" />

          <EndpointSection
            testId="endpoint-get-daily-summaries"
            method="GET"
            path="/api/v1/analytics/daily-summaries"
            description="日次サマリー。指定期間の日別集計データを返します。"
            params={[
              { name: "dateFrom", type: "string (YYYY-MM-DD)", required: false, description: "開始日" },
              { name: "dateTo", type: "string (YYYY-MM-DD)", required: false, description: "終了日" },
            ]}
            response={`{
  "data": [
    {
      "date": "2026-01-15",
      "totalOrders": 12,
      "totalRevenue": "153600",
      "totalProfit": "46080"
    }
  ]
}`}
          />

          <hr className="border-border" />

          <EndpointSection
            testId="endpoint-get-customer-ltv"
            method="GET"
            path="/api/v1/analytics/customer-ltv"
            description="顧客LTVランキング。生涯価値の高い顧客を順に返します。"
            params={[
              { name: "limit", type: "number", required: false, description: "取得件数（デフォルト: 20）" },
            ]}
            response={`{
  "data": [
    {
      "id": 1,
      "canonicalName": "山田 太郎",
      "totalOrders": 15,
      "totalSpent": "192000",
      "ltv": "192000",
      "lifetimeDays": 365
    }
  ]
}`}
          />

          <hr className="border-border" />

          <EndpointSection
            testId="endpoint-get-product-ranking"
            method="GET"
            path="/api/v1/analytics/product-ranking"
            description="商品利益ランキング。利益の高い商品を順に返します。"
            params={[
              { name: "dateFrom", type: "string (YYYY-MM-DD)", required: false, description: "開始日" },
              { name: "dateTo", type: "string (YYYY-MM-DD)", required: false, description: "終了日" },
              { name: "limit", type: "number", required: false, description: "取得件数（デフォルト: 10）" },
            ]}
            response={`{
  "data": [
    {
      "productName": "商品A",
      "sku": "SKU-001",
      "totalQuantity": 150,
      "totalRevenue": "960000",
      "estimatedProfit": "288000",
      "profitMargin": 30.0
    }
  ]
}`}
          />
        </CardContent>
      </Card>

      <Card data-testid="section-error-responses">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            エラーレスポンス
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            エラーが発生した場合、以下の形式でレスポンスが返されます。
          </p>
          <CodeBlock>{`{
  "error": "ERROR_CODE",
  "message": "エラーの説明"
}`}</CodeBlock>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ステータスコード</TableHead>
                  <TableHead>エラーコード</TableHead>
                  <TableHead>説明</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono text-sm">401</TableCell>
                  <TableCell className="font-mono text-sm">UNAUTHORIZED</TableCell>
                  <TableCell className="text-muted-foreground">APIキーが未指定または無効です</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono text-sm">403</TableCell>
                  <TableCell className="font-mono text-sm">FORBIDDEN</TableCell>
                  <TableCell className="text-muted-foreground">このAPIキーにはアクセス権限がありません</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono text-sm">404</TableCell>
                  <TableCell className="font-mono text-sm">NOT_FOUND</TableCell>
                  <TableCell className="text-muted-foreground">指定されたリソースが見つかりません</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono text-sm">429</TableCell>
                  <TableCell className="font-mono text-sm">RATE_LIMIT_EXCEEDED</TableCell>
                  <TableCell className="text-muted-foreground">リクエスト制限を超えました</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono text-sm">500</TableCell>
                  <TableCell className="font-mono text-sm">INTERNAL_ERROR</TableCell>
                  <TableCell className="text-muted-foreground">サーバー内部エラーが発生しました</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="section-permissions">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            権限
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            APIキーには以下の権限を個別に設定できます。各エンドポイントへのアクセスには対応する権限が必要です。
          </p>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>権限</TableHead>
                  <TableHead>説明</TableHead>
                  <TableHead>対象エンドポイント</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono text-sm">read:orders</TableCell>
                  <TableCell className="text-muted-foreground">注文データの読み取り</TableCell>
                  <TableCell className="text-muted-foreground">/api/v1/orders, /api/v1/orders/:id</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono text-sm">read:customers</TableCell>
                  <TableCell className="text-muted-foreground">顧客データの読み取り</TableCell>
                  <TableCell className="text-muted-foreground">/api/v1/customers</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono text-sm">read:products</TableCell>
                  <TableCell className="text-muted-foreground">商品データの読み取り</TableCell>
                  <TableCell className="text-muted-foreground">/api/v1/products</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono text-sm">read:analytics</TableCell>
                  <TableCell className="text-muted-foreground">分析データの読み取り</TableCell>
                  <TableCell className="text-muted-foreground">/api/v1/analytics/*</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
