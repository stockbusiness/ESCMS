import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Save,
  Users,
  ShoppingCart,
  Mail,
  Phone,
  MapPin,
  Merge,
  TrendingUp,
} from "lucide-react";
import { PlatformBadge, StatusBadge } from "@/components/status-badge";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CustomerWithOrders, Customer, OrderStatus, PlatformType } from "@shared/schema";

interface DuplicateGroup {
  canonicalName: string;
  customers: Customer[];
}

export default function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();

  const [editForm, setEditForm] = useState<{
    canonicalName: string;
    email: string;
    phone: string;
    address: string;
    note: string;
  } | null>(null);

  const { data: customer, isLoading } = useQuery<CustomerWithOrders>({
    queryKey: ["/api/customers", id],
    queryFn: async () => {
      const res = await fetch(`/api/customers/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch customer");
      const data = await res.json();
      if (!editForm) {
        setEditForm({
          canonicalName: data.canonicalName || "",
          email: data.email || "",
          phone: data.phone || "",
          address: data.address || "",
          note: data.note || "",
        });
      }
      return data;
    },
  });

  const { data: duplicates } = useQuery<DuplicateGroup[]>({
    queryKey: ["/api/customers/duplicates/candidates"],
    enabled: !!customer,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<Customer>) => {
      await apiRequest("PATCH", `/api/customers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      toast({
        title: "保存完了",
        description: "顧客情報を更新しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "顧客情報の更新に失敗しました",
        variant: "destructive",
      });
    },
  });

  const recalculateLtvMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/analytics/recalculate-ltv/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      toast({
        title: "再計算完了",
        description: "LTVを再計算しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "LTV再計算に失敗しました",
        variant: "destructive",
      });
    },
  });

  const mergeMutation = useMutation({
    mutationFn: async (data: { targetId: string; sourceId: string }) => {
      await apiRequest("POST", "/api/customers/merge", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers/duplicates/candidates"] });
      toast({
        title: "統合完了",
        description: "顧客情報を統合しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "顧客統合に失敗しました",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!editForm) return;
    updateMutation.mutate(editForm);
  };

  if (isLoading) {
    return <CustomerDetailSkeleton />;
  }

  if (!customer) {
    return (
      <div className="p-6">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Users className="h-16 w-16 text-muted-foreground/30 mb-4" />
          <h3 className="text-lg font-medium">顧客が見つかりません</h3>
          <Link href="/customers">
            <Button variant="outline" className="mt-4" data-testid="button-back-to-customers">
              <ArrowLeft className="mr-2 h-4 w-4" />
              顧客一覧に戻る
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const candidateDuplicates = duplicates
    ?.flatMap((g) => g.customers)
    .filter((c) => c.id !== id) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/customers">
            <Button variant="ghost" size="icon" data-testid="button-back-to-customers">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold" data-testid="text-customer-name">
              {customer.canonicalName}
            </h1>
            <p className="text-muted-foreground mt-1">顧客詳細</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <ShoppingCart className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">注文数</p>
                <p className="text-xl font-semibold" data-testid="text-stat-total-orders">
                  {customer.totalOrders}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <span className="text-lg text-muted-foreground">¥</span>
              <div>
                <p className="text-xs text-muted-foreground">累計購入金額</p>
                <p className="text-xl font-semibold font-mono" data-testid="text-stat-total-spent">
                  {formatCurrency(customer.totalSpent)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <ShoppingCart className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">最終注文日</p>
                <p className="text-xl font-semibold" data-testid="text-stat-last-order">
                  {customer.lastOrderDate
                    ? formatShortDate(customer.lastOrderDate)
                    : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            顧客情報
          </CardTitle>
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            data-testid="button-save-customer"
          >
            <Save className="mr-2 h-4 w-4" />
            保存
          </Button>
        </CardHeader>
        <CardContent>
          {editForm && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="canonicalName">顧客名</Label>
                <Input
                  id="canonicalName"
                  value={editForm.canonicalName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, canonicalName: e.target.value })
                  }
                  data-testid="input-customer-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    メール
                  </span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                  data-testid="input-customer-email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    電話番号
                  </span>
                </Label>
                <Input
                  id="phone"
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, phone: e.target.value })
                  }
                  data-testid="input-customer-phone"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    住所
                  </span>
                </Label>
                <Input
                  id="address"
                  value={editForm.address}
                  onChange={(e) =>
                    setEditForm({ ...editForm, address: e.target.value })
                  }
                  data-testid="input-customer-address"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="note">メモ</Label>
                <Textarea
                  id="note"
                  value={editForm.note}
                  onChange={(e) =>
                    setEditForm({ ...editForm, note: e.target.value })
                  }
                  rows={3}
                  data-testid="input-customer-note"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            顧客LTV分析
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => recalculateLtvMutation.mutate()}
            disabled={recalculateLtvMutation.isPending}
            data-testid="button-recalculate-ltv"
          >
            <TrendingUp className="mr-2 h-4 w-4" />
            LTV再計算
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">LTV</p>
              <p className="text-xl font-semibold font-mono" data-testid="text-customer-ltv">
                {customer.ltv ? formatCurrency(customer.ltv) : "0"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">累計購入額</p>
              <p className="text-xl font-semibold font-mono">
                {formatCurrency(customer.totalSpent)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">累計利益</p>
              <p className="text-xl font-semibold font-mono" data-testid="text-customer-total-profit">
                {customer.totalProfit ? formatCurrency(customer.totalProfit) : "0"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">平均注文額</p>
              <p className="text-xl font-semibold font-mono" data-testid="text-customer-avg-order">
                {customer.avgOrderValue ? formatCurrency(customer.avgOrderValue) : "0"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">注文回数</p>
              <p className="text-xl font-semibold">
                {customer.totalOrders ?? 0}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">顧客期間</p>
              <p className="text-xl font-semibold">
                {customer.lifetimeDays != null ? `${customer.lifetimeDays}日` : "-"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">初回注文日</p>
              <p className="text-xl font-semibold">
                {customer.firstOrderDate ? formatShortDate(customer.firstOrderDate) : "-"}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">最終注文日</p>
              <p className="text-xl font-semibold">
                {customer.lastOrderDate ? formatShortDate(customer.lastOrderDate) : "-"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            注文履歴
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!customer.orders || customer.orders.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              注文履歴がありません
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>注文番号</TableHead>
                    <TableHead>プラットフォーム</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead className="text-right">金額</TableHead>
                    <TableHead>注文日</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customer.orders.map((order) => (
                    <TableRow
                      key={order.id}
                      className="cursor-pointer"
                      data-testid={`row-order-${order.id}`}
                    >
                      <TableCell>
                        <Link href={`/orders/${order.id}`}>
                          <span className="font-mono font-medium hover:underline" data-testid={`text-order-id-${order.id}`}>
                            {order.externalOrderId}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <PlatformBadge platform={order.platform as PlatformType} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.status as OrderStatus} />
                      </TableCell>
                      <TableCell className="text-right font-mono" data-testid={`text-order-amount-${order.id}`}>
                        {formatCurrency(order.totalAmount)}
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-order-date-${order.id}`}>
                        {formatShortDate(order.orderDate)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {candidateDuplicates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Merge className="h-4 w-4" />
              名寄せ候補
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {candidateDuplicates.map((dup) => (
                <div
                  key={dup.id}
                  className="flex items-center justify-between gap-4 flex-wrap border rounded-md p-3"
                  data-testid={`row-duplicate-${dup.id}`}
                >
                  <div className="space-y-1">
                    <p className="font-medium" data-testid={`text-duplicate-name-${dup.id}`}>
                      {dup.canonicalName}
                    </p>
                    <div className="flex items-center gap-4 flex-wrap text-sm text-muted-foreground">
                      {dup.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {dup.email}
                        </span>
                      )}
                      {dup.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {dup.phone}
                        </span>
                      )}
                      <span>注文数: {dup.totalOrders}</span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      mergeMutation.mutate({
                        targetId: id!,
                        sourceId: dup.id,
                      })
                    }
                    disabled={mergeMutation.isPending}
                    data-testid={`button-merge-${dup.id}`}
                  >
                    <Merge className="mr-2 h-4 w-4" />
                    統合
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function CustomerDetailSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-9" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-12 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
