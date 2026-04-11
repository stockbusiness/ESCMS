import { useState, useEffect } from "react";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Lock, User, Mail, Loader2, Building2, Server, CheckCircle2, Shield, ShieldCheck, ShieldOff, Copy, KeyRound, RotateCcw, AlertTriangle, Bell, Save } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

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

const changeEmailSchema = z.object({
  email: z.string().email("正しいメールアドレスを入力してください"),
  password: z.string().min(1, "現在のパスワードを入力してください"),
});
type ChangeEmailValues = z.infer<typeof changeEmailSchema>;

function AccountTab() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);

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

  const emailForm = useForm<ChangeEmailValues>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { email: "", password: "" },
  });

  const emailMutation = useMutation({
    mutationFn: async (data: ChangeEmailValues) => {
      const res = await apiRequest("PATCH", "/api/auth/change-email", data);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setEditingEmail(false);
      emailForm.reset();
      if (data.autoVerified) {
        toast({
          title: "メールアドレスを変更しました",
          description: "新しいメールアドレスへの変更が完了しました。",
        });
      } else if (data.emailSendFailed) {
        toast({
          title: "メールアドレスを変更しました",
          description: "メール設定が未設定のため確認メールを送信できませんでした。管理者にご確認ください。",
          variant: "destructive",
        });
      } else {
        toast({
          title: "メールアドレスを変更しました",
          description: "新しいメールアドレスに確認メールを送信しました。認証をお忘れなく。",
        });
      }
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message || "メールアドレスの変更に失敗しました", variant: "destructive" });
    },
  });

  const resetOnboardingMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/org/reset-onboarding", {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({ title: "初回ガイドをリセットしました", description: "次回ログイン時またはリロード後にガイドが表示されます" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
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

      <TotpCard />

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Mail className="h-4 w-4" />
            メールアドレス変更
          </CardTitle>
          <CardDescription>変更後、新しいアドレスへ確認メールが送信されます</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!editingEmail ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">現在のメールアドレス</p>
                <p className="font-medium text-sm" data-testid="text-current-email">{user?.email}</p>
                {!user?.emailVerifiedAt && (
                  <Alert className="border-amber-300 bg-amber-50 dark:bg-amber-950/20 py-2 px-3">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    <AlertDescription className="text-xs text-amber-800 dark:text-amber-300 ml-1">
                      未認証です。受信トレイの確認メールを開いて認証を完了してください。
                    </AlertDescription>
                  </Alert>
                )}
              </div>
              <Button variant="outline" size="sm" onClick={() => setEditingEmail(true)} data-testid="button-change-email">
                メールアドレスを変更
              </Button>
            </div>
          ) : (
            <Form {...emailForm}>
              <form onSubmit={emailForm.handleSubmit(d => emailMutation.mutate(d))} className="space-y-4">
                <FormField
                  control={emailForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>新しいメールアドレス</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="new@example.com" data-testid="input-new-email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={emailForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>現在のパスワード（確認用）</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="現在のパスワード" data-testid="input-email-change-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={emailMutation.isPending} data-testid="button-save-email">
                    {emailMutation.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />変更中...</> : "変更する"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => { setEditingEmail(false); emailForm.reset(); }}>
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
            <RotateCcw className="h-4 w-4" />
            初回ガイド
          </CardTitle>
          <CardDescription>セットアップガイドをもう一度表示します</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            登録時に表示された初回ガイドをリセットして、再度表示させることができます。
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => resetOnboardingMutation.mutate()}
            disabled={resetOnboardingMutation.isPending}
            data-testid="button-reset-onboarding"
          >
            {resetOnboardingMutation.isPending ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />リセット中...</>
            ) : (
              <><RotateCcw className="mr-2 h-4 w-4" />ガイドをリセット</>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function TotpCard() {
  const { toast } = useToast();
  const [step, setStep] = useState<"idle" | "setup" | "disable" | "backup-codes" | "regen-backup">("idle");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [secretBase32, setSecretBase32] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [regenCode, setRegenCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const { data: status, refetch: refetchStatus } = useQuery<{ totpEnabled: boolean; backupCodesCount: number }>({
    queryKey: ["/api/auth/totp/status"],
  });

  const totpEnabled = status?.totpEnabled ?? false;
  const backupCodesCount = status?.backupCodesCount ?? 0;

  const handleSetupStart = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/totp/setup");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setQrDataUrl(data.qrDataUrl);
      setSecretBase32(data.secretBase32);
      setVerifyCode("");
      setStep("setup");
    } catch (err: any) {
      toast({ title: "エラー", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifySetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/totp/verify-setup", { code: verifyCode });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBackupCodes(data.backupCodes || []);
      toast({ title: "2要素認証を有効にしました", description: "バックアップコードを安全な場所に保存してください" });
      setStep("backup-codes");
      refetchStatus();
    } catch (err: any) {
      toast({ title: "エラー", description: err.message, variant: "destructive" });
      setVerifyCode("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/totp/disable", { code: disableCode });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({ title: "2要素認証を無効にしました" });
      setStep("idle");
      setDisableCode("");
      refetchStatus();
    } catch (err: any) {
      toast({ title: "エラー", description: err.message, variant: "destructive" });
      setDisableCode("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/totp/backup-codes/regenerate", { code: regenCode });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBackupCodes(data.backupCodes || []);
      toast({ title: "バックアップコードを再生成しました", description: "古いコードは無効になりました" });
      setStep("backup-codes");
      setRegenCode("");
      refetchStatus();
    } catch (err: any) {
      toast({ title: "エラー", description: err.message, variant: "destructive" });
      setRegenCode("");
    } finally {
      setIsLoading(false);
    }
  };

  const copySecret = () => {
    navigator.clipboard.writeText(secretBase32);
    toast({ title: "コピーしました" });
  };

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join("\n"));
    toast({ title: "バックアップコードをコピーしました" });
  };

  return (
    <Card data-testid="card-totp">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Shield className="h-4 w-4" />
          2要素認証（2FA）
        </CardTitle>
        <CardDescription>
          認証アプリを使用してアカウントのセキュリティを強化します
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {step === "idle" && (
          <>
            <div className="flex items-center gap-3 p-3 rounded-lg border">
              {totpEnabled ? (
                <>
                  <ShieldCheck className="h-5 w-5 text-green-500 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">有効</p>
                    <p className="text-xs text-muted-foreground">
                      2要素認証が有効です・バックアップコード残り{backupCodesCount}枚
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <ShieldOff className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-sm font-medium">無効</p>
                    <p className="text-xs text-muted-foreground">2要素認証が設定されていません</p>
                  </div>
                </>
              )}
            </div>
            {totpEnabled ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setRegenCode(""); setStep("regen-backup"); }}
                  data-testid="button-regen-backup-codes"
                >
                  <KeyRound className="mr-2 h-4 w-4" />
                  バックアップコードを再生成
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setStep("disable")}
                  data-testid="button-disable-totp"
                >
                  <ShieldOff className="mr-2 h-4 w-4" />
                  2FAを無効にする
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleSetupStart}
                disabled={isLoading}
                data-testid="button-setup-totp"
              >
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Shield className="mr-2 h-4 w-4" />}
                2FAをセットアップ
              </Button>
            )}
          </>
        )}

        {step === "setup" && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Google Authenticator、Authy等の認証アプリでQRコードをスキャンしてください
            </p>
            {qrDataUrl && (
              <div className="flex justify-center">
                <img src={qrDataUrl} alt="2FA QRコード" className="border rounded-lg p-2 bg-white" style={{ width: 180, height: 180 }} data-testid="img-totp-qr" />
              </div>
            )}
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">QRコードが読み取れない場合は手動入力:</p>
              <div className="flex items-center gap-2">
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono break-all flex-1" data-testid="text-totp-secret">
                  {secretBase32}
                </code>
                <Button size="icon" variant="ghost" onClick={copySecret} data-testid="button-copy-secret">
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <form onSubmit={handleVerifySetup} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="verify-code">アプリに表示されたコードで確認</Label>
                <Input
                  id="verify-code"
                  data-testid="input-totp-verify-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="text-center text-xl tracking-[0.4em] font-mono"
                  autoComplete="one-time-code"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={isLoading || verifyCode.length !== 6}
                  data-testid="button-confirm-totp-setup"
                  className="flex-1"
                >
                  {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />確認中...</> : "確認して有効化"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setStep("idle"); setVerifyCode(""); }}
                  data-testid="button-cancel-totp-setup"
                >
                  キャンセル
                </Button>
              </div>
            </form>
          </div>
        )}

        {step === "backup-codes" && (
          <div className="space-y-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300 mb-1">バックアップコードを保存してください</p>
              <p className="text-xs text-amber-700 dark:text-amber-400">
                認証アプリにアクセスできない場合に使用します。各コードは1回のみ使用可能です。安全な場所に保存してください。
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 p-3 bg-muted rounded-lg font-mono text-sm" data-testid="grid-backup-codes">
              {backupCodes.map((code, i) => (
                <div key={i} className="text-center tracking-widest" data-testid={`text-backup-code-${i}`}>{code}</div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={copyBackupCodes} data-testid="button-copy-backup-codes">
                <Copy className="mr-2 h-3.5 w-3.5" />
                コピー
              </Button>
              <Button size="sm" onClick={() => setStep("idle")} data-testid="button-backup-codes-done">
                保存しました
              </Button>
            </div>
          </div>
        )}

        {step === "regen-backup" && (
          <div className="space-y-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                再生成すると既存のバックアップコードはすべて無効になります。現在の認証コードで確認してください。
              </p>
            </div>
            <form onSubmit={handleRegenBackup} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="regen-code">認証コード（確認）</Label>
                <Input
                  id="regen-code"
                  data-testid="input-regen-backup-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={regenCode}
                  onChange={(e) => setRegenCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="text-center text-xl tracking-[0.4em] font-mono"
                  autoComplete="one-time-code"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={isLoading || regenCode.length !== 6}
                  data-testid="button-confirm-regen-backup"
                  className="flex-1"
                >
                  {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />再生成中...</> : "再生成する"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setStep("idle"); setRegenCode(""); }}
                  data-testid="button-cancel-regen-backup"
                >
                  キャンセル
                </Button>
              </div>
            </form>
          </div>
        )}

        {step === "disable" && (
          <div className="space-y-4">
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">
                2FAを無効にすると、ログイン時の追加認証が不要になります。セキュリティが低下します。
              </p>
            </div>
            <form onSubmit={handleDisable} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="disable-code">現在の認証コードを入力して確認</Label>
                <Input
                  id="disable-code"
                  data-testid="input-totp-disable-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="text-center text-xl tracking-[0.4em] font-mono"
                  autoComplete="one-time-code"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={isLoading || disableCode.length !== 6}
                  data-testid="button-confirm-disable-totp"
                  className="flex-1"
                >
                  {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />無効化中...</> : "2FAを無効にする"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setStep("idle"); setDisableCode(""); }}
                  data-testid="button-cancel-disable-totp"
                >
                  キャンセル
                </Button>
              </div>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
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

interface NotifPref {
  email: boolean;
  inApp: boolean;
}
interface NotifPrefs {
  feature_unlock: NotifPref;
  low_stock: NotifPref;
  sync_error: NotifPref;
  order_created: NotifPref;
  weekly_summary: NotifPref;
}

const NOTIF_LABELS: Record<keyof NotifPrefs, string> = {
  feature_unlock: "機能アンロック通知",
  low_stock: "低在庫アラート",
  sync_error: "同期エラー",
  order_created: "新規受注",
  weekly_summary: "週次サマリー",
};

function NotificationSettingsTab() {
  const { toast } = useToast();
  const { data: prefs, isLoading } = useQuery<NotifPrefs>({
    queryKey: ["/api/notification-preferences"],
  });

  const [localPrefs, setLocalPrefs] = useState<NotifPrefs | null>(null);

  useEffect(() => {
    if (prefs) setLocalPrefs(prefs);
  }, [prefs]);

  const saveMutation = useMutation({
    mutationFn: async (data: NotifPrefs) => {
      const res = await fetch("/api/notification-preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to save");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notification-preferences"] });
      toast({ title: "保存完了", description: "通知設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "保存に失敗しました", variant: "destructive" });
    },
  });

  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (!localPrefs) return null;

  const toggle = (key: keyof NotifPrefs, channel: "email" | "inApp") => {
    setLocalPrefs({ ...localPrefs, [key]: { ...localPrefs[key], [channel]: !localPrefs[key][channel] } });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          通知設定
        </CardTitle>
        <CardDescription>通知種別ごとにメールとアプリ内通知のON/OFFを設定します</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4" data-testid="notification-settings-content">
        <div className="grid grid-cols-3 gap-2 text-sm font-medium text-muted-foreground pb-2 border-b">
          <span>通知種別</span>
          <span className="text-center">メール</span>
          <span className="text-center">アプリ内</span>
        </div>
        {(Object.keys(NOTIF_LABELS) as (keyof NotifPrefs)[]).map((key) => (
          <div key={key} className="grid grid-cols-3 gap-2 items-center py-1">
            <Label className="text-sm">{NOTIF_LABELS[key]}</Label>
            <div className="flex justify-center">
              <Switch
                checked={localPrefs[key].email}
                onCheckedChange={() => toggle(key, "email")}
                data-testid={`switch-notif-email-${key}`}
              />
            </div>
            <div className="flex justify-center">
              <Switch
                checked={localPrefs[key].inApp}
                onCheckedChange={() => toggle(key, "inApp")}
                data-testid={`switch-notif-inapp-${key}`}
              />
            </div>
          </div>
        ))}
        <Button
          onClick={() => saveMutation.mutate(localPrefs)}
          disabled={saveMutation.isPending}
          className="mt-4"
          data-testid="button-save-notifications"
        >
          {saveMutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          保存
        </Button>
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
        <p className="text-muted-foreground">アカウント・組織・メール・通知設定</p>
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
          <TabsTrigger value="notifications" data-testid="tab-notifications">通知設定</TabsTrigger>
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

        <TabsContent value="notifications" className="mt-6">
          <NotificationSettingsTab />
        </TabsContent>

      </Tabs>
    </div>
  );
}
