import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ShoppingBag, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ManualHelpButton } from "@/components/manual-help-button";

interface SupportMenu {
  id: string;
  name: string;
  description: string;
  creditAmount: number;
  price: number;
  currency: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface SupportMenuFormValues {
  name: string;
  description: string;
  creditAmount: number;
  price: number;
  sortOrder: number;
  isActive: boolean;
}

const defaultFormValues: SupportMenuFormValues = {
  name: "",
  description: "",
  creditAmount: 0,
  price: 0,
  sortOrder: 0,
  isActive: true,
};

function formatPrice(price: number): string {
  return `¥${price.toLocaleString()}`;
}

export default function AdminSupportMenus() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<SupportMenu | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<SupportMenuFormValues>({
    defaultValues: defaultFormValues,
  });

  const { data: menus, isLoading } = useQuery<SupportMenu[]>({
    queryKey: ["/api/admin/support-menus"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: SupportMenuFormValues) => {
      await apiRequest("POST", "/api/admin/support-menus", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/support-menus"] });
      toast({ title: "サポートメニューを作成しました" });
      closeDialog();
    },
    onError: () => {
      toast({ title: "エラー", description: "サポートメニューの作成に失敗しました", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<SupportMenuFormValues> }) => {
      await apiRequest("PUT", `/api/admin/support-menus/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/support-menus"] });
      toast({ title: "サポートメニューを更新しました" });
      closeDialog();
    },
    onError: () => {
      toast({ title: "エラー", description: "サポートメニューの更新に失敗しました", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/support-menus/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/support-menus"] });
      toast({ title: "サポートメニューを削除しました" });
      setDeleteConfirmId(null);
    },
    onError: () => {
      toast({ title: "エラー", description: "サポートメニューの削除に失敗しました", variant: "destructive" });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await apiRequest("PUT", `/api/admin/support-menus/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/support-menus"] });
      toast({ title: "ステータスを更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "ステータスの更新に失敗しました", variant: "destructive" });
    },
  });

  function openCreateDialog() {
    setEditingMenu(null);
    form.reset(defaultFormValues);
    setDialogOpen(true);
  }

  function openEditDialog(menu: SupportMenu) {
    setEditingMenu(menu);
    form.reset({
      name: menu.name,
      description: menu.description,
      creditAmount: menu.creditAmount,
      price: menu.price,
      sortOrder: menu.sortOrder,
      isActive: menu.isActive,
    });
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingMenu(null);
    form.reset(defaultFormValues);
  }

  function onSubmit(values: SupportMenuFormValues) {
    const data = {
      ...values,
      creditAmount: Number(values.creditAmount),
      price: Number(values.price),
      sortOrder: Number(values.sortOrder),
    };
    if (editingMenu) {
      updateMutation.mutate({ id: editingMenu.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  const activeCount = menus?.filter((m) => m.isActive).length ?? 0;
  const totalCount = menus?.length ?? 0;
  const isMutating = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-support-menus-title">
            <ShoppingBag className="h-6 w-6" />
            サポートメニュー管理
          </h1>
          <p className="text-muted-foreground" data-testid="text-support-menus-description">
            全{totalCount}件のサポートメニュー（有効: {activeCount}件）
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <ManualHelpButton sectionId="support" />
          <Button onClick={openCreateDialog} data-testid="button-create-menu">
            <Plus className="h-4 w-4 mr-1" />
            新規作成
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base font-medium">メニュー一覧</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : menus && menus.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>メニュー名</TableHead>
                    <TableHead>説明</TableHead>
                    <TableHead>クレジット数</TableHead>
                    <TableHead>価格</TableHead>
                    <TableHead>表示順</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {menus.map((menu) => (
                    <TableRow key={menu.id} data-testid={`row-menu-${menu.id}`}>
                      <TableCell>
                        <span className="font-medium" data-testid={`text-name-${menu.id}`}>
                          {menu.name}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground" data-testid={`text-description-${menu.id}`}>
                          {menu.description}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span data-testid={`text-credit-${menu.id}`}>{menu.creditAmount}</span>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium" data-testid={`text-price-${menu.id}`}>
                          {formatPrice(menu.price)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span data-testid={`text-sort-${menu.id}`}>{menu.sortOrder}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={menu.isActive}
                            disabled={toggleActiveMutation.isPending}
                            onCheckedChange={(checked) =>
                              toggleActiveMutation.mutate({ id: menu.id, isActive: checked })
                            }
                            data-testid={`switch-active-${menu.id}`}
                          />
                          <Badge
                            variant={menu.isActive ? "default" : "secondary"}
                            data-testid={`badge-status-${menu.id}`}
                          >
                            {menu.isActive ? "有効" : "無効"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 flex-wrap">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(menu)}
                            data-testid={`button-edit-${menu.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteConfirmId(menu.id)}
                            data-testid={`button-delete-${menu.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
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
              <ShoppingBag className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground" data-testid="text-empty-message">
                サポートメニューはありません
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setDialogOpen(true); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              {editingMenu ? "サポートメニュー編集" : "サポートメニュー作成"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                rules={{ required: "メニュー名は必須です" }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>メニュー名</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="メニュー名を入力" data-testid="input-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>説明</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="メニューの説明を入力" data-testid="input-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="creditAmount"
                rules={{ required: "クレジット数は必須です", min: { value: 0, message: "0以上の値を入力してください" } }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>クレジット数</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        placeholder="0"
                        data-testid="input-credit-amount"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="price"
                rules={{ required: "価格は必須です", min: { value: 0, message: "0以上の値を入力してください" } }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>価格（円）</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        placeholder="0"
                        data-testid="input-price"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sortOrder"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>表示順</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        placeholder="0"
                        data-testid="input-sort-order"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between">
                    <FormLabel>有効</FormLabel>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-is-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeDialog} data-testid="button-cancel">
                  キャンセル
                </Button>
                <Button type="submit" disabled={isMutating} data-testid="button-submit">
                  {isMutating && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  {editingMenu ? "更新" : "作成"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirmId} onOpenChange={(open) => { if (!open) setDeleteConfirmId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-delete-confirm-title">削除確認</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground" data-testid="text-delete-confirm-message">
            このサポートメニューを削除してもよろしいですか？この操作は取り消せません。
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)} data-testid="button-delete-cancel">
              キャンセル
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteConfirmId && deleteMutation.mutate(deleteConfirmId)}
              data-testid="button-delete-confirm"
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              削除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}