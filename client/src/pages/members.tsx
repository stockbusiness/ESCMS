import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useUserRole } from "@/hooks/use-user-role";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { UserCog, Trash2, Loader2, ShieldAlert, Shield, User, Settings2, UserCheck } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useState } from "react";
import { useLocation } from "wouter";
import type { OrganizationMember, User as UserType, StaffPageKey } from "@shared/schema";
import { staffPageKeys, staffPageLabels } from "@shared/schema";

type MemberWithUser = OrganizationMember & { user?: UserType };

function getRoleBadge(role: string) {
  switch (role) {
    case "system_admin":
      return <Badge variant="destructive" data-testid="badge-role-system-admin"><ShieldAlert className="h-3 w-3 mr-1" />システム管理者</Badge>;
    case "org_admin":
      return <Badge variant="default" data-testid="badge-role-org-admin"><Shield className="h-3 w-3 mr-1" />組織管理者</Badge>;
    case "staff":
      return <Badge variant="outline" data-testid="badge-role-staff"><UserCheck className="h-3 w-3 mr-1" />スタッフ</Badge>;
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
    case "staff":
      return "指定された画面のみ閲覧可能（読み取り専用）";
    default:
      return "全画面の閲覧・注文処理等の基本操作";
  }
}

export default function MembersPage() {
  const { user } = useAuth();
  const { isOrgAdmin, isLoading: roleLoading } = useUserRole();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteName, setConfirmDeleteName] = useState("");
  const [editingStaffMember, setEditingStaffMember] = useState<MemberWithUser | null>(null);
  const [selectedPages, setSelectedPages] = useState<StaffPageKey[]>([]);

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
    mutationFn: async ({ id, role, allowedPages }: { id: string; role: string; allowedPages?: StaffPageKey[] }) => {
      const body: any = { role };
      if (role === "staff" && allowedPages) {
        body.allowedPages = allowedPages;
      }
      const res = await apiRequest("PATCH", `/api/org/members/${id}/role`, body);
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

  const updateAllowedPagesMutation = useMutation({
    mutationFn: async ({ id, allowedPages }: { id: string; allowedPages: StaffPageKey[] }) => {
      const res = await apiRequest("PATCH", `/api/org/members/${id}/allowed-pages`, { allowedPages });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/members"] });
      toast({ title: "ページ権限を更新しました" });
      setEditingStaffMember(null);
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error.message || "ページ権限の更新に失敗しました", variant: "destructive" });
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

  const [pendingStaffRoleChange, setPendingStaffRoleChange] = useState<string | null>(null);

  const handleRoleChange = (memberId: string, newRole: string) => {
    if (newRole === "staff") {
      const member = members?.find(m => m.id === memberId);
      if (member) {
        const currentPages = ((member as any).allowedPages as StaffPageKey[]) || ["dashboard"];
        setSelectedPages(currentPages);
        setEditingStaffMember(member);
        setPendingStaffRoleChange(memberId);
      }
    } else {
      updateRoleMutation.mutate({ id: memberId, role: newRole });
    }
  };

  const handleOpenPageSettings = (member: MemberWithUser) => {
    const currentPages = ((member as any).allowedPages as StaffPageKey[]) || [];
    setSelectedPages([...currentPages]);
    setEditingStaffMember(member);
    setPendingStaffRoleChange(null);
  };

  const handlePageToggle = (pageKey: StaffPageKey) => {
    setSelectedPages(prev =>
      prev.includes(pageKey)
        ? prev.filter(p => p !== pageKey)
        : [...prev, pageKey]
    );
  };

  const handleSavePages = () => {
    if (editingStaffMember && pendingStaffRoleChange) {
      updateRoleMutation.mutate(
        { id: editingStaffMember.id, role: "staff", allowedPages: selectedPages },
        { onSuccess: () => { setEditingStaffMember(null); setPendingStaffRoleChange(null); } }
      );
    } else if (editingStaffMember) {
      updateAllowedPagesMutation.mutate({ id: editingStaffMember.id, allowedPages: selectedPages });
    }
  };

  const handleCancelStaffDialog = () => {
    setPendingStaffRoleChange(null);
    setEditingStaffMember(null);
  };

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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
              {getRoleBadge("staff")}
              <p className="text-sm text-muted-foreground mt-2">{getRoleDescription("staff")}</p>
              <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5 mt-1">
                <li>管理者が指定した画面のみアクセス可能</li>
                <li>データの閲覧のみ（編集不可）</li>
                <li>アクセス画面は個別に設定可能</li>
              </ul>
            </div>
            <div className="space-y-1">
              {getRoleBadge("member")}
              <p className="text-sm text-muted-foreground mt-2">{getRoleDescription("member")}</p>
              <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5 mt-1">
                <li>全画面の閲覧が可能</li>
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
                <TableHead>アクセス権限</TableHead>
                <TableHead>参加日</TableHead>
                <TableHead className="w-[100px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members?.map((member) => {
                const isCurrentUser = member.userId === (user as any)?.id;
                const isSystemAdmin = member.role === "system_admin";
                const canModify = !isCurrentUser && !isSystemAdmin;
                const memberAllowedPages = ((member as any).allowedPages as StaffPageKey[]) || [];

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
                          onValueChange={(role) => handleRoleChange(member.id, role)}
                          data-testid={`select-member-role-${member.id}`}
                        >
                          <SelectTrigger className="w-[160px]" data-testid={`select-trigger-role-${member.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="member">メンバー</SelectItem>
                            <SelectItem value="staff">スタッフ</SelectItem>
                            <SelectItem value="org_admin">組織管理者</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        getRoleBadge(member.role)
                      )}
                    </TableCell>
                    <TableCell>
                      {member.role === "staff" ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground" data-testid={`text-page-count-${member.id}`}>
                            {memberAllowedPages.length}画面
                          </span>
                          {canModify && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenPageSettings(member)}
                              data-testid={`button-edit-pages-${member.id}`}
                            >
                              <Settings2 className="h-3 w-3 mr-1" />
                              設定
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {member.role === "org_admin" || member.role === "system_admin" ? "全画面" : "全画面（閲覧）"}
                        </span>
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
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    メンバーがいません
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editingStaffMember} onOpenChange={(open) => { if (!open) handleCancelStaffDialog(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5" />
              スタッフ画面アクセス設定
            </DialogTitle>
          </DialogHeader>
          {editingStaffMember && (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {editingStaffMember.user?.lastName} {editingStaffMember.user?.firstName}
                </span>{" "}
                がアクセスできる画面を選択してください
              </div>
              <div className="grid gap-2 max-h-[400px] overflow-y-auto">
                {staffPageKeys.map((pageKey) => (
                  <label
                    key={pageKey}
                    className="flex items-center gap-3 p-2 rounded-md hover-elevate cursor-pointer"
                    data-testid={`checkbox-page-${pageKey}`}
                  >
                    <Checkbox
                      checked={selectedPages.includes(pageKey)}
                      onCheckedChange={() => handlePageToggle(pageKey)}
                    />
                    <span className="text-sm">{staffPageLabels[pageKey]}</span>
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedPages([...staffPageKeys])}
                  data-testid="button-select-all-pages"
                >
                  すべて選択
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedPages([])}
                  data-testid="button-deselect-all-pages"
                >
                  すべて解除
                </Button>
                <span className="text-xs text-muted-foreground ml-auto">{selectedPages.length}画面選択中</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={handleCancelStaffDialog} data-testid="button-cancel-pages">
              キャンセル
            </Button>
            <Button
              onClick={handleSavePages}
              disabled={updateAllowedPagesMutation.isPending}
              data-testid="button-save-pages"
            >
              {updateAllowedPagesMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : null}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
