import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  CheckCircle,
  XCircle,
  FolderOpen,
  HardDrive,
  Printer,
  RefreshCw,
  Upload,
  Download,
  ArrowRight,
  ExternalLink,
  AlertCircle,
  Info,
} from "lucide-react";

interface DriveConfig {
  configured: boolean;
  connected: boolean;
  foldersReady: boolean;
  isActive: boolean;
  config: {
    id: string;
    rootFolderId: string | null;
    inboxFolderId: string | null;
    processingFolderId: string | null;
    doneFolderId: string | null;
    errorFolderId: string | null;
    resultFolderId: string | null;
    logsFolderId: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  } | null;
}

interface FolderStatus {
  folders: { name: string; id: string; fileCount: number }[];
}

interface Batch {
  id: string;
  organizationId: string;
  recordCount: number;
  fileName: string;
  status: string;
  driveFileId: string | null;
  createdBy: string | null;
  errorMessage: string | null;
  printedCount: number | null;
  resultReceivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    created: { label: "作成済", variant: "outline" },
    uploading: { label: "アップロード中", variant: "secondary" },
    uploaded: { label: "アップロード完了", variant: "default" },
    processing: { label: "印刷処理中", variant: "secondary" },
    done: { label: "完了", variant: "default" },
    error: { label: "エラー", variant: "destructive" },
  };
  const info = statusMap[status] || { label: status, variant: "outline" as const };
  return <Badge variant={info.variant} data-testid={`badge-status-${status}`}>{info.label}</Badge>;
}

