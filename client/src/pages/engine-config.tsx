import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Settings2, Save, RotateCcw, Lock } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ParamMeta {
  key: string;
  description: string;
  configurable: boolean;
  defaultValue: number;
  min?: number;
  max?: number;
}

interface EngineConfigData {
  params: Record<string, number>;
  meta: ParamMeta[];
  configs: Array<{ id: string; paramKey: string; paramValue: string }>;
}

export default function EngineConfig() {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const { toast } = useToast();

  const { data, isLoading } = useQuery<EngineConfigData>({
    queryKey: ["/api/os/v1/engine-config"],
  });

  const updateParam = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      await apiRequest("PUT", `/api/os/v1/engine-config/${key}`, { value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/engine-config"] });
      setEditingKey(null);
      setEditValue("");
      toast({ title: "保存完了", description: "パラメータを更新しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message || "パラメータの更新に失敗しました", variant: "destructive" });
    },
  });

  const resetParam = useMutation({
    mutationFn: async ({ key, defaultValue }: { key: string; defaultValue: number }) => {
      await apiRequest("PUT", `/api/os/v1/engine-config/${key}`, { value: String(defaultValue) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/engine-config"] });
      toast({ title: "リセット完了", description: "デフォルト値に戻しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message || "リセットに失敗しました", variant: "destructive" });
    },
  });

  function startEditing(meta: ParamMeta) {
    const currentValue = data?.params[meta.key] ?? meta.defaultValue;
    setEditingKey(meta.key);
    setEditValue(String(currentValue));
  }

  function cancelEditing() {
    setEditingKey(null);
    setEditValue("");
  }

  function handleSave(key: string) {
    updateParam.mutate({ key, value: editValue });
  }

  function isCustomized(meta: ParamMeta): boolean {
    if (!data) return false;
    return data.params[meta.key] !== meta.defaultValue;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-engine-config-title">
            <Settings2 className="h-6 w-6" />
            判断エンジン設定
          </h1>
          <p className="text-muted-foreground" data-testid="text-engine-config-description">
            ESCMS v2.2 判断エンジンのパラメータを表示・設定します
          </p>
        </div>
        <ManualHelpButton sectionId="engine-config" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">パラメータ一覧</CardTitle>
          <CardDescription>各パラメータの現在値とデフォルト値を確認し、設定可能なパラメータを編集できます</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[400px] w-full" />
          ) : data && data.meta.length > 0 ? (
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>パラメータ名</TableHead>
                  <TableHead>現在値</TableHead>
                  <TableHead>デフォルト値</TableHead>
                  <TableHead>設定可否</TableHead>
                  <TableHead>値範囲</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.meta.map((meta) => {
                  const currentValue = data.params[meta.key] ?? meta.defaultValue;
                  const customized = isCustomized(meta);
                  const isEditing = editingKey === meta.key;

                  return (
                    <TableRow key={meta.key} data-testid={`row-param-${meta.key}`}>
                      <TableCell>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{meta.description}</span>
                          {customized && (
                            <Badge variant="secondary" data-testid={`badge-customized-${meta.key}`}>
                              カスタム
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">{meta.key}</span>
                      </TableCell>
                      <TableCell>
                        {isEditing ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            <Input
                              type="number"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="w-28"
                              step="any"
                              min={meta.min}
                              max={meta.max}
                              data-testid={`input-param-${meta.key}`}
                            />
                            {(meta.min !== undefined || meta.max !== undefined) && (
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {meta.min !== undefined ? meta.min : "---"} ~ {meta.max !== undefined ? meta.max : "---"}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span data-testid={`text-value-${meta.key}`}>{currentValue}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="text-muted-foreground" data-testid={`text-default-${meta.key}`}>
                          {meta.defaultValue}
                        </span>
                      </TableCell>
                      <TableCell>
                        {meta.configurable ? (
                          <Badge variant="outline" data-testid={`badge-configurable-${meta.key}`}>設定可</Badge>
                        ) : (
                          <Badge variant="secondary" data-testid={`badge-locked-${meta.key}`}>
                            <Lock className="h-3 w-3 mr-1" />
                            固定
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {meta.min !== undefined || meta.max !== undefined ? (
                          <span className="text-muted-foreground" data-testid={`text-range-${meta.key}`}>
                            {meta.min !== undefined ? meta.min : "---"} ~ {meta.max !== undefined ? meta.max : "---"}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">---</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {meta.configurable ? (
                          isEditing ? (
                            <div className="flex items-center gap-1 flex-wrap">
                              <Button
                                size="sm"
                                onClick={() => handleSave(meta.key)}
                                disabled={updateParam.isPending}
                                data-testid={`button-save-${meta.key}`}
                              >
                                <Save className="h-3 w-3 mr-1" />
                                保存
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={cancelEditing}
                                disabled={updateParam.isPending}
                                data-testid={`button-cancel-${meta.key}`}
                              >
                                キャンセル
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 flex-wrap">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => startEditing(meta)}
                                data-testid={`button-edit-${meta.key}`}
                              >
                                編集
                              </Button>
                              {customized && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => resetParam.mutate({ key: meta.key, defaultValue: meta.defaultValue })}
                                  disabled={resetParam.isPending}
                                  data-testid={`button-reset-${meta.key}`}
                                >
                                  <RotateCcw className="h-3 w-3 mr-1" />
                                  デフォルトに戻す
                                </Button>
                              )}
                            </div>
                          )
                        ) : (
                          <Lock className="h-4 w-4 text-muted-foreground" />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Settings2 className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">パラメータが見つかりません</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
