import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage
} from "@/components/ui/form";
import {
  HeadphonesIcon, BookOpen, Brain, Bell, Plus, Ticket,
  ChevronRight, AlertCircle, CreditCard
} from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SupportCredits {
  totalCredits: number;
  usedCredits: number;
  freeMonthlyCredits: number;
}

interface SupportTicket {
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  createdAt: string;
}

const categoryLabels: Record<string, string> = {
  general: "一般",
  ec_integration: "EC連携",
  analytics: "分析・インテリジェンス",
  billing: "請求・プラン",
  bug_report: "不具合報告",
  feature_request: "機能リクエスト",
};

const priorityLabels: Record<string, string> = {
  low: "低",
  normal: "通常",
  high: "高",
  urgent: "緊急",
};

const statusLabels: Record<string, string> = {
  open: "未対応",
  in_progress: "対応中",
  waiting_customer: "お客様確認待ち",
  resolved: "解決済み",
  closed: "クローズ",
};

function TicketStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "open":
      return <Badge variant="destructive" data-testid={`badge-status-${status}`}>{statusLabels[status]}</Badge>;
    case "in_progress":
      return <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30" data-testid={`badge-status-${status}`}>{statusLabels[status]}</Badge>;
    case "waiting_customer":
      return <Badge className="bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30" data-testid={`badge-status-${status}`}>{statusLabels[status]}</Badge>;
    case "resolved":
      return <Badge variant="secondary" data-testid={`badge-status-${status}`}>{statusLabels[status]}</Badge>;
    case "closed":
      return <Badge variant="outline" data-testid={`badge-status-${status}`}>{statusLabels[status]}</Badge>;
    default:
      return <Badge variant="outline" data-testid={`badge-status-${status}`}>{status}</Badge>;
  }
}

function CategoryBadge({ category }: { category: string }) {
  return <Badge variant="outline" data-testid={`badge-category-${category}`}>{categoryLabels[category] || category}</Badge>;
}

function PriorityBadge({ priority }: { priority: string }) {
  switch (priority) {
    case "urgent":
      return <Badge variant="destructive" data-testid={`badge-priority-${priority}`}>{priorityLabels[priority]}</Badge>;
    case "high":
      return <Badge className="bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30" data-testid={`badge-priority-${priority}`}>{priorityLabels[priority]}</Badge>;
    case "normal":
      return <Badge variant="secondary" data-testid={`badge-priority-${priority}`}>{priorityLabels[priority]}</Badge>;
    default:
      return <Badge variant="outline" data-testid={`badge-priority-${priority}`}>{priorityLabels[priority] || priority}</Badge>;
  }
}

const ticketFormSchema = z.object({
  title: z.string().min(1, "タイトルを入力してください"),
  category: z.string().min(1, "カテゴリを選択してください"),
  priority: z.string().min(1, "優先度を選択してください"),
  description: z.string().min(1, "説明を入力してください"),
  relatedAlertId: z.string().optional(),
  relatedInsightId: z.string().optional(),
});

type TicketFormValues = z.infer<typeof ticketFormSchema>;

const stages = [
  { num: 1, label: "自動検知を確認" },
  { num: 2, label: "マニュアルを確認" },
  { num: 3, label: "チケットで相談" },
];

