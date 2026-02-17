import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, Plus, Edit, Trash2, Eye, Copy, Settings, FileText, Send } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { ConfirmDialog } from "@/components/confirm-dialog";

interface EmailTemplate {
  id: string;
  name: string;
  organizationId: string | null;
  templateType: string;
  language: string;
  subject: string;
  bodyHtml: string;
  isActive: boolean;
  variables: string[] | null;
  createdAt: string;
  updatedAt: string;
}

interface SmtpSettingData {
  id?: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromEmail: string;
  fromName: string;
}

interface EmailLogData {
  id: string;
  organizationId: string;
  templateId: string | null;
  orderId: string | null;
  toEmail: string;
  subject: string;
  status: "sent" | "failed" | "pending";
  errorMessage: string | null;
  sentAt: string | null;
  createdAt: string;
}

const typeLabels: Record<string, string> = {
  order_confirmation: "注文確認",
  shipment_notification: "出荷通知",
  follow_up: "フォローアップ",
};

const languageLabels: Record<string, string> = {
  ja: "日本語",
  en: "English",
};

const availableVariables = [
  "{{customerName}}",
  "{{orderNumber}}",
  "{{orderDate}}",
  "{{totalAmount}}",
  "{{trackingNumber}}",
  "{{carrier}}",
  "{{storeName}}",
];

const sampleData: Record<string, string> = {
  "{{customerName}}": "山田太郎",
  "{{orderNumber}}": "ORD-20260212-001",
  "{{orderDate}}": "2026年2月12日",
  "{{totalAmount}}": "¥15,800",
  "{{trackingNumber}}": "1234-5678-9012",
  "{{carrier}}": "ヤマト運輸",
  "{{storeName}}": "サンプルストア",
};

const defaultForm = {
  name: "",
  templateType: "order_confirmation",
  language: "ja",
  subject: "",
  bodyHtml: "",
  isActive: true,
};

const defaultSmtpForm: SmtpSettingData = {
  host: "",
  port: 587,
  secure: false,
  username: "",
  password: "",
  fromEmail: "",
  fromName: "",
};