export default function YupuriSettings() {
  const { toast } = useToast();
  const [targetStatus, setTargetStatus] = useState("processing");

  const { data: driveConfig, isLoading: configLoading } = useQuery<DriveConfig>({
    queryKey: ["/api/yupuri/config"],
  });

  const { data: folderStatus, isLoading: foldersLoading } = useQuery<FolderStatus>({
    queryKey: ["/api/yupuri/folder-status"],
    enabled: !!driveConfig?.foldersReady,
  });

  const { data: batches, isLoading: batchesLoading } = useQuery<Batch[]>({
    queryKey: ["/api/yupuri/batches"],
  });

  const connectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("GET", "/api/yupuri/auth-url");
      const data = await res.json();
      return data;
    },
    onSuccess: (data: { url: string }) => {
      window.open(data.url, "_blank", "width=600,height=700");
      toast({ title: "Google認証画面を開きました", description: "新しいウィンドウでGoogleアカウントにログインしてください。" });
    },
    onError: (err: Error) => {
      toast({ title: "エラー", description: err.message, variant: "destructive" });
    },
  });

  const setupMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/yupuri/setup");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/yupuri/config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/yupuri/folder-status"] });
      toast({ title: "セットアップ完了", description: "Google Driveにフォルダ構成が作成されました。" });
    },
    onError: (err: Error) => {
      toast({ title: "セットアップエラー", description: err.message, variant: "destructive" });
    },
  });

  const testMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/yupuri/test");
      return res.json();
    },
    onSuccess: (data: { success: boolean; email?: string; error?: string }) => {
      if (data.success) {
        toast({ title: "接続テスト成功", description: `接続先: ${data.email || "Google Drive"}` });
      } else {
        toast({ title: "接続テスト失敗", description: data.error, variant: "destructive" });
      }
    },
    onError: (err: Error) => {
      toast({ title: "テストエラー", description: err.message, variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (isActive: boolean) => {
      const res = await apiRequest("POST", "/api/yupuri/toggle", { isActive });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/yupuri/config"] });
      toast({ title: "設定を更新しました" });
    },
    onError: (err: Error) => {
      toast({ title: "エラー", description: err.message, variant: "destructive" });
    },
  });

  const createBatchMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/yupuri/batches", { status: targetStatus });
      return res.json();
    },
    onSuccess: (data: { recordCount: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/yupuri/batches"] });
      toast({ title: "バッチ作成完了", description: `${data.recordCount}件のCSVをDriveにアップロードしました。` });
    },
    onError: (err: Error) => {
      toast({ title: "バッチ作成エラー", description: err.message, variant: "destructive" });
    },
  });

  const pullResultsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/yupuri/results/pull");
      return res.json();
    },
    onSuccess: (data: { processed: number; shipmentsCreated: number; platformSynced: number; platformSyncFailed: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/yupuri/batches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/yupuri/folder-status"] });
      if (data.processed === 0) {
        toast({ title: "結果取得", description: "新しい結果はありませんでした。" });
      } else {
        toast({
          title: "結果処理完了",
          description: `${data.processed}件処理 / 出荷登録: ${data.shipmentsCreated}件 / プラットフォーム同期: ${data.platformSynced}成功 ${data.platformSyncFailed}失敗`,
        });
      }
    },
    onError: (err: Error) => {
      toast({ title: "結果取得エラー", description: err.message, variant: "destructive" });
    },
  });

  if (configLoading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="loading-yupuri">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const folderNameMap: Record<string, string> = {
    inbox: "inbox (CSV入稿)",
    processing: "processing (処理中)",
    done: "done (完了)",
    error: "error (エラー)",
    result: "result (結果JSON)",
    logs: "logs (ログ)",
  };

  return (
    <div className="space-y-6" data-testid="yupuri-settings-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">ゆうプリR連携</h1>
          <p className="text-muted-foreground">Google Drive経由でゆうプリR送り状を自動処理します</p>
        </div>
        <div className="flex items-center gap-2">
          {driveConfig?.connected && (
            <>
              <span className="text-sm text-muted-foreground">連携</span>
              <Switch
                checked={driveConfig.isActive}
                onCheckedChange={(checked) => toggleMutation.mutate(checked)}
                disabled={toggleMutation.isPending}
                data-testid="switch-toggle-active"
              />
            </>
          )}
        </div>
      </div>

      <Tabs defaultValue="drive" data-testid="tabs-yupuri">
        <TabsList>
          <TabsTrigger value="drive" data-testid="tab-drive">Drive連携設定</TabsTrigger>
          <TabsTrigger value="batches" data-testid="tab-batches">バッチ管理</TabsTrigger>
          <TabsTrigger value="flow" data-testid="tab-flow">フロー説明</TabsTrigger>
        </TabsList>

        <TabsContent value="drive" className="space-y-4">
          <Card data-testid="card-connection-status">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="h-5 w-5" />
                接続状態
              </CardTitle>
              <CardDescription>Google Driveとの接続設定を管理します</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-3 p-3 rounded-lg border" data-testid="status-google-configured">
                  {driveConfig?.configured ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <div>
                    <div className="font-medium text-sm">Google OAuth設定</div>
                    <div className="text-xs text-muted-foreground">
                      {driveConfig?.configured ? "設定済み" : "未設定"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg border" data-testid="status-google-connected">
                  {driveConfig?.connected ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <div>
                    <div className="font-medium text-sm">Google接続</div>
                    <div className="text-xs text-muted-foreground">
                      {driveConfig?.connected ? "接続済み" : "未接続"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg border" data-testid="status-folders-ready">
                  {driveConfig?.foldersReady ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <div>
                    <div className="font-medium text-sm">フォルダ構成</div>
                    <div className="text-xs text-muted-foreground">
                      {driveConfig?.foldersReady ? "作成済み" : "未作成"}
                    </div>
                  </div>
                </div>
              </div>

              {!driveConfig?.configured && (
                <div className="p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800" data-testid="alert-oauth-required">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-amber-800 dark:text-amber-200">Google OAuth設定が必要です</p>
                      <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                        Google Cloud Consoleで OAuth 2.0 クライアントIDを作成し、環境変数に設定してください。
                      </p>
                      <ul className="text-sm text-amber-700 dark:text-amber-300 mt-2 space-y-1 list-disc list-inside">
                        <li><code className="bg-amber-100 dark:bg-amber-900 px-1 rounded">GOOGLE_CLIENT_ID</code></li>
                        <li><code className="bg-amber-100 dark:bg-amber-900 px-1 rounded">GOOGLE_CLIENT_SECRET</code></li>
                        <li><code className="bg-amber-100 dark:bg-amber-900 px-1 rounded">GOOGLE_REDIRECT_URI</code> (例: https://your-domain.com/api/yupuri/oauth/callback)</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                {driveConfig?.configured && !driveConfig?.connected && (
                  <Button
                    onClick={() => connectMutation.mutate()}
                    disabled={connectMutation.isPending}
                    data-testid="button-connect-google"
                  >
                    {connectMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Googleアカウント接続
                  </Button>
                )}

                {driveConfig?.connected && !driveConfig?.foldersReady && (
                  <Button
                    onClick={() => setupMutation.mutate()}
                    disabled={setupMutation.isPending}
                    data-testid="button-setup-folders"
                  >
                    {setupMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    <FolderOpen className="h-4 w-4 mr-2" />
                    Driveフォルダ作成
                  </Button>
                )}

                {driveConfig?.connected && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => testMutation.mutate()}
                      disabled={testMutation.isPending}
                      data-testid="button-test-connection"
                    >
                      {testMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      接続テスト
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() => {
                        queryClient.invalidateQueries({ queryKey: ["/api/yupuri/folder-status"] });
                        queryClient.invalidateQueries({ queryKey: ["/api/yupuri/config"] });
                      }}
                      data-testid="button-refresh-status"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      状態更新
                    </Button>

                    {driveConfig?.foldersReady && (
                      <Button
                        variant="outline"
                        onClick={() => setupMutation.mutate()}
                        disabled={setupMutation.isPending}
                        data-testid="button-reinit-folders"
                      >
                        {setupMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        フォルダ再作成
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {driveConfig?.foldersReady && (
            <Card data-testid="card-folder-status">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FolderOpen className="h-5 w-5" />
                  フォルダ構成
                </CardTitle>
                <CardDescription>ESCMS/yupuri/ 配下のフォルダとファイル数</CardDescription>
              </CardHeader>
              <CardContent>
                {foldersLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> 読み込み中...
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {(folderStatus?.folders || []).map((folder) => (
                      <div
                        key={folder.name}
                        className="flex items-center gap-3 p-3 rounded-lg border"
                        data-testid={`folder-${folder.name}`}
                      >
                        <FolderOpen className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {folderNameMap[folder.name] || folder.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {folder.fileCount}ファイル
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="batches" className="space-y-4">
          <Card data-testid="card-create-batch">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                バッチ作成
              </CardTitle>
              <CardDescription>対象注文からCSVを生成し、Google Driveへアップロードします</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-end gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">対象注文ステータス</label>
                  <Select value={targetStatus} onValueChange={setTargetStatus}>
                    <SelectTrigger className="w-48" data-testid="select-target-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="processing">処理中 (processing)</SelectItem>
                      <SelectItem value="pending">保留中 (pending)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={() => createBatchMutation.mutate()}
                  disabled={createBatchMutation.isPending || !driveConfig?.foldersReady}
                  data-testid="button-create-batch"
                >
                  {createBatchMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  <Printer className="h-4 w-4 mr-2" />
                  CSV生成 & Drive送信
                </Button>
              </div>

              {!driveConfig?.foldersReady && (
                <p className="text-sm text-muted-foreground">
                  バッチ作成するには、先にDrive連携設定タブでフォルダのセットアップを完了してください。
                </p>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-pull-results">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                結果取得
              </CardTitle>
              <CardDescription>印刷PCが書き込んだ結果JSONをDriveから取得し、出荷登録を自動実行します</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onClick={() => pullResultsMutation.mutate()}
                disabled={pullResultsMutation.isPending || !driveConfig?.foldersReady}
                data-testid="button-pull-results"
              >
                {pullResultsMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <RefreshCw className="h-4 w-4 mr-2" />
                結果をDriveから取得
              </Button>
            </CardContent>
          </Card>

          <Card data-testid="card-batch-list">
            <CardHeader>
              <CardTitle>バッチ一覧</CardTitle>
              <CardDescription>最近のバッチ処理の履歴</CardDescription>
            </CardHeader>
            <CardContent>
              {batchesLoading ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> 読み込み中...
                </div>
              ) : !batches || batches.length === 0 ? (
                <p className="text-sm text-muted-foreground">バッチ履歴がありません</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>ファイル名</TableHead>
                        <TableHead className="text-right">件数</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead className="text-right">印刷数</TableHead>
                        <TableHead>作成日時</TableHead>
                        <TableHead>エラー</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {batches.map((batch) => (
                        <TableRow key={batch.id} data-testid={`row-batch-${batch.id}`}>
                          <TableCell className="font-mono text-xs">{batch.id.slice(0, 8)}...</TableCell>
                          <TableCell className="text-sm max-w-[200px] truncate">{batch.fileName}</TableCell>
                          <TableCell className="text-right">{batch.recordCount}</TableCell>
                          <TableCell><StatusBadge status={batch.status} /></TableCell>
                          <TableCell className="text-right">{batch.printedCount ?? "-"}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(batch.createdAt).toLocaleString("ja-JP")}
                          </TableCell>
                          <TableCell className="text-xs text-red-600 max-w-[150px] truncate">
                            {batch.errorMessage || ""}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="flow" className="space-y-4">
          <Card data-testid="card-flow-overview">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5" />
                ゆうプリR自動化フロー
              </CardTitle>
              <CardDescription>ESCMSと印刷PCの間でGoogle Driveを介してデータを連携します</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold">処理フロー</h3>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
                  {[
                    { step: "1", label: "ESCMS", desc: "CSVを生成してDrive inboxへアップロード", icon: Upload },
                    { step: "", label: "", desc: "", icon: ArrowRight },
                    { step: "2", label: "印刷PC (PAD)", desc: "inboxからCSV取得、ゆうプリRで印刷、結果JSONをresultへ", icon: Printer },
                    { step: "", label: "", desc: "", icon: ArrowRight },
                    { step: "3", label: "ESCMS", desc: "resultからJSON取得、出荷登録、ECプラットフォーム同期", icon: Download },
                  ].map((item, i) =>
                    item.step ? (
                      <div key={i} className="p-4 rounded-lg border bg-card text-center" data-testid={`flow-step-${item.step}`}>
                        <div className="text-xs font-bold text-primary mb-1">STEP {item.step}</div>
                        <item.icon className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <div className="font-medium text-sm">{item.label}</div>
                        <div className="text-xs text-muted-foreground mt-1">{item.desc}</div>
                      </div>
                    ) : (
                      <div key={i} className="flex justify-center">
                        <item.icon className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Google Driveフォルダ構成</h3>
                <div className="bg-muted/50 p-4 rounded-lg font-mono text-sm space-y-1">
                  <div>ESCMS/</div>
                  <div className="pl-4">yupuri/</div>
                  <div className="pl-8 text-muted-foreground">inbox/ - CSVアップロード先（ESCMS → PAD）</div>
                  <div className="pl-8 text-muted-foreground">processing/ - PADが処理中のファイル</div>
                  <div className="pl-8 text-muted-foreground">done/ - 印刷完了ファイル</div>
                  <div className="pl-8 text-muted-foreground">error/ - エラーファイル</div>
                  <div className="pl-8 text-muted-foreground">result/ - 結果JSON（PAD → ESCMS）</div>
                  <div className="pl-8 text-muted-foreground">logs/ - 処理済みログ</div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">印刷PC側（Power Automate Desktop）のセットアップ</h3>
                <div className="p-4 rounded-lg border space-y-2">
                  <p className="text-sm">印刷PCには以下の設定が必要です:</p>
                  <ol className="text-sm space-y-2 list-decimal list-inside text-muted-foreground">
                    <li>Google Driveデスクトップアプリをインストール</li>
                    <li>Power Automate Desktop (PAD) をインストール</li>
                    <li>PADフローを作成: inboxフォルダ監視 → CSV取得 → ゆうプリRに読み込み → 印刷実行</li>
                    <li>印刷完了後: 処理済みCSVをdoneフォルダへ移動、結果JSONをresultフォルダへ出力</li>
                  </ol>
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs text-muted-foreground">
                      結果JSONのフォーマット: {"{"} batchId, status: "DONE"|"ERROR", printedCount, errorMessage, startedAt, finishedAt, machine {"}"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">結果取得時の自動処理</h3>
                <div className="p-4 rounded-lg border space-y-2">
                  <p className="text-sm">結果JSONのstatus=DONEの場合、以下が自動実行されます:</p>
                  <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
                    <li>対象注文の出荷データ（Shipment）を自動作成</li>
                    <li>注文ステータスを「shipped」に自動更新</li>
                    <li>各ECプラットフォームに追跡番号を自動同期</li>
                    <li>変更履歴ログを自動記録</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
