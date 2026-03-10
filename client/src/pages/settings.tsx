import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Lock, User, Mail, Loader2, Building2, Server, CheckCircle2 } from "lucide-react";

const profileSchema = z.object({
  lastName: z.string().max(50).optional(),
  firstName: z.string().max(50).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "現在のパスワードを入力してください"),
  newPassword: z.string().min(8, "新しいパスワードは8文字以上で入力してください"),
  confirmPassword: z.string().min(1, "確認用パスワードを入力してください"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "新しいパスワードが一致しません",
  path: ["confirmPassword"],
});

const orgSettingsSchema = z.object({
  name: z.string().min(1, "組織名は必須です").max(100),
  description: z.string().max(500).optional(),
});

const smtpSchema = z.object({
  host: z.string().min(1, "ホスト名は必須です"),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.boolean(),
  username: z.string().min(1, "ユーザー名は必須です"),
  password: z.string().optional(),
  fromEmail: z.string().email("正しいメールアドレスを入力してください"),
  fromName: z.string().optional(),
  isActive: z.boolean(),
});

type ProfileValues = z.infer<typeof profileSchema>;
type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
type OrgSettingsValues = z.infer<typeof orgSettingsSchema>;
type SmtpValues = z.infer<typeof smtpSchema>;

interface OrgSettingsData {
  id: string;
  name: string;
  description?: string | null;
}

interface SmtpSettingsData {
  id?: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromEmail: string;
  fromName?: string;
  isActive: boolean;
}