export default function EmailTemplates() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(defaultForm);
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmailTemplate | null>(null);
  const [smtpForm, setSmtpForm] = useState<SmtpSettingData>(defaultSmtpForm);

  const { data: templates, isLoading } = useQuery<EmailTemplate[]>({
    queryKey: ["/api/email-templates"],
  });

  const { data: smtpData, isLoading: smtpLoading } = useQuery<SmtpSettingData | null>({
    queryKey: ["/api/smtp-settings"],
  });

  const { data: emailLogs, isLoading: logsLoading } = useQuery<EmailLogData[]>({
    queryKey: ["/api/email-logs"],
  });

  useEffect(() => {
    if (smtpData) {
      setSmtpForm({
        host: smtpData.host || "",
        port: smtpData.port || 587,
        secure: smtpData.secure || false,
        username: smtpData.username || "",
        password: smtpData.password || "",
        fromEmail: smtpData.fromEmail || "",
        fromName: smtpData.fromName || "",
      });
    }
  }, [smtpData]);

  const createMutation = useMutation({
    mutationFn: async (data: typeof defaultForm) => {
      const res = await apiRequest("POST", "/api/email-templates", {
        ...data,
        variables: availableVariables,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-templates"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "テンプレートを作成しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<typeof defaultForm> }) => {
      const res = await apiRequest("PATCH", `/api/email-templates/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-templates"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "テンプレートを更新しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/email-templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-templates"] });
      toast({ title: "テンプレートを削除しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await apiRequest("PATCH", `/api/email-templates/${id}`, { isActive });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-templates"] });
    },
  });

  const smtpSaveMutation = useMutation({
    mutationFn: async (data: SmtpSettingData) => {
      const res = await apiRequest("POST", "/api/smtp-settings", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/smtp-settings"] });
      toast({ title: "SMTP設定を保存しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/email/test-connection", {});
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "接続テスト成功", description: "SMTPサーバーへの接続に成功しました" });
    },
    onError: (error: Error) => {
      toast({ title: "接続テスト失敗", description: error.message, variant: "destructive" });
    },
  });

  function resetForm() {
    setForm(defaultForm);
    setEditingId(null);
  }

  function openCreate() {
    resetForm();
    setDialogOpen(true);
  }

  function openEdit(template: EmailTemplate) {
    setEditingId(template.id);
    setForm({
      name: template.name,
      templateType: template.templateType,
      language: template.language,
      subject: template.subject,
      bodyHtml: template.bodyHtml,
      isActive: template.isActive,
    });
    setDialogOpen(true);
  }

  function openPreview(template: EmailTemplate) {
    setPreviewTemplate(template);
    setPreviewOpen(true);
  }

  function handleSubmit() {
    if (!form.name || !form.subject || !form.bodyHtml) {
      toast({ title: "入力エラー", description: "必須項目を入力してください", variant: "destructive" });
      return;
    }
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: form });
    } else {
      createMutation.mutate(form);
    }
  }

  function handleSmtpSave() {
    if (!smtpForm.host || !smtpForm.username || !smtpForm.password || !smtpForm.fromEmail || !smtpForm.fromName) {
      toast({ title: "入力エラー", description: "必須項目を入力してください", variant: "destructive" });
      return;
    }
    smtpSaveMutation.mutate(smtpForm);
  }

  function renderPreviewHtml(html: string): string {
    let result = html;
    for (const [key, value] of Object.entries(sampleData)) {
      result = result.replace(new RegExp(key.replace(/[{}]/g, "\\$&"), "g"), value);
    }
    return result;
  }

  function copyVariable(variable: string) {
    navigator.clipboard.writeText(variable);
    toast({ title: "コピーしました", description: variable });
  }

  function formatDate(dateStr: string | null): string {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleString("ja-JP");
  }

  const filteredTemplates = templates?.filter(
    (t) => filter === "all" || t.templateType === filter
  );

  const filterOptions = [
    { value: "all", label: "全て" },
    { value: "order_confirmation", label: "注文確認" },
    { value: "shipment_notification", label: "出荷通知" },
    { value: "follow_up", label: "フォローアップ" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Mail className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">メール通知テンプレート</h1>
        </div>
        <ManualHelpButton sectionId="email-templates" />
      </div>

      <Tabs defaultValue="templates" data-testid="tabs-email">
        <TabsList data-testid="tabs-list">
          <TabsTrigger value="templates" data-testid="tab-templates">
            <FileText className="h-4 w-4 mr-2" />
            テンプレート
          </TabsTrigger>
          <TabsTrigger value="smtp" data-testid="tab-smtp">
            <Settings className="h-4 w-4 mr-2" />
            SMTP設定
          </TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">
            <Send className="h-4 w-4 mr-2" />
            送信ログ
          </TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-4 mt-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              {filterOptions.map((opt) => (
                <Badge
                  key={opt.value}
                  variant={filter === opt.value ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => setFilter(opt.value)}
                  data-testid={`filter-${opt.value}`}
                >
                  {opt.label}
                </Badge>
              ))}
            </div>
            <Button onClick={openCreate} data-testid="button-add-template">
              <Plus className="h-4 w-4 mr-2" />
              テンプレート追加
            </Button>
          </div>

          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-5 w-40" />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredTemplates && filteredTemplates.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((template) => (
                <Card key={template.id} data-testid={`card-template-${template.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <CardTitle className="text-base truncate" data-testid={`text-template-name-${template.id}`}>
                        {template.name}
                      </CardTitle>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="secondary" className="text-xs" data-testid={`badge-type-${template.id}`}>
                          {typeLabels[template.templateType] || template.templateType}
                        </Badge>
                        <Badge variant="outline" className="text-xs" data-testid={`badge-lang-${template.id}`}>
                          {languageLabels[template.language] || template.language}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Switch
                        checked={template.isActive}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({ id: template.id, isActive: checked })
                        }
                        data-testid={`switch-active-${template.id}`}
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">件名</p>
                      <p className="text-sm truncate" data-testid={`text-subject-${template.id}`}>
                        {template.subject}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">本文プレビュー</p>
                      <p className="text-sm text-muted-foreground line-clamp-3" data-testid={`text-body-preview-${template.id}`}>
                        {template.bodyHtml.replace(/<[^>]*>/g, "").substring(0, 120)}
                        {template.bodyHtml.length > 120 ? "..." : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 pt-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => openPreview(template)}
                        data-testid={`button-preview-${template.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => openEdit(template)}
                        data-testid={`button-edit-${template.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setDeleteTarget(template)}
                        data-testid={`button-delete-${template.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Mail className="h-12 w-12 mb-4" />
                <p className="text-lg font-medium" data-testid="text-empty-state">テンプレートがありません</p>
                <p className="text-sm mt-1">「テンプレート追加」ボタンから作成できます</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="smtp" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg" data-testid="text-smtp-title">SMTP設定</CardTitle>
            </CardHeader>
            <CardContent>
              {smtpLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-4 max-w-xl">
                  <div className="space-y-2">
                    <Label htmlFor="smtp-host">ホスト</Label>
                    <Input
                      id="smtp-host"
                      value={smtpForm.host}
                      onChange={(e) => setSmtpForm({ ...smtpForm, host: e.target.value })}
                      placeholder="smtp.example.com"
                      data-testid="input-smtp-host"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="smtp-port">ポート</Label>
                      <Input
                        id="smtp-port"
                        type="number"
                        value={smtpForm.port}
                        onChange={(e) => setSmtpForm({ ...smtpForm, port: parseInt(e.target.value) || 587 })}
                        data-testid="input-smtp-port"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>セキュア接続</Label>
                      <div className="flex items-center gap-2 pt-2">
                        <Switch
                          checked={smtpForm.secure}
                          onCheckedChange={(checked) => setSmtpForm({ ...smtpForm, secure: checked })}
                          data-testid="switch-smtp-secure"
                        />
                        <span className="text-sm text-muted-foreground">
                          {smtpForm.secure ? "SSL/TLS有効" : "無効"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="smtp-username">ユーザー名</Label>
                    <Input
                      id="smtp-username"
                      value={smtpForm.username}
                      onChange={(e) => setSmtpForm({ ...smtpForm, username: e.target.value })}
                      placeholder="user@example.com"
                      data-testid="input-smtp-username"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="smtp-password">パスワード</Label>
                    <Input
                      id="smtp-password"
                      type="password"
                      value={smtpForm.password}
                      onChange={(e) => setSmtpForm({ ...smtpForm, password: e.target.value })}
                      placeholder="••••••••"
                      data-testid="input-smtp-password"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="smtp-from-email">送信元アドレス</Label>
                    <Input
                      id="smtp-from-email"
                      value={smtpForm.fromEmail}
                      onChange={(e) => setSmtpForm({ ...smtpForm, fromEmail: e.target.value })}
                      placeholder="noreply@example.com"
                      data-testid="input-smtp-from-email"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="smtp-from-name">送信元名</Label>
                    <Input
                      id="smtp-from-name"
                      value={smtpForm.fromName}
                      onChange={(e) => setSmtpForm({ ...smtpForm, fromName: e.target.value })}
                      placeholder="サンプルストア"
                      data-testid="input-smtp-from-name"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-4 flex-wrap">
                    <Button
                      onClick={handleSmtpSave}
                      disabled={smtpSaveMutation.isPending}
                      data-testid="button-smtp-save"
                    >
                      {smtpSaveMutation.isPending ? "保存中..." : "保存"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => testConnectionMutation.mutate()}
                      disabled={testConnectionMutation.isPending}
                      data-testid="button-smtp-test"
                    >
                      {testConnectionMutation.isPending ? "テスト中..." : "接続テスト"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg" data-testid="text-logs-title">送信ログ</CardTitle>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : emailLogs && emailLogs.length > 0 ? (
                <Table data-testid="table-email-logs">
                  <TableHeader>
                    <TableRow>
                      <TableHead>宛先</TableHead>
                      <TableHead>件名</TableHead>
                      <TableHead>ステータス</TableHead>
                      <TableHead>エラー</TableHead>
                      <TableHead>送信日時</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {emailLogs.map((log) => (
                      <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                        <TableCell className="font-mono text-sm" data-testid={`text-log-to-${log.id}`}>
                          {log.toEmail}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate" data-testid={`text-log-subject-${log.id}`}>
                          {log.subject}
                        </TableCell>
                        <TableCell data-testid={`badge-log-status-${log.id}`}>
                          {log.status === "sent" ? (
                            <Badge variant="default" className="bg-green-600">送信済</Badge>
                          ) : log.status === "failed" ? (
                            <Badge variant="destructive">失敗</Badge>
                          ) : (
                            <Badge variant="secondary">保留</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate" data-testid={`text-log-error-${log.id}`}>
                          {log.errorMessage || "-"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground" data-testid={`text-log-date-${log.id}`}>
                          {formatDate(log.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Send className="h-12 w-12 mb-4" />
                  <p className="text-lg font-medium" data-testid="text-logs-empty">送信ログがありません</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              {editingId ? "テンプレート編集" : "テンプレート追加"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="template-name">テンプレート名</Label>
              <Input
                id="template-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="例: 注文確認メール（日本語）"
                data-testid="input-template-name"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>テンプレートタイプ</Label>
                <Select
                  value={form.templateType}
                  onValueChange={(value) => setForm({ ...form, templateType: value })}
                >
                  <SelectTrigger data-testid="select-template-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="order_confirmation" data-testid="option-order-confirmation">注文確認</SelectItem>
                    <SelectItem value="shipment_notification" data-testid="option-shipment-notification">出荷通知</SelectItem>
                    <SelectItem value="follow_up" data-testid="option-follow-up">フォローアップ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>言語</Label>
                <Select
                  value={form.language}
                  onValueChange={(value) => setForm({ ...form, language: value })}
                >
                  <SelectTrigger data-testid="select-language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ja" data-testid="option-ja">日本語</SelectItem>
                    <SelectItem value="en" data-testid="option-en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="template-subject">件名</Label>
              <Input
                id="template-subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="例: ご注文ありがとうございます - {{orderNumber}}"
                data-testid="input-subject"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="template-body">本文（HTML）</Label>
              <Textarea
                id="template-body"
                value={form.bodyHtml}
                onChange={(e) => setForm({ ...form, bodyHtml: e.target.value })}
                placeholder="HTML形式でメール本文を入力してください"
                className="min-h-[200px] font-mono text-sm"
                data-testid="textarea-body"
              />
            </div>

            <div className="flex items-center gap-3">
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked })}
                data-testid="switch-form-active"
              />
              <Label>{form.isActive ? "有効" : "無効"}</Label>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">利用可能な変数</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-3">
                  クリックでコピーし、件名や本文に貼り付けて使用できます
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableVariables.map((v) => (
                    <Badge
                      key={v}
                      variant="outline"
                      className="cursor-pointer font-mono text-xs"
                      onClick={() => copyVariable(v)}
                      data-testid={`variable-${v}`}
                    >
                      <Copy className="h-3 w-3 mr-1" />
                      {v}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setDialogOpen(false);
                  resetForm();
                }}
                data-testid="button-cancel"
              >
                キャンセル
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
                data-testid="button-save"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "保存中..."
                  : editingId
                  ? "更新"
                  : "作成"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-preview-title">テンプレートプレビュー</DialogTitle>
          </DialogHeader>
          {previewTemplate && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary">
                  {typeLabels[previewTemplate.templateType] || previewTemplate.templateType}
                </Badge>
                <Badge variant="outline">
                  {languageLabels[previewTemplate.language] || previewTemplate.language}
                </Badge>
                <Badge variant={previewTemplate.isActive ? "default" : "outline"}>
                  {previewTemplate.isActive ? "有効" : "無効"}
                </Badge>
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-1">件名（サンプルデータ適用）</p>
                <p className="text-sm font-medium" data-testid="text-preview-subject">
                  {renderPreviewHtml(previewTemplate.subject)}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-2">本文（サンプルデータ適用）</p>
                <Card>
                  <CardContent className="p-4">
                    <div
                      className="prose prose-sm dark:prose-invert max-w-none text-sm"
                      dangerouslySetInnerHTML={{
                        __html: renderPreviewHtml(previewTemplate.bodyHtml),
                      }}
                      data-testid="text-preview-body"
                    />
                  </CardContent>
                </Card>
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-2">サンプルデータ</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(sampleData).map(([key, value]) => (
                    <div key={key} className="flex gap-2">
                      <span className="font-mono text-muted-foreground">{key}</span>
                      <span>{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="テンプレートを削除"
        description={`「${deleteTarget?.name || ""}」を削除しますか？`}
        confirmLabel="削除"
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