export default function Support() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: credits, isLoading: isCreditsLoading } = useQuery<SupportCredits>({
    queryKey: ["/api/support/credits"],
  });

  const { data: tickets, isLoading: isTicketsLoading } = useQuery<SupportTicket[]>({
    queryKey: ["/api/support/tickets"],
  });

  interface SupportMenu {
    id: string;
    name: string;
    description: string;
    creditAmount: number;
    price: number;
    currency: string;
    isActive: boolean;
    sortOrder: number;
  }

  interface SupportPurchase {
    id: string;
    menuId: string;
    creditAmount: number;
    price: number;
    currency: string;
    status: string;
    createdAt: string;
  }

  const { data: menus, isLoading: isMenusLoading } = useQuery<SupportMenu[]>({
    queryKey: ["/api/support/menus"],
  });

  const { data: purchases } = useQuery<SupportPurchase[]>({
    queryKey: ["/api/support/purchases"],
  });

  const purchaseMenu = useMutation({
    mutationFn: async (menuId: string) => {
      const res = await apiRequest("POST", "/api/support/purchase", { menuId });
      return await res.json();
    },
    onSuccess: (data: { url: string }) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error: any) => {
      toast({
        title: "購入エラー",
        description: error.message || "購入処理に失敗しました",
        variant: "destructive",
      });
    },
  });

  const form = useForm<TicketFormValues>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: {
      title: "",
      category: "",
      priority: "normal",
      description: "",
      relatedAlertId: "",
      relatedInsightId: "",
    },
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const alertId = params.get("alertId");
    const insightId = params.get("insightId");
    const title = params.get("title");
    const purchase = params.get("purchase");
    if (alertId || insightId) {
      form.setValue("relatedAlertId", alertId || "");
      form.setValue("relatedInsightId", insightId || "");
      if (title) {
        form.setValue("title", `[${alertId ? "アラート" : "インサイト"}] ${title}`);
      }
      form.setValue("category", "analytics");
      setDialogOpen(true);
      window.history.replaceState({}, "", "/support");
    }
    if (purchase === "success") {
      toast({ title: "購入が完了しました", description: "チケットクレジットが追加されました" });
      queryClient.invalidateQueries({ queryKey: ["/api/support/credits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/support/purchases"] });
      window.history.replaceState({}, "", "/support");
    } else if (purchase === "cancelled") {
      toast({ title: "購入がキャンセルされました", variant: "destructive" });
      window.history.replaceState({}, "", "/support");
    }
  }, []);

  const createTicket = useMutation({
    mutationFn: async (data: TicketFormValues) => {
      await apiRequest("POST", "/api/support/tickets", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/support/tickets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/support/credits"] });
      toast({ title: "チケットを作成しました" });
      setDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: "エラー", description: "チケットの作成に失敗しました", variant: "destructive" });
    },
  });

  const filteredTickets = tickets?.filter((t) =>
    statusFilter === "all" ? true : t.status === statusFilter
  );

  const remainingCredits = credits ? credits.totalCredits - credits.usedCredits : 0;
  const creditsExhausted = credits ? remainingCredits <= 0 : false;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-support-title">
            <HeadphonesIcon className="h-6 w-6" />
            サポート
          </h1>
          <p className="text-muted-foreground">問題解決のための3ステップサポート</p>
        </div>
        <ManualHelpButton sectionId="support" />
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-0 justify-between">
            {stages.map((stage, i) => (
              <div key={stage.num} className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold" data-testid={`stage-${stage.num}`}>
                    {stage.num}
                  </div>
                  <span className="text-sm font-medium">{stage.label}</span>
                </div>
                {i < stages.length - 1 && (
                  <ChevronRight className="h-4 w-4 text-muted-foreground hidden sm:block ml-2" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <Bell className="h-5 w-5" />
              判断エンジン（自動検知）
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              アラートやインサイトが自動で問題を検知します。まずはこちらをご確認ください。
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <Link href="/alerts">
                <Button variant="outline" size="sm" data-testid="link-alerts">
                  <Bell className="h-4 w-4 mr-1" />
                  アラート
                </Button>
              </Link>
              <Link href="/insights">
                <Button variant="outline" size="sm" data-testid="link-insights">
                  <Brain className="h-4 w-4 mr-1" />
                  インサイト
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              マニュアル・FAQ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              操作方法や各機能の説明はマニュアルをご覧ください。よくある質問もまとめています。
            </p>
            <Link href="/manual">
              <Button variant="outline" size="sm" data-testid="link-manual">
                <BookOpen className="h-4 w-4 mr-1" />
                マニュアルを見る
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            チケットクレジット
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isCreditsLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : credits ? (
            <div className="space-y-2">
              <div className="text-lg font-semibold" data-testid="text-credits-remaining">
                残り {remainingCredits} / {credits.totalCredits} 件
              </div>
              <p className="text-sm text-muted-foreground" data-testid="text-credits-free">
                (月間無料枠: {credits.freeMonthlyCredits}件)
              </p>
              {creditsExhausted && (
                <div className="flex items-center gap-2 text-sm text-destructive" data-testid="text-credits-exhausted">
                  <AlertCircle className="h-4 w-4" />
                  チケットクレジットが不足しています。下のサポートメニューから追加クレジットを購入できます。
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">クレジット情報を取得できませんでした</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            サポートメニュー
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            追加のチケットクレジットを購入できます。
          </p>
          {isMenusLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
            </div>
          ) : !menus || menus.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="text-no-menus">現在利用可能なサポートメニューはありません。</p>
          ) : (
            <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {menus.map((menu) => (
                <div key={menu.id} className="border rounded-md p-4 space-y-3" data-testid={`card-menu-${menu.id}`}>
                  <div>
                    <h4 className="font-medium" data-testid={`text-menu-name-${menu.id}`}>{menu.name}</h4>
                    <p className="text-sm text-muted-foreground mt-1">{menu.description}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <span className="text-lg font-bold" data-testid={`text-menu-price-${menu.id}`}>
                        ¥{menu.price.toLocaleString()}
                      </span>
                      <Badge variant="secondary" className="ml-2" data-testid={`badge-menu-credits-${menu.id}`}>
                        {menu.creditAmount}クレジット
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => purchaseMenu.mutate(menu.id)}
                      disabled={purchaseMenu.isPending}
                      data-testid={`button-purchase-${menu.id}`}
                    >
                      {purchaseMenu.isPending ? "処理中..." : "購入"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            {purchases && purchases.length > 0 && (
              <div className="mt-4 border-t pt-4">
                <h4 className="text-sm font-medium mb-2">購入履歴</h4>
                <div className="space-y-1">
                  {purchases.slice(0, 5).map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-sm text-muted-foreground" data-testid={`row-purchase-${p.id}`}>
                      <span>¥{p.price.toLocaleString()} ({p.creditAmount}クレジット)</span>
                      <div className="flex items-center gap-2">
                        <Badge variant={p.status === "completed" ? "default" : "secondary"} data-testid={`badge-purchase-status-${p.id}`}>
                          {p.status === "completed" ? "完了" : p.status === "pending" ? "処理中" : p.status === "failed" ? "失敗" : p.status}
                        </Badge>
                        <span>{new Date(p.createdAt).toLocaleDateString("ja-JP")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <Ticket className="h-5 w-5" />
            サポートチケット
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger data-testid="select-status-filter" className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">すべて</SelectItem>
                <SelectItem value="open">未対応</SelectItem>
                <SelectItem value="in_progress">対応中</SelectItem>
                <SelectItem value="waiting_customer">お客様確認待ち</SelectItem>
                <SelectItem value="resolved">解決済み</SelectItem>
                <SelectItem value="closed">クローズ</SelectItem>
              </SelectContent>
            </Select>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-ticket">
                  <Plus className="h-4 w-4 mr-1" />
                  新規チケット作成
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>新規サポートチケット</DialogTitle>
                  <DialogDescription>問題の詳細を記入してください</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((data) => createTicket.mutate(data))} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>タイトル</FormLabel>
                          <FormControl>
                            <Input placeholder="問題の概要を入力" data-testid="input-title" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>カテゴリ</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-category">
                                <SelectValue placeholder="カテゴリを選択" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="general">一般</SelectItem>
                              <SelectItem value="ec_integration">EC連携</SelectItem>
                              <SelectItem value="analytics">分析・インテリジェンス</SelectItem>
                              <SelectItem value="billing">請求・プラン</SelectItem>
                              <SelectItem value="bug_report">不具合報告</SelectItem>
                              <SelectItem value="feature_request">機能リクエスト</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>優先度</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-priority">
                                <SelectValue placeholder="優先度を選択" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="low">低</SelectItem>
                              <SelectItem value="normal">通常</SelectItem>
                              <SelectItem value="high">高</SelectItem>
                              <SelectItem value="urgent">緊急</SelectItem>
                            </SelectContent>
                          </Select>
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
                            <Textarea
                              placeholder="問題の詳細を入力してください"
                              className="min-h-[100px]"
                              data-testid="input-description"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="relatedAlertId"
                      render={({ field }) => (
                        <FormItem className="hidden">
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="relatedInsightId"
                      render={({ field }) => (
                        <FormItem className="hidden">
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <DialogFooter>
                      <Button type="submit" disabled={createTicket.isPending} data-testid="button-submit-ticket">
                        {createTicket.isPending ? "作成中..." : "チケットを作成"}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isTicketsLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredTickets && filteredTickets.length > 0 ? (
            <div className="space-y-3">
              {filteredTickets.map((ticket) => (
                <Link key={ticket.id} href={`/support/tickets/${ticket.id}`}>
                  <div
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-md border hover-elevate cursor-pointer"
                    data-testid={`card-ticket-${ticket.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate" data-testid={`text-ticket-title-${ticket.id}`}>
                        {ticket.title}
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {new Date(ticket.createdAt).toLocaleDateString("ja-JP")}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <TicketStatusBadge status={ticket.status} />
                      <CategoryBadge category={ticket.category} />
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Ticket className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">チケットはありません</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
