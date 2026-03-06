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
import { FileText, Plus, Edit, Trash2, Eye, X, Copy } from "lucide-react";
import type { ListingTemplate } from "@shared/schema";

const platformLabels: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "Wix",
  rakuten: "楽天",
  yahoo_shopping: "Yahoo!ショッピング",
  au_pay: "au PAY",
  mercari_shops: "メルカリShops",
  base: "BASE",
  stores_jp: "STORES",
  color_me: "カラーミー",
  makeshop: "MakeShop",
  futureshop: "futureshop",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
};

interface TemplateFormData {
  name: string;
  targetPlatform: string;
  htmlTemplate: string;
  variables: string[];
  isActive: boolean;
}

const emptyFormData: TemplateFormData = {
  name: "",
  targetPlatform: "",
  htmlTemplate: "",
  variables: [],
  isActive: true,
};

export default function ListingTemplates() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ListingTemplate | null>(null);
  const [formData, setFormData] = useState<TemplateFormData>(emptyFormData);
  const [variableInput, setVariableInput] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewVariables, setPreviewVariables] = useState<string[]>([]);
  const [previewValues, setPreviewValues] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const { data: templates, isLoading } = useQuery<ListingTemplate[]>({
    queryKey: ["/api/listing-templates"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: TemplateFormData) => {
      await apiRequest("POST", "/api/listing-templates", {
        ...data,
        targetPlatform: data.targetPlatform || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/listing-templates"] });
      toast({ title: "テンプレートを作成しました" });
      setDialogOpen(false);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({ title: "エラー", description: "テンプレートの作成に失敗しました", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: TemplateFormData }) => {
      await apiRequest("PUT", `/api/listing-templates/${id}`, {
        ...data,
        targetPlatform: data.targetPlatform || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/listing-templates"] });
      toast({ title: "テンプレートを更新しました" });
      setDialogOpen(false);
      setEditingTemplate(null);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({ title: "エラー", description: "テンプレートの更新に失敗しました", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/listing-templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/listing-templates"] });
      toast({ title: "テンプレートを削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "テンプレートの削除に失敗しました", variant: "destructive" });
    },
  });

  const previewMutation = useMutation({
    mutationFn: async ({ id, variables }: { id: string; variables: Record<string, string> }) => {
      const res = await apiRequest("POST", `/api/listing-templates/${id}/preview`, { variables });
      return res.json();
    },
    onSuccess: (data: { html: string; variables: string[] }) => {
      setPreviewHtml(data.html);
      setPreviewVariables(data.variables);
      setPreviewDialogOpen(true);
    },
    onError: () => {
      toast({ title: "エラー", description: "プレビューの生成に失敗しました", variant: "destructive" });
    },
  });

  const handleAddClick = () => {
    setEditingTemplate(null);
    setFormData(emptyFormData);
    setVariableInput("");
    setDialogOpen(true);
  };

  const handleEditClick = (template: ListingTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      targetPlatform: template.targetPlatform || "",
      htmlTemplate: template.htmlTemplate,
      variables: (template.variables as string[]) || [],
      isActive: template.isActive,
    });
    setVariableInput("");
    setDialogOpen(true);
  };

  const handlePreviewClick = (template: ListingTemplate) => {
    const vars = (template.variables as string[]) || [];
    const initialValues: Record<string, string> = {};
    vars.forEach((v) => {
      initialValues[v] = "";
    });
    setPreviewValues(initialValues);
    previewMutation.mutate({ id: template.id, variables: initialValues });
  };

  const handleSubmit = () => {
    if (!formData.name.trim() || !formData.htmlTemplate.trim()) return;
    if (editingTemplate) {
      updateMutation.mutate({ id: editingTemplate.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const addVariable = () => {
    const trimmed = variableInput.trim();
    if (!trimmed || formData.variables.includes(trimmed)) return;
    setFormData({
      ...formData,
      variables: [...formData.variables, trimmed],
    });
    setVariableInput("");
  };

  const removeVariable = (index: number) => {
    setFormData({
      ...formData,
      variables: formData.variables.filter((_, i) => i !== index),
    });
  };

  const handleVariableKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addVariable();
    }
  };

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
          <FileText className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            出品テンプレート
          </h1>
        </div>
        <Button onClick={handleAddClick} data-testid="button-add-template">
          <Plus className="mr-2 h-4 w-4" />
          テンプレート追加
        </Button>
      </div>

      {!templates || templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FileText className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium" data-testid="text-empty-state">
              出品テンプレートがありません
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              「テンプレート追加」ボタンからテンプレートを作成してください
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {templates.map((template) => (
            <Card key={template.id} data-testid={`card-template-${template.id}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
                <div className="flex-1 min-w-0 space-y-1">
                  <CardTitle className="text-base" data-testid={`text-template-name-${template.id}`}>
                    {template.name}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handlePreviewClick(template)}
                    disabled={previewMutation.isPending}
                    data-testid={`button-preview-template-${template.id}`}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleEditClick(template)}
                    data-testid={`button-edit-template-${template.id}`}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(template.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-template-${template.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {template.targetPlatform && (
                    <Badge data-testid={`badge-platform-${template.id}`}>
                      {platformLabels[template.targetPlatform] || template.targetPlatform}
                    </Badge>
                  )}
                  {template.isActive ? (
                    <Badge
                      className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                      data-testid={`badge-status-${template.id}`}
                    >
                      有効
                    </Badge>
                  ) : (
                    <Badge variant="secondary" data-testid={`badge-status-${template.id}`}>
                      無効
                    </Badge>
                  )}
                </div>

                {template.variables && (template.variables as string[]).length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">変数</p>
                    <div className="flex flex-wrap gap-1">
                      {(template.variables as string[]).map((v, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="text-xs"
                          data-testid={`badge-variable-${template.id}-${i}`}
                        >
                          {`{{${v}}}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">HTMLテンプレート</p>
                  <pre className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md overflow-x-auto max-h-24 overflow-y-auto" data-testid={`text-template-preview-${template.id}`}>
                    {template.htmlTemplate.length > 200
                      ? template.htmlTemplate.substring(0, 200) + "..."
                      : template.htmlTemplate}
                  </pre>
                </div>

                <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                  <span data-testid={`text-created-${template.id}`}>
                    作成日: {new Date(template.createdAt).toLocaleDateString("ja-JP")}
                  </span>
                  {template.updatedAt && (
                    <span data-testid={`text-updated-${template.id}`}>
                      更新日: {new Date(template.updatedAt).toLocaleDateString("ja-JP")}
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
              {editingTemplate ? "テンプレート編集" : "テンプレート追加"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="template-name">テンプレート名 *</Label>
              <Input
                id="template-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="テンプレート名を入力"
                data-testid="input-template-name"
              />
            </div>

            <div className="space-y-2">
              <Label>対象プラットフォーム</Label>
              <Select
                value={formData.targetPlatform}
                onValueChange={(val) => setFormData({ ...formData, targetPlatform: val })}
              >
                <SelectTrigger data-testid="select-target-platform">
                  <SelectValue placeholder="プラットフォームを選択（任意）" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="amazon_jp">Amazon JP</SelectItem>
                  <SelectItem value="amazon_us">Amazon US</SelectItem>
                  <SelectItem value="shopify">Shopify</SelectItem>
                  <SelectItem value="wix">Wix</SelectItem>
                  <SelectItem value="rakuten">楽天</SelectItem>
                  <SelectItem value="yahoo_shopping">Yahoo!ショッピング</SelectItem>
                  <SelectItem value="au_pay">au PAY</SelectItem>
                  <SelectItem value="mercari_shops">メルカリShops</SelectItem>
                  <SelectItem value="base">BASE</SelectItem>
                  <SelectItem value="stores_jp">STORES</SelectItem>
                  <SelectItem value="color_me">カラーミー</SelectItem>
                  <SelectItem value="makeshop">MakeShop</SelectItem>
                  <SelectItem value="futureshop">futureshop</SelectItem>
                  <SelectItem value="qoo10">Qoo10</SelectItem>
                  <SelectItem value="ebay">eBay</SelectItem>
                  <SelectItem value="etsy">Etsy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  data-testid="switch-template-active"
                />
                <Label>有効</Label>
              </div>
            </div>

            <div className="space-y-3">
              <Label>変数</Label>
              <div className="flex items-center gap-2">
                <Input
                  value={variableInput}
                  onChange={(e) => setVariableInput(e.target.value)}
                  onKeyDown={handleVariableKeyDown}
                  placeholder="変数名を入力（例: product_name）"
                  className="flex-1"
                  data-testid="input-variable-name"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addVariable}
                  data-testid="button-add-variable"
                >
                  <Plus className="mr-1 h-3 w-3" />
                  追加
                </Button>
              </div>
              {formData.variables.length === 0 ? (
                <p className="text-sm text-muted-foreground" data-testid="text-no-variables">
                  変数が設定されていません
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {formData.variables.map((v, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="text-xs gap-1"
                      data-testid={`badge-form-variable-${index}`}
                    >
                      {`{{${v}}}`}
                      <button
                        onClick={() => removeVariable(index)}
                        className="ml-1"
                        data-testid={`button-remove-variable-${index}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                テンプレート内で {"{{変数名}}"} の形式で使用できます
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="template-html">HTMLテンプレート *</Label>
              <Textarea
                id="template-html"
                value={formData.htmlTemplate}
                onChange={(e) => setFormData({ ...formData, htmlTemplate: e.target.value })}
                placeholder={"<div>\n  <h1>{{product_name}}</h1>\n  <p>{{description}}</p>\n</div>"}
                className="min-h-[200px] font-mono text-sm resize-none"
                data-testid="input-template-html"
              />
            </div>

            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending || !formData.name.trim() || !formData.htmlTemplate.trim()}
              className="w-full"
              data-testid="button-submit-template"
            >
              {createMutation.isPending || updateMutation.isPending
                ? "保存中..."
                : editingTemplate
                  ? "更新"
                  : "作成"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-preview-dialog-title">
              テンプレートプレビュー
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {previewVariables.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium">変数の値を入力してプレビュー</p>
                {previewVariables.map((v) => (
                  <div key={v} className="flex items-center gap-2 flex-wrap">
                    <Label className="w-32 shrink-0 text-xs">{`{{${v}}}`}</Label>
                    <Input
                      value={previewValues[v] || ""}
                      onChange={(e) =>
                        setPreviewValues({ ...previewValues, [v]: e.target.value })
                      }
                      placeholder={`${v}の値を入力`}
                      className="flex-1 min-w-[200px]"
                      data-testid={`input-preview-variable-${v}`}
                    />
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (editingTemplate) {
                      previewMutation.mutate({ id: editingTemplate.id, variables: previewValues });
                    }
                  }}
                  disabled={previewMutation.isPending}
                  data-testid="button-refresh-preview"
                >
                  プレビューを更新
                </Button>
              </div>
            )}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">レンダリング結果</p>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    navigator.clipboard.writeText(previewHtml);
                    toast({ title: "HTMLをコピーしました" });
                  }}
                  data-testid="button-copy-html"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <div
                className="border rounded-md p-4 bg-background"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
                data-testid="div-preview-rendered"
              />
              <details>
                <summary className="text-xs text-muted-foreground cursor-pointer">HTMLソースを表示</summary>
                <pre className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md overflow-x-auto mt-2" data-testid="text-preview-source">
                  {previewHtml}
                </pre>
              </details>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
