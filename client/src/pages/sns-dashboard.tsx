import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart3, Heart, MessageCircle, MousePointer, TrendingUp, ShoppingCart, DollarSign, Eye, Plus, ExternalLink, Pencil } from "lucide-react";
import { SiInstagram, SiFacebook } from "react-icons/si";

interface DashboardData {
  accounts: number;
  posts: number;
  totalLikes: number;
  totalComments: number;
  totalReach: number;
  totalImpressions: number;
  totalClicks: number;
  totalPurchases: number;
  totalRevenue: number;
  purchaseRate: string;
  topPosts: Array<{
    id: number;
    content: string | null;
    permalink: string | null;
    publishedAt: string | null;
    likeCount: number | null;
    clickCount: number | null;
  }>;
}

interface PostResult {
  id: number;
  content: string | null;
  permalink: string | null;
  publishedAt: string | null;
  mediaType: string | null;
  thumbnailUrl: string | null;
  likeCount: number | null;
  commentCount: number | null;
  clickCount: number | null;
  reachCount: number | null;
  impressionCount: number | null;
  purchases: number;
  revenue: number;
  purchaseRate: string;
}

interface SnsAccount {
  id: number;
  platform: string;
  accountName: string;
}

function MetricCard({ title, value, icon: Icon, suffix = "", className = "" }: {
  title: string; value: string | number; icon: any; suffix?: string; className?: string;
}) {
  return (
    <Card className={className}>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">
              {typeof value === "number" ? value.toLocaleString() : value}
              {suffix && <span className="text-sm font-normal text-muted-foreground ml-1">{suffix}</span>}
            </p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SnsDashboard() {
  const { toast } = useToast();
  const [addPostOpen, setAddPostOpen] = useState(false);
  const [editMetricsOpen, setEditMetricsOpen] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [postForm, setPostForm] = useState({ snsAccountId: "", externalPostId: "", content: "", permalink: "", publishedAt: "", mediaType: "IMAGE" });
  const [metricsForm, setMetricsForm] = useState({ likeCount: 0, commentCount: 0, clickCount: 0, reachCount: 0, impressionCount: 0, savedCount: 0, shareCount: 0 });

  const { data: dashboard, isLoading: dashLoading } = useQuery<DashboardData>({
    queryKey: ["/api/sns/dashboard"],
  });

  const { data: posts = [], isLoading: postsLoading } = useQuery<PostResult[]>({
    queryKey: ["/api/sns/posts/results"],
  });

  const { data: accounts = [] } = useQuery<SnsAccount[]>({
    queryKey: ["/api/sns/accounts"],
  });

  const addPost = useMutation({
    mutationFn: () => apiRequest("POST", "/api/sns/posts", {
      snsAccountId: parseInt(postForm.snsAccountId),
      externalPostId: postForm.externalPostId,
      content: postForm.content || null,
      permalink: postForm.permalink || null,
      publishedAt: postForm.publishedAt || null,
      mediaType: postForm.mediaType || null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sns/posts/results"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sns/dashboard"] });
      setAddPostOpen(false);
      setPostForm({ snsAccountId: "", externalPostId: "", content: "", permalink: "", publishedAt: "", mediaType: "IMAGE" });
      toast({ title: "投稿を追加しました" });
    },
    onError: (e: any) => toast({ title: "追加失敗", description: e.message, variant: "destructive" }),
  });

  const updateMetrics = useMutation({
    mutationFn: (postId: number) => apiRequest("PATCH", `/api/sns/posts/${postId}/metrics`, metricsForm),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sns/posts/results"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sns/dashboard"] });
      setEditMetricsOpen(false);
      toast({ title: "メトリクスを更新しました" });
    },
    onError: () => toast({ title: "更新失敗", variant: "destructive" }),
  });

  const openMetricsEdit = (post: PostResult) => {
    setSelectedPostId(post.id);
    setMetricsForm({
      likeCount: post.likeCount || 0,
      commentCount: post.commentCount || 0,
      clickCount: post.clickCount || 0,
      reachCount: post.reachCount || 0,
      impressionCount: post.impressionCount || 0,
      savedCount: 0,
      shareCount: 0,
    });
    setEditMetricsOpen(true);
  };

  const PlatformIcon = ({ platform }: { platform: string }) => {
    if (platform === "instagram") return <SiInstagram className="h-3 w-3 text-pink-500" />;
    if (platform === "facebook") return <SiFacebook className="h-3 w-3 text-blue-600" />;
    return null;
  };

  const accountById = (id: number) => accounts.find(a => a.id === id);

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SNSダッシュボード</h1>
          <p className="text-muted-foreground">SNS投稿のEC成果を可視化します</p>
        </div>
        <Dialog open={addPostOpen} onOpenChange={setAddPostOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-post">
              <Plus className="h-4 w-4 mr-1" /> 投稿を追加
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>SNS投稿を追加</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>SNSアカウント <span className="text-destructive">*</span></Label>
                <Select value={postForm.snsAccountId} onValueChange={v => setPostForm(f => ({ ...f, snsAccountId: v }))}>
                  <SelectTrigger data-testid="select-sns-account">
                    <SelectValue placeholder="アカウントを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map(a => (
                      <SelectItem key={a.id} value={String(a.id)}>
                        <div className="flex items-center gap-2">
                          <PlatformIcon platform={a.platform} />
                          {a.accountName}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>投稿ID（外部ID） <span className="text-destructive">*</span></Label>
                <Input value={postForm.externalPostId} onChange={e => setPostForm(f => ({ ...f, externalPostId: e.target.value }))} placeholder="17854360000000000" data-testid="input-external-post-id" />
              </div>
              <div className="space-y-2">
                <Label>投稿URL</Label>
                <Input value={postForm.permalink} onChange={e => setPostForm(f => ({ ...f, permalink: e.target.value }))} placeholder="https://www.instagram.com/p/..." data-testid="input-permalink" />
              </div>
              <div className="space-y-2">
                <Label>投稿内容（キャプション）</Label>
                <Input value={postForm.content} onChange={e => setPostForm(f => ({ ...f, content: e.target.value }))} placeholder="新商品のご紹介..." data-testid="input-content" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>メディア種別</Label>
                  <Select value={postForm.mediaType} onValueChange={v => setPostForm(f => ({ ...f, mediaType: v }))}>
                    <SelectTrigger data-testid="select-media-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IMAGE">画像</SelectItem>
                      <SelectItem value="VIDEO">動画</SelectItem>
                      <SelectItem value="CAROUSEL_ALBUM">カルーセル</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>投稿日時</Label>
                  <Input type="datetime-local" value={postForm.publishedAt} onChange={e => setPostForm(f => ({ ...f, publishedAt: e.target.value }))} data-testid="input-published-at" />
                </div>
              </div>
              <Button
                className="w-full"
                onClick={() => addPost.mutate()}
                disabled={addPost.isPending || !postForm.snsAccountId || !postForm.externalPostId}
                data-testid="button-save-post"
              >
                {addPost.isPending ? "追加中..." : "追加する"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* KPIカード */}
      {dashLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i}><CardContent className="pt-6"><div className="h-14 bg-muted rounded animate-pulse" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard title="投稿数" value={dashboard?.posts || 0} icon={BarChart3} />
          <MetricCard title="いいね合計" value={dashboard?.totalLikes || 0} icon={Heart} />
          <MetricCard title="コメント合計" value={dashboard?.totalComments || 0} icon={MessageCircle} />
          <MetricCard title="リーチ合計" value={dashboard?.totalReach || 0} icon={Eye} />
          <MetricCard title="クリック合計" value={dashboard?.totalClicks || 0} icon={MousePointer} />
          <MetricCard title="購入件数" value={dashboard?.totalPurchases || 0} icon={ShoppingCart} />
          <MetricCard title="購入率" value={dashboard?.purchaseRate || "0.00"} suffix="%" icon={TrendingUp} />
          <MetricCard title="SNS経由売上" value={`¥${(dashboard?.totalRevenue || 0).toLocaleString()}`} icon={DollarSign} />
        </div>
      )}

      <Tabs defaultValue="posts">
        <TabsList>
          <TabsTrigger value="posts" data-testid="tab-posts">投稿別分析</TabsTrigger>
          <TabsTrigger value="top" data-testid="tab-top">クリックTOP5</TabsTrigger>
        </TabsList>

        {/* 投稿別成果テーブル */}
        <TabsContent value="posts">
          <Card>
            <CardHeader>
              <CardTitle>投稿別売上分析</CardTitle>
              <CardDescription>投稿ごとのSNS指標とEC成果を一覧表示します</CardDescription>
            </CardHeader>
            <CardContent>
              {postsLoading ? (
                <p className="text-sm text-muted-foreground py-4">読み込み中...</p>
              ) : posts.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>投稿がまだありません</p>
                  <p className="text-xs mt-1">「投稿を追加」ボタンからSNS投稿を登録してください</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>投稿</TableHead>
                        <TableHead className="text-right">いいね</TableHead>
                        <TableHead className="text-right">コメント</TableHead>
                        <TableHead className="text-right">クリック</TableHead>
                        <TableHead className="text-right">リーチ</TableHead>
                        <TableHead className="text-right">購入数</TableHead>
                        <TableHead className="text-right">購入率</TableHead>
                        <TableHead className="text-right">売上</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {posts.map(post => (
                        <TableRow key={post.id} data-testid={`row-post-${post.id}`}>
                          <TableCell className="max-w-[200px]">
                            <div className="space-y-1">
                              <p className="text-sm truncate">{post.content || "（テキストなし）"}</p>
                              <div className="flex items-center gap-2">
                                {post.publishedAt && (
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(post.publishedAt).toLocaleDateString("ja-JP")}
                                  </span>
                                )}
                                {post.permalink && (
                                  <a href={post.permalink} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline flex items-center gap-0.5">
                                    投稿を見る <ExternalLink className="h-2.5 w-2.5" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-sm">{(post.likeCount || 0).toLocaleString()}</TableCell>
                          <TableCell className="text-right text-sm">{(post.commentCount || 0).toLocaleString()}</TableCell>
                          <TableCell className="text-right text-sm font-medium">{(post.clickCount || 0).toLocaleString()}</TableCell>
                          <TableCell className="text-right text-sm">{(post.reachCount || 0).toLocaleString()}</TableCell>
                          <TableCell className="text-right text-sm font-medium">{post.purchases.toLocaleString()}</TableCell>
                          <TableCell className="text-right text-sm">
                            <Badge variant={parseFloat(post.purchaseRate) > 1 ? "default" : "secondary"}>
                              {post.purchaseRate}%
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right text-sm font-medium">¥{post.revenue.toLocaleString()}</TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openMetricsEdit(post)}
                              data-testid={`button-edit-metrics-${post.id}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* クリック TOP5 */}
        <TabsContent value="top">
          <Card>
            <CardHeader>
              <CardTitle>クリック数 TOP5投稿</CardTitle>
            </CardHeader>
            <CardContent>
              {dashLoading ? (
                <p className="text-sm text-muted-foreground">読み込み中...</p>
              ) : (dashboard?.topPosts || []).length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">データがありません</p>
              ) : (
                <div className="space-y-3">
                  {(dashboard?.topPosts || []).map((post, index) => (
                    <div key={post.id} className="flex items-center gap-4 p-3 rounded-lg border" data-testid={`card-top-post-${post.id}`}>
                      <div className="text-2xl font-bold text-muted-foreground w-8 text-center">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{post.content || "（テキストなし）"}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          {post.publishedAt && <span>{new Date(post.publishedAt).toLocaleDateString("ja-JP")}</span>}
                          <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{(post.likeCount || 0).toLocaleString()}</span>
                          <span className="flex items-center gap-1"><MousePointer className="h-3 w-3" />{(post.clickCount || 0).toLocaleString()}</span>
                        </div>
                      </div>
                      {post.permalink && (
                        <a href={post.permalink} target="_blank" rel="noopener noreferrer">
                          <Button variant="ghost" size="sm">
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* メトリクス編集ダイアログ */}
      <Dialog open={editMetricsOpen} onOpenChange={setEditMetricsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>メトリクスを更新</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: "likeCount", label: "いいね" },
              { key: "commentCount", label: "コメント" },
              { key: "clickCount", label: "クリック" },
              { key: "reachCount", label: "リーチ" },
              { key: "impressionCount", label: "インプレッション" },
              { key: "savedCount", label: "保存数" },
            ].map(({ key, label }) => (
              <div key={key} className="space-y-1">
                <Label className="text-sm">{label}</Label>
                <Input
                  type="number"
                  value={(metricsForm as any)[key]}
                  onChange={e => setMetricsForm(f => ({ ...f, [key]: parseInt(e.target.value) || 0 }))}
                  data-testid={`input-metric-${key}`}
                />
              </div>
            ))}
          </div>
          <Button
            className="w-full mt-2"
            onClick={() => selectedPostId && updateMetrics.mutate(selectedPostId)}
            disabled={updateMetrics.isPending}
            data-testid="button-save-metrics"
          >
            {updateMetrics.isPending ? "更新中..." : "更新する"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