function AccountTab() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [editingProfile, setEditingProfile] = useState(false);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      lastName: user?.lastName || "",
      firstName: user?.firstName || "",
    },
  });

  const profileMutation = useMutation({
    mutationFn: async (data: ProfileValues) => {
      const res = await apiRequest("PATCH", "/api/auth/profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "プロフィールを更新しました" });
      setEditingProfile(false);
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const passwordForm = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const passwordMutation = useMutation({
    mutationFn: async (data: ChangePasswordValues) => {
      return apiRequest("POST", "/api/auth/change-password", data);
    },
    onSuccess: () => {
      toast({ title: "パスワードを変更しました", description: "新しいパスワードでログインできます" });
      passwordForm.reset();
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message || "パスワードの変更に失敗しました", variant: "destructive" });
    },
  });

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4" />
            アカウント情報
          </CardTitle>
          <CardDescription>名前・メールアドレスの確認と変更</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!editingProfile ? (
            <>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5" /> メールアドレス
                </p>
                <p className="font-medium" data-testid="text-user-email">{user?.email}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <User className="h-3.5 w-3.5" /> 名前
                </p>
                <p className="font-medium" data-testid="text-user-name">
                  {user?.lastName || ""} {user?.firstName || ""}
                  {!user?.lastName && !user?.firstName && (
                    <span className="text-muted-foreground text-sm">（未設定）</span>
                  )}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setEditingProfile(true)} data-testid="button-edit-profile">
                名前を変更
              </Button>
            </>
          ) : (
            <Form {...profileForm}>
              <form onSubmit={profileForm.handleSubmit(d => profileMutation.mutate(d))} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={profileForm.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>姓</FormLabel>
                        <FormControl>
                          <Input placeholder="山田" data-testid="input-last-name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={profileForm.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>名</FormLabel>
                        <FormControl>
                          <Input placeholder="太郎" data-testid="input-first-name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={profileMutation.isPending} data-testid="button-save-profile">
                    {profileMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "保存"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditingProfile(false)}>
                    キャンセル
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="h-4 w-4" />
            パスワード変更
          </CardTitle>
          <CardDescription>セキュリティのために定期的にパスワードを変更してください</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(d => passwordMutation.mutate(d))} className="space-y-4">
              <FormField
                control={passwordForm.control}
                name="currentPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>現在のパスワード</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="現在のパスワード" data-testid="input-current-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={passwordForm.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>新しいパスワード</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="8文字以上" data-testid="input-new-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={passwordForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>新しいパスワード（確認）</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="もう一度入力" data-testid="input-confirm-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={passwordMutation.isPending} data-testid="button-change-password" className="w-full">
                {passwordMutation.isPending ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />変更中...</>
                ) : "パスワードを変更"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

function OrgSettingsTab() {
  const { toast } = useToast();

  const { data: orgSettings, isLoading } = useQuery<OrgSettingsData>({
    queryKey: ["/api/org/settings"],
  });

  const form = useForm<OrgSettingsValues>({
    resolver: zodResolver(orgSettingsSchema),
    values: {
      name: orgSettings?.name || "",
      description: orgSettings?.description || "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: OrgSettingsValues) => {
      const res = await apiRequest("PATCH", "/api/org/settings", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/settings"] });
      toast({ title: "組織設定を更新しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return <div className="py-8 text-center text-muted-foreground text-sm">読み込み中...</div>;
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Building2 className="h-4 w-4" />
          組織情報
        </CardTitle>
        <CardDescription>組織名・説明を変更できます</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(d => mutation.mutate(d))} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>組織名 <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Input placeholder="例：株式会社サンプル" data-testid="input-org-name" {...field} />
                  </FormControl>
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
                    <Input placeholder="組織の説明（任意）" data-testid="input-org-description" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={mutation.isPending} data-testid="button-save-org-settings">
              {mutation.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />保存中...</> : "保存"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function SmtpSettingsTab() {
  const { toast } = useToast();
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const { data: smtpSettings, isLoading } = useQuery<SmtpSettingsData | null>({
    queryKey: ["/api/smtp-settings"],
  });

  const form = useForm<SmtpValues>({
    resolver: zodResolver(smtpSchema),
    values: smtpSettings ? {
      host: smtpSettings.host,
      port: smtpSettings.port,
      secure: smtpSettings.secure,
      username: smtpSettings.username,
      password: smtpSettings.password || "",
      fromEmail: smtpSettings.fromEmail,
      fromName: smtpSettings.fromName || "",
      isActive: smtpSettings.isActive,
    } : {
      host: "",
      port: 587,
      secure: false,
      username: "",
      password: "",
      fromEmail: "",
      fromName: "",
      isActive: true,
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: SmtpValues) => {
      const res = await apiRequest("POST", "/api/smtp-settings", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/smtp-settings"] });
      setTestResult(null);
      toast({ title: "SMTP設定を保存しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const testMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/email/test-connection", {});
      return res.json();
    },
    onSuccess: () => {
      setTestResult({ success: true, message: "接続テスト成功" });
    },
    onError: (error: Error) => {
      setTestResult({ success: false, message: error.message || "接続テスト失敗" });
    },
  });

  if (isLoading) {
    return <div className="py-8 text-center text-muted-foreground text-sm">読み込み中...</div>;
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Server className="h-4 w-4" />
          メール（SMTP）設定
        </CardTitle>
        <CardDescription>注文確認・出荷通知などの送信メール設定</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(d => saveMutation.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <FormField
                control={form.control}
                name="host"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>SMTPホスト</FormLabel>
                    <FormControl>
                      <Input placeholder="smtp.example.com" data-testid="input-smtp-host" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="port"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ポート</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="587" data-testid="input-smtp-port" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ユーザー名</FormLabel>
                  <FormControl>
                    <Input placeholder="user@example.com" data-testid="input-smtp-username" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>パスワード</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder={smtpSettings ? "変更する場合のみ入力" : "パスワード"}
                      data-testid="input-smtp-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="fromEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>送信元メール</FormLabel>
                    <FormControl>
                      <Input placeholder="noreply@example.com" data-testid="input-smtp-from-email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fromName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>送信者名</FormLabel>
                    <FormControl>
                      <Input placeholder="ESCMS" data-testid="input-smtp-from-name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="flex flex-col gap-2">
              <FormField
                control={form.control}
                name="secure"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="text-sm font-medium">SSL/TLS</p>
                      <p className="text-xs text-muted-foreground">ポート465の場合は有効</p>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-smtp-secure" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="text-sm font-medium">SMTP設定を有効化</p>
                      <p className="text-xs text-muted-foreground">無効時はシステムデフォルトを使用</p>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-smtp-active" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {testResult && (
              <div className={`flex items-center gap-2 text-sm p-3 rounded-lg ${testResult.success ? "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300" : "bg-destructive/10 text-destructive"}`}>
                {testResult.success && <CheckCircle2 className="h-4 w-4" />}
                {testResult.message}
              </div>
            )}

            <div className="flex gap-2">
              <Button type="submit" disabled={saveMutation.isPending} data-testid="button-save-smtp">
                {saveMutation.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />保存中...</> : "保存"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={testMutation.isPending || !smtpSettings}
                onClick={() => { setTestResult(null); testMutation.mutate(); }}
                data-testid="button-test-smtp"
              >
                {testMutation.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />テスト中...</> : "接続テスト"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export default function Settings() {
  const { isOrgAdmin } = useUserRole();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">設定</h1>
        <p className="text-muted-foreground">アカウント・組織・メール設定</p>
      </div>

      <Tabs defaultValue="account">
        <TabsList data-testid="tabs-settings">
          <TabsTrigger value="account" data-testid="tab-account">アカウント</TabsTrigger>
          {isOrgAdmin && (
            <TabsTrigger value="org" data-testid="tab-org">組織設定</TabsTrigger>
          )}
          {isOrgAdmin && (
            <TabsTrigger value="smtp" data-testid="tab-smtp">メール設定</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="account" className="mt-6">
          <AccountTab />
        </TabsContent>

        {isOrgAdmin && (
          <TabsContent value="org" className="mt-6">
            <OrgSettingsTab />
          </TabsContent>
        )}

        {isOrgAdmin && (
          <TabsContent value="smtp" className="mt-6">
            <SmtpSettingsTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
