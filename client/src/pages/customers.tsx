import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Users, Search, RefreshCw, Copy } from "lucide-react";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Customer } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DuplicateGroup {
  customer: Customer;
  duplicates: Customer[];
}

export default function Customers() {
  const [search, setSearch] = useState("");
  const [duplicatesDialogOpen, setDuplicatesDialogOpen] = useState(false);
  const { toast } = useToast();

  const buildUrl = () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    const qs = params.toString();
    return qs ? `/api/customers?${qs}` : "/api/customers";
  };

  const { data: customers, isLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers", search],
    queryFn: async () => {
      const res = await fetch(buildUrl(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch customers");
      return res.json();
    },
  });

  const { data: duplicates, isLoading: duplicatesLoading } = useQuery<DuplicateGroup[]>({
    queryKey: ["/api/customers/duplicates/candidates"],
    enabled: duplicatesDialogOpen,
  });

  const backfillMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/customers/backfill");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      toast({
        title: "紐付け完了",
        description: "既存注文の顧客紐付けが完了しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "顧客紐付けに失敗しました",
        variant: "destructive",
      });
    },
  });

  const mergeMutation = useMutation({
    mutationFn: async (data: { targetId: string; sourceId: string }) => {
      await apiRequest("POST", "/api/customers/merge", data);
    },
    onSuccess: () => {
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

  if (isLoading) {
    return <CustomersListSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            顧客一覧
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => backfillMutation.mutate()}
            disabled={backfillMutation.isPending}
            data-testid="button-backfill"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${backfillMutation.isPending ? "animate-spin" : ""}`} />
            一括紐付け
          </Button>
          <Button
            variant="outline"
            onClick={() => setDuplicatesDialogOpen(true)}
            data-testid="button-check-duplicates"
          >
            <Copy className="mr-2 h-4 w-4" />
            重複確認
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <CardTitle className="text-base">顧客リスト</CardTitle>
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="名前・メール・電話で検索..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-customers"
            />
          </div>
        </CardHeader>
        <CardContent>
          {!customers || customers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Users className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium" data-testid="text-empty-state">
                顧客データがありません
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                注文を同期すると顧客データが自動作成されます
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>顧客名</TableHead>
                    <TableHead>メール</TableHead>
                    <TableHead>電話番号</TableHead>
                    <TableHead className="text-right">注文数</TableHead>
                    <TableHead className="text-right">累計購入金額</TableHead>
                    <TableHead>最終注文日</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((customer) => (
                    <TableRow
                      key={customer.id}
                      className="cursor-pointer"
                      data-testid={`row-customer-${customer.id}`}
                    >
                      <TableCell>
                        <Link href={`/customers/${customer.id}`}>
                          <span className="font-medium hover:underline" data-testid={`text-customer-name-${customer.id}`}>
                            {customer.canonicalName}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-customer-email-${customer.id}`}>
                        {customer.email || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-customer-phone-${customer.id}`}>
                        {customer.phone || "-"}
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-customer-orders-${customer.id}`}>
                        {customer.totalOrders}
                      </TableCell>
                      <TableCell className="text-right font-mono" data-testid={`text-customer-spent-${customer.id}`}>
                        {formatCurrency(customer.totalSpent)}
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-customer-last-order-${customer.id}`}>
                        {customer.lastOrderDate
                          ? formatShortDate(customer.lastOrderDate)
                          : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={duplicatesDialogOpen} onOpenChange={setDuplicatesDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>重複顧客の確認</DialogTitle>
            <DialogDescription>
              同一顧客と思われるレコードを統合できます
            </DialogDescription>
          </DialogHeader>
          {duplicatesLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !duplicates || duplicates.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              重複の可能性がある顧客は見つかりませんでした
            </div>
          ) : (
            <div className="space-y-4">
              {duplicates.map((group, gi) => (
                <div key={gi} className="border rounded-md p-4 space-y-2">
                  <p className="text-sm font-medium">{group.customer.canonicalName}</p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap text-sm text-muted-foreground">
                      <span>{group.customer.canonicalName}</span>
                      <span>{group.customer.email || ""}</span>
                      <span className="text-xs">({group.customer.totalOrders}件)</span>
                    </div>
                    {group.duplicates.map((dup) => (
                      <div key={dup.id} className="flex items-center justify-between gap-2 flex-wrap text-sm">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{dup.canonicalName}</span>
                          <span className="text-muted-foreground">{dup.email || ""}</span>
                          <span className="text-xs text-muted-foreground">({dup.totalOrders}件)</span>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            mergeMutation.mutate({
                              targetId: group.customer.id,
                              sourceId: dup.id,
                            })
                          }
                          disabled={mergeMutation.isPending}
                          data-testid={`button-merge-${dup.id}`}
                        >
                          統合
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CustomersListSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-8 w-32" />
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
