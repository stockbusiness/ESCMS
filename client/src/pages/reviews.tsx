import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Store,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Star,
  MessageSquare,
  RefreshCw,
  Reply,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatJapaneseDate } from "@/lib/format";

const platformNames: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "WIX",
  rakuten: "楽天市場",
  yahoo_shopping: "Yahoo!ショッピング",
  base: "BASE",
  color_me: "カラーミーショップ",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
  makeshop: "MakeShop",
  au_pay: "au PAY マーケット",
  mercari_shops: "メルカリShops",
  stores_jp: "STORES",
  futureshop: "futureshop",
};

interface StoreInfo {
  id: string;
  name: string;
  platform: string;
  isActive: boolean;
}

interface ReviewItem {
  reviewId: string;
  productId?: string;
  productName?: string;
  reviewer: string;
  rating: number;
  title?: string;
  body: string;
  reviewDate: string;
  reply?: string;
  replyDate?: string;
}

interface FetchResult {
  success: boolean;
  storeId: string;
  storeName: string;
  platform: string;
  reviews: ReviewItem[];
  error?: string;
  status: string;
}

interface ReviewReplyLog {
  id: string;
  organizationId: string;
  storeId: string;
  platform: string;
  storeName: string;
  reviewId: string;
  reviewer: string | null;
  rating: number | null;
  reviewBody: string | null;
  replyBody: string;
  action: string;
  status: string;
  errorMessage: string | null;
  createdAt: string;
}

function LogsSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${i <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`}
        />
      ))}
    </div>
  );
}

const SUPPORTED_REVIEW_PLATFORMS = new Set([
  "shopify", "rakuten", "base", "qoo10", "ebay", "etsy",
]);

export default function Reviews() {
  const [activeTab, setActiveTab] = useState("reviews");
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [fetchDialogOpen, setFetchDialogOpen] = useState(false);
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<{ review: ReviewItem; storeId: string; storeName: string; platform: string } | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [fetchedReviews, setFetchedReviews] = useState<FetchResult[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const { toast } = useToast();

  const { data: stores, isLoading: storesLoading } = useQuery<StoreInfo[]>({
    queryKey: ["/api/stores"],
  });

  const {
    data: logs,
    isLoading: logsLoading,
    refetch: refetchLogs,
  } = useQuery<ReviewReplyLog[]>({
    queryKey: ["/api/reviews/logs"],
    enabled: activeTab === "logs",
  });

  const activeStores = stores?.filter((s) => s.isActive) ?? [];
  const supportedStores = activeStores.filter((s) => SUPPORTED_REVIEW_PLATFORMS.has(s.platform));
  const unsupportedStores = activeStores.filter((s) => !SUPPORTED_REVIEW_PLATFORMS.has(s.platform));

  const fetchMutation = useMutation({
    mutationFn: async (params: { storeIds: string[] }) => {
      const res = await apiRequest("POST", "/api/reviews/fetch", params);
      return res.json();
    },
    onSuccess: (data: FetchResult[]) => {
      setFetchedReviews(data);
      setFetchDialogOpen(false);
      setSelectedStoreIds([]);
      const successCount = data.filter(r => r.status === "success").length;
      const failedCount = data.filter(r => r.status === "failed").length;
      const unsupportedCount = data.filter(r => r.status === "unsupported").length;
      toast({
        title: "レビュー取得が完了しました",
        description: `成功: ${successCount}件、失敗: ${failedCount}件、未対応: ${unsupportedCount}件`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "取得エラー",
        description: error.message || "レビューの取得に失敗しました",
        variant: "destructive",
      });
    },
  });

  const replyMutation = useMutation({
    mutationFn: async (params: {
      storeId: string;
      reviewId: string;
      body: string;
      reviewerName?: string;
      rating?: number;
      reviewBody?: string;
    }) => {
      const res = await apiRequest("POST", "/api/reviews/reply", params);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/logs"] });
      setReplyDialogOpen(false);
      setSelectedReview(null);
      setReplyBody("");
      if (data.success) {
        toast({ title: "返信が完了しました" });
      } else {
        toast({
          title: "返信に失敗しました",
          description: data.error,
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "返信エラー",
        description: error.message || "レビュー返信に失敗しました",
        variant: "destructive",
      });
    },
  });

  const handleToggleStore = (storeId: string) => {
    const store = activeStores.find(s => s.id === storeId);
    if (store && !SUPPORTED_REVIEW_PLATFORMS.has(store.platform)) return;
    setSelectedStoreIds((prev) =>
      prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]
    );
  };

  const handleToggleAll = () => {
    if (selectedStoreIds.length === supportedStores.length) {
      setSelectedStoreIds([]);
    } else {
      setSelectedStoreIds(supportedStores.map((s) => s.id));
    }
  };

  const handleFetchReviews = () => {
    if (selectedStoreIds.length === 0) return;
    fetchMutation.mutate({ storeIds: selectedStoreIds });
  };

  const handleOpenReply = (review: ReviewItem, storeId: string, storeName: string, platform: string) => {
    setSelectedReview({ review, storeId, storeName, platform });
    setReplyBody("");
    setReplyDialogOpen(true);
  };

  const handleSubmitReply = () => {
    if (!selectedReview || !replyBody.trim()) return;
    replyMutation.mutate({
      storeId: selectedReview.storeId,
      reviewId: selectedReview.review.reviewId,
      body: replyBody.trim(),
      reviewerName: selectedReview.review.reviewer,
      rating: selectedReview.review.rating,
      reviewBody: selectedReview.review.body,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge data-testid={`badge-status-${status}`}>
            <CheckCircle className="mr-1 h-3 w-3" />
            成功
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive" data-testid={`badge-status-${status}`}>
            <XCircle className="mr-1 h-3 w-3" />
            失敗
          </Badge>
        );
      case "unsupported":
        return (
          <Badge variant="secondary" data-testid={`badge-status-${status}`}>
            <AlertTriangle className="mr-1 h-3 w-3" />
            未対応
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const allSelected = supportedStores.length > 0 && selectedStoreIds.length === supportedStores.length;
  const allReviews = fetchedReviews.flatMap(r =>
    r.reviews.map(review => ({ ...review, storeId: r.storeId, storeName: r.storeName, platform: r.platform }))
  );

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          レビュー管理
        </h1>
        <p className="text-muted-foreground" data-testid="text-page-description">
          各ECプラットフォームのレビューを確認・返信できます
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        data-testid="tabs-reviews"
      >
        <TabsList>
          <TabsTrigger value="reviews" data-testid="tab-reviews">
            <Star className="mr-2 h-4 w-4" />
            レビュー一覧
          </TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">
            <MessageSquare className="mr-2 h-4 w-4" />
            返信ログ
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reviews" className="mt-6 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">レビュー取得</CardTitle>
              <Button
                onClick={() => { setSelectedStoreIds([]); setFetchDialogOpen(true); }}
                data-testid="button-open-fetch-dialog"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                レビューを取得
              </Button>
            </CardHeader>
            <CardContent>
              {allReviews.length > 0 ? (
                <div className="space-y-4">
                  {allReviews.map((review, idx) => (
                    <div
                      key={`${review.storeId}-${review.reviewId}-${idx}`}
                      className="rounded-lg border p-4 space-y-2"
                      data-testid={`review-card-${review.reviewId}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <StarRating rating={review.rating} />
                          <span className="text-sm font-medium" data-testid={`text-reviewer-${review.reviewId}`}>
                            {review.reviewer}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            <Store className="mr-1 h-3 w-3" />
                            {review.storeName}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {platformNames[review.platform] || review.platform}
                          </Badge>
                        </div>
                      </div>

                      {review.title && (
                        <p className="font-medium text-sm" data-testid={`text-review-title-${review.reviewId}`}>
                          {review.title}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground" data-testid={`text-review-body-${review.reviewId}`}>
                        {review.body}
                      </p>

                      {review.productName && (
                        <p className="text-xs text-muted-foreground">
                          商品: {review.productName}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-muted-foreground">
                          {review.reviewDate ? formatJapaneseDate(review.reviewDate) : ""}
                        </span>
                        <div className="flex items-center gap-2">
                          {review.reply && (
                            <Badge variant="secondary" className="text-xs">
                              返信済み
                            </Badge>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenReply(review, review.storeId, review.storeName, review.platform)}
                            data-testid={`button-reply-${review.reviewId}`}
                          >
                            <Reply className="mr-1 h-3 w-3" />
                            返信
                          </Button>
                        </div>
                      </div>

                      {review.reply && (
                        <div className="bg-muted rounded-md p-3 mt-2">
                          <p className="text-xs font-medium mb-1">ショップ返信:</p>
                          <p className="text-sm">{review.reply}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : fetchedReviews.length > 0 ? (
                <div className="space-y-3">
                  {fetchedReviews.map((result) => (
                    <div key={result.storeId} className="flex items-center justify-between rounded-md border p-3">
                      <div>
                        <p className="text-sm font-medium">{result.storeName}</p>
                        <p className="text-xs text-muted-foreground">
                          {platformNames[result.platform] || result.platform}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(result.status)}
                        {result.error && (
                          <span className="text-xs text-muted-foreground max-w-[200px] truncate">
                            {result.error}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Star className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">レビューを取得するには「レビューを取得」をクリックしてください</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    取得先の店舗を選択してレビューを表示します
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">返信ログ</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchLogs()}
                disabled={logsLoading}
                data-testid="button-refresh-logs"
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${logsLoading ? "animate-spin" : ""}`}
                />
                更新
              </Button>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <LogsSkeleton />
              ) : logs && logs.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>日時</TableHead>
                        <TableHead>店舗</TableHead>
                        <TableHead>レビュアー</TableHead>
                        <TableHead>評価</TableHead>
                        <TableHead>返信内容</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>エラー</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id} data-testid={`log-row-${log.id}`}>
                          <TableCell
                            className="whitespace-nowrap text-sm"
                            data-testid={`text-log-date-${log.id}`}
                          >
                            {formatJapaneseDate(log.createdAt)}
                          </TableCell>
                          <TableCell data-testid={`text-log-store-${log.id}`}>
                            <div>
                              <p className="text-sm font-medium">{log.storeName}</p>
                              <p className="text-xs text-muted-foreground">
                                {platformNames[log.platform] || log.platform}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell data-testid={`text-log-reviewer-${log.id}`}>
                            {log.reviewer || "-"}
                          </TableCell>
                          <TableCell data-testid={`text-log-rating-${log.id}`}>
                            {log.rating ? <StarRating rating={log.rating} /> : "-"}
                          </TableCell>
                          <TableCell
                            className="max-w-[200px] truncate text-sm"
                            data-testid={`text-log-reply-${log.id}`}
                          >
                            {log.replyBody}
                          </TableCell>
                          <TableCell data-testid={`text-log-status-${log.id}`}>
                            {getStatusBadge(log.status)}
                          </TableCell>
                          <TableCell
                            className="max-w-[200px] truncate text-sm text-muted-foreground"
                            data-testid={`text-log-error-${log.id}`}
                          >
                            {log.errorMessage || "-"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MessageSquare className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">返信ログがありません</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={fetchDialogOpen} onOpenChange={setFetchDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-fetch-dialog-title">
              レビュー取得先の選択
            </DialogTitle>
            <DialogDescription data-testid="text-fetch-dialog-description">
              レビューを取得する店舗を選択してください
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="flex items-center gap-2 mb-2">
              <Checkbox
                id="select-all-stores"
                checked={allSelected}
                onCheckedChange={handleToggleAll}
                data-testid="checkbox-select-all"
              />
              <label
                htmlFor="select-all-stores"
                className="text-sm font-medium cursor-pointer"
              >
                {allSelected ? "すべて解除" : "すべて選択"}
              </label>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {storesLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : activeStores.length > 0 ? (
                <>
                  {supportedStores.map((store) => (
                    <div
                      key={store.id}
                      className="flex items-center gap-3 rounded-md border p-3"
                      data-testid={`store-option-${store.id}`}
                    >
                      <Checkbox
                        id={`store-${store.id}`}
                        checked={selectedStoreIds.includes(store.id)}
                        onCheckedChange={() => handleToggleStore(store.id)}
                        data-testid={`checkbox-store-${store.id}`}
                      />
                      <label
                        htmlFor={`store-${store.id}`}
                        className="flex flex-1 items-center gap-2 cursor-pointer"
                      >
                        <Store className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{store.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {platformNames[store.platform] || store.platform}
                          </p>
                        </div>
                        {store.platform === "shopify" && (
                          <span className="text-[10px] text-amber-600 dark:text-amber-400">※要アプリ</span>
                        )}
                      </label>
                    </div>
                  ))}
                  {unsupportedStores.map((store) => (
                    <div
                      key={store.id}
                      className="flex items-center gap-3 rounded-md border p-3 opacity-50"
                      data-testid={`store-option-unsupported-${store.id}`}
                    >
                      <Checkbox
                        id={`store-${store.id}`}
                        checked={false}
                        disabled
                        data-testid={`checkbox-store-${store.id}`}
                      />
                      <div className="flex flex-1 items-center gap-2">
                        <Store className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{store.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {platformNames[store.platform] || store.platform}
                          </p>
                        </div>
                        <Badge variant="secondary" className="text-[10px] shrink-0">
                          <AlertTriangle className="mr-1 h-3 w-3" />
                          レビューAPI未対応
                        </Badge>
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  有効な店舗がありません
                </p>
              )}
            </div>
            {supportedStores.some(s => s.platform === "shopify") && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-2" data-testid="text-shopify-note">
                ※ Shopifyのレビュー取得には、ストア側に「Product Reviews」等のレビューアプリのインストールが必要です。未導入の場合は取得に失敗します。
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFetchDialogOpen(false)}
              data-testid="button-cancel-fetch"
            >
              キャンセル
            </Button>
            <Button
              onClick={handleFetchReviews}
              disabled={selectedStoreIds.length === 0 || fetchMutation.isPending}
              data-testid="button-submit-fetch"
            >
              {fetchMutation.isPending ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Star className="mr-2 h-4 w-4" />
              )}
              取得する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-reply-dialog-title">
              レビューに返信
            </DialogTitle>
            <DialogDescription>
              {selectedReview?.storeName} - {platformNames[selectedReview?.platform || ""] || selectedReview?.platform}
            </DialogDescription>
          </DialogHeader>

          {selectedReview && (
            <div className="space-y-4 py-2">
              <div className="rounded-md border p-3 bg-muted/50 space-y-2">
                <div className="flex items-center gap-2">
                  <StarRating rating={selectedReview.review.rating} />
                  <span className="text-sm font-medium">{selectedReview.review.reviewer}</span>
                </div>
                {selectedReview.review.title && (
                  <p className="text-sm font-medium">{selectedReview.review.title}</p>
                )}
                <p className="text-sm text-muted-foreground">{selectedReview.review.body}</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reply-body">返信内容 *</Label>
                <Textarea
                  id="reply-body"
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="返信内容を入力してください"
                  rows={4}
                  data-testid="input-reply-body"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReplyDialogOpen(false)}
              data-testid="button-cancel-reply"
            >
              キャンセル
            </Button>
            <Button
              onClick={handleSubmitReply}
              disabled={!replyBody.trim() || replyMutation.isPending}
              data-testid="button-submit-reply"
            >
              {replyMutation.isPending ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Reply className="mr-2 h-4 w-4" />
              )}
              返信する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
