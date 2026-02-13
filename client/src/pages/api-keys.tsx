import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Key, Plus, Trash2, Copy, Shield, ToggleLeft, ToggleRight } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

interface ApiKey {
  id: number;
  name: string;
  keyPrefix: string;
  permissions: string[];
  rateLimitPerMinute: number;
  rateLimitPerDay: number;
  isActive: boolean;
  totalRequests: number;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

interface CreateApiKeyResponse {
  apiKey: ApiKey;
  secretKey: string;
}

const PERMISSION_OPTIONS = [
  { value: "read:orders", label: "read:orders" },
  { value: "read:customers", label: "read:customers" },
  { value: "read:products", label: "read:products" },
  { value: "read:analytics", label: "read:analytics" },
];

function formatDate(dateStr: string | null) {
  if (!dateStr) return "-";
  try {
    return format(new Date(dateStr), "yyyy/MM/dd HH:mm", { locale: ja });
  } catch {
    return "-";
  }
}

export default function ApiKeys() {
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [secretKeyDialogOpen, setSecretKeyDialogOpen] = useState(false);
  const [newSecretKey, setNewSecretKey] = useState("");

  const [formName, setFormName] = useState("");
  const [formPermissions, setFormPermissions] = useState<string[]>([]);
  const [formRateLimitPerMinute, setFormRateLimitPerMinute] = useState(60);
  const [formRateLimitPerDay, setFormRateLimitPerDay] = useState(10000);
  const [formExpiresAt, setFormExpiresAt] = useState("");

  const { data: apiKeys, isLoading } = useQuery<ApiKey[]>({
    queryKey: ["/api/api-keys"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      permissions: string[];
      rateLimitPerMinute: number;
      rateLimitPerDay: number;
      expiresAt?: string;
    }) => {
      const res = await apiRequest("POST", "/api/api-keys", data);
      return res.json() as Promise<CreateApiKeyResponse>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/api-keys"] });
      setCreateDialogOpen(false);
      setNewSecretKey(data.secretKey);
      setSecretKeyDialogOpen(true);
      resetForm();
      toast({ title: "APIキーを作成しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      await apiRequest("PATCH", `/api/api-keys/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/api-keys"] });
      toast({ title: "ステータスを更新しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/api-keys/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/api-keys"] });
      toast({ title: "APIキーを削除しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  function resetForm() {
    setFormName("");
    setFormPermissions([]);
    setFormRateLimitPerMinute(60);
    setFormRateLimitPerDay(10000);
    setFormExpiresAt("");
  }

  function handleCreate() {
    if (!formName.trim()) {
      toast({ title: "名前を入力してください", variant: "destructive" });
      return;
    }
    const payload: {
      name: string;
      permissions: string[];
      rateLimitPerMinute: number;
      rateLimitPerDay: number;
      expiresAt?: string;
    } = {
      name: formName.trim(),
      permissions: formPermissions,
      rateLimitPerMinute: formRateLimitPerMinute,
      rateLimitPerDay: formRateLimitPerDay,
    };
    if (formExpiresAt) {
      payload.expiresAt = formExpiresAt;
    }
    createMutation.mutate(payload);
  }

  function handleCopyKey() {
    navigator.clipboard.writeText(newSecretKey);
    toast({ title: "クリップボードにコピーしました" });
  }

  function togglePermission(perm: string) {
    setFormPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div className="flex items-center gap-2">
          <Key className="h-6 w-6" />
          <h1 className="text-2xl font-semibold" data-testid="text-api-keys-title">APIキー管理</h1>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setCreateDialogOpen(true)}
            data-testid="button-create-api-key"
          >
            <Plus className="h-4 w-4 mr-2" />
            新規作成
          </Button>
          <ManualHelpButton sectionId="api-keys" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            APIキー一覧
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[200px] w-full" />
          ) : apiKeys && apiKeys.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>名前</TableHead>
                    <TableHead>キープレフィックス</TableHead>
                    <TableHead>権限</TableHead>
                    <TableHead>レート制限</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead className="text-right">合計リクエスト</TableHead>
                    <TableHead>最終使用</TableHead>
                    <TableHead>作成日</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {apiKeys.map((key) => (
                    <TableRow key={key.id} data-testid={`row-api-key-${key.id}`}>
                      <TableCell className="font-medium" data-testid={`text-api-key-name-${key.id}`}>
                        {key.name}
                      </TableCell>
                      <TableCell>
                        <code className="text-sm" data-testid={`text-api-key-prefix-${key.id}`}>
                          {key.keyPrefix}...
                        </code>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {key.permissions.map((perm) => (
                            <Badge key={perm} variant="secondary" className="text-xs" data-testid={`badge-permission-${key.id}-${perm}`}>
                              {perm}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground" data-testid={`text-rate-limit-${key.id}`}>
                          {key.rateLimitPerMinute}/分, {key.rateLimitPerDay}/日
                        </span>
                      </TableCell>
                      <TableCell>
                        {key.isActive ? (
                          <Badge variant="default" className="bg-green-600 text-white no-default-hover-elevate no-default-active-elevate" data-testid={`badge-status-${key.id}`}>
                            有効
                          </Badge>
                        ) : (
                          <Badge variant="destructive" data-testid={`badge-status-${key.id}`}>
                            無効
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-total-requests-${key.id}`}>
                        {key.totalRequests.toLocaleString()}
                      </TableCell>
                      <TableCell data-testid={`text-last-used-${key.id}`}>
                        {formatDate(key.lastUsedAt)}
                      </TableCell>
                      <TableCell data-testid={`text-created-at-${key.id}`}>
                        {formatDate(key.createdAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => toggleMutation.mutate({ id: key.id, isActive: !key.isActive })}
                            disabled={toggleMutation.isPending}
                            data-testid={`button-toggle-${key.id}`}
                          >
                            {key.isActive ? (
                              <ToggleRight className="h-4 w-4" />
                            ) : (
                              <ToggleLeft className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteMutation.mutate(key.id)}
                            disabled={deleteMutation.isPending}
                            data-testid={`button-delete-${key.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Key className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground" data-testid="text-no-api-keys">APIキーがありません</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>新しいAPIキーを作成</DialogTitle>
            <DialogDescription>APIキーの設定を入力してください。</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="api-key-name">名前</Label>
              <Input
                id="api-key-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="例: 本番用APIキー"
                data-testid="input-api-key-name"
              />
            </div>
            <div className="space-y-2">
              <Label>権限</Label>
              <div className="space-y-2">
                {PERMISSION_OPTIONS.map((opt) => (
                  <div key={opt.value} className="flex items-center gap-2">
                    <Checkbox
                      id={`perm-${opt.value}`}
                      checked={formPermissions.includes(opt.value)}
                      onCheckedChange={() => togglePermission(opt.value)}
                      data-testid={`checkbox-permission-${opt.value}`}
                    />
                    <Label htmlFor={`perm-${opt.value}`} className="text-sm font-normal cursor-pointer">
                      {opt.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rate-limit-minute">1分あたりのレート制限</Label>
                <Input
                  id="rate-limit-minute"
                  type="number"
                  value={formRateLimitPerMinute}
                  onChange={(e) => setFormRateLimitPerMinute(Number(e.target.value))}
                  data-testid="input-rate-limit-minute"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rate-limit-day">1日あたりのレート制限</Label>
                <Input
                  id="rate-limit-day"
                  type="number"
                  value={formRateLimitPerDay}
                  onChange={(e) => setFormRateLimitPerDay(Number(e.target.value))}
                  data-testid="input-rate-limit-day"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expires-at">有効期限（任意）</Label>
              <Input
                id="expires-at"
                type="date"
                value={formExpiresAt}
                onChange={(e) => setFormExpiresAt(e.target.value)}
                data-testid="input-expires-at"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)} data-testid="button-cancel-create">
              キャンセル
            </Button>
            <Button onClick={handleCreate} disabled={createMutation.isPending} data-testid="button-submit-create">
              {createMutation.isPending ? "作成中..." : "作成"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={secretKeyDialogOpen} onOpenChange={setSecretKeyDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>APIキーが作成されました</AlertDialogTitle>
            <AlertDialogDescription>
              このキーは一度しか表示されません。安全な場所に保存してください。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4 space-y-3">
            <div className="flex items-center gap-2">
              <code
                className="flex-1 rounded-md bg-muted p-3 text-sm break-all"
                data-testid="text-secret-key"
              >
                {newSecretKey}
              </code>
              <Button
                size="icon"
                variant="outline"
                onClick={handleCopyKey}
                data-testid="button-copy-secret-key"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-destructive font-medium">
              このキーは再度表示できません。必ずコピーして保存してください。
            </p>
          </div>
          <AlertDialogFooter>
            <AlertDialogAction data-testid="button-close-secret-dialog">閉じる</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
