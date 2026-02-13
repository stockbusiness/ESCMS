import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useUserRole } from "@/hooks/use-user-role";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { UserCog, Trash2, Loader2, ShieldAlert, Shield, User } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useState } from "react";
import { useLocation } from "wouter";
import type { OrganizationMember, User as UserType } from "@shared/schema";

type MemberWithUser = OrganizationMember & { user?: UserType };

function getRoleBadge(role: string) {
  switch (role) {
    case "system_admin":
      return <Badge variant="destructive" data-testid="badge-role-system-admin"><ShieldAlert className="h-3 w-3 mr-1" />システム管理者</Badge>;
    case "org_admin":
      return <Badge variant="default" data-testid="badge-role-org-admin"><Shield className="h-3 w-3 mr-1" />組織管理者</Badge>;
    default:
      return <Badge variant="secondary" data-testid="badge-role-member"><User className="h-3 w-3 mr-1" />メンバー</Badge>;
  }
}

function getRoleDescription(role: string) {
  switch (role) {
    case "system_admin":
      return "全システムの管理権限";
    case "org_admin":
      return "ストア・メンバー・プラグイン等の管理権限";
    default:
      return "データの閲覧・注文処理等の基本操作";
  }
}

export default function MembersPage() {
  const { user } = useAuth();
  const { isOrgAdmin, isLoading: roleLoading } = useUserRole();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteName, setConfirmDeleteName] = useState("");

  if (roleLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isOrgAdmin) {
    setLocation("/");
    return null;
  }

  const { data: members, isLoading } = useQuery<MemberWithUser[]>({
    queryKey: ["/api/org/members"],
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      const res = await apiRequest("PATCH", `/api/org/members/${id}/role`, { role });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/members"] });
      toast({ title: "ロールを更新しました" });
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error.message || "ロールの更新に失敗しました", variant: "destructive" });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/org/members/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/members"] });
      toast({ title: "メンバーを削除しました" });
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error.message || "メンバーの削除に失敗しました", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">メンバー管理</h1>
        <p className="text-muted-foreground text-sm mt-1">組織のメンバーとその権限を管理します</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5" />
            権限の説明
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              {getRoleBadge("org_admin")}
              <p className="text-sm text-muted-foreground mt-2">{getRoleDescription("org_admin")}</p>
              <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5 mt-1">
                <li>EC接続の追加・編集・削除</li>
                <li>メンバーの招待・権限変更</li>
                <li>プラグインの有効化・無効化</li>
                <li>APIキー・Webhookの管理</li>
                <li>自動処理ルール・メール通知の設定</li>
              </ul>
            </div>
            <div className="space-y-1">
              {getRoleBadge("member")}
              <p className="text-sm text-muted-foreground mt-2">{getRoleDescription("member")}</p>
              <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5 mt-1">
                <li>注文・顧客・出荷の閲覧</li>
                <li>注文ステータスの更新</li>
                <li>分析ダッシュボードの閲覧</li>
                <li>サポートへの問い合わせ</li>
              </ul>
            </div>
            <div className="space-y-1">
              {getRoleBadge("system_admin")}
              <p className="text-sm text-muted-foreground mt-2">{getRoleDescription("system_admin")}</p>
              <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5 mt-1">
                <li>全組織の管理</li>
                <li>ユーザーの作成・削除</li>
                <li>プラグインのシステム設定</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>メンバー一覧</CardTitle>
          <CardDescription>
            {members?.length || 0}名のメンバー
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>名前</TableHead>
                <TableHead>メールアドレス</TableHead>
                <TableHead>ロール</TableHead>
                <TableHead>参加日</TableHead>
                <TableHead className="w-[100px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members?.map((member) => {
                const isCurrentUser = member.userId === (user as any)?.id;
                const isSystemAdmin = member.role === "system_admin";
                const canModify = !isCurrentUser && !isSystemAdmin;

                return (
                  <TableRow key={member.id} data-testid={`row-member-${member.id}`}>
                    <TableCell className="font-medium" data-testid={`text-member-name-${member.id}`}>
                      {member.user?.lastName} {member.user?.firstName}
                      {isCurrentUser && (
                        <Badge variant="outline" className="ml-2 text-[10px] px-1.5 py-0">自分</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground" data-testid={`text-member-email-${member.id}`}>
                      {member.user?.email}
                    </TableCell>
                    <TableCell>
                      {canModify ? (
                        <Select
                          value={member.role}
                          onValueChange={(role) => updateRoleMutation.mutate({ id: member.id, role })}
                          data-testid={`select-member-role-${member.id}`}
                        >
                          <SelectTrigger className="w-[160px]" data-testid={`select-trigger-role-${member.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="member">メンバー</SelectItem>
                            <SelectItem value="org_admin">組織管理者</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        getRoleBadge(member.role)
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {member.createdAt ? format(new Date(member.createdAt), "yyyy/MM/dd", { locale: ja }) : "-"}
                    </TableCell>
                    <TableCell>
                      {canModify && (
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={removeMemberMutation.isPending}
                          onClick={() => {
                            setConfirmDeleteId(member.id);
                            setConfirmDeleteName(`${member.user?.lastName || ""} ${member.user?.firstName || ""}`);
                          }}
                          data-testid={`button-remove-member-${member.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!members || members.length === 0) && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    メンバーがいません
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!confirmDeleteId}
        onOpenChange={(open) => { if (!open) setConfirmDeleteId(null); }}
        title="メンバーを削除"
        description={`${confirmDeleteName} を組織から削除しますか？この操作は取り消せません。`}
        onConfirm={() => {
          if (confirmDeleteId) {
            removeMemberMutation.mutate(confirmDeleteId);
            setConfirmDeleteId(null);
          }
        }}
        variant="destructive"
      />
    </div>
  );
}
