import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Send, Clock, Tag } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SupportReply {
  id: string;
  ticketId: string;
  message: string;
  isStaff: boolean;
  createdAt: string;
}

interface SupportTicketWithReplies {
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  relatedAlertId?: string;
  relatedInsightId?: string;
  createdAt: string;
  replies: SupportReply[];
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

export default function SupportTicketDetail() {
  const [, params] = useRoute("/support/tickets/:id");
  const ticketId = params?.id;
  const [replyMessage, setReplyMessage] = useState("");
  const { toast } = useToast();

  const { data: ticket, isLoading } = useQuery<SupportTicketWithReplies>({
    queryKey: ["/api/support/tickets", ticketId],
    enabled: !!ticketId,
  });

  const sendReply = useMutation({
    mutationFn: async (message: string) => {
      await apiRequest("POST", `/api/support/tickets/${ticketId}/replies`, { message });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/support/tickets", ticketId] });
      setReplyMessage("");
      toast({ title: "返信を送信しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "返信の送信に失敗しました", variant: "destructive" });
    },
  });

  const changeStatus = useMutation({
    mutationFn: async (status: string) => {
      await apiRequest("PATCH", `/api/support/tickets/${ticketId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/support/tickets", ticketId] });
      toast({ title: "ステータスを更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "ステータスの更新に失敗しました", variant: "destructive" });
    },
  });

  const handleSubmitReply = () => {
    const trimmed = replyMessage.trim();
    if (!trimmed) return;
    sendReply.mutate(trimmed);
  };

  if (!ticketId) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground" data-testid="text-no-ticket">チケットが見つかりません</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="p-6">
        <Link href="/support">
          <Button variant="ghost" size="sm" data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-1" />
            サポートに戻る
          </Button>
        </Link>
        <p className="text-muted-foreground mt-4" data-testid="text-not-found">チケットが見つかりません</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4">
        <Link href="/support">
          <Button variant="ghost" size="sm" data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-1" />
            サポートに戻る
          </Button>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
          <h1 className="text-xl font-semibold" data-testid="text-ticket-title">{ticket.title}</h1>
          <div className="flex items-center gap-2 flex-wrap">
            <TicketStatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
        </div>
      </div>

      <Card data-testid="card-ticket-info">
        <CardHeader className="flex flex-row items-center gap-2 space-y-0">
          <CardTitle className="text-base font-medium">チケット情報</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">カテゴリ:</span>
              <span className="text-sm" data-testid="text-category">{categoryLabels[ticket.category] || ticket.category}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">作成日:</span>
              <span className="text-sm" data-testid="text-created-at">{format(new Date(ticket.createdAt), "yyyy/MM/dd HH:mm")}</span>
            </div>
            {ticket.relatedAlertId && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">関連アラートID:</span>
                <span className="text-sm" data-testid="text-related-alert">{ticket.relatedAlertId}</span>
              </div>
            )}
            {ticket.relatedInsightId && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">関連インサイトID:</span>
                <span className="text-sm" data-testid="text-related-insight">{ticket.relatedInsightId}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {ticket.status === "waiting_customer" && (
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => changeStatus.mutate("resolved")}
            disabled={changeStatus.isPending}
            data-testid="button-resolve"
          >
            {changeStatus.isPending ? "更新中..." : "解決済みにする"}
          </Button>
        </div>
      )}
      {ticket.status === "resolved" && (
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => changeStatus.mutate("closed")}
            disabled={changeStatus.isPending}
            data-testid="button-close"
          >
            {changeStatus.isPending ? "更新中..." : "クローズする"}
          </Button>
        </div>
      )}

      <Card data-testid="card-conversation">
        <CardHeader className="flex flex-row items-center gap-2 space-y-0">
          <CardTitle className="text-base font-medium">会話スレッド</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className="p-4 rounded-md border"
            data-testid="message-original"
          >
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-sm font-medium" data-testid="text-sender-original">あなた</span>
              <span className="text-xs text-muted-foreground">{format(new Date(ticket.createdAt), "yyyy/MM/dd HH:mm")}</span>
            </div>
            <p className="text-sm whitespace-pre-wrap" data-testid="text-message-original">{ticket.description}</p>
          </div>

          {ticket.replies?.map((reply) => (
            <div
              key={reply.id}
              className={`p-4 rounded-md border ${reply.isStaff ? "bg-muted/50" : ""}`}
              data-testid={`message-reply-${reply.id}`}
            >
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-sm font-medium" data-testid={`text-sender-${reply.id}`}>
                  {reply.isStaff ? "サポートスタッフ" : "あなた"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {format(new Date(reply.createdAt), "yyyy/MM/dd HH:mm")}
                </span>
              </div>
              <p className="text-sm whitespace-pre-wrap" data-testid={`text-message-${reply.id}`}>{reply.message}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {ticket.status !== "closed" && (
        <Card data-testid="card-reply-form">
          <CardContent className="pt-6">
            <div className="space-y-3">
              <Textarea
                placeholder="返信メッセージを入力してください"
                className="min-h-[100px]"
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                data-testid="input-reply"
              />
              <div className="flex justify-end">
                <Button
                  onClick={handleSubmitReply}
                  disabled={!replyMessage.trim() || sendReply.isPending}
                  data-testid="button-send-reply"
                >
                  <Send className="h-4 w-4 mr-1" />
                  {sendReply.isPending ? "送信中..." : "返信を送信"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}