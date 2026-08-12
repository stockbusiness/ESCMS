import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Zap, Plus, Edit, Trash2, Play, X, FlaskConical, CheckCircle2, AlertCircle } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { usePlan } from "@/hooks/use-plan";

interface AutomationRule {
  id: string;
  name: string;
  description: string | null;
  organizationId: string | null;
  isActive: boolean;
  triggerType: string;
  conditions: { field: string; operator: string; value: string }[];
  actions: { type: string; value: string }[];
  executionCount: number;
  lastExecutedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const triggerLabels: Record<string, string> = {
  order_created: "注文作成時",
  order_status_changed: "ステータス変更時",
  order_amount: "金額条件",
  shipment_completed: "倉庫出荷完了時",
};

const conditionFieldLabels: Record<string, string> = {
  platform: "プラットフォーム",
  amount: "金額",
  status: "ステータス",
  country: "配送先国",
};

const operatorLabels: Record<string, string> = {
  equals: "等しい",
  gte: "以上",
  lte: "以下",
  contains: "含む",
};

const actionTypeLabels: Record<string, string> = {
  change_status: "ステータス変更",
  add_note: "メモ追加",
  send_email: "メール送信",
  add_tag: "タグ追加",
  notify_webhook: "Webhook通知",
  warehouse_ship: "倉庫出荷指示",
};

interface RuleFormData {
  name: string;
  description: string;
  triggerType: string;
  conditions: { field: string; operator: string; value: string }[];
  actions: { type: string; value: string }[];
}

const emptyFormData: RuleFormData = {
  name: "",
  description: "",
  triggerType: "order_created",
  conditions: [],
  actions: [],
};

interface DryRunResult {
  matched: number;
  total: number;
  matchedOrders: { id: string; externalOrderId: string; platform: string; totalAmount: string; status: string }[];
  plannedActions: string[];
  ruleName: string;
}

export default function AutomationRules() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);
  const [formData, setFormData] = useState<RuleFormData>(emptyFormData);
  const [dryRunOpen, setDryRunOpen] = useState(false);
  const [dryRunResult, setDryRunResult] = useState<DryRunResult | null>(null);
  const [dryRunRuleId, setDryRunRuleId] = useState<string | null>(null);
  const { toast } = useToast();
  const { isPaid, isLoading: planLoading } = usePlan();

  const { data: rules, isLoading } = useQuery<AutomationRule[]>({
    queryKey: ["/api/automation-rules"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: RuleFormData) => {
      await apiRequest("POST", "/api/automation-rules", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automation-rules"] });
      toast({ title: "ルールを作成しました" });
      setDialogOpen(false);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({ title: "エラー", description: "ルールの作成に失敗しました", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: RuleFormData }) => {
      await apiRequest("PATCH", `/api/automation-rules/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automation-rules"] });
      toast({ title: "ルールを更新しました" });
      setDialogOpen(false);
      setEditingRule(null);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({ title: "エラー", description: "ルールの更新に失敗しました", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/automation-rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automation-rules"] });
      toast({ title: "ルールを削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "ルールの削除に失敗しました", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await apiRequest("POST", `/api/automation-rules/${id}/toggle`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automation-rules"] });
    },
    onError: () => {
      toast({ title: "エラー", description: "ルールの切替に失敗しました", variant: "destructive" });
    },
  });

  const dryRunMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/automation-rules/${id}/dry-run`, {});
      return await res.json() as DryRunResult;
    },
    onSuccess: (data) => {
      setDryRunResult(data);
    },
    onError: () => {
      toast({ title: "エラー", description: "ドライランの実行に失敗しました", variant: "destructive" });
    },
  });

  const handleAddClick = () => {
    setEditingRule(null);
    setFormData(emptyFormData);
    setDialogOpen(true);
  };

  const handleEditClick = (rule: AutomationRule) => {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      description: rule.description || "",
      triggerType: rule.triggerType,
      conditions: rule.conditions || [],
      actions: rule.actions || [],
    });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) return;
    if (editingRule) {
      updateMutation.mutate({ id: editingRule.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const addCondition = () => {
    setFormData({
      ...formData,
      conditions: [...formData.conditions, { field: "platform", operator: "equals", value: "" }],
    });
  };

  const removeCondition = (index: number) => {
    setFormData({
      ...formData,
      conditions: formData.conditions.filter((_, i) => i !== index),
    });
  };

  const updateCondition = (index: number, key: string, value: string) => {
    const updated = [...formData.conditions];
    updated[index] = { ...updated[index], [key]: value };
    setFormData({ ...formData, conditions: updated });
  };

  const addAction = () => {
    setFormData({
      ...formData,
      actions: [...formData.actions, { type: "change_status", value: "" }],
    });
  };

  const removeAction = (index: number) => {
    setFormData({
      ...formData,
      actions: formData.actions.filter((_, i) => i !== index),
    });
  };

  const updateAction = (index: number, key: string, value: string) => {
    const updated = [...formData.actions];
    updated[index] = { ...updated[index], [key]: value };
    setFormData({ ...formData, actions: updated });
  };

  const formatCondition = (c: { field: string; operator: string; value: string }) => {
    const fieldLabel = conditionFieldLabels[c.field] || c.field;
    const opLabel = operatorLabels[c.operator] || c.operator;
    return `${fieldLabel} ${opLabel} ${c.value}`;
  };

  const formatAction = (a: { type: string; value: string }) => {
    const typeLabel = actionTypeLabels[a.type] || a.type;
    return `${typeLabel} → ${a.value}`;
  };

  if (!planLoading && !isPaid) {
    return (
      <div className="p-6 space-y-6" data-testid="automation-rules-upsell">
        <h1 className="text-2xl font-semibold flex items-center gap-2"><Zap className="h-6 w-6" />自動処理ルール</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <Zap className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">この機能はStandardプラン以上でご利用いただけます</p>
            <p className="text-sm text-muted-foreground text-center">受注処理の自動化・ルール設定はStandard / Proプランの機能です。</p>
            <p className="text-sm text-muted-foreground">プランのアップグレードについては担当者にお問い合わせください。</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-6 w-6" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Zap className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            自動処理ルール
          </h1>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleAddClick} data-testid="button-add-rule">
            <Plus className="mr-2 h-4 w-4" />
            ルール追加
          </Button>
          <ManualHelpButton sectionId="automation" />
        </div>
      </div>

      {!rules || rules.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Zap className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium" data-testid="text-empty-state">
              自動処理ルールがありません
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              「ルール追加」ボタンからルールを作成してください
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {rules.map((rule) => (
            <Card key={rule.id} data-testid={`card-rule-${rule.id}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
                <div className="flex-1 min-w-0 space-y-1">
                  <CardTitle className="text-base" data-testid={`text-rule-name-${rule.id}`}>
                    {rule.name}
                  </CardTitle>
                  {rule.description && (
                    <p className="text-sm text-muted-foreground" data-testid={`text-rule-description-${rule.id}`}>
                      {rule.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    checked={rule.isActive}
                    onCheckedChange={(checked) =>
                      toggleMutation.mutate({ id: rule.id, isActive: checked })
                    }
                    data-testid={`switch-rule-active-${rule.id}`}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDryRunRuleId(rule.id);
                      setDryRunResult(null);
                      setDryRunOpen(true);
                      dryRunMutation.mutate(rule.id);
                    }}
                    data-testid={`button-dry-run-${rule.id}`}
                  >
                    <FlaskConical className="h-3 w-3 mr-1" />
                    テスト
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleEditClick(rule)}
                    data-testid={`button-edit-rule-${rule.id}`}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(rule.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-rule-${rule.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge data-testid={`badge-trigger-${rule.id}`}>
                    {triggerLabels[rule.triggerType] || rule.triggerType}
                  </Badge>
                  {rule.isActive ? (
                    <Badge
                      className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                      data-testid={`badge-status-${rule.id}`}
                    >
                      有効
                    </Badge>
                  ) : (
                    <Badge variant="secondary" data-testid={`badge-status-${rule.id}`}>
                      無効
                    </Badge>
                  )}
                </div>

                {rule.conditions && rule.conditions.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">条件</p>
                    <div className="flex flex-wrap gap-1">
                      {rule.conditions.map((c, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="text-xs"
                          data-testid={`badge-condition-${rule.id}-${i}`}
                        >
                          {formatCondition(c)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {rule.actions && rule.actions.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">アクション</p>
                    <div className="flex flex-wrap gap-1">
                      {rule.actions.map((a, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="text-xs"
                          data-testid={`badge-action-${rule.id}-${i}`}
                        >
                          {formatAction(a)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                  <span className="flex items-center gap-1" data-testid={`text-execution-count-${rule.id}`}>
                    <Play className="h-3 w-3" />
                    実行回数: {rule.executionCount}
                  </span>
                  {rule.lastExecutedAt && (
                    <span data-testid={`text-last-executed-${rule.id}`}>
                      最終実行: {new Date(rule.lastExecutedAt).toLocaleString("ja-JP")}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              {editingRule ? "ルール編集" : "ルール追加"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="rule-name">ルール名 *</Label>
              <Input
                id="rule-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="ルール名を入力"
                data-testid="input-rule-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rule-description">説明</Label>
              <Textarea
                id="rule-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="ルールの説明を入力"
                className="resize-none"
                data-testid="input-rule-description"
              />
            </div>

            <div className="space-y-2">
              <Label>トリガー</Label>
              <Select
                value={formData.triggerType}
                onValueChange={(val) => setFormData({ ...formData, triggerType: val })}
              >
                <SelectTrigger data-testid="select-trigger-type">
                  <SelectValue placeholder="トリガーを選択" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="order_created">注文作成時</SelectItem>
                  <SelectItem value="order_status_changed">ステータス変更時</SelectItem>
                  <SelectItem value="order_amount">金額条件</SelectItem>
                  <SelectItem value="shipment_completed">倉庫出荷完了時</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label>条件</Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addCondition}
                  data-testid="button-add-condition"
                >
                  <Plus className="mr-1 h-3 w-3" />
                  条件を追加
                </Button>
              </div>
              {formData.conditions.length === 0 && (
                <p className="text-sm text-muted-foreground" data-testid="text-no-conditions">
                  条件が設定されていません
                </p>
              )}
              {formData.conditions.map((condition, index) => (
                <div key={index} className="flex items-center gap-2 flex-wrap">
                  <Select
                    value={condition.field}
                    onValueChange={(val) => updateCondition(index, "field", val)}
                  >
                    <SelectTrigger className="w-[140px]" data-testid={`select-condition-field-${index}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="platform">プラットフォーム</SelectItem>
                      <SelectItem value="amount">金額</SelectItem>
                      <SelectItem value="status">ステータス</SelectItem>
                      <SelectItem value="country">配送先国</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={condition.operator}
                    onValueChange={(val) => updateCondition(index, "operator", val)}
                  >
                    <SelectTrigger className="w-[100px]" data-testid={`select-condition-operator-${index}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="equals">等しい</SelectItem>
                      <SelectItem value="gte">以上</SelectItem>
                      <SelectItem value="lte">以下</SelectItem>
                      <SelectItem value="contains">含む</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    value={condition.value}
                    onChange={(e) => updateCondition(index, "value", e.target.value)}
                    placeholder="値を入力"
                    className="flex-1 min-w-[120px]"
                    data-testid={`input-condition-value-${index}`}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeCondition(index)}
                    data-testid={`button-remove-condition-${index}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label>アクション</Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addAction}
                  data-testid="button-add-action"
                >
                  <Plus className="mr-1 h-3 w-3" />
                  アクションを追加
                </Button>
              </div>
              {formData.actions.length === 0 && (
                <p className="text-sm text-muted-foreground" data-testid="text-no-actions">
                  アクションが設定されていません
                </p>
              )}
              {formData.actions.map((action, index) => (
                <div key={index} className="flex items-center gap-2 flex-wrap">
                  <Select
                    value={action.type}
                    onValueChange={(val) => updateAction(index, "type", val)}
                  >
                    <SelectTrigger className="w-[160px]" data-testid={`select-action-type-${index}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="change_status">ステータス変更</SelectItem>
                      <SelectItem value="add_note">メモ追加</SelectItem>
                      <SelectItem value="send_email">メール送信</SelectItem>
                      <SelectItem value="add_tag">タグ追加</SelectItem>
                      <SelectItem value="notify_webhook">Webhook通知</SelectItem>
                      <SelectItem value="warehouse_ship">倉庫出荷指示</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    value={action.value}
                    onChange={(e) => updateAction(index, "value", e.target.value)}
                    placeholder={
                      action.type === "change_status" ? "例: processing" :
                      action.type === "add_note" ? "メモ内容を入力" :
                      action.type === "send_email" ? "メール件名/本文を入力" :
                      action.type === "add_tag" ? "タグ名を入力" :
                      action.type === "notify_webhook" ? "Webhook URLを入力" :
                      action.type === "warehouse_ship" ? "倉庫IDを入力" :
                      "値を入力"
                    }
                    className="flex-1 min-w-[160px]"
                    data-testid={`input-action-value-${index}`}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeAction(index)}
                    data-testid={`button-remove-action-${index}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending || !formData.name.trim()}
              className="w-full"
              data-testid="button-submit-rule"
            >
              {createMutation.isPending || updateMutation.isPending
                ? "保存中..."
                : editingRule
                  ? "更新"
                  : "作成"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={dryRunOpen} onOpenChange={setDryRunOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-dry-run">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5" />
              ドライラン結果
            </DialogTitle>
          </DialogHeader>
          {dryRunMutation.isPending ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              <span className="ml-3 text-sm text-muted-foreground">シミュレーション中...</span>
            </div>
          ) : dryRunResult ? (
            <div className="space-y-4" data-testid="dry-run-result">
              <div className="rounded-lg border p-3 bg-muted/30">
                <p className="text-sm font-medium">{dryRunResult.ruleName}</p>
                <p className="text-2xl font-bold mt-1">
                  {dryRunResult.matched}
                  <span className="text-sm font-normal text-muted-foreground ml-1">
                    / {dryRunResult.total} 件にマッチ
                  </span>
                </p>
              </div>

              {dryRunResult.plannedActions.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">実行予定のアクション</p>
                  <ul className="space-y-1">
                    {dryRunResult.plannedActions.map((action, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {dryRunResult.matchedOrders.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">マッチした受注（最大10件）</p>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {dryRunResult.matchedOrders.map((order) => (
                      <div key={order.id} className="flex items-center justify-between text-xs bg-muted/30 rounded px-2 py-1">
                        <span className="font-medium">{order.externalOrderId}</span>
                        <span className="text-muted-foreground">{order.platform}</span>
                        <span>¥{Number(order.totalAmount).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dryRunResult.matched === 0 && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <AlertCircle className="h-4 w-4" />
                  このルールにマッチする受注はありません
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
