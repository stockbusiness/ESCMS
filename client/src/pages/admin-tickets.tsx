import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Ticket, AlertCircle, Clock, UserCheck, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

interface AdminTicket {
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  createdAt: string;
  userName: string;
  organizationName: string;
  assignedTo?: string;
}

const statusLabels: Record<string, string> = {
  open: "未対応",
  in_progress: "対応中",
  waiting_customer: "お客様確認待ち",
  resolved: "解決済み",
  closed: "クローズ",
};

const categoryLabels: Record<string, string> = {
  general: "一般",
  ec_integration: "EC連携",
  analytics: "分析",
  billing: "請求",
  bug_report: "不具合",
  feature_request: "機能要望",
};

const priorityLabels: Record<string, string> = {
  low: "低",
  normal: "通常",
  high: "高",
  urgent: "緊急",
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

export default function AdminTickets() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const { toast } = useToast();

  const queryParams = new URLSearchParams();
  if (statusFilter !== "all") queryParams.set("status", statusFilter);
  if (categoryFilter !== "all") queryParams.set("category", categoryFilter);
  if (priorityFilter !== "all") queryParams.set("priority", priorityFilter);
  const queryString = queryParams.toString();

  const { data: tickets, isLoading } = useQuery<AdminTicket[]>({
    queryKey: ['/api/admin/support/tickets', statusFilter, categoryFilter, priorityFilter],
    queryFn: async () => {
      const url = queryString ? `/api/admin/support/tickets?${queryString}` : '/api/admin/support/tickets';
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch tickets");
      return res.json();
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PATCH", `/api/support/tickets/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/support/tickets'] });
      toast({ title: "ステータスを更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "ステータスの更新に失敗しました", variant: "destructive" });
    },
  });

  const assignMutation = useMutation({
    mutationFn: async ({ id, assignedTo }: { id: string; assignedTo: string }) => {
      await apiRequest("PATCH", `/api/admin/support/tickets/${id}/assign`, { assignedTo });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/support/tickets'] });
      toast({ title: "担当者を割り当てました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "担当者の割り当てに失敗しました", variant: "destructive" });
    },
  });

  const openCount = tickets?.filter(t => t.status === "open").length ?? 0;
  const inProgressCount = tickets?.filter(t => t.status === "in_progress").length ?? 0;
  const waitingCount = tickets?.filter(t => t.status === "waiting_customer").length ?? 0;

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-admin-tickets-title">
          <Ticket className="h-6 w-6" />
          チケット管理（管理者）
        </h1>
        <p className="text-muted-foreground">全組織のサポートチケットを管理</p>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <div>
                <p className="text-sm text-muted-foreground">未対応</p>
                <p className="text-2xl font-bold" data-testid="stat-open">{openCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-sm text-muted-foreground">対応中</p>
                <p className="text-2xl font-bold" data-testid="stat-in-progress">{inProgressCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <UserCheck className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
              <div>
                <p className="text-sm text-muted-foreground">お客様確認待ち</p>
                <p className="text-2xl font-bold" data-testid="stat-waiting">{waitingCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
          <CardTitle className="text-base font-medium">チケット一覧</CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger data-testid="select-status-filter" className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全ステータス</SelectItem>
                <SelectItem value="open">未対応</SelectItem>
                <SelectItem value="in_progress">対応中</SelectItem>
                <SelectItem value="waiting_customer">お客様確認待ち</SelectItem>
                <SelectItem value="resolved">解決済み</SelectItem>
                <SelectItem value="closed">クローズ</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger data-testid="select-category-filter" className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全カテゴリ</SelectItem>
                <SelectItem value="general">一般</SelectItem>
                <SelectItem value="ec_integration">EC連携</SelectItem>
                <SelectItem value="analytics">分析</SelectItem>
                <SelectItem value="billing">請求</SelectItem>
                <SelectItem value="bug_report">不具合</SelectItem>
                <SelectItem value="feature_request">機能要望</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger data-testid="select-priority-filter" className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全優先度</SelectItem>
                <SelectItem value="low">低</SelectItem>
                <SelectItem value="normal">通常</SelectItem>
                <SelectItem value="high">高</SelectItem>
                <SelectItem value="urgent">緊急</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : tickets && tickets.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>タイトル</TableHead>
                    <TableHead>組織</TableHead>
                    <TableHead>ユーザー</TableHead>
                    <TableHead>カテゴリ</TableHead>
                    <TableHead>優先度</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead>作成日</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.map((ticket) => (
                    <TableRow key={ticket.id} data-testid={`row-ticket-${ticket.id}`}>
                      <TableCell>
                        <Link href={`/support/tickets/${ticket.id}`}>
                          <span className="font-medium text-primary cursor-pointer hover:underline" data-testid={`link-ticket-${ticket.id}`}>
                            {ticket.title}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm" data-testid={`text-org-${ticket.id}`}>{ticket.organizationName}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm" data-testid={`text-user-${ticket.id}`}>{ticket.userName}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" data-testid={`badge-category-${ticket.id}`}>
                          {categoryLabels[ticket.category] || ticket.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <PriorityBadge priority={ticket.priority} />
                      </TableCell>
                      <TableCell>
                        <TicketStatusBadge status={ticket.status} />
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground" data-testid={`text-date-${ticket.id}`}>
                          {format(new Date(ticket.createdAt), "yyyy/MM/dd", { locale: ja })}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 flex-wrap">
                          {ticket.status === "open" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updateStatusMutation.isPending}
                              onClick={() => updateStatusMutation.mutate({ id: ticket.id, status: "in_progress" })}
                              data-testid={`button-start-${ticket.id}`}
                            >
                              {updateStatusMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "対応開始"}
                            </Button>
                          )}
                          {ticket.status === "in_progress" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updateStatusMutation.isPending}
                              onClick={() => updateStatusMutation.mutate({ id: ticket.id, status: "resolved" })}
                              data-testid={`button-resolve-${ticket.id}`}
                            >
                              {updateStatusMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "解決"}
                            </Button>
                          )}
                          {ticket.status === "waiting_customer" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updateStatusMutation.isPending}
                              onClick={() => updateStatusMutation.mutate({ id: ticket.id, status: "in_progress" })}
                              data-testid={`button-resume-${ticket.id}`}
                            >
                              {updateStatusMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "対応再開"}
                            </Button>
                          )}
                          {!ticket.assignedTo && (ticket.status === "open" || ticket.status === "in_progress") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={assignMutation.isPending}
                              onClick={() => assignMutation.mutate({ id: ticket.id, assignedTo: "self" })}
                              data-testid={`button-assign-${ticket.id}`}
                            >
                              {assignMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "担当する"}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
