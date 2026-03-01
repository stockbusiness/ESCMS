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
import { UserCog, Trash2, Loader2, ShieldAlert, Shield, User, Settings2, UserCheck, Eye, Pencil, KeyRound } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useState } from "react";
import { useLocation } from "wouter";
import type { OrganizationMember, User as UserType, StaffPageKey, StaffPermissionLevel, StaffPagePermission } from "@shared/schema";
import { staffPageKeys, staffPageLabels, staffPermissionLevelLabels } from "@shared/schema";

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
      return "指定された画面ごとに閲覧・編集・フルアクセスを設定可能";
    default:
      return "全画面の閲覧・注文処理等の基本操作";
  }
}

function getPermissionLevelIcon(level: StaffPermissionLevel) {
  switch (level) {
    case "view":
      return <Eye className="h-3 w-3" />;
    case "edit":
      return <Pencil className="h-3 w-3" />;
    case "full":
      return <KeyRound className="h-3 w-3" />;
  }
}

function getPermissionLevelBadgeVariant(level: StaffPermissionLevel): "secondary" | "default" | "destructive" {
  switch (level) {
    case "view":
      return "secondary";
    case "edit":
      return "default";
    case "full":
      return "destructive";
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
  const [pagePermissions, setPagePermissions] = useState<Record<StaffPageKey, StaffPermissionLevel>>({} as Record<StaffPageKey, StaffPermissionLevel>);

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
    mutationFn: async ({ id, role, allowedPages, pagePerms }: { id: string; role: string; allowedPages?: StaffPageKey[]; pagePerms?: StaffPagePermission[] }) => {
      const body: any = { role };
      if (role === "staff" && allowedPages) {
        body.allowedPages = allowedPages;
        body.pagePermissions = pagePerms || [];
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
    mutationFn: async ({ id, allowedPages, pagePerms }: { id: string; allowedPages: StaffPageKey[]; pagePerms: StaffPagePermission[] }) => {
      const res = await apiRequest("PATCH", `/api/org/members/${id}/allowed-pages`, { allowedPages, pagePermissions: pagePerms });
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

  const buildPagePermsFromState = (): StaffPagePermission[] => {
    return selectedPages.map(page => ({
      page,
      level: pagePermissions[page] || "view",
    }));
  };

  const loadPermissionsFromMember = (member: MemberWithUser) => {
    const existingPerms = (member as any).pagePermissions as StaffPagePermission[] | null;
    const existingPages = ((member as any).allowedPages as StaffPageKey[]) || [];
    const permMap: Record<string, StaffPermissionLevel> = {};
    if (existingPerms && Array.isArray(existingPerms)) {
      existingPerms.forEach(p => {
        permMap[p.page] = p.level;
      });
    }
    existingPages.forEach(page => {
      if (!permMap[page]) {
        permMap[page] = "view";
      }
    });
    return permMap as Record<StaffPageKey, StaffPermissionLevel>;
  };

  const handleRoleChange = (memberId: string, newRole: string) => {
    if (newRole === "staff") {
      const member = members?.find(m => m.id === memberId);
      if (member) {
        const currentPages = ((member as any).allowedPages as StaffPageKey[]) || ["dashboard"];
        setSelectedPages(currentPages);
        setPagePermissions(loadPermissionsFromMember(member));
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
    setPagePermissions(loadPermissionsFromMember(member));
    setEditingStaffMember(member);
    setPendingStaffRoleChange(null);
  };

  const handlePageToggle = (pageKey: StaffPageKey) => {
    setSelectedPages(prev => {
      if (prev.includes(pageKey)) {
        return prev.filter(p => p !== pageKey);
      } else {
        if (!pagePermissions[pageKey]) {
          setPagePermissions(prev => ({ ...prev, [pageKey]: "view" }));
        }
        return [...prev, pageKey];
      }
    });
  };

  const handlePermissionLevelChange = (pageKey: StaffPageKey, level: StaffPermissionLevel) => {
    setPagePermissions(prev => ({ ...prev, [pageKey]: level }));
  };

  const handleSavePages = () => {
    const pagePerms = buildPagePermsFromState();
    if (editingStaffMember && pendingStaffRoleChange) {
      updateRoleMutation.mutate(
        { id: editingStaffMember.id, role: "staff", allowedPages: selectedPages, pagePerms },
        { onSuccess: () => { setEditingStaffMember(null); setPendingStaffRoleChange(null); } }
      );
    } else if (editingStaffMember) {
      updateAllowedPagesMutation.mutate({ id: editingStaffMember.id, allowedPages: selectedPages, pagePerms });
    }
  };

  const handleCancelStaffDialog = () => {
    setPendingStaffRoleChange(null);
    setEditingStaffMember(null);
  };

  const handleSelectAllWithLevel = (level: StaffPermissionLevel) => {
    setSelectedPages([...staffPageKeys]);
    const newPerms: Record<string, StaffPermissionLevel> = {};
    staffPageKeys.forEach(key => { newPerms[key] = level; });
    setPagePermissions(newPerms as Record<StaffPageKey, StaffPermissionLevel>);
  };

  const getPermissionSummary = (member: MemberWithUser) => {
    const perms = (member as any).pagePermissions as StaffPagePermission[] | null;
    const pages = ((member as any).allowedPages as StaffPageKey[]) || [];
    if (!perms || perms.length === 0) {
      return { view: pages.length, edit: 0, full: 0, total: pages.length };
    }
    const summary = { view: 0, edit: 0, full: 0, total: pages.length };
    perms.forEach(p => {
      if (p.level === "view") summary.view++;
      else if (p.level === "edit") summary.edit++;
      else if (p.level === "full") summary.full++;
    });
    const counted = summary.view + summary.edit + summary.full;
    if (counted < pages.length) {
      summary.view += pages.length - counted;
    }
    return summary;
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
                <li>画面ごとに閲覧のみ・編集可・フルアクセスを選択</li>
                <li>フルアクセスは削除操作も含む</li>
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
                const permSummary = member.role === "staff" ? getPermissionSummary(member) : null;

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
                      {member.role === "staff" && permSummary ? (
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1" data-testid={`text-page-count-${member.id}`}>
                            <span className="text-xs text-muted-foreground">{permSummary.total}画面</span>
                            {permSummary.view > 0 && (
                              <Badge variant="secondary" className="text-[10px] px-1 py-0 gap-0.5">
                                <Eye className="h-2.5 w-2.5" />{permSummary.view}
                              </Badge>
                            )}
                            {permSummary.edit > 0 && (
                              <Badge variant="default" className="text-[10px] px-1 py-0 gap-0.5">
                                <Pencil className="h-2.5 w-2.5" />{permSummary.edit}
                              </Badge>
                            )}
                            {permSummary.full > 0 && (
                              <Badge variant="destructive" className="text-[10px] px-1 py-0 gap-0.5">
                                <KeyRound className="h-2.5 w-2.5" />{permSummary.full}
                              </Badge>
                            )}
                          </div>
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5" />
              スタッフ権限設定
            </DialogTitle>
          </DialogHeader>
          {editingStaffMember && (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {editingStaffMember.user?.lastName} {editingStaffMember.user?.firstName}
                </span>{" "}
                のアクセス画面と権限レベルを設定してください
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground border rounded-md p-2">
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 gap-1">
                  <Eye className="h-2.5 w-2.5" />閲覧のみ
                </Badge>
                <Badge variant="default" className="text-[10px] px-1.5 py-0 gap-1">
                  <Pencil className="h-2.5 w-2.5" />編集可
                </Badge>
                <Badge variant="destructive" className="text-[10px] px-1.5 py-0 gap-1">
                  <KeyRound className="h-2.5 w-2.5" />フルアクセス
                </Badge>
              </div>
              <div className="grid gap-1 max-h-[400px] overflow-y-auto">
                {staffPageKeys.map((pageKey) => {
                  const isSelected = selectedPages.includes(pageKey);
                  const currentLevel = pagePermissions[pageKey] || "view";
                  return (
                    <div
                      key={pageKey}
                      className={`flex items-center gap-3 p-2 rounded-md transition-colors ${isSelected ? "bg-muted/50" : ""}`}
                      data-testid={`permission-row-${pageKey}`}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => handlePageToggle(pageKey)}
                        data-testid={`checkbox-page-${pageKey}`}
                      />
                      <span className="text-sm flex-1 min-w-0">{staffPageLabels[pageKey]}</span>
                      {isSelected && (
                        <Select
                          value={currentLevel}
                          onValueChange={(val) => handlePermissionLevelChange(pageKey, val as StaffPermissionLevel)}
                          data-testid={`select-permission-${pageKey}`}
                        >
                          <SelectTrigger className="w-[130px] h-7 text-xs" data-testid={`select-trigger-permission-${pageKey}`}>
                            <div className="flex items-center gap-1">
                              {getPermissionLevelIcon(currentLevel)}
                              <SelectValue />
                            </div>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="view">
                              <div className="flex items-center gap-1.5">
                                <Eye className="h-3 w-3" />閲覧のみ
                              </div>
                            </SelectItem>
                            <SelectItem value="edit">
                              <div className="flex items-center gap-1.5">
                                <Pencil className="h-3 w-3" />編集可
                              </div>
                            </SelectItem>
                            <SelectItem value="full">
                              <div className="flex items-center gap-1.5">
                                <KeyRound className="h-3 w-3" />フルアクセス
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSelectAllWithLevel("view")}
                  data-testid="button-select-all-view"
                >
                  全て閲覧のみ
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSelectAllWithLevel("edit")}
                  data-testid="button-select-all-edit"
                >
                  全て編集可
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedPages([]);
                    setPagePermissions({} as Record<StaffPageKey, StaffPermissionLevel>);
                  }}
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
              disabled={updateAllowedPagesMutation.isPending || updateRoleMutation.isPending}
              data-testid="button-save-pages"
            >
              {(updateAllowedPagesMutation.isPending || updateRoleMutation.isPending) ? (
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
