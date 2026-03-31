import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, Plus, Link2, ExternalLink, Instagram, Facebook } from "lucide-react";
import { SiInstagram, SiFacebook } from "react-icons/si";
import { useForm } from "react-hook-form";

interface SnsAccount {
  id: number;
  platform: string;
  accountId: string;
  accountName: string;
  status: string;
  lastSyncedAt: string | null;
  createdAt: string;
}

interface AttributionLink {
  id: number;
  snsPostId: number | null;
  trackingCode: string;
  landingUrl: string;
  description: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  clickCount: number;
  createdAt: string;
}

export default function SnsSettings() {
  const { toast } = useToast();
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [platform, setPlatform] = useState("instagram");
  const [accountId, setAccountId] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [landingUrl, setLandingUrl] = useState("");
  const [linkDescription, setLinkDescription] = useState("");
  const [utmSource, setUtmSource] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [utmCampaign, setUtmCampaign] = useState("");

  const { data: accounts = [], isLoading: accountsLoading } = useQuery<SnsAccount[]>({
    queryKey: ["/api/sns/accounts"],
  });

  const { data: links = [], isLoading: linksLoading } = useQuery<AttributionLink[]>({
    queryKey: ["/api/sns/attribution-links"],
  });

  const addAccount = useMutation({
    mutationFn: () => apiRequest("POST", "/api/sns/accounts", { platform, accountId, accountName, accessToken }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sns/accounts"] });
      setAccountDialogOpen(false);
      setAccountId(""); setAccountName(""); setAccessToken("");
      toast({ title: "アカウントを登録しました" });
    },
    onError: (e: any) => toast({ title: "登録失敗", description: e.message, variant: "destructive" }),
  });

  const deleteAccount = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/sns/accounts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sns/accounts"] });
      toast({ title: "アカウントを削除しました" });
    },
    onError: () => toast({ title: "削除失敗", variant: "destructive" }),
  });

  const addLink = useMutation({
    mutationFn: () => apiRequest("POST", "/api/sns/attribution-links", {
      landingUrl, description: linkDescription || null,
      utmSource: utmSource || null, utmMedium: utmMedium || null, utmCampaign: utmCampaign || null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sns/attribution-links"] });
      setLinkDialogOpen(false);
      setLandingUrl(""); setLinkDescription(""); setUtmSource(""); setUtmMedium(""); setUtmCampaign("");
      toast({ title: "リンクを作成しました" });
    },
    onError: (e: any) => toast({ title: "作成失敗", description: e.message, variant: "destructive" }),
  });

  const deleteLink = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/sns/attribution-links/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sns/attribution-links"] });
      toast({ title: "リンクを削除しました" });
    },
    onError: () => toast({ title: "削除失敗", variant: "destructive" }),
  });

  const PlatformIcon = ({ platform }: { platform: string }) => {
    if (platform === "instagram") return <SiInstagram className="h-4 w-4 text-pink-500" />;
    if (platform === "facebook") return <SiFacebook className="h-4 w-4 text-blue-600" />;
    return null;
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">SNS連携設定</h1>
        <p className="text-muted-foreground">Instagram / Facebook アカウントを接続してSNS投稿とEC成果を紐付けます</p>
      </div>

      {/* 接続方法の案内 */}
      <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">アクセストークンの取得方法</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2 text-muted-foreground">
          <p>
            <strong>Instagram</strong>: Meta開発者ポータル（developers.facebook.com）でアプリを作成し、
            Instagram Graph APIのアクセストークンを発行してください。
          </p>
          <p>
            <strong>Facebook</strong>: 同じくMeta開発者ポータルでページアクセストークンを取得してください。
          </p>
          <a
            href="https://developers.facebook.com/docs/instagram-api/getting-started"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-600 hover:underline"
          >
            Meta開発者ドキュメントを開く <ExternalLink className="h-3 w-3" />
          </a>
        </CardContent>
      </Card>

      {/* SNSアカウント */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>接続済みアカウント</CardTitle>
              <CardDescription>SNSアカウントのアクセストークンを登録します</CardDescription>
            </div>
            <Dialog open={accountDialogOpen} onOpenChange={setAccountDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="button-add-account">
                  <Plus className="h-4 w-4 mr-1" /> アカウント追加
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>SNSアカウントを追加</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>プラットフォーム</Label>
                    <Select value={platform} onValueChange={setPlatform}>
                      <SelectTrigger data-testid="select-platform">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="instagram">Instagram</SelectItem>
                        <SelectItem value="facebook">Facebook</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>アカウントID</Label>
                    <Input
                      value={accountId}
                      onChange={e => setAccountId(e.target.value)}
                      placeholder="17841400000000000"
                      data-testid="input-account-id"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>アカウント名</Label>
                    <Input
                      value={accountName}
                      onChange={e => setAccountName(e.target.value)}
                      placeholder="@myshop_official"
                      data-testid="input-account-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>アクセストークン</Label>
                    <Input
                      type="password"
                      value={accessToken}
                      onChange={e => setAccessToken(e.target.value)}
                      placeholder="EAAxxxxxxxx..."
                      data-testid="input-access-token"
                    />
                    <p className="text-xs text-muted-foreground">暗号化して保存されます</p>
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => addAccount.mutate()}
                    disabled={addAccount.isPending || !platform || !accountId || !accountName || !accessToken}
                    data-testid="button-save-account"
                  >
                    {addAccount.isPending ? "登録中..." : "登録する"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {accountsLoading ? (
            <p className="text-sm text-muted-foreground">読み込み中...</p>
          ) : accounts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <div className="flex justify-center gap-4 mb-3">
                <SiInstagram className="h-8 w-8 text-pink-400" />
                <SiFacebook className="h-8 w-8 text-blue-400" />
              </div>
              <p className="text-sm">まだアカウントが接続されていません</p>
              <p className="text-xs">「アカウント追加」からSNSアカウントを登録してください</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>プラットフォーム</TableHead>
                  <TableHead>アカウント名</TableHead>
                  <TableHead>ステータス</TableHead>
                  <TableHead>最終同期</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map(account => (
                  <TableRow key={account.id} data-testid={`row-account-${account.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <PlatformIcon platform={account.platform} />
                        <span className="capitalize">{account.platform}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{account.accountName}</TableCell>
                    <TableCell>
                      <Badge variant={account.status === "active" ? "default" : "destructive"}>
                        {account.status === "active" ? "有効" : account.status === "error" ? "エラー" : "切断"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {account.lastSyncedAt ? new Date(account.lastSyncedAt).toLocaleString("ja-JP") : "未同期"}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteAccount.mutate(account.id)}
                        disabled={deleteAccount.isPending}
                        data-testid={`button-delete-account-${account.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* アトリビューションリンク */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>アトリビューションリンク</CardTitle>
              <CardDescription>SNS投稿とEC導線を紐付けるトラッキングリンクを管理します</CardDescription>
            </div>
            <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" data-testid="button-add-link">
                  <Link2 className="h-4 w-4 mr-1" /> リンク作成
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>アトリビューションリンクを作成</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>遷移先URL <span className="text-destructive">*</span></Label>
                    <Input
                      value={landingUrl}
                      onChange={e => setLandingUrl(e.target.value)}
                      placeholder="https://example.com/products/xxx"
                      data-testid="input-landing-url"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>メモ</Label>
                    <Input
                      value={linkDescription}
                      onChange={e => setLinkDescription(e.target.value)}
                      placeholder="春キャンペーン投稿用"
                      data-testid="input-link-description"
                    />
                  </div>
                  <Separator />
                  <p className="text-xs text-muted-foreground font-medium">UTMパラメータ（任意）</p>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">utm_source</Label>
                      <Input value={utmSource} onChange={e => setUtmSource(e.target.value)} placeholder="instagram" className="text-xs" data-testid="input-utm-source" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">utm_medium</Label>
                      <Input value={utmMedium} onChange={e => setUtmMedium(e.target.value)} placeholder="social" className="text-xs" data-testid="input-utm-medium" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">utm_campaign</Label>
                      <Input value={utmCampaign} onChange={e => setUtmCampaign(e.target.value)} placeholder="spring2026" className="text-xs" data-testid="input-utm-campaign" />
                    </div>
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => addLink.mutate()}
                    disabled={addLink.isPending || !landingUrl}
                    data-testid="button-save-link"
                  >
                    {addLink.isPending ? "作成中..." : "作成する"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {linksLoading ? (
            <p className="text-sm text-muted-foreground">読み込み中...</p>
          ) : links.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Link2 className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">リンクがまだありません</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>トラッキングコード</TableHead>
                  <TableHead>遷移先URL</TableHead>
                  <TableHead>メモ</TableHead>
                  <TableHead>クリック数</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {links.map(link => (
                  <TableRow key={link.id} data-testid={`row-link-${link.id}`}>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded font-mono">{link.trackingCode}</code>
                    </TableCell>
                    <TableCell className="text-sm max-w-xs truncate">
                      <a href={link.landingUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                        {link.landingUrl} <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{link.description || "—"}</TableCell>
                    <TableCell className="text-sm font-medium">{link.clickCount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteLink.mutate(link.id)}
                        disabled={deleteLink.isPending}
                        data-testid={`button-delete-link-${link.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
