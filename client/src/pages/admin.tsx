import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Building2, Users, Plus, Trash2, Edit, UserPlus, Shield, ShieldAlert, User, Eye } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import type { Organization, User as UserType, OrganizationMember } from "@shared/schema";

type MemberWithUser = OrganizationMember & { user?: UserType };

function AdminPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [showNewOrgDialog, setShowNewOrgDialog] = useState(false);
  const [showAddMemberDialog, setShowAddMemberDialog] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgDescription, setNewOrgDescription] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState("member");
  const [showNewUserDialog, setShowNewUserDialog] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserFirstName, setNewUserFirstName] = useState("");
  const [newUserLastName, setNewUserLastName] = useState("");
  
  // Edit organization state
  const [showEditOrgDialog, setShowEditOrgDialog] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [editOrgName, setEditOrgName] = useState("");
  const [editOrgDescription, setEditOrgDescription] = useState("");
  
  // Edit/View user state
  const [showEditUserDialog, setShowEditUserDialog] = useState(false);
  const [showViewUserDialog, setShowViewUserDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserFirstName, setEditUserFirstName] = useState("");
  const [editUserLastName, setEditUserLastName] = useState("");
  const [editUserPassword, setEditUserPassword] = useState("");

  const { data: isAdminData, isLoading: adminCheckLoading } = useQuery<{ isSystemAdmin: boolean }>({
    queryKey: ["/api/user/is-admin"],
    enabled: !!user,
    staleTime: 30 * 1000,
    retry: 1,
    queryFn: async () => {
      const res = await fetch("/api/user/is-admin", {
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 401) {
          return { isSystemAdmin: false };
        }
        throw new Error("Failed to check admin status");
      }
      return res.json();
    },
  });

  const isSystemAdmin = isAdminData?.isSystemAdmin === true;

  const { data: organizations = [], isLoading: orgsLoading } = useQuery<Organization[]>({
    queryKey: ["/api/admin/organizations"],
    enabled: isSystemAdmin,
    staleTime: 30 * 1000,
  });

  const { data: users = [], isLoading: usersLoading } = useQuery<UserType[]>({
    queryKey: ["/api/admin/users"],
    enabled: isSystemAdmin,
    staleTime: 30 * 1000,
  });

  const { data: members = [], isLoading: membersLoading } = useQuery<MemberWithUser[]>({
    queryKey: ["/api/admin/organizations", selectedOrgId, "members"],
    enabled: !!selectedOrgId && isSystemAdmin,
    staleTime: 30 * 1000,
  });

  const createOrgMutation = useMutation({
    mutationFn: async (data: { name: string; description?: string }) => {
      const res = await apiRequest("POST", "/api/admin/organizations", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations"] });
      setShowNewOrgDialog(false);
      setNewOrgName("");
      setNewOrgDescription("");
      toast({ title: "組織を作成しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "組織の作成に失敗しました", variant: "destructive" });
    },
  });

  const deleteOrgMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/organizations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations"] });
      if (selectedOrgId) setSelectedOrgId(null);
      toast({ title: "組織を削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "組織の削除に失敗しました", variant: "destructive" });
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: async (data: { userId: string; role: string }) => {
      const res = await apiRequest("POST", `/api/admin/organizations/${selectedOrgId}/members`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations", selectedOrgId, "members"] });
      setShowAddMemberDialog(false);
      setSelectedUserId("");
      setSelectedRole("member");
      toast({ title: "メンバーを追加しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "メンバーの追加に失敗しました", variant: "destructive" });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/members/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations", selectedOrgId, "members"] });
      toast({ title: "メンバーを削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "メンバーの削除に失敗しました", variant: "destructive" });
    },
  });

  const updateMemberRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/members/${id}/role`, { role });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations", selectedOrgId, "members"] });
      toast({ title: "権限を更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "権限の更新に失敗しました", variant: "destructive" });
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: { email: string; password: string; firstName: string; lastName: string }) => {
      const res = await apiRequest("POST", "/api/admin/users", data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "ユーザーの作成に失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setShowNewUserDialog(false);
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserFirstName("");
      setNewUserLastName("");
      toast({ title: "ユーザーを作成しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  // Update organization mutation
  const updateOrgMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; description?: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/organizations/${data.id}`, { name: data.name, description: data.description });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "組織の更新に失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations"] });
      setShowEditOrgDialog(false);
      setEditingOrg(null);
      toast({ title: "組織を更新しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async (data: { id: string; email?: string; firstName?: string; lastName?: string; password?: string }) => {
      const updateData: Record<string, string> = {};
      if (data.email) updateData.email = data.email;
      if (data.firstName) updateData.firstName = data.firstName;
      if (data.lastName) updateData.lastName = data.lastName;
      if (data.password) updateData.password = data.password;
      
      const res = await apiRequest("PATCH", `/api/admin/users/${data.id}`, updateData);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "ユーザーの更新に失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setShowEditUserDialog(false);
      setEditingUser(null);
      setEditUserPassword("");
      toast({ title: "ユーザーを更新しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/admin/users/${id}`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "ユーザーの削除に失敗しました");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "ユーザーを削除しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  // Cleanup mock data mutation
  const cleanupMockDataMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", "/api/admin/cleanup-mock-data");
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "モックデータの削除に失敗しました");
      }
      return res.json();
    },
    onSuccess: (data: { deletedCount: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: `${data.deletedCount}件のモックデータを削除しました` });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  // Helper functions
  const openEditOrgDialog = (org: Organization) => {
    setEditingOrg(org);
    setEditOrgName(org.name);
    setEditOrgDescription(org.description || "");
    setShowEditOrgDialog(true);
  };

  const openEditUserDialog = (u: UserType) => {
    setEditingUser(u);
    setEditUserEmail(u.email);
    setEditUserFirstName(u.firstName || "");
    setEditUserLastName(u.lastName || "");
    setEditUserPassword("");
    setShowEditUserDialog(true);
  };

  const openViewUserDialog = (u: UserType) => {
    setEditingUser(u);
    setShowViewUserDialog(true);
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-full">
        <Card>
          <CardHeader>
            <CardTitle>ログインが必要です</CardTitle>
            <CardDescription>この機能を利用するにはログインしてください</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (adminCheckLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground">権限を確認中...</div>
      </div>
    );
  }

  if (!isSystemAdmin) {
    return (
      <div className="flex items-center justify-center h-full">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-destructive" />
              アクセス権限がありません
            </CardTitle>
            <CardDescription>この機能はシステム管理者のみ利用可能です</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "system_admin":
        return <Badge variant="destructive" className="gap-1"><ShieldAlert className="w-3 h-3" />システム管理者</Badge>;
      case "org_admin":
        return <Badge variant="default" className="gap-1"><Shield className="w-3 h-3" />組織管理者</Badge>;
      default:
        return <Badge variant="secondary" className="gap-1"><User className="w-3 h-3" />メンバー</Badge>;
    }
  };

  const selectedOrg = organizations.find(o => o.id === selectedOrgId);

  return (
    <div className="h-full overflow-auto p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-admin-title">
            <Shield className="w-6 h-6" />
            管理者ダッシュボード
          </h1>
          <p className="text-muted-foreground">組織とユーザーの管理</p>
        </div>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => cleanupMockDataMutation.mutate()}
          disabled={cleanupMockDataMutation.isPending}
          data-testid="button-cleanup-mock-data"
        >
          <Trash2 className="w-4 h-4 mr-1" />
          {cleanupMockDataMutation.isPending ? "削除中..." : "モックデータ削除"}
        </Button>
      </div>

      <Tabs defaultValue="organizations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="organizations" className="gap-2" data-testid="tab-organizations">
            <Building2 className="w-4 h-4" />
            組織管理
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-2" data-testid="tab-users">
            <Users className="w-4 h-4" />
            ユーザー一覧
          </TabsTrigger>
        </TabsList>

        <TabsContent value="organizations" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <div>
                  <CardTitle className="text-lg">組織一覧</CardTitle>
                  <CardDescription>{organizations.length}件の組織</CardDescription>
                </div>
                <Dialog open={showNewOrgDialog} onOpenChange={setShowNewOrgDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-add-organization">
                      <Plus className="w-4 h-4 mr-1" />
                      新規作成
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>新しい組織を作成</DialogTitle>
                      <DialogDescription>クライアント企業の情報を入力してください</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="org-name">組織名</Label>
                        <Input
                          id="org-name"
                          placeholder="株式会社サンプル"
                          value={newOrgName}
                          onChange={(e) => setNewOrgName(e.target.value)}
                          data-testid="input-org-name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="org-description">説明（任意）</Label>
                        <Textarea
                          id="org-description"
                          placeholder="組織の説明..."
                          value={newOrgDescription}
                          onChange={(e) => setNewOrgDescription(e.target.value)}
                          data-testid="input-org-description"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowNewOrgDialog(false)}>
                        キャンセル
                      </Button>
                      <Button
                        onClick={() => createOrgMutation.mutate({ name: newOrgName, description: newOrgDescription || undefined })}
                        disabled={!newOrgName.trim() || createOrgMutation.isPending}
                        data-testid="button-submit-org"
                      >
                        作成
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {orgsLoading ? (
                  <div className="text-center py-8 text-muted-foreground">読み込み中...</div>
                ) : organizations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">組織がありません</div>
                ) : (
                  <div className="space-y-2">
                    {organizations.map((org) => (
                      <div
                        key={org.id}
                        className={`p-3 rounded-md border cursor-pointer transition-colors ${
                          selectedOrgId === org.id ? "border-primary bg-accent/50" : "hover-elevate"
                        }`}
                        onClick={() => setSelectedOrgId(org.id)}
                        data-testid={`org-item-${org.id}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium">{org.name}</span>
                            {!org.isActive && <Badge variant="secondary">無効</Badge>}
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditOrgDialog(org);
                              }}
                              data-testid={`button-edit-org-${org.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`「${org.name}」を削除しますか？この操作は取り消せません。`)) {
                                  deleteOrgMutation.mutate(org.id);
                                }
                              }}
                              data-testid={`button-delete-org-${org.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        {org.description && (
                          <p className="text-sm text-muted-foreground mt-1 ml-6">{org.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <div>
                  <CardTitle className="text-lg">
                    {selectedOrg ? `${selectedOrg.name} のメンバー` : "メンバー管理"}
                  </CardTitle>
                  <CardDescription>
                    {selectedOrg ? `${members.length}名のメンバー` : "組織を選択してください"}
                  </CardDescription>
                </div>
                {selectedOrg && (
                  <Dialog open={showAddMemberDialog} onOpenChange={setShowAddMemberDialog}>
                    <DialogTrigger asChild>
                      <Button size="sm" data-testid="button-add-member">
                        <UserPlus className="w-4 h-4 mr-1" />
                        追加
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>メンバーを追加</DialogTitle>
                        <DialogDescription>「{selectedOrg.name}」に新しいメンバーを追加します</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>ユーザー</Label>
                          <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                            <SelectTrigger data-testid="select-user">
                              <SelectValue placeholder="ユーザーを選択" />
                            </SelectTrigger>
                            <SelectContent>
                              {users
                                .filter(u => !members.some(m => m.userId === u.id))
                                .map((u) => (
                                  <SelectItem key={u.id} value={u.id}>
                                    {u.firstName} {u.lastName} ({u.email})
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>権限</Label>
                          <Select value={selectedRole} onValueChange={setSelectedRole}>
                            <SelectTrigger data-testid="select-role">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="member">メンバー</SelectItem>
                              <SelectItem value="org_admin">組織管理者</SelectItem>
                              <SelectItem value="system_admin">システム管理者</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowAddMemberDialog(false)}>
                          キャンセル
                        </Button>
                        <Button
                          onClick={() => addMemberMutation.mutate({ userId: selectedUserId, role: selectedRole })}
                          disabled={!selectedUserId || addMemberMutation.isPending}
                          data-testid="button-submit-member"
                        >
                          追加
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </CardHeader>
              <CardContent>
                {!selectedOrg ? (
                  <div className="text-center py-8 text-muted-foreground">
                    左側のリストから組織を選択してください
                  </div>
                ) : membersLoading ? (
                  <div className="text-center py-8 text-muted-foreground">読み込み中...</div>
                ) : members.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">メンバーがいません</div>
                ) : (
                  <div className="space-y-2">
                    {members.map((member) => (
                      <div
                        key={member.id}
                        className="p-3 rounded-md border flex items-center justify-between gap-2"
                        data-testid={`member-item-${member.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                            <User className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div>
                            <div className="font-medium">
                              {member.user?.firstName} {member.user?.lastName}
                            </div>
                            <div className="text-sm text-muted-foreground">{member.user?.email}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select
                            value={member.role}
                            onValueChange={(role) => updateMemberRoleMutation.mutate({ id: member.id, role })}
                          >
                            <SelectTrigger className="w-[160px]" data-testid={`select-member-role-${member.id}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="member">メンバー</SelectItem>
                              <SelectItem value="org_admin">組織管理者</SelectItem>
                              <SelectItem value="system_admin">システム管理者</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              if (confirm("このメンバーを削除しますか？")) {
                                removeMemberMutation.mutate(member.id);
                              }
                            }}
                            data-testid={`button-remove-member-${member.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <div>
                <CardTitle className="text-lg">登録ユーザー一覧</CardTitle>
                <CardDescription>{users.length}名のユーザー</CardDescription>
              </div>
              <Dialog open={showNewUserDialog} onOpenChange={setShowNewUserDialog}>
                <DialogTrigger asChild>
                  <Button size="sm" data-testid="button-add-user">
                    <Plus className="w-4 h-4 mr-1" />
                    ユーザー作成
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>新しいユーザーを作成</DialogTitle>
                    <DialogDescription>ユーザー情報を入力してください</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="user-lastName">姓</Label>
                        <Input
                          id="user-lastName"
                          placeholder="山田"
                          value={newUserLastName}
                          onChange={(e) => setNewUserLastName(e.target.value)}
                          data-testid="input-user-lastName"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="user-firstName">名</Label>
                        <Input
                          id="user-firstName"
                          placeholder="太郎"
                          value={newUserFirstName}
                          onChange={(e) => setNewUserFirstName(e.target.value)}
                          data-testid="input-user-firstName"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="user-email">メールアドレス</Label>
                      <Input
                        id="user-email"
                        type="email"
                        placeholder="email@example.com"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        data-testid="input-user-email"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="user-password">パスワード</Label>
                      <Input
                        id="user-password"
                        type="password"
                        placeholder="8文字以上"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        data-testid="input-user-password"
                      />
                    </div>
                  </div>
                  <DialogFooter className="flex-col sm:flex-row gap-2">
                    <div className="text-xs text-muted-foreground mr-auto space-y-1">
                      <p>姓: {newUserLastName.length}文字 / 名: {newUserFirstName.length}文字 / メール: {newUserEmail.length}文字 / パスワード: {newUserPassword.length}文字</p>
                      {newUserPassword.length > 0 && newUserPassword.length < 8 && (
                        <p className="text-destructive">パスワードは8文字以上必要です</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => setShowNewUserDialog(false)}>
                        キャンセル
                      </Button>
                      <Button
                        onClick={() => createUserMutation.mutate({
                          email: newUserEmail,
                          password: newUserPassword,
                          firstName: newUserFirstName,
                          lastName: newUserLastName,
                        })}
                        disabled={!newUserEmail.trim() || !newUserPassword.trim() || !newUserFirstName.trim() || !newUserLastName.trim() || newUserPassword.length < 8 || createUserMutation.isPending}
                        data-testid="button-submit-user"
                      >
                        {createUserMutation.isPending ? "作成中..." : "作成"}
                      </Button>
                    </div>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="text-center py-8 text-muted-foreground">読み込み中...</div>
              ) : users.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">ユーザーがいません</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>名前</TableHead>
                      <TableHead>メールアドレス</TableHead>
                      <TableHead>登録日</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id} data-testid={`user-row-${u.id}`}>
                        <TableCell className="font-medium">
                          {u.firstName} {u.lastName}
                        </TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>
                          {u.createdAt && format(new Date(u.createdAt), "yyyy/MM/dd", { locale: ja })}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openViewUserDialog(u)}
                              data-testid={`button-view-user-${u.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditUserDialog(u)}
                              data-testid={`button-edit-user-${u.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                if (confirm(`「${u.firstName} ${u.lastName}」を削除しますか？この操作は取り消せません。`)) {
                                  deleteUserMutation.mutate(u.id);
                                }
                              }}
                              data-testid={`button-delete-user-${u.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Organization Dialog */}
      <Dialog open={showEditOrgDialog} onOpenChange={setShowEditOrgDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>組織を編集</DialogTitle>
            <DialogDescription>組織情報を更新します</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-org-name">組織名</Label>
              <Input
                id="edit-org-name"
                value={editOrgName}
                onChange={(e) => setEditOrgName(e.target.value)}
                data-testid="input-edit-org-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-org-description">説明（任意）</Label>
              <Textarea
                id="edit-org-description"
                value={editOrgDescription}
                onChange={(e) => setEditOrgDescription(e.target.value)}
                data-testid="input-edit-org-description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditOrgDialog(false)}>
              キャンセル
            </Button>
            <Button
              onClick={() => editingOrg && updateOrgMutation.mutate({ id: editingOrg.id, name: editOrgName, description: editOrgDescription || undefined })}
              disabled={!editOrgName.trim() || updateOrgMutation.isPending}
              data-testid="button-submit-edit-org"
            >
              {updateOrgMutation.isPending ? "更新中..." : "更新"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View User Dialog */}
      <Dialog open={showViewUserDialog} onOpenChange={setShowViewUserDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ユーザー詳細</DialogTitle>
            <DialogDescription>ユーザー情報を表示しています</DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">姓</Label>
                  <p className="font-medium">{editingUser.lastName || "-"}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">名</Label>
                  <p className="font-medium">{editingUser.firstName || "-"}</p>
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground">メールアドレス</Label>
                <p className="font-medium">{editingUser.email}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">ユーザーID</Label>
                <p className="font-medium text-xs text-muted-foreground">{editingUser.id}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">登録日</Label>
                <p className="font-medium">
                  {editingUser.createdAt ? format(new Date(editingUser.createdAt), "yyyy/MM/dd HH:mm", { locale: ja }) : "-"}
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowViewUserDialog(false)}>
              閉じる
            </Button>
            <Button onClick={() => {
              setShowViewUserDialog(false);
              if (editingUser) openEditUserDialog(editingUser);
            }} data-testid="button-view-to-edit-user">
              編集する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={showEditUserDialog} onOpenChange={setShowEditUserDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ユーザーを編集</DialogTitle>
            <DialogDescription>ユーザー情報を更新します</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-user-lastName">姓</Label>
                <Input
                  id="edit-user-lastName"
                  value={editUserLastName}
                  onChange={(e) => setEditUserLastName(e.target.value)}
                  data-testid="input-edit-user-lastName"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-user-firstName">名</Label>
                <Input
                  id="edit-user-firstName"
                  value={editUserFirstName}
                  onChange={(e) => setEditUserFirstName(e.target.value)}
                  data-testid="input-edit-user-firstName"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-user-email">メールアドレス</Label>
              <Input
                id="edit-user-email"
                type="email"
                value={editUserEmail}
                onChange={(e) => setEditUserEmail(e.target.value)}
                data-testid="input-edit-user-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-user-password">新しいパスワード（変更する場合のみ）</Label>
              <Input
                id="edit-user-password"
                type="password"
                placeholder="8文字以上"
                value={editUserPassword}
                onChange={(e) => setEditUserPassword(e.target.value)}
                data-testid="input-edit-user-password"
              />
              {editUserPassword.length > 0 && editUserPassword.length < 8 && (
                <p className="text-sm text-destructive">パスワードは8文字以上必要です</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditUserDialog(false)}>
              キャンセル
            </Button>
            <Button
              onClick={() => editingUser && updateUserMutation.mutate({
                id: editingUser.id,
                email: editUserEmail,
                firstName: editUserFirstName,
                lastName: editUserLastName,
                password: editUserPassword || undefined,
              })}
              disabled={!editUserEmail.trim() || !editUserFirstName.trim() || !editUserLastName.trim() || (editUserPassword.length > 0 && editUserPassword.length < 8) || updateUserMutation.isPending}
              data-testid="button-submit-edit-user"
            >
              {updateUserMutation.isPending ? "更新中..." : "更新"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminPage;
