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
import { Building2, Users, Plus, Trash2, Edit, UserPlus, Shield, ShieldAlert, User, Eye, Puzzle, Settings, CreditCard, Loader2, Save, Check, MessageSquare, Brain, FileText, ClipboardList, Calendar, Ban, Handshake, Copy, TrendingUp, BarChart3, AlertTriangle, AlertCircle, ArrowUpRight, Store, Package, ShoppingCart, DollarSign, Activity, X, ChevronRight, ChevronDown, Zap, MousePointerClick, XCircle, ShieldCheck, Upload, Download, Mail, Send, Stethoscope, RefreshCw, Globe, CheckCircle2, Target, Play, ExternalLink, BookOpen, Info } from "lucide-react";
import { useState, useEffect } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import type { Organization, User as UserType, OrganizationMember, Plugin, Inquiry, Application } from "@shared/schema";
import { featureKeyLabels, phase2FeatureKeys, phase3FeatureKeys, type FeatureKey } from "@shared/schema";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface PlatformCheck {
  item: string;
  status: "ok" | "missing";
}

interface PlatformDiagnostic {
  key: string;
  label: string;
  status: "configured" | "partial" | "not_configured";
  checks: PlatformCheck[];
  callbackUrl: string;
  completionRate: number;
}

interface PlatformDiagnosticsResponse {
  platforms: PlatformDiagnostic[];
}

interface TenantUpsellSignal {
  type: string;
  label: string;
  severity: "high" | "medium" | "low";
  description: string;
  recommendation: string;
}

interface TenantHealth {
  id: string;
  name: string;
  planType: string;
  planStartedAt: string | null;
  isActive: boolean;
  createdAt: string;
  skuCount: number;
  skuLimit: number;
  skuUsageRate: number;
  storeCount: number;
  monthlyOrders: number;
  prevMonthOrders: number;
  orderGrowthRate: number | null;
  monthlyRevenue: number;
  lastSyncAt: string | null;
  featureBlockCount: number;
  upsellSignals: TenantUpsellSignal[];
  upsellScore: number;
}

interface TenantHealthResponse {
  summary: {
    totalTenants: number;
    byPlan: { free: number; standard: number; pro: number };
    upsellCandidates: number;
    totalMonthlyOrders: number;
    totalMonthlyRevenue: number;
  };
  tenants: TenantHealth[];
}

interface UpsellDashboardEntry {
  organizationId: string;
  organizationName: string;
  planType: string;
  growthScore: number;
  issueScore: number;
  usageScore: number;
  totalScore: number;
  alertFired: boolean;
  calculatedAt: string | null;
  triggers: { triggerType: string; count: number }[];
  offerStats: {
    displayed: number;
    clicked: number;
    dismissed: number;
    clickRate: number;
    dismissRate: number;
  };
}

interface UpsellDashboardResponse {
  ranking: UpsellDashboardEntry[];
}

interface ABVariantMetric {
  variant: string;
  total: number;
  displayed: number;
  clicked: number;
  dismissed: number;
  clickRate: number;
  dismissRate: number;
  conversionRate: number;
}

interface ABTriggerMetric {
  triggerType: string;
  fired: number;
  displayed: number;
  clicked: number;
  dismissed: number;
  responseRate: number;
  clickRate: number;
}

interface ABMetricsResponse {
  variantMetrics: ABVariantMetric[];
  triggerMetrics: ABTriggerMetric[];
  period: string;
  totalOffers: number;
}

type MemberWithUser = OrganizationMember & { user?: UserType };

const sectionTitles: Record<string, { title: string; description: string }> = {
  organizations: { title: "テナント管理", description: "組織とメンバーの管理" },
  users: { title: "ユーザー管理", description: "システム全体のユーザーを管理" },
  plugins: { title: "プラグイン管理", description: "プラグインの設定と管理" },
  settings: { title: "基本設定", description: "タイムゾーン・プラットフォーム診断" },
  "api-settings": { title: "APIキー設定", description: "Stripe・OpenAI・EC連携APIキー管理" },
  "mail-notification": { title: "メール・通知設定", description: "SMTPメール設定・自動返信テンプレート" },
  integrations: { title: "外部連携", description: "Hubsrev Webhook・ダウンロード・特定商取引法" },
  inquiries: { title: "問い合わせ管理", description: "お問い合わせの確認と対応" },
  applications: { title: "申し込み管理", description: "申し込みの確認と成約処理" },
  "tenant-analysis": { title: "テナント分析", description: "テナントの利用状況とアップセル候補の分析" },
  "upsell-monitor": { title: "アップセルモニター", description: "自動オファーの監視とA/Bテスト分析" },
  "global-triggers": { title: "全体トリガー管理", description: "アクティブ組織数に基づく機能一斉解放の管理" },
  "security": { title: "セキュリティ", description: "バックアップ管理・監査ログ" },
};

function AdminPage({ section = "organizations" }: { section?: string }) {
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
  
  const [confirmAction, setConfirmAction] = useState<{ title: string; description: string; onConfirm: () => void } | null>(null);

  const [editingPlugin, setEditingPlugin] = useState<Plugin | null>(null);
  const [editPluginName, setEditPluginName] = useState("");
  const [editPluginDesc, setEditPluginDesc] = useState("");
  const [editPluginPrice, setEditPluginPrice] = useState(0);
  const [editPluginCategory, setEditPluginCategory] = useState("");
  
  const [stripePublishableKey, setStripePublishableKey] = useState("");
  const [stripeSecretKey, setStripeSecretKey] = useState("");
  const [stripeWebhookSecret, setStripeWebhookSecret] = useState("");
  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [spApiClientId, setSpApiClientId] = useState("");
  const [spApiClientSecret, setSpApiClientSecret] = useState("");
  const [spApiAwsAccessKeyId, setSpApiAwsAccessKeyId] = useState("");
  const [spApiAwsSecretAccessKey, setSpApiAwsSecretAccessKey] = useState("");
  const [spApiApplicationId, setSpApiApplicationId] = useState("");
  const [baseApiClientId, setBaseApiClientId] = useState("");
  const [baseApiClientSecret, setBaseApiClientSecret] = useState("");
  const [shopifyApiClientId, setShopifyApiClientId] = useState("");
  const [shopifyApiClientSecret, setShopifyApiClientSecret] = useState("");
  const [ebayApiClientId, setEbayApiClientId] = useState("");
  const [ebayApiClientSecret, setEbayApiClientSecret] = useState("");
  const [ebayApiRuName, setEbayApiRuName] = useState("");
  const [etsyApiKey, setEtsyApiKey] = useState("");
  const [colormeApiClientId, setColormeApiClientId] = useState("");
  const [colormeApiClientSecret, setColormeApiClientSecret] = useState("");

  const [warehouseFbaAccessKeyId, setWarehouseFbaAccessKeyId] = useState("");
  const [warehouseFbaSecretAccessKey, setWarehouseFbaSecretAccessKey] = useState("");
  const [warehouseFbaRegion, setWarehouseFbaRegion] = useState("");
  const [warehouseOpenlogiApiKey, setWarehouseOpenlogiApiKey] = useState("");
  const [warehouseOpenlogiApiSecret, setWarehouseOpenlogiApiSecret] = useState("");
  const [warehouseOpenlogiEndpoint, setWarehouseOpenlogiEndpoint] = useState("");
  const [warehouseStockcrewApiKey, setWarehouseStockcrewApiKey] = useState("");
  const [warehouseStockcrewApiSecret, setWarehouseStockcrewApiSecret] = useState("");
  const [warehouseStockcrewEndpoint, setWarehouseStockcrewEndpoint] = useState("");

  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUsername, setSmtpUsername] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [smtpFromEmail, setSmtpFromEmail] = useState("");
  const [smtpFromName, setSmtpFromName] = useState("");

  const [hubsrevEnabled, setHubsrevEnabled] = useState(false);
  const [hubsrevEndpointUrl, setHubsrevEndpointUrl] = useState("");
  const [hubsrevApiKey, setHubsrevApiKey] = useState("");
  const [hubsrevSigningSecret, setHubsrevSigningSecret] = useState("");

  const [arAppSubject, setArAppSubject] = useState("");
  const [arAppBody, setArAppBody] = useState("");
  const [arConsSubject, setArConsSubject] = useState("");
  const [arConsBody, setArConsBody] = useState("");
  const [arPreviewType, setArPreviewType] = useState<"application" | "consultation">("application");

  const [uploadVersion, setUploadVersion] = useState("");
  const [uploadDescription, setUploadDescription] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [tenantPlanFilter, setTenantPlanFilter] = useState<string>("all");
  const [selectedTenant, setSelectedTenant] = useState<TenantHealth | null>(null);

  const [followedOrgs, setFollowedOrgs] = useState<Set<string>>(new Set());
  const [abPeriod, setAbPeriod] = useState<string>("all");

  interface UpsellTemplateVariant {
    message: string;
    ctaText: string;
    ctaUrl: string;
  }
  interface UpsellTemplates {
    growth: { A: UpsellTemplateVariant; B: UpsellTemplateVariant };
    issue: { A: UpsellTemplateVariant; B: UpsellTemplateVariant };
    churn_prevention: { A: UpsellTemplateVariant; B: UpsellTemplateVariant };
  }
  const [editingTemplates, setEditingTemplates] = useState<UpsellTemplates | null>(null);
  const [showPlanChangeDialog, setShowPlanChangeDialog] = useState(false);
  const [planChangeTenantId, setPlanChangeTenantId] = useState<string | null>(null);
  const [planChangeTenantName, setPlanChangeTenantName] = useState<string>("");
  const [planChangeValue, setPlanChangeValue] = useState<string>("free");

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

  interface FeatureUnlockInfo {
    featureKey: string;
    unlockedAt: string;
    unlockedBy: string;
  }
  interface FeatureProgressItem {
    featureKey: string;
    label: string;
    isUnlocked: boolean;
    unlockedBy?: string;
    unlockedAt?: string;
    condition: string;
    benefit: string;
    progress: Array<{ label: string; current: number; required: number; met: boolean }>;
  }

  const { data: orgFeatureData, isLoading: unlocksLoading } = useQuery<{
    progress: FeatureProgressItem[];
    unlocks: FeatureUnlockInfo[];
    activities: Array<{ activityType: string; count: number }>;
  }>({
    queryKey: ["/api/admin/feature-unlocks", selectedOrgId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/admin/feature-unlocks/${selectedOrgId}`);
      return res.json();
    },
    enabled: !!selectedOrgId && isSystemAdmin,
    staleTime: 10 * 1000,
  });

  const orgUnlocks = orgFeatureData?.unlocks ?? [];
  const orgProgress = orgFeatureData?.progress ?? [];

  const { data: allPlugins = [], isLoading: pluginsLoading } = useQuery<Plugin[]>({
    queryKey: ["/api/admin/plugins"],
    enabled: isSystemAdmin,
  });

  const { data: stripeSettings } = useQuery<{ hasPublishableKey: boolean; hasSecretKey: boolean; hasWebhookSecret: boolean; publishableKeyPreview: string | null }>({
    queryKey: ["/api/admin/settings/stripe"],
    enabled: isSystemAdmin,
  });

  const { data: openaiSettings } = useQuery<{ hasApiKey: boolean; apiKeyPreview: string | null }>({
    queryKey: ["/api/admin/settings/openai"],
    enabled: isSystemAdmin,
  });

  const { data: amazonSpApiSettings } = useQuery<{ hasClientId: boolean; hasClientSecret: boolean; hasAwsAccessKeyId: boolean; hasAwsSecretAccessKey: boolean; hasApplicationId: boolean; clientIdPreview: string | null; awsAccessKeyIdPreview: string | null; applicationIdPreview: string | null }>({
    queryKey: ["/api/admin/settings/amazon-sp-api"],
    enabled: isSystemAdmin,
  });

  const { data: baseApiSettings } = useQuery<{ hasClientId: boolean; hasClientSecret: boolean; clientIdPreview: string | null }>({
    queryKey: ["/api/admin/settings/base-api"],
    enabled: isSystemAdmin,
  });

  const { data: shopifyApiSettings } = useQuery<{ hasClientId: boolean; hasClientSecret: boolean; clientIdPreview: string | null }>({
    queryKey: ["/api/admin/settings/shopify-api"],
    enabled: isSystemAdmin,
  });

  const { data: ebayApiSettings } = useQuery<{ hasClientId: boolean; hasClientSecret: boolean; hasRuName: boolean; clientIdPreview: string | null; ruNamePreview: string | null }>({
    queryKey: ["/api/admin/settings/ebay-api"],
    enabled: isSystemAdmin,
  });

  const { data: etsyApiSettings } = useQuery<{ hasApiKey: boolean; apiKeyPreview: string | null }>({
    queryKey: ["/api/admin/settings/etsy-api"],
    enabled: isSystemAdmin,
  });

  const { data: colormeApiSettings } = useQuery<{ hasClientId: boolean; hasClientSecret: boolean; clientIdPreview: string | null }>({
    queryKey: ["/api/admin/settings/colorme-api"],
    enabled: isSystemAdmin,
  });

  const { data: warehouseApiSettings } = useQuery<{
    fba: { hasAccessKeyId: boolean; hasSecretAccessKey: boolean; hasRegion: boolean; region: string | null };
    openlogi: { hasApiKey: boolean; hasApiSecret: boolean; hasEndpoint: boolean; endpoint: string | null };
    stockcrew: { hasApiKey: boolean; hasApiSecret: boolean; hasEndpoint: boolean; endpoint: string | null };
  }>({
    queryKey: ["/api/admin/settings/warehouse-api"],
    enabled: isSystemAdmin,
  });

  const { data: smtpSettings, refetch: refetchSmtpSettings } = useQuery<{ host: string; port: number; secure: boolean; username: string; hasPassword: boolean; fromEmail: string; fromName: string }>({
    queryKey: ["/api/admin/settings/smtp"],
    enabled: isSystemAdmin,
  });

  const { data: hubsrevSettings } = useQuery<{ enabled: boolean; endpointUrl: string; hasApiKey: boolean; apiKeyPreview: string | null; hasSigningSecret: boolean }>({
    queryKey: ["/api/admin/settings/hubsrev"],
    enabled: isSystemAdmin && section === "integrations",
  });
  useEffect(() => {
    if (hubsrevSettings) {
      setHubsrevEnabled(hubsrevSettings.enabled);
      setHubsrevEndpointUrl(hubsrevSettings.endpointUrl || "");
      setHubsrevApiKey("");
      setHubsrevSigningSecret("");
    }
  }, [hubsrevSettings]);

  const { data: yupuriDownloadInfo } = useQuery<{ available: boolean; originalFilename?: string; size?: number; version?: string; description?: string; uploadedAt?: string }>({
    queryKey: ["/api/admin/downloads/yupuri"],
    enabled: isSystemAdmin,
  });

  interface TokushoFormData {
    sellerName: string; representative: string; address: string; phone: string;
    email: string; serviceUrl: string; priceDescription: string;
    paymentMethods: string; paymentTiming: string; deliveryTiming: string;
    returns: string; other: string;
  }
  const { data: tokushoData } = useQuery<TokushoFormData>({
    queryKey: ["/api/admin/settings/tokusho"],
    enabled: isSystemAdmin && section === "integrations",
  });
  const [tokushoForm, setTokushoForm] = useState<TokushoFormData>({
    sellerName: "", representative: "", address: "", phone: "",
    email: "", serviceUrl: "", priceDescription: "",
    paymentMethods: "", paymentTiming: "", deliveryTiming: "",
    returns: "", other: "",
  });
  useEffect(() => {
    if (tokushoData) {
      setTokushoForm({
        sellerName: tokushoData.sellerName || "",
        representative: tokushoData.representative || "",
        address: tokushoData.address || "",
        phone: tokushoData.phone || "",
        email: tokushoData.email || "",
        serviceUrl: tokushoData.serviceUrl || "",
        priceDescription: tokushoData.priceDescription || "",
        paymentMethods: tokushoData.paymentMethods || "",
        paymentTiming: tokushoData.paymentTiming || "",
        deliveryTiming: tokushoData.deliveryTiming || "",
        returns: tokushoData.returns || "",
        other: tokushoData.other || "",
      });
    }
  }, [tokushoData]);

  const { data: platformDiagnostics, isLoading: diagnosticsLoading, refetch: refetchDiagnostics } = useQuery<PlatformDiagnosticsResponse>({
    queryKey: ["/api/admin/diagnostics/platforms"],
    enabled: isSystemAdmin && section === "settings",
    staleTime: 60 * 1000,
  });

  const [expandedPlatforms, setExpandedPlatforms] = useState<Set<string>>(new Set());

  const togglePlatformExpand = (key: string) => {
    setExpandedPlatforms(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "コピーしました" });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const CHUNK_SIZE = 10 * 1024 * 1024;
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      const uploadId = `upload_${Date.now()}_${Math.random().toString(36).slice(2)}`;

      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append("chunk", chunk);
        formData.append("uploadId", uploadId);
        formData.append("chunkIndex", String(i));
        formData.append("totalChunks", String(totalChunks));

        const res = await fetch("/api/admin/downloads/upload-chunk", {
          method: "POST",
          body: formData,
          credentials: "include",
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: "チャンクアップロード失敗" }));
          throw new Error(err.error || "アップロードに失敗しました");
        }
        setUploadProgress(Math.round(((i + 1) / totalChunks) * 100));
      }

      const completeRes = await fetch("/api/admin/downloads/upload-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uploadId,
          totalChunks,
          originalFilename: file.name,
          category: "yupuri",
          description: uploadDescription,
          version: uploadVersion,
        }),
        credentials: "include",
      });
      if (!completeRes.ok) {
        const err = await completeRes.json().catch(() => ({ error: "結合失敗" }));
        throw new Error(err.error || "ファイルの結合に失敗しました");
      }

      toast({ title: "ファイルをアップロードしました" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/downloads/yupuri"] });
      setUploadVersion("");
      setUploadDescription("");
    } catch (error: any) {
      toast({ title: error.message || "アップロードエラー", variant: "destructive" });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      e.target.value = "";
    }
  };

  const deleteDownloadMutation = useMutation({
    mutationFn: async (category: string) => {
      await apiRequest("DELETE", `/api/admin/downloads/${category}`);
    },
    onSuccess: () => {
      toast({ title: "ファイルを削除しました" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/downloads/yupuri"] });
    },
    onError: () => {
      toast({ title: "削除に失敗しました", variant: "destructive" });
    },
  });

  const { data: tenantHealthData, isLoading: tenantHealthLoading } = useQuery<TenantHealthResponse>({
    queryKey: ["/api/admin/tenant-health"],
    enabled: isSystemAdmin,
    staleTime: 60 * 1000,
  });

  const { data: upsellDashboardData, isLoading: upsellDashboardLoading } = useQuery<UpsellDashboardResponse>({
    queryKey: ["/api/upsell/dashboard"],
    enabled: isSystemAdmin,
    staleTime: 60 * 1000,
  });

  const { data: abMetricsData, isLoading: abMetricsLoading } = useQuery<ABMetricsResponse>({
    queryKey: ["/api/upsell/ab-metrics", abPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/upsell/ab-metrics?period=${abPeriod}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch A/B metrics");
      return res.json();
    },
    enabled: isSystemAdmin,
    staleTime: 60 * 1000,
  });

  const suppressOrgMutation = useMutation({
    mutationFn: async (data: { organizationId: string; suppressDays: number }) => {
      const res = await apiRequest("POST", "/api/upsell/suppress", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/upsell/dashboard"] });
      toast({ title: "オファー抑制を設定しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "オファー抑制の設定に失敗しました", variant: "destructive" });
    },
  });

  const { data: upsellTemplatesData, isLoading: upsellTemplatesLoading } = useQuery<UpsellTemplates>({
    queryKey: ["/api/upsell/templates"],
    enabled: isSystemAdmin,
    staleTime: 60 * 1000,
  });

  const saveUpsellTemplatesMutation = useMutation({
    mutationFn: async (data: UpsellTemplates) => {
      const res = await apiRequest("PUT", "/api/upsell/templates", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/upsell/templates"] });
      toast({ title: "通知文言テンプレートを保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "テンプレートの保存に失敗しました", variant: "destructive" });
    },
  });

  const filteredTenants = (tenantHealthData?.tenants ?? []).filter(t =>
    tenantPlanFilter === "all" || t.planType === tenantPlanFilter
  );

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

  const toggleFeatureUnlockMutation = useMutation({
    mutationFn: async ({ orgId, featureKey, action }: { orgId: string; featureKey: string; action: "unlock" | "lock" }) => {
      const res = await apiRequest("POST", `/api/admin/feature-unlocks/${orgId}`, { featureKey, action });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "操作に失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-unlocks", selectedOrgId] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-unlocks", selectedOrgId, "progress"] });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const unlockAllFeaturesMutation = useMutation({
    mutationFn: async (orgId: string) => {
      const res = await apiRequest("POST", `/api/admin/feature-unlocks/${orgId}/unlock-all`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "一括アンロックに失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-unlocks", selectedOrgId] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-unlocks", selectedOrgId, "progress"] });
      toast({ title: "全機能をアンロックしました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const initializeFeaturesMutation = useMutation({
    mutationFn: async (orgId: string) => {
      const res = await apiRequest("POST", `/api/admin/feature-unlocks/${orgId}/initialize`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "初期化に失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-unlocks", selectedOrgId] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-unlocks", selectedOrgId, "progress"] });
      toast({ title: "Phase 1機能を初期化しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  // Change org plan mutation
  const changeOrgPlanMutation = useMutation({
    mutationFn: async (data: { id: string; planType: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/organizations/${data.id}/plan`, { planType: data.planType });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "プランの変更に失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tenant-health"] });
      setShowPlanChangeDialog(false);
      setPlanChangeTenantId(null);
      toast({ title: "プランを変更しました" });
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

  const updatePluginMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; description?: string; monthlyPrice: number; category: string }) => {
      const { id, ...body } = data;
      const res = await apiRequest("PATCH", `/api/admin/plugins/${id}`, body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/plugins"] });
      toast({ title: "プラグインを更新しました" });
      setEditingPlugin(null);
    },
    onError: () => {
      toast({ title: "エラー", description: "プラグインの更新に失敗しました", variant: "destructive" });
    },
  });

  const saveStripeSettingsMutation = useMutation({
    mutationFn: async (data: { publishableKey?: string; secretKey?: string; webhookSecret?: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/stripe", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/stripe"] });
      toast({ title: "Stripe設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const saveOpenaiSettingsMutation = useMutation({
    mutationFn: async (data: { apiKey: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/openai", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/openai"] });
      toast({ title: "OpenAI設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const saveSmtpSettingsMutation = useMutation({
    mutationFn: async (data: { host: string; port: number; secure: boolean; username: string; password?: string; fromEmail: string; fromName: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/smtp", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/smtp"] });
      toast({ title: "デフォルトSMTP設定を保存しました" });
      setSmtpPassword("");
    },
    onError: () => {
      toast({ title: "エラー", description: "SMTP設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const testSmtpMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/settings/smtp/test");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "SMTP接続テスト成功" });
    },
    onError: (error: any) => {
      toast({ title: "SMTP接続テスト失敗", description: error.message, variant: "destructive" });
    },
  });

  const saveHubsrevMutation = useMutation({
    mutationFn: async (data: { enabled?: boolean; endpointUrl?: string; apiKey?: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/hubsrev", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/hubsrev"] });
      toast({ title: "Hubsrev設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "Hubsrev設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const testHubsrevMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/settings/hubsrev/test");
      return res.json();
    },
    onSuccess: (data: any) => {
      toast({ title: "接続成功", description: data.message });
    },
    onError: (error: any) => {
      toast({ title: "接続テスト失敗", description: error.message, variant: "destructive" });
    },
  });

  const saveTokushoMutation = useMutation({
    mutationFn: async (data: typeof tokushoForm) => {
      const res = await apiRequest("PUT", "/api/admin/settings/tokusho", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/tokusho"] });
      toast({ title: "特定商取引法ページを保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "保存に失敗しました", variant: "destructive" });
    },
  });

  type AutoreplyTemplates = {
    autoreply_application_subject: string;
    autoreply_application_body: string;
    autoreply_consultation_subject: string;
    autoreply_consultation_body: string;
  };

  const { data: timezoneData, refetch: refetchTimezone } = useQuery<{ timezone: string }>({
    queryKey: ["/api/admin/settings/timezone"],
    enabled: isSystemAdmin && section === "settings",
  });

  type BackupRecord = { id: number; createdAt: string; createdBy: string | null; sizeBytes: number | null; status: string; note: string | null; filename: string | null };
  type AuditLogRecord = { id: number; userId: string | null; action: string; entityType: string | null; entityId: string | null; details: any; ipAddress: string | null; userAgent: string | null; createdAt: string };
  const { data: backupsData, refetch: refetchBackups, isLoading: backupsLoading } = useQuery<BackupRecord[]>({
    queryKey: ["/api/admin/backups"],
    enabled: isSystemAdmin && section === "security",
  });
  const { data: auditLogsData, refetch: refetchAuditLogs, isLoading: auditLogsLoading } = useQuery<{ logs: AuditLogRecord[]; total: number }>({
    queryKey: ["/api/admin/audit-logs"],
    enabled: isSystemAdmin && section === "security",
  });
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [selectedTimezone, setSelectedTimezone] = useState<string>("");
  useEffect(() => {
    if (timezoneData?.timezone) {
      setSelectedTimezone(timezoneData.timezone);
    }
  }, [timezoneData?.timezone]);
  const saveTimezoneMutation = useMutation({
    mutationFn: async (timezone: string) => {
      await apiRequest("PUT", "/api/admin/settings/timezone", { timezone });
    },
    onSuccess: () => {
      toast({ title: "タイムゾーンを保存しました" });
      refetchTimezone();
      queryClient.invalidateQueries({ queryKey: ["/api/system/timezone"] });
    },
    onError: () => {
      toast({ title: "タイムゾーンの保存に失敗しました", variant: "destructive" });
    },
  });

  const { data: autoreplyTemplates, refetch: refetchAutoreply } = useQuery<AutoreplyTemplates>({
    queryKey: ["/api/admin/settings/autoreply-templates"],
    enabled: section === "mail-notification",
  });

  const [arLoaded, setArLoaded] = useState(false);
  if (autoreplyTemplates && !arLoaded) {
    setArAppSubject(autoreplyTemplates.autoreply_application_subject || "");
    setArAppBody(autoreplyTemplates.autoreply_application_body || "");
    setArConsSubject(autoreplyTemplates.autoreply_consultation_subject || "");
    setArConsBody(autoreplyTemplates.autoreply_consultation_body || "");
    setArLoaded(true);
  }

  const saveAutoreplyMutation = useMutation({
    mutationFn: async (data: Partial<AutoreplyTemplates>) => {
      const res = await apiRequest("PUT", "/api/admin/settings/autoreply-templates", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/autoreply-templates"] });
      toast({ title: "自動返信テンプレートを保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "テンプレートの保存に失敗しました", variant: "destructive" });
    },
  });

  const saveAmazonSpApiSettingsMutation = useMutation({
    mutationFn: async (data: { clientId?: string; clientSecret?: string; awsAccessKeyId?: string; awsSecretAccessKey?: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/amazon-sp-api", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/amazon-sp-api"] });
      toast({ title: "Amazon SP-API設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const saveBaseApiSettingsMutation = useMutation({
    mutationFn: async (data: { clientId?: string; clientSecret?: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/base-api", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/base-api"] });
      toast({ title: "BASE API設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const saveShopifyApiSettingsMutation = useMutation({
    mutationFn: async (data: { clientId?: string; clientSecret?: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/shopify-api", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/shopify-api"] });
      toast({ title: "Shopify API設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const saveEbayApiSettingsMutation = useMutation({
    mutationFn: async (data: { clientId?: string; clientSecret?: string; ruName?: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/ebay-api", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/ebay-api"] });
      toast({ title: "eBay API設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const saveEtsyApiSettingsMutation = useMutation({
    mutationFn: async (data: { apiKey?: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/etsy-api", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/etsy-api"] });
      toast({ title: "Etsy API設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const saveColormeApiSettingsMutation = useMutation({
    mutationFn: async (data: { clientId?: string; clientSecret?: string }) => {
      const res = await apiRequest("PUT", "/api/admin/settings/colorme-api", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/colorme-api"] });
      toast({ title: "カラーミーショップ API設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const saveWarehouseApiSettingsMutation = useMutation({
    mutationFn: async (data: Record<string, string>) => {
      const res = await apiRequest("PUT", "/api/admin/settings/warehouse-api", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/warehouse-api"] });
      toast({ title: "倉庫API設定を保存しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const { data: inquiriesList = [], isLoading: inquiriesLoading } = useQuery<Inquiry[]>({
    queryKey: ["/api/admin/inquiries"],
  });

  const updateInquiryStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/inquiries/${id}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/inquiries"] });
      toast({ title: "ステータスを更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "ステータスの更新に失敗しました", variant: "destructive" });
    },
  });

  // Applications
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [showApplicationDetail, setShowApplicationDetail] = useState(false);
  const [applicationStatusFilter, setApplicationStatusFilter] = useState<string>("all");
  const [applicationMeetingNote, setApplicationMeetingNote] = useState("");
  const [applicationMeetingDate, setApplicationMeetingDate] = useState("");
  const [applicationRejectReason, setApplicationRejectReason] = useState("");
  const [contractResult, setContractResult] = useState<{ tempPassword?: string; emailSent: boolean; message: string } | null>(null);

  const { data: applicationsList = [], isLoading: applicationsLoading } = useQuery<Application[]>({
    queryKey: ["/api/admin/applications", applicationStatusFilter],
    queryFn: async () => {
      const url = applicationStatusFilter === "all"
        ? "/api/admin/applications"
        : `/api/admin/applications?status=${applicationStatusFilter}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch applications");
      return res.json();
    },
    enabled: isSystemAdmin,
  });

  const updateApplicationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, any> }) => {
      const res = await apiRequest("PATCH", `/api/admin/applications/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/applications"] });
      toast({ title: "申し込みを更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "更新に失敗しました", variant: "destructive" });
    },
  });

  const contractApplicationMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/admin/applications/${id}/contract`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/applications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/organizations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setContractResult(data);
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error?.message || "成約処理に失敗しました", variant: "destructive" });
    },
  });

  const openApplicationDetail = (app: Application) => {
    setSelectedApplication(app);
    setApplicationMeetingNote(app.meetingNote || "");
    setApplicationMeetingDate(app.meetingDate ? new Date(app.meetingDate).toISOString().slice(0, 16) : "");
    setApplicationRejectReason("");
    setContractResult(null);
    setShowApplicationDetail(true);
  };

  const getApplicationStatusBadge = (status: string) => {
    switch (status) {
      case "applied":
        return <Badge variant="secondary" data-testid={`badge-status-${status}`}><ClipboardList className="h-3 w-3 mr-1" />申し込み</Badge>;
      case "meeting_scheduled":
        return <Badge className="bg-blue-600 hover:bg-blue-700 text-white" data-testid={`badge-status-${status}`}><Calendar className="h-3 w-3 mr-1" />面談予定</Badge>;
      case "contracted":
        return <Badge className="bg-green-600 hover:bg-green-700 text-white" data-testid={`badge-status-${status}`}><Handshake className="h-3 w-3 mr-1" />成約</Badge>;
      case "rejected":
        return <Badge variant="destructive" data-testid={`badge-status-${status}`}><Ban className="h-3 w-3 mr-1" />却下</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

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

  const sectionInfo = sectionTitles[section] || sectionTitles.organizations;

  return (
    <div className="h-full overflow-auto p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-admin-title">
            <Shield className="w-6 h-6" />
            {sectionInfo.title}
          </h1>
          <p className="text-muted-foreground">{sectionInfo.description}</p>
        </div>
      </div>

      <Tabs value={section} className="space-y-4">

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
                                setConfirmAction({
                                  title: "組織を削除",
                                  description: `「${org.name}」を削除しますか？この操作は取り消せません。`,
                                  onConfirm: () => deleteOrgMutation.mutate(org.id),
                                });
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
                              setConfirmAction({
                                title: "メンバーを削除",
                                description: "このメンバーを組織から削除しますか？",
                                onConfirm: () => removeMemberMutation.mutate(member.id),
                              });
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

            {selectedOrg && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <div>
                    <CardTitle className="text-lg">機能アンロック管理</CardTitle>
                    <CardDescription>Phase 2機能の手動アンロック/ロック</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => initializeFeaturesMutation.mutate(selectedOrg.id)}
                      disabled={initializeFeaturesMutation.isPending}
                      data-testid="button-initialize-features"
                    >
                      Phase 1初期化
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => unlockAllFeaturesMutation.mutate(selectedOrg.id)}
                      disabled={unlockAllFeaturesMutation.isPending}
                      data-testid="button-unlock-all-features"
                    >
                      <Check className="w-4 h-4 mr-1" />
                      全機能アンロック
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {unlocksLoading ? (
                    <div className="text-center py-4 text-muted-foreground">読み込み中...</div>
                  ) : (
                    <div className="space-y-3">
                      {(phase2FeatureKeys as readonly string[]).map((fk) => {
                        const unlock = orgUnlocks.find((u) => u.featureKey === fk);
                        const progress = orgProgress.find((p) => p.featureKey === fk);
                        const isCurrentlyUnlocked = !!unlock;
                        const label = featureKeyLabels[fk as FeatureKey] ?? fk;

                        return (
                          <div
                            key={fk}
                            className="flex items-center justify-between p-3 rounded-md border"
                            data-testid={`feature-unlock-row-${fk}`}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-sm">{label}</span>
                                {isCurrentlyUnlocked ? (
                                  <Badge variant={unlock.unlockedBy === "admin" ? "default" : "secondary"} className="text-xs">
                                    {unlock.unlockedBy === "admin" ? "管理者" : "自動"}
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-xs">ロック中</Badge>
                                )}
                              </div>
                              {progress && progress.progress.length > 0 && !isCurrentlyUnlocked && (
                                <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                                  {progress.progress.map((p, i) => (
                                    <span key={i} className={p.met ? "text-green-600" : ""}>
                                      {p.label}: {p.current}/{p.required}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <Switch
                              checked={isCurrentlyUnlocked}
                              onCheckedChange={(checked) => {
                                toggleFeatureUnlockMutation.mutate({
                                  orgId: selectedOrg.id,
                                  featureKey: fk,
                                  action: checked ? "unlock" : "lock",
                                });
                              }}
                              disabled={toggleFeatureUnlockMutation.isPending}
                              data-testid={`switch-feature-${fk}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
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
                <div className="overflow-x-auto">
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
                                  setConfirmAction({
                                    title: "ユーザーを削除",
                                    description: `「${u.firstName} ${u.lastName}」を削除しますか？この操作は取り消せません。`,
                                    onConfirm: () => deleteUserMutation.mutate(u.id),
                                  });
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
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plugins" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Puzzle className="w-5 h-5" />
                プラグイン一覧
              </CardTitle>
              <CardDescription>プラグインの価格や説明を編集できます</CardDescription>
            </CardHeader>
            <CardContent>
              {pluginsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>名前</TableHead>
                        <TableHead>カテゴリ</TableHead>
                        <TableHead>月額</TableHead>
                        <TableHead>基本</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allPlugins.map(plugin => (
                        <TableRow key={plugin.id} data-testid={`row-plugin-${plugin.id}`}>
                          <TableCell className="font-mono text-xs">{plugin.id}</TableCell>
                          <TableCell data-testid={`text-admin-plugin-name-${plugin.id}`}>{plugin.name}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">{plugin.category}</Badge>
                          </TableCell>
                          <TableCell data-testid={`text-admin-plugin-price-${plugin.id}`}>
                            {plugin.monthlyPrice === 0 ? "無料" : `¥${plugin.monthlyPrice.toLocaleString()}`}
                          </TableCell>
                          <TableCell>
                            {plugin.isCore ? <Badge variant="default">基本</Badge> : null}
                          </TableCell>
                          <TableCell>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => {
                                setEditingPlugin(plugin);
                                setEditPluginName(plugin.name);
                                setEditPluginDesc(plugin.description || "");
                                setEditPluginPrice(plugin.monthlyPrice);
                                setEditPluginCategory(plugin.category);
                              }}
                              data-testid={`button-edit-plugin-${plugin.id}`}
                            >
                              <Edit className="w-4 h-4" />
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

          <Dialog open={!!editingPlugin} onOpenChange={(open) => !open && setEditingPlugin(null)}>
            <DialogContent data-testid="dialog-edit-plugin">
              <DialogHeader>
                <DialogTitle>プラグイン編集</DialogTitle>
                <DialogDescription>プラグインの名前、説明、価格を変更できます</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>名前</Label>
                  <Input
                    value={editPluginName}
                    onChange={(e) => setEditPluginName(e.target.value)}
                    data-testid="input-edit-plugin-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>説明</Label>
                  <Input
                    value={editPluginDesc}
                    onChange={(e) => setEditPluginDesc(e.target.value)}
                    data-testid="input-edit-plugin-desc"
                  />
                </div>
                <div className="space-y-2">
                  <Label>カテゴリ</Label>
                  <Select value={editPluginCategory} onValueChange={setEditPluginCategory}>
                    <SelectTrigger data-testid="select-edit-plugin-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="core">基本機能</SelectItem>
                      <SelectItem value="ec_integration">EC連携</SelectItem>
                      <SelectItem value="operations">運用管理</SelectItem>
                      <SelectItem value="analytics">分析</SelectItem>
                      <SelectItem value="automation">自動化</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>月額料金（円）</Label>
                  <Input
                    type="number"
                    min={0}
                    step={100}
                    value={editPluginPrice}
                    onChange={(e) => setEditPluginPrice(Number(e.target.value))}
                    data-testid="input-edit-plugin-price"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditingPlugin(null)}>
                  キャンセル
                </Button>
                <Button
                  onClick={() => editingPlugin && updatePluginMutation.mutate({
                    id: editingPlugin.id,
                    name: editPluginName,
                    description: editPluginDesc,
                    monthlyPrice: editPluginPrice,
                    category: editPluginCategory,
                  })}
                  disabled={updatePluginMutation.isPending || !editPluginName.trim()}
                  data-testid="button-submit-edit-plugin"
                >
                  {updatePluginMutation.isPending ? "更新中..." : "更新"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2" data-testid="title-timezone-settings">
                <Globe className="w-5 h-5" />
                タイムゾーン設定
              </CardTitle>
              <CardDescription>
                システム全体で使用するタイムゾーンを設定します。バッチ処理のスケジュールや日付表示に影響します。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-4">
                <div className="flex-1 max-w-sm space-y-2">
                  <Label>タイムゾーン</Label>
                  <Select value={selectedTimezone} onValueChange={setSelectedTimezone}>
                    <SelectTrigger data-testid="select-timezone">
                      <SelectValue placeholder="タイムゾーンを選択" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Asia/Tokyo">Asia/Tokyo (日本標準時 JST)</SelectItem>
                      <SelectItem value="Asia/Shanghai">Asia/Shanghai (中国標準時 CST)</SelectItem>
                      <SelectItem value="Asia/Seoul">Asia/Seoul (韓国標準時 KST)</SelectItem>
                      <SelectItem value="Asia/Taipei">Asia/Taipei (台北標準時 CST)</SelectItem>
                      <SelectItem value="Asia/Hong_Kong">Asia/Hong_Kong (香港時間 HKT)</SelectItem>
                      <SelectItem value="Asia/Singapore">Asia/Singapore (シンガポール標準時 SGT)</SelectItem>
                      <SelectItem value="Asia/Bangkok">Asia/Bangkok (インドシナ時間 ICT)</SelectItem>
                      <SelectItem value="Asia/Kolkata">Asia/Kolkata (インド標準時 IST)</SelectItem>
                      <SelectItem value="Asia/Dubai">Asia/Dubai (アラブ首長国連邦標準時 GST)</SelectItem>
                      <SelectItem value="Europe/London">Europe/London (グリニッジ標準時 GMT)</SelectItem>
                      <SelectItem value="Europe/Paris">Europe/Paris (中央ヨーロッパ時間 CET)</SelectItem>
                      <SelectItem value="Europe/Berlin">Europe/Berlin (中央ヨーロッパ時間 CET)</SelectItem>
                      <SelectItem value="America/New_York">America/New_York (東部標準時 EST)</SelectItem>
                      <SelectItem value="America/Chicago">America/Chicago (中部標準時 CST)</SelectItem>
                      <SelectItem value="America/Denver">America/Denver (山岳部標準時 MST)</SelectItem>
                      <SelectItem value="America/Los_Angeles">America/Los_Angeles (太平洋標準時 PST)</SelectItem>
                      <SelectItem value="Pacific/Honolulu">Pacific/Honolulu (ハワイ標準時 HST)</SelectItem>
                      <SelectItem value="Pacific/Auckland">Pacific/Auckland (ニュージーランド標準時 NZST)</SelectItem>
                      <SelectItem value="Australia/Sydney">Australia/Sydney (オーストラリア東部標準時 AEST)</SelectItem>
                      <SelectItem value="UTC">UTC (協定世界時)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={() => saveTimezoneMutation.mutate(selectedTimezone)}
                  disabled={saveTimezoneMutation.isPending || !selectedTimezone || selectedTimezone === timezoneData?.timezone}
                  data-testid="button-save-timezone"
                >
                  {saveTimezoneMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  保存
                </Button>
              </div>
              {timezoneData?.timezone && (
                <p className="text-sm text-muted-foreground mt-3" data-testid="text-current-timezone">
                  現在の設定: {timezoneData.timezone}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Stethoscope className="w-5 h-5" />
                  プラットフォーム診断
                </CardTitle>
                <CardDescription>
                  全プラットフォームのAPI設定状態を一括で確認できます
                </CardDescription>
              </div>
              <Button
                variant="outline"
                onClick={() => refetchDiagnostics()}
                disabled={diagnosticsLoading}
                data-testid="button-run-platform-diagnostics"
              >
                {diagnosticsLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                全プラットフォーム診断
              </Button>
            </CardHeader>
            <CardContent>
              {diagnosticsLoading ? (
                <div className="flex items-center justify-center py-8" data-testid="diagnostics-loading">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-muted-foreground">診断中...</span>
                </div>
              ) : platformDiagnostics?.platforms ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {platformDiagnostics.platforms.map((platform) => (
                    <Card key={platform.key} data-testid={`card-platform-${platform.key}`}>
                      <CardContent className="pt-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <Globe className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium" data-testid={`text-platform-name-${platform.key}`}>{platform.label}</span>
                          </div>
                          <Badge
                            variant={platform.status === "configured" ? "default" : platform.status === "partial" ? "secondary" : "destructive"}
                            data-testid={`badge-platform-status-${platform.key}`}
                          >
                            {platform.status === "configured" ? (
                              <><CheckCircle2 className="w-3 h-3 mr-1" />設定済み</>
                            ) : platform.status === "partial" ? (
                              <><AlertTriangle className="w-3 h-3 mr-1" />一部設定</>
                            ) : (
                              <><XCircle className="w-3 h-3 mr-1" />未設定</>
                            )}
                          </Badge>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-muted-foreground">設定完了度</span>
                            <span className="text-xs font-medium" data-testid={`text-completion-rate-${platform.key}`}>{platform.completionRate}%</span>
                          </div>
                          <Progress
                            value={platform.completionRate}
                            className="h-2"
                            data-testid={`progress-platform-${platform.key}`}
                          />
                        </div>

                        <Collapsible open={expandedPlatforms.has(platform.key)} onOpenChange={() => togglePlatformExpand(platform.key)}>
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="sm" className="w-full justify-between" data-testid={`button-expand-platform-${platform.key}`}>
                              <span className="text-xs">チェック項目詳細</span>
                              {expandedPlatforms.has(platform.key) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </Button>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="space-y-2 pt-2">
                              {platform.checks.map((check) => (
                                <div key={check.item} className="flex items-center justify-between gap-2 text-sm" data-testid={`check-item-${platform.key}-${check.item}`}>
                                  <span className="text-muted-foreground">{check.item}</span>
                                  {check.status === "ok" ? (
                                    <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" />
                                  ) : (
                                    <XCircle className="w-4 h-4 text-destructive shrink-0" />
                                  )}
                                </div>
                              ))}

                              <div className="pt-2 border-t">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground shrink-0">Callback URL:</span>
                                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded-md truncate flex-1" data-testid={`text-callback-url-${platform.key}`}>
                                    {platform.callbackUrl}
                                  </code>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => copyToClipboard(platform.callbackUrl)}
                                    data-testid={`button-copy-callback-${platform.key}`}
                                  >
                                    <Copy className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-diagnostics-empty">
                  診断データがありません。「全プラットフォーム診断」ボタンをクリックして診断を実行してください。
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api-settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Stripe決済設定
              </CardTitle>
              <CardDescription>
                プラグインの月額課金にStripe決済を利用します。StripeダッシュボードからAPIキーを取得して設定してください。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={stripeSettings?.hasPublishableKey ? "default" : "secondary"}>
                  {stripeSettings?.hasPublishableKey ? <Check className="w-3 h-3 mr-1" /> : null}
                  公開キー: {stripeSettings?.hasPublishableKey ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={stripeSettings?.hasSecretKey ? "default" : "secondary"}>
                  {stripeSettings?.hasSecretKey ? <Check className="w-3 h-3 mr-1" /> : null}
                  シークレットキー: {stripeSettings?.hasSecretKey ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={stripeSettings?.hasWebhookSecret ? "default" : "secondary"}>
                  {stripeSettings?.hasWebhookSecret ? <Check className="w-3 h-3 mr-1" /> : null}
                  Webhookシークレット: {stripeSettings?.hasWebhookSecret ? "設定済み" : "未設定"}
                </Badge>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="stripe-pk">Publishable Key（公開キー）</Label>
                  <Input
                    id="stripe-pk"
                    placeholder={stripeSettings?.hasPublishableKey ? "設定済み（変更する場合のみ入力）" : "pk_test_ または pk_live_ で始まるキー"}
                    value={stripePublishableKey}
                    onChange={(e) => setStripePublishableKey(e.target.value)}
                    data-testid="input-stripe-publishable-key"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stripe-sk">Secret Key（シークレットキー）</Label>
                  <Input
                    id="stripe-sk"
                    type="password"
                    placeholder={stripeSettings?.hasSecretKey ? "設定済み（変更する場合のみ入力）" : "sk_test_ または sk_live_ で始まるキー"}
                    value={stripeSecretKey}
                    onChange={(e) => setStripeSecretKey(e.target.value)}
                    data-testid="input-stripe-secret-key"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stripe-wh">Webhook Secret（任意）</Label>
                  <Input
                    id="stripe-wh"
                    type="password"
                    placeholder={stripeSettings?.hasWebhookSecret ? "設定済み（変更する場合のみ入力）" : "whsec_ で始まるキー"}
                    value={stripeWebhookSecret}
                    onChange={(e) => setStripeWebhookSecret(e.target.value)}
                    data-testid="input-stripe-webhook-secret"
                  />
                </div>
                <Button
                  onClick={() => {
                    const data: Record<string, string> = {};
                    if (stripePublishableKey) data.publishableKey = stripePublishableKey;
                    if (stripeSecretKey) data.secretKey = stripeSecretKey;
                    if (stripeWebhookSecret) data.webhookSecret = stripeWebhookSecret;
                    if (Object.keys(data).length === 0) {
                      toast({ title: "変更がありません", variant: "destructive" });
                      return;
                    }
                    saveStripeSettingsMutation.mutate(data);
                    setStripePublishableKey("");
                    setStripeSecretKey("");
                    setStripeWebhookSecret("");
                  }}
                  disabled={saveStripeSettingsMutation.isPending || (!stripePublishableKey && !stripeSecretKey && !stripeWebhookSecret)}
                  data-testid="button-save-stripe-settings"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveStripeSettingsMutation.isPending ? "保存中..." : "設定を保存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Brain className="w-5 h-5" />
                OpenAI API設定
              </CardTitle>
              <CardDescription>
                AI分析・予測機能にOpenAI APIを利用します。OpenAIのダッシュボードからAPIキーを取得して設定してください。Proプランの組織がAI機能を利用できます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={openaiSettings?.hasApiKey ? "default" : "secondary"} data-testid="badge-openai-status">
                  {openaiSettings?.hasApiKey ? <Check className="w-3 h-3 mr-1" /> : null}
                  APIキー: {openaiSettings?.hasApiKey ? "設定済み" : "未設定"}
                </Badge>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="openai-key">OpenAI API Key</Label>
                  <Input
                    id="openai-key"
                    type="password"
                    placeholder={openaiSettings?.hasApiKey ? "設定済み（変更する場合のみ入力）" : "sk- で始まるAPIキー"}
                    value={openaiApiKey}
                    onChange={(e) => setOpenaiApiKey(e.target.value)}
                    data-testid="input-openai-api-key"
                  />
                </div>
                <Button
                  onClick={() => {
                    if (!openaiApiKey) {
                      toast({ title: "変更がありません", variant: "destructive" });
                      return;
                    }
                    saveOpenaiSettingsMutation.mutate({ apiKey: openaiApiKey });
                    setOpenaiApiKey("");
                  }}
                  disabled={saveOpenaiSettingsMutation.isPending || !openaiApiKey}
                  data-testid="button-save-openai-settings"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveOpenaiSettingsMutation.isPending ? "保存中..." : "設定を保存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Store className="w-5 h-5" />
                Amazon SP-API設定
              </CardTitle>
              <CardDescription>
                ESCMSアプリのSP-API認証情報を一括管理します。Application IDも設定すると、テナントはSeller IDを入力してAmazonで認可するだけで接続できます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-primary hover:underline cursor-pointer w-full" data-testid="trigger-spapi-setup-guide">
                  <BookOpen className="w-4 h-4" />
                  設定手順ガイドを表示
                  <ChevronRight className="w-4 h-4 ml-auto transition-transform [[data-state=open]>&]:rotate-90" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-3 space-y-4 rounded-lg border p-4 bg-muted/30 text-sm" data-testid="section-spapi-setup-guide">
                    <div className="rounded-md bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-3">
                      <p className="text-xs text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 flex-shrink-0" />
                        この設定はシステム管理者が1回だけ行います。完了後、テナントはOAuth認可ボタンを押すだけで接続できます。
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-1.5">
                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold">1</span>
                        Amazon開発者アカウントの登録
                      </h4>
                      <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-7">
                        <li>
                          <a href="https://sellercentral.amazon.co.jp" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                            セラーセントラル<ExternalLink className="w-3 h-3" />
                          </a>
                          にログイン
                        </li>
                        <li>「アプリとサービス」→「アプリの開発」を開く</li>
                        <li>開発者プロファイルを作成（初回のみ）
                          <ul className="list-disc list-inside ml-4 mt-1 space-y-0.5 text-xs">
                            <li>データアクセス: 「プライベート開発者」を選択</li>
                            <li>ロール: Orders API を選択</li>
                          </ul>
                        </li>
                        <li>Amazonの審査完了を待つ（追加書類を求められた場合は5日以内に対応）</li>
                      </ol>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-1.5">
                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold">2</span>
                        AWS IAMの設定
                      </h4>
                      <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-7">
                        <li>
                          <a href="https://console.aws.amazon.com/iam/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                            AWSコンソール<ExternalLink className="w-3 h-3" />
                          </a>
                          でIAMポリシーを作成
                          <div className="mt-1 rounded bg-muted p-2 font-mono text-xs overflow-x-auto">
                            {`{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":"execute-api:Invoke","Resource":"arn:aws:execute-api:*:*:*"}]}`}
                          </div>
                        </li>
                        <li>IAMユーザーを作成（例: <code className="bg-muted px-1 rounded">escms-sp-api</code>）→ ポリシーをアタッチ</li>
                        <li>
                          <strong>AWS Access Key ID</strong> と <strong>AWS Secret Access Key</strong> を取得・保存
                          <span className="text-destructive text-xs ml-1">※Secret Keyは一度しか表示されません</span>
                        </li>
                        <li>IAMロールを作成 → 同じポリシーをアタッチ → <strong>ARN</strong> を記録</li>
                      </ol>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-1.5">
                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold">3</span>
                        SP-APIアプリの登録
                      </h4>
                      <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-7">
                        <li>セラーセントラル →「アプリの開発」→「新しいアプリクライアントを追加」</li>
                        <li>アプリ名を入力（例: <code className="bg-muted px-1 rounded">ESCMS受注管理</code>）</li>
                        <li>IAM ARN にステップ2で取得したロールARNを設定</li>
                        <li>
                          OAuth設定（重要）:
                          <div className="mt-1 rounded border bg-background p-2 space-y-1">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-muted-foreground w-28 flex-shrink-0">Login URI:</span>
                              <code className="bg-muted px-1.5 py-0.5 rounded text-xs">{`https://<あなたのドメイン>/api/amazon/oauth/initiate`}</code>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-muted-foreground w-28 flex-shrink-0">Redirect URI:</span>
                              <code className="bg-muted px-1.5 py-0.5 rounded text-xs">{`https://<あなたのドメイン>/api/amazon/oauth/callback`}</code>
                            </div>
                          </div>
                        </li>
                        <li><strong>LWA Client ID</strong> と <strong>LWA Client Secret</strong> を取得</li>
                      </ol>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-1.5">
                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold">4</span>
                        下記フォームに入力して保存
                      </h4>
                      <div className="ml-7">
                        <div className="rounded border bg-background p-2 space-y-1">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-muted-foreground w-36 flex-shrink-0">LWA Client ID →</span>
                            <span>下記「LWA Client ID」欄</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-muted-foreground w-36 flex-shrink-0">LWA Client Secret →</span>
                            <span>下記「LWA Client Secret」欄</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-muted-foreground w-36 flex-shrink-0">AWS Access Key ID →</span>
                            <span>下記「AWS Access Key ID」欄</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-muted-foreground w-36 flex-shrink-0">AWS Secret Access Key →</span>
                            <span>下記「AWS Secret Access Key」欄</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-muted-foreground w-36 flex-shrink-0">Application ID →</span>
                            <span>下記「Application ID」欄（OAuth認可フローに必要）</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 space-y-1.5">
                      <p className="text-xs font-medium text-amber-800 dark:text-amber-300">トラブルシューティング</p>
                      <ul className="text-xs text-amber-700 dark:text-amber-400 space-y-1 list-disc list-inside">
                        <li><strong>InvalidGrant</strong> → テナントに再認可を依頼</li>
                        <li><strong>AccessDenied</strong> → IAMポリシーに <code className="bg-amber-100 dark:bg-amber-900 px-1 rounded">execute-api:Invoke</code> 権限があるか確認</li>
                        <li><strong>InvalidSignature</strong> → AWS Access Key / Secret Key を再確認</li>
                        <li><strong>Unauthorized</strong> → LWA Client ID / Secret を再確認</li>
                      </ul>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href="https://developer-docs.amazon.com/sp-api/docs/sp-api-registration-overview"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                        data-testid="link-spapi-docs"
                      >
                        <ExternalLink className="w-3 h-3" />
                        SP-API公式ドキュメント
                      </a>
                      <span className="text-muted-foreground text-xs">|</span>
                      <a
                        href="https://sellercentral.amazon.co.jp/help"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        セラーセントラル ヘルプ
                      </a>
                      <span className="text-muted-foreground text-xs">|</span>
                      <a
                        href="https://docs.aws.amazon.com/iam/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        AWS IAMドキュメント
                      </a>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={amazonSpApiSettings?.hasClientId ? "default" : "secondary"} data-testid="badge-spapi-clientid">
                  {amazonSpApiSettings?.hasClientId ? <Check className="w-3 h-3 mr-1" /> : null}
                  Client ID: {amazonSpApiSettings?.hasClientId ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={amazonSpApiSettings?.hasClientSecret ? "default" : "secondary"} data-testid="badge-spapi-clientsecret">
                  {amazonSpApiSettings?.hasClientSecret ? <Check className="w-3 h-3 mr-1" /> : null}
                  Client Secret: {amazonSpApiSettings?.hasClientSecret ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={amazonSpApiSettings?.hasAwsAccessKeyId ? "default" : "secondary"} data-testid="badge-spapi-awskey">
                  {amazonSpApiSettings?.hasAwsAccessKeyId ? <Check className="w-3 h-3 mr-1" /> : null}
                  AWS Access Key: {amazonSpApiSettings?.hasAwsAccessKeyId ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={amazonSpApiSettings?.hasAwsSecretAccessKey ? "default" : "secondary"} data-testid="badge-spapi-awssecret">
                  {amazonSpApiSettings?.hasAwsSecretAccessKey ? <Check className="w-3 h-3 mr-1" /> : null}
                  AWS Secret Key: {amazonSpApiSettings?.hasAwsSecretAccessKey ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={amazonSpApiSettings?.hasApplicationId ? "default" : "secondary"} data-testid="badge-spapi-appid">
                  {amazonSpApiSettings?.hasApplicationId ? <Check className="w-3 h-3 mr-1" /> : null}
                  Application ID: {amazonSpApiSettings?.hasApplicationId ? "設定済み" : "未設定"}
                </Badge>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="spapi-clientid">LWA Client ID</Label>
                  <Input
                    id="spapi-clientid"
                    placeholder={amazonSpApiSettings?.hasClientId ? `${amazonSpApiSettings.clientIdPreview}（変更する場合のみ入力）` : "amzn1.application-oa2-client.xxx"}
                    value={spApiClientId}
                    onChange={(e) => setSpApiClientId(e.target.value)}
                    data-testid="input-spapi-client-id"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spapi-clientsecret">LWA Client Secret</Label>
                  <Input
                    id="spapi-clientsecret"
                    type="password"
                    placeholder={amazonSpApiSettings?.hasClientSecret ? "設定済み（変更する場合のみ入力）" : "Client Secret"}
                    value={spApiClientSecret}
                    onChange={(e) => setSpApiClientSecret(e.target.value)}
                    data-testid="input-spapi-client-secret"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spapi-awskey">AWS Access Key ID</Label>
                  <Input
                    id="spapi-awskey"
                    placeholder={amazonSpApiSettings?.hasAwsAccessKeyId ? `${amazonSpApiSettings.awsAccessKeyIdPreview}（変更する場合のみ入力）` : "AKIAxxxxxxxx"}
                    value={spApiAwsAccessKeyId}
                    onChange={(e) => setSpApiAwsAccessKeyId(e.target.value)}
                    data-testid="input-spapi-aws-access-key"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spapi-awssecret">AWS Secret Access Key</Label>
                  <Input
                    id="spapi-awssecret"
                    type="password"
                    placeholder={amazonSpApiSettings?.hasAwsSecretAccessKey ? "設定済み（変更する場合のみ入力）" : "AWS Secret Key"}
                    value={spApiAwsSecretAccessKey}
                    onChange={(e) => setSpApiAwsSecretAccessKey(e.target.value)}
                    data-testid="input-spapi-aws-secret-key"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spapi-appid">Application ID</Label>
                  <Input
                    id="spapi-appid"
                    placeholder={amazonSpApiSettings?.hasApplicationId ? `${amazonSpApiSettings.applicationIdPreview}（変更する場合のみ入力）` : "amzn1.sp.solution.xxx"}
                    value={spApiApplicationId}
                    onChange={(e) => setSpApiApplicationId(e.target.value)}
                    data-testid="input-spapi-application-id"
                  />
                  <p className="text-xs text-muted-foreground">
                    Seller Central → アプリ開発 → アプリの編集 で確認できるアプリIDです。OAuth認可フローに必要です。
                  </p>
                </div>
                <Button
                  onClick={() => {
                    const data: Record<string, string> = {};
                    if (spApiClientId) data.clientId = spApiClientId;
                    if (spApiClientSecret) data.clientSecret = spApiClientSecret;
                    if (spApiAwsAccessKeyId) data.awsAccessKeyId = spApiAwsAccessKeyId;
                    if (spApiAwsSecretAccessKey) data.awsSecretAccessKey = spApiAwsSecretAccessKey;
                    if (spApiApplicationId) data.applicationId = spApiApplicationId;
                    if (Object.keys(data).length === 0) {
                      toast({ title: "変更がありません", variant: "destructive" });
                      return;
                    }
                    saveAmazonSpApiSettingsMutation.mutate(data);
                    setSpApiClientId("");
                    setSpApiClientSecret("");
                    setSpApiAwsAccessKeyId("");
                    setSpApiAwsSecretAccessKey("");
                    setSpApiApplicationId("");
                  }}
                  disabled={saveAmazonSpApiSettingsMutation.isPending || (!spApiClientId && !spApiClientSecret && !spApiAwsAccessKeyId && !spApiAwsSecretAccessKey && !spApiApplicationId)}
                  data-testid="button-save-spapi-settings"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveAmazonSpApiSettingsMutation.isPending ? "保存中..." : "設定を保存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Store className="w-5 h-5" />
                BASE API設定
              </CardTitle>
              <CardDescription>
                BASE開発者アプリの認証情報を一括管理します。設定すると、テナントはOAuth認可するだけでBASEショップを接続できます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={baseApiSettings?.hasClientId ? "default" : "secondary"} data-testid="badge-base-clientid">
                  {baseApiSettings?.hasClientId ? <Check className="w-3 h-3 mr-1" /> : null}
                  Client ID: {baseApiSettings?.hasClientId ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={baseApiSettings?.hasClientSecret ? "default" : "secondary"} data-testid="badge-base-clientsecret">
                  {baseApiSettings?.hasClientSecret ? <Check className="w-3 h-3 mr-1" /> : null}
                  Client Secret: {baseApiSettings?.hasClientSecret ? "設定済み" : "未設定"}
                </Badge>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="base-clientid">Client ID</Label>
                  <Input
                    id="base-clientid"
                    placeholder={baseApiSettings?.hasClientId ? `${baseApiSettings.clientIdPreview}（変更する場合のみ入力）` : "BASE開発者アプリのClient ID"}
                    value={baseApiClientId}
                    onChange={(e) => setBaseApiClientId(e.target.value)}
                    data-testid="input-base-client-id"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="base-clientsecret">Client Secret</Label>
                  <Input
                    id="base-clientsecret"
                    type="password"
                    placeholder={baseApiSettings?.hasClientSecret ? "設定済み（変更する場合のみ入力）" : "BASE開発者アプリのClient Secret"}
                    value={baseApiClientSecret}
                    onChange={(e) => setBaseApiClientSecret(e.target.value)}
                    data-testid="input-base-client-secret"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  BASE Developers（https://developers.thebase.in/）でアプリを作成し、Client IDとClient Secretを取得してください。リダイレクトURIには <code className="bg-muted px-1 rounded">{window.location.origin}/api/base/oauth/callback</code> を設定してください。
                </p>
                <Button
                  onClick={() => {
                    const data: Record<string, string> = {};
                    if (baseApiClientId) data.clientId = baseApiClientId;
                    if (baseApiClientSecret) data.clientSecret = baseApiClientSecret;
                    if (Object.keys(data).length === 0) {
                      toast({ title: "変更がありません", variant: "destructive" });
                      return;
                    }
                    saveBaseApiSettingsMutation.mutate(data);
                    setBaseApiClientId("");
                    setBaseApiClientSecret("");
                  }}
                  disabled={saveBaseApiSettingsMutation.isPending || (!baseApiClientId && !baseApiClientSecret)}
                  data-testid="button-save-base-settings"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveBaseApiSettingsMutation.isPending ? "保存中..." : "設定を保存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Store className="w-5 h-5" />
                Shopify API設定
              </CardTitle>
              <CardDescription>
                ShopifyパートナーアプリのAPI Keyとシークレットを一括管理します。設定すると、テナントはOAuth認可するだけでShopifyストアを接続できます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={shopifyApiSettings?.hasClientId ? "default" : "secondary"} data-testid="badge-shopify-clientid">
                  {shopifyApiSettings?.hasClientId ? <Check className="w-3 h-3 mr-1" /> : null}
                  API Key: {shopifyApiSettings?.hasClientId ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={shopifyApiSettings?.hasClientSecret ? "default" : "secondary"} data-testid="badge-shopify-clientsecret">
                  {shopifyApiSettings?.hasClientSecret ? <Check className="w-3 h-3 mr-1" /> : null}
                  API Secret: {shopifyApiSettings?.hasClientSecret ? "設定済み" : "未設定"}
                </Badge>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="shopify-clientid">API Key</Label>
                  <Input
                    id="shopify-clientid"
                    placeholder={shopifyApiSettings?.hasClientId ? `${shopifyApiSettings.clientIdPreview}（変更する場合のみ入力）` : "ShopifyアプリのAPI Key"}
                    value={shopifyApiClientId}
                    onChange={(e) => setShopifyApiClientId(e.target.value)}
                    data-testid="input-shopify-client-id"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shopify-clientsecret">API Secret Key</Label>
                  <Input
                    id="shopify-clientsecret"
                    type="password"
                    placeholder={shopifyApiSettings?.hasClientSecret ? "設定済み（変更する場合のみ入力）" : "ShopifyアプリのAPI Secret Key"}
                    value={shopifyApiClientSecret}
                    onChange={(e) => setShopifyApiClientSecret(e.target.value)}
                    data-testid="input-shopify-client-secret"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Shopify Partners（https://partners.shopify.com/）でアプリを作成してください。リダイレクトURLには <code className="bg-muted px-1 rounded">{window.location.origin}/api/shopify/oauth/callback</code> を設定してください。
                </p>
                <Button
                  onClick={() => {
                    const data: Record<string, string> = {};
                    if (shopifyApiClientId) data.clientId = shopifyApiClientId;
                    if (shopifyApiClientSecret) data.clientSecret = shopifyApiClientSecret;
                    if (Object.keys(data).length === 0) {
                      toast({ title: "変更がありません", variant: "destructive" });
                      return;
                    }
                    saveShopifyApiSettingsMutation.mutate(data);
                    setShopifyApiClientId("");
                    setShopifyApiClientSecret("");
                  }}
                  disabled={saveShopifyApiSettingsMutation.isPending || (!shopifyApiClientId && !shopifyApiClientSecret)}
                  data-testid="button-save-shopify-settings"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveShopifyApiSettingsMutation.isPending ? "保存中..." : "設定を保存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Store className="w-5 h-5" />
                eBay API設定
              </CardTitle>
              <CardDescription>
                eBay Developer ProgramのAPI資格情報を一括管理します。設定すると、テナントはOAuth認可するだけでeBayアカウントを接続できます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={ebayApiSettings?.hasClientId ? "default" : "secondary"} data-testid="badge-ebay-clientid">
                  {ebayApiSettings?.hasClientId ? <Check className="w-3 h-3 mr-1" /> : null}
                  App ID: {ebayApiSettings?.hasClientId ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={ebayApiSettings?.hasClientSecret ? "default" : "secondary"} data-testid="badge-ebay-clientsecret">
                  {ebayApiSettings?.hasClientSecret ? <Check className="w-3 h-3 mr-1" /> : null}
                  Cert ID: {ebayApiSettings?.hasClientSecret ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={ebayApiSettings?.hasRuName ? "default" : "secondary"} data-testid="badge-ebay-runame">
                  {ebayApiSettings?.hasRuName ? <Check className="w-3 h-3 mr-1" /> : null}
                  RuName: {ebayApiSettings?.hasRuName ? "設定済み" : "未設定"}
                </Badge>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ebay-clientid">App ID (Client ID)</Label>
                  <Input
                    id="ebay-clientid"
                    placeholder={ebayApiSettings?.hasClientId ? `${ebayApiSettings.clientIdPreview}（変更する場合のみ入力）` : "eBayアプリのApp ID"}
                    value={ebayApiClientId}
                    onChange={(e) => setEbayApiClientId(e.target.value)}
                    data-testid="input-ebay-client-id"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ebay-clientsecret">Cert ID (Client Secret)</Label>
                  <Input
                    id="ebay-clientsecret"
                    type="password"
                    placeholder={ebayApiSettings?.hasClientSecret ? "設定済み（変更する場合のみ入力）" : "eBayアプリのCert ID"}
                    value={ebayApiClientSecret}
                    onChange={(e) => setEbayApiClientSecret(e.target.value)}
                    data-testid="input-ebay-client-secret"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ebay-runame">RuName (Redirect URL Name)</Label>
                  <Input
                    id="ebay-runame"
                    placeholder={ebayApiSettings?.hasRuName ? `${ebayApiSettings.ruNamePreview}（変更する場合のみ入力）` : "eBayアプリのRuName"}
                    value={ebayApiRuName}
                    onChange={(e) => setEbayApiRuName(e.target.value)}
                    data-testid="input-ebay-ru-name"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  eBay Developer Program（https://developer.ebay.com/）でアプリを作成してください。RuNameの「Accept URL」には <code className="bg-muted px-1 rounded">{window.location.origin}/api/ebay/oauth/callback</code> を設定してください。
                </p>
                <Button
                  onClick={() => {
                    const data: Record<string, string> = {};
                    if (ebayApiClientId) data.clientId = ebayApiClientId;
                    if (ebayApiClientSecret) data.clientSecret = ebayApiClientSecret;
                    if (ebayApiRuName) data.ruName = ebayApiRuName;
                    if (Object.keys(data).length === 0) {
                      toast({ title: "変更がありません", variant: "destructive" });
                      return;
                    }
                    saveEbayApiSettingsMutation.mutate(data);
                    setEbayApiClientId("");
                    setEbayApiClientSecret("");
                    setEbayApiRuName("");
                  }}
                  disabled={saveEbayApiSettingsMutation.isPending || (!ebayApiClientId && !ebayApiClientSecret && !ebayApiRuName)}
                  data-testid="button-save-ebay-settings"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveEbayApiSettingsMutation.isPending ? "保存中..." : "設定を保存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Store className="w-5 h-5" />
                Etsy API設定
              </CardTitle>
              <CardDescription>
                Etsy Developer ProgramのAPI Keystringを一括管理します。設定すると、テナントはOAuth認可するだけでEtsyショップを接続できます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={etsyApiSettings?.hasApiKey ? "default" : "secondary"} data-testid="badge-etsy-apikey">
                  {etsyApiSettings?.hasApiKey ? <Check className="w-3 h-3 mr-1" /> : null}
                  API Keystring: {etsyApiSettings?.hasApiKey ? "設定済み" : "未設定"}
                </Badge>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="etsy-apikey">API Keystring</Label>
                  <Input
                    id="etsy-apikey"
                    type="password"
                    placeholder={etsyApiSettings?.hasApiKey ? `${etsyApiSettings.apiKeyPreview}（変更する場合のみ入力）` : "EtsyアプリのAPI Keystring"}
                    value={etsyApiKey}
                    onChange={(e) => setEtsyApiKey(e.target.value)}
                    data-testid="input-etsy-api-key"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Etsy Developer Portal（https://www.etsy.com/developers/）でアプリを作成してください。Callback URLには <code className="bg-muted px-1 rounded">{window.location.origin}/api/etsy/oauth/callback</code> を設定してください。
                </p>
                <Button
                  onClick={() => {
                    if (!etsyApiKey) {
                      toast({ title: "変更がありません", variant: "destructive" });
                      return;
                    }
                    saveEtsyApiSettingsMutation.mutate({ apiKey: etsyApiKey });
                    setEtsyApiKey("");
                  }}
                  disabled={saveEtsyApiSettingsMutation.isPending || !etsyApiKey}
                  data-testid="button-save-etsy-settings"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveEtsyApiSettingsMutation.isPending ? "保存中..." : "設定を保存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Store className="w-5 h-5" />
                カラーミーショップ API設定
              </CardTitle>
              <CardDescription>
                カラーミーショップのOAuthアプリ認証情報を一括管理します。設定すると、テナントはOAuth認可するだけでカラーミーショップを接続できます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={colormeApiSettings?.hasClientId ? "default" : "secondary"} data-testid="badge-colorme-clientid">
                  {colormeApiSettings?.hasClientId ? <Check className="w-3 h-3 mr-1" /> : null}
                  Client ID: {colormeApiSettings?.hasClientId ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={colormeApiSettings?.hasClientSecret ? "default" : "secondary"} data-testid="badge-colorme-clientsecret">
                  {colormeApiSettings?.hasClientSecret ? <Check className="w-3 h-3 mr-1" /> : null}
                  Client Secret: {colormeApiSettings?.hasClientSecret ? "設定済み" : "未設定"}
                </Badge>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="colorme-clientid">Client ID</Label>
                  <Input
                    id="colorme-clientid"
                    placeholder={colormeApiSettings?.hasClientId ? `${colormeApiSettings.clientIdPreview}（変更する場合のみ入力）` : "カラーミーショップのClient ID"}
                    value={colormeApiClientId}
                    onChange={(e) => setColormeApiClientId(e.target.value)}
                    data-testid="input-colorme-client-id"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="colorme-clientsecret">Client Secret</Label>
                  <Input
                    id="colorme-clientsecret"
                    type="password"
                    placeholder={colormeApiSettings?.hasClientSecret ? "設定済み（変更する場合のみ入力）" : "カラーミーショップのClient Secret"}
                    value={colormeApiClientSecret}
                    onChange={(e) => setColormeApiClientSecret(e.target.value)}
                    data-testid="input-colorme-client-secret"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  カラーミーショップ デベロッパー（https://api.shop-pro.jp/developers/）でアプリを作成してください。リダイレクトURIには <code className="bg-muted px-1 rounded">{window.location.origin}/api/colorme/oauth/callback</code> を設定してください。
                </p>
                <Button
                  onClick={() => {
                    const data: Record<string, string> = {};
                    if (colormeApiClientId) data.clientId = colormeApiClientId;
                    if (colormeApiClientSecret) data.clientSecret = colormeApiClientSecret;
                    if (Object.keys(data).length === 0) {
                      toast({ title: "変更がありません", variant: "destructive" });
                      return;
                    }
                    saveColormeApiSettingsMutation.mutate(data);
                    setColormeApiClientId("");
                    setColormeApiClientSecret("");
                  }}
                  disabled={saveColormeApiSettingsMutation.isPending || (!colormeApiClientId && !colormeApiClientSecret)}
                  data-testid="button-save-colorme-settings"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveColormeApiSettingsMutation.isPending ? "保存中..." : "設定を保存"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Package className="w-5 h-5" />
                倉庫API設定
              </CardTitle>
              <CardDescription>
                FBAマルチチャネル、OpenLogi、StockCrewのAPI認証情報を管理します。テナントが倉庫連携を利用する際に使用されます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="text-sm font-semibold mb-3">FBA マルチチャネル</h4>
                <div className="flex flex-wrap gap-3 mb-4">
                  <Badge variant={warehouseApiSettings?.fba?.hasAccessKeyId ? "default" : "secondary"} data-testid="badge-fba-accesskey">
                    {warehouseApiSettings?.fba?.hasAccessKeyId ? <Check className="w-3 h-3 mr-1" /> : null}
                    Access Key: {warehouseApiSettings?.fba?.hasAccessKeyId ? "設定済み" : "未設定"}
                  </Badge>
                  <Badge variant={warehouseApiSettings?.fba?.hasSecretAccessKey ? "default" : "secondary"} data-testid="badge-fba-secretkey">
                    {warehouseApiSettings?.fba?.hasSecretAccessKey ? <Check className="w-3 h-3 mr-1" /> : null}
                    Secret Key: {warehouseApiSettings?.fba?.hasSecretAccessKey ? "設定済み" : "未設定"}
                  </Badge>
                  <Badge variant={warehouseApiSettings?.fba?.hasRegion ? "default" : "secondary"} data-testid="badge-fba-region">
                    {warehouseApiSettings?.fba?.hasRegion ? <Check className="w-3 h-3 mr-1" /> : null}
                    Region: {warehouseApiSettings?.fba?.region || "未設定"}
                  </Badge>
                </div>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="fba-accesskey">AWS Access Key ID</Label>
                    <Input
                      id="fba-accesskey"
                      type="password"
                      placeholder={warehouseApiSettings?.fba?.hasAccessKeyId ? "設定済み（変更する場合のみ入力）" : "AKIAxxxxxxxx"}
                      value={warehouseFbaAccessKeyId}
                      onChange={(e) => setWarehouseFbaAccessKeyId(e.target.value)}
                      data-testid="input-fba-access-key"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fba-secretkey">AWS Secret Access Key</Label>
                    <Input
                      id="fba-secretkey"
                      type="password"
                      placeholder={warehouseApiSettings?.fba?.hasSecretAccessKey ? "設定済み（変更する場合のみ入力）" : "Secret Key"}
                      value={warehouseFbaSecretAccessKey}
                      onChange={(e) => setWarehouseFbaSecretAccessKey(e.target.value)}
                      data-testid="input-fba-secret-key"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fba-region">リージョン</Label>
                    <Input
                      id="fba-region"
                      placeholder={warehouseApiSettings?.fba?.region || "us-east-1"}
                      value={warehouseFbaRegion}
                      onChange={(e) => setWarehouseFbaRegion(e.target.value)}
                      data-testid="input-fba-region"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold mb-3">OpenLogi</h4>
                <div className="flex flex-wrap gap-3 mb-4">
                  <Badge variant={warehouseApiSettings?.openlogi?.hasApiKey ? "default" : "secondary"} data-testid="badge-openlogi-apikey">
                    {warehouseApiSettings?.openlogi?.hasApiKey ? <Check className="w-3 h-3 mr-1" /> : null}
                    API Key: {warehouseApiSettings?.openlogi?.hasApiKey ? "設定済み" : "未設定"}
                  </Badge>
                  <Badge variant={warehouseApiSettings?.openlogi?.hasApiSecret ? "default" : "secondary"} data-testid="badge-openlogi-apisecret">
                    {warehouseApiSettings?.openlogi?.hasApiSecret ? <Check className="w-3 h-3 mr-1" /> : null}
                    API Secret: {warehouseApiSettings?.openlogi?.hasApiSecret ? "設定済み" : "未設定"}
                  </Badge>
                  <Badge variant={warehouseApiSettings?.openlogi?.hasEndpoint ? "default" : "secondary"} data-testid="badge-openlogi-endpoint">
                    {warehouseApiSettings?.openlogi?.hasEndpoint ? <Check className="w-3 h-3 mr-1" /> : null}
                    Endpoint: {warehouseApiSettings?.openlogi?.endpoint || "未設定"}
                  </Badge>
                </div>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="openlogi-apikey">API Key</Label>
                    <Input
                      id="openlogi-apikey"
                      type="password"
                      placeholder={warehouseApiSettings?.openlogi?.hasApiKey ? "設定済み（変更する場合のみ入力）" : "API Key"}
                      value={warehouseOpenlogiApiKey}
                      onChange={(e) => setWarehouseOpenlogiApiKey(e.target.value)}
                      data-testid="input-openlogi-api-key"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="openlogi-apisecret">API Secret</Label>
                    <Input
                      id="openlogi-apisecret"
                      type="password"
                      placeholder={warehouseApiSettings?.openlogi?.hasApiSecret ? "設定済み（変更する場合のみ入力）" : "API Secret"}
                      value={warehouseOpenlogiApiSecret}
                      onChange={(e) => setWarehouseOpenlogiApiSecret(e.target.value)}
                      data-testid="input-openlogi-api-secret"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="openlogi-endpoint">エンドポイントURL</Label>
                    <Input
                      id="openlogi-endpoint"
                      placeholder={warehouseApiSettings?.openlogi?.endpoint || "https://api.openlogi.com/api/v2"}
                      value={warehouseOpenlogiEndpoint}
                      onChange={(e) => setWarehouseOpenlogiEndpoint(e.target.value)}
                      data-testid="input-openlogi-endpoint"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold mb-3">StockCrew</h4>
                <div className="flex flex-wrap gap-3 mb-4">
                  <Badge variant={warehouseApiSettings?.stockcrew?.hasApiKey ? "default" : "secondary"} data-testid="badge-stockcrew-apikey">
                    {warehouseApiSettings?.stockcrew?.hasApiKey ? <Check className="w-3 h-3 mr-1" /> : null}
                    API Key: {warehouseApiSettings?.stockcrew?.hasApiKey ? "設定済み" : "未設定"}
                  </Badge>
                  <Badge variant={warehouseApiSettings?.stockcrew?.hasApiSecret ? "default" : "secondary"} data-testid="badge-stockcrew-apisecret">
                    {warehouseApiSettings?.stockcrew?.hasApiSecret ? <Check className="w-3 h-3 mr-1" /> : null}
                    API Secret: {warehouseApiSettings?.stockcrew?.hasApiSecret ? "設定済み" : "未設定"}
                  </Badge>
                  <Badge variant={warehouseApiSettings?.stockcrew?.hasEndpoint ? "default" : "secondary"} data-testid="badge-stockcrew-endpoint">
                    {warehouseApiSettings?.stockcrew?.hasEndpoint ? <Check className="w-3 h-3 mr-1" /> : null}
                    Endpoint: {warehouseApiSettings?.stockcrew?.endpoint || "未設定"}
                  </Badge>
                </div>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="stockcrew-apikey">API Key</Label>
                    <Input
                      id="stockcrew-apikey"
                      type="password"
                      placeholder={warehouseApiSettings?.stockcrew?.hasApiKey ? "設定済み（変更する場合のみ入力）" : "API Key"}
                      value={warehouseStockcrewApiKey}
                      onChange={(e) => setWarehouseStockcrewApiKey(e.target.value)}
                      data-testid="input-stockcrew-api-key"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="stockcrew-apisecret">API Secret</Label>
                    <Input
                      id="stockcrew-apisecret"
                      type="password"
                      placeholder={warehouseApiSettings?.stockcrew?.hasApiSecret ? "設定済み（変更する場合のみ入力）" : "API Secret"}
                      value={warehouseStockcrewApiSecret}
                      onChange={(e) => setWarehouseStockcrewApiSecret(e.target.value)}
                      data-testid="input-stockcrew-api-secret"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="stockcrew-endpoint">エンドポイントURL</Label>
                    <Input
                      id="stockcrew-endpoint"
                      placeholder={warehouseApiSettings?.stockcrew?.endpoint || "https://api.stockcrew.jp/v1"}
                      value={warehouseStockcrewEndpoint}
                      onChange={(e) => setWarehouseStockcrewEndpoint(e.target.value)}
                      data-testid="input-stockcrew-endpoint"
                    />
                  </div>
                </div>
              </div>

              <Button
                onClick={() => {
                  const data: Record<string, string> = {};
                  if (warehouseFbaAccessKeyId) data.fbaAccessKeyId = warehouseFbaAccessKeyId;
                  if (warehouseFbaSecretAccessKey) data.fbaSecretAccessKey = warehouseFbaSecretAccessKey;
                  if (warehouseFbaRegion) data.fbaRegion = warehouseFbaRegion;
                  if (warehouseOpenlogiApiKey) data.openlogiApiKey = warehouseOpenlogiApiKey;
                  if (warehouseOpenlogiApiSecret) data.openlogiApiSecret = warehouseOpenlogiApiSecret;
                  if (warehouseOpenlogiEndpoint) data.openlogiEndpoint = warehouseOpenlogiEndpoint;
                  if (warehouseStockcrewApiKey) data.stockcrewApiKey = warehouseStockcrewApiKey;
                  if (warehouseStockcrewApiSecret) data.stockcrewApiSecret = warehouseStockcrewApiSecret;
                  if (warehouseStockcrewEndpoint) data.stockcrewEndpoint = warehouseStockcrewEndpoint;
                  if (Object.keys(data).length === 0) {
                    toast({ title: "変更がありません", variant: "destructive" });
                    return;
                  }
                  saveWarehouseApiSettingsMutation.mutate(data);
                  setWarehouseFbaAccessKeyId("");
                  setWarehouseFbaSecretAccessKey("");
                  setWarehouseFbaRegion("");
                  setWarehouseOpenlogiApiKey("");
                  setWarehouseOpenlogiApiSecret("");
                  setWarehouseOpenlogiEndpoint("");
                  setWarehouseStockcrewApiKey("");
                  setWarehouseStockcrewApiSecret("");
                  setWarehouseStockcrewEndpoint("");
                }}
                disabled={saveWarehouseApiSettingsMutation.isPending || (!warehouseFbaAccessKeyId && !warehouseFbaSecretAccessKey && !warehouseFbaRegion && !warehouseOpenlogiApiKey && !warehouseOpenlogiApiSecret && !warehouseOpenlogiEndpoint && !warehouseStockcrewApiKey && !warehouseStockcrewApiSecret && !warehouseStockcrewEndpoint)}
                data-testid="button-save-warehouse-settings"
              >
                <Save className="w-4 h-4 mr-2" />
                {saveWarehouseApiSettingsMutation.isPending ? "保存中..." : "設定を保存"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mail-notification" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Mail className="w-5 h-5" />
                デフォルトSMTP設定
              </CardTitle>
              <CardDescription>
                システム全体のデフォルトメール送信設定です。テナントが個別にSMTP設定をしていない場合、この設定が使用されます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3 mb-4">
                <Badge variant={smtpSettings?.host ? "default" : "secondary"} data-testid="badge-smtp-host-status">
                  {smtpSettings?.host ? <Check className="w-3 h-3 mr-1" /> : null}
                  ホスト: {smtpSettings?.host ? "設定済み" : "未設定"}
                </Badge>
                <Badge variant={smtpSettings?.hasPassword ? "default" : "secondary"} data-testid="badge-smtp-password-status">
                  {smtpSettings?.hasPassword ? <Check className="w-3 h-3 mr-1" /> : null}
                  パスワード: {smtpSettings?.hasPassword ? "設定済み" : "未設定"}
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtp-host">SMTPホスト</Label>
                  <Input
                    id="smtp-host"
                    placeholder={smtpSettings?.host || "smtp.example.com"}
                    value={smtpHost}
                    onChange={(e) => setSmtpHost(e.target.value)}
                    data-testid="input-smtp-host"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp-port">ポート</Label>
                  <Input
                    id="smtp-port"
                    type="number"
                    placeholder={String(smtpSettings?.port || 587)}
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(parseInt(e.target.value) || 587)}
                    data-testid="input-smtp-port"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp-username">ユーザー名</Label>
                  <Input
                    id="smtp-username"
                    placeholder={smtpSettings?.username || "user@example.com"}
                    value={smtpUsername}
                    onChange={(e) => setSmtpUsername(e.target.value)}
                    data-testid="input-smtp-username"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp-password">パスワード</Label>
                  <Input
                    id="smtp-password"
                    type="password"
                    placeholder={smtpSettings?.hasPassword ? "設定済み（変更する場合のみ入力）" : "パスワードを入力"}
                    value={smtpPassword}
                    onChange={(e) => setSmtpPassword(e.target.value)}
                    data-testid="input-smtp-password"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp-from-email">送信元メールアドレス</Label>
                  <Input
                    id="smtp-from-email"
                    placeholder={smtpSettings?.fromEmail || "noreply@example.com"}
                    value={smtpFromEmail}
                    onChange={(e) => setSmtpFromEmail(e.target.value)}
                    data-testid="input-smtp-from-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtp-from-name">送信者名</Label>
                  <Input
                    id="smtp-from-name"
                    placeholder={smtpSettings?.fromName || "ESCMS"}
                    value={smtpFromName}
                    onChange={(e) => setSmtpFromName(e.target.value)}
                    data-testid="input-smtp-from-name"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="smtp-secure"
                    checked={smtpSecure}
                    onChange={(e) => setSmtpSecure(e.target.checked)}
                    className="rounded"
                    data-testid="checkbox-smtp-secure"
                  />
                  <Label htmlFor="smtp-secure">SSL/TLS接続を使用</Label>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    saveSmtpSettingsMutation.mutate({
                      host: smtpHost || smtpSettings?.host || "",
                      port: smtpPort || smtpSettings?.port || 587,
                      secure: smtpSecure,
                      username: smtpUsername || smtpSettings?.username || "",
                      password: smtpPassword || undefined,
                      fromEmail: smtpFromEmail || smtpSettings?.fromEmail || "",
                      fromName: smtpFromName || smtpSettings?.fromName || "",
                    });
                  }}
                  disabled={saveSmtpSettingsMutation.isPending}
                  data-testid="button-save-smtp"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveSmtpSettingsMutation.isPending ? "保存中..." : "SMTP設定を保存"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => testSmtpMutation.mutate()}
                  disabled={testSmtpMutation.isPending || !smtpSettings?.host}
                  data-testid="button-test-smtp"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {testSmtpMutation.isPending ? "テスト中..." : "接続テスト"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Mail className="w-5 h-5" />
                自動返信メールテンプレート
              </CardTitle>
              <CardDescription>
                申し込み・相談フォーム送信時の自動返信メールの件名と本文を編集できます。空欄の場合はデフォルトテンプレートが使用されます。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border p-3 bg-muted/50">
                <p className="text-sm font-medium mb-1">利用可能な変数</p>
                <div className="flex flex-wrap gap-2">
                  {["{{担当者名}}", "{{会社名}}", "{{メールアドレス}}", "{{電話番号}}", "{{受付番号}}", "{{種別}}"].map(v => (
                    <Badge key={v} variant="outline" className="font-mono text-xs" data-testid={`badge-var-${v}`}>{v}</Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">本文はHTML形式で記述できます。変数は送信時に実際の値に置換されます。</p>
              </div>

              <Tabs value={arPreviewType} onValueChange={(v) => setArPreviewType(v as "application" | "consultation")}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="application" data-testid="tab-autoreply-application">申し込み</TabsTrigger>
                  <TabsTrigger value="consultation" data-testid="tab-autoreply-consultation">相談</TabsTrigger>
                </TabsList>
                <TabsContent value="application" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="ar-app-subject">件名</Label>
                    <Input
                      id="ar-app-subject"
                      placeholder={autoreplyTemplates?.autoreply_application_subject || "【ESCMS】お申し込みを受け付けました"}
                      value={arAppSubject}
                      onChange={(e) => setArAppSubject(e.target.value)}
                      data-testid="input-autoreply-app-subject"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ar-app-body">本文（HTML）</Label>
                    <Textarea
                      id="ar-app-body"
                      rows={12}
                      className="font-mono text-sm"
                      placeholder={autoreplyTemplates?.autoreply_application_body || "デフォルトテンプレートを使用中"}
                      value={arAppBody}
                      onChange={(e) => setArAppBody(e.target.value)}
                      data-testid="input-autoreply-app-body"
                    />
                  </div>
                </TabsContent>
                <TabsContent value="consultation" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="ar-cons-subject">件名</Label>
                    <Input
                      id="ar-cons-subject"
                      placeholder={autoreplyTemplates?.autoreply_consultation_subject || "【ESCMS】ご相談を受け付けました"}
                      value={arConsSubject}
                      onChange={(e) => setArConsSubject(e.target.value)}
                      data-testid="input-autoreply-cons-subject"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ar-cons-body">本文（HTML）</Label>
                    <Textarea
                      id="ar-cons-body"
                      rows={12}
                      className="font-mono text-sm"
                      placeholder={autoreplyTemplates?.autoreply_consultation_body || "デフォルトテンプレートを使用中"}
                      value={arConsBody}
                      onChange={(e) => setArConsBody(e.target.value)}
                      data-testid="input-autoreply-cons-body"
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    saveAutoreplyMutation.mutate({
                      autoreply_application_subject: arAppSubject,
                      autoreply_application_body: arAppBody,
                      autoreply_consultation_subject: arConsSubject,
                      autoreply_consultation_body: arConsBody,
                    });
                  }}
                  disabled={saveAutoreplyMutation.isPending}
                  data-testid="button-save-autoreply"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveAutoreplyMutation.isPending ? "保存中..." : "テンプレートを保存"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setArAppSubject("");
                    setArAppBody("");
                    setArConsSubject("");
                    setArConsBody("");
                    saveAutoreplyMutation.mutate({
                      autoreply_application_subject: "",
                      autoreply_application_body: "",
                      autoreply_consultation_subject: "",
                      autoreply_consultation_body: "",
                    }, {
                      onSuccess: () => {
                        setArLoaded(false);
                      }
                    });
                  }}
                  disabled={saveAutoreplyMutation.isPending}
                  data-testid="button-reset-autoreply"
                >
                  デフォルトに戻す
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Download className="w-5 h-5" />
                ダウンロードファイル管理
              </CardTitle>
              <CardDescription>
                クライアントがダウンロードできるファイル（ESCMS送り状デスクトップアプリ等）を管理します
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="font-medium text-sm">ESCMS送り状デスクトップアプリ</div>
              {yupuriDownloadInfo?.available ? (
                <div className="rounded-lg border p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="default" data-testid="badge-yupuri-uploaded">
                          <Check className="w-3 h-3 mr-1" />
                          アップロード済み
                        </Badge>
                        {yupuriDownloadInfo.version && (
                          <Badge variant="outline" data-testid="badge-yupuri-version">v{yupuriDownloadInfo.version}</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground" data-testid="text-yupuri-filename">
                        {yupuriDownloadInfo.originalFilename}
                        {yupuriDownloadInfo.size ? ` (${(yupuriDownloadInfo.size / 1024 / 1024).toFixed(1)} MB)` : ""}
                      </p>
                      {yupuriDownloadInfo.description && (
                        <p className="text-sm text-muted-foreground">{yupuriDownloadInfo.description}</p>
                      )}
                      {yupuriDownloadInfo.uploadedAt && (
                        <p className="text-xs text-muted-foreground">
                          アップロード日時: {format(new Date(yupuriDownloadInfo.uploadedAt), "yyyy/MM/dd HH:mm", { locale: ja })}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteDownloadMutation.mutate("yupuri")}
                      disabled={deleteDownloadMutation.isPending}
                      data-testid="button-delete-yupuri"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      削除
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed p-4 text-center text-muted-foreground text-sm">
                  ファイルがアップロードされていません
                </div>
              )}

              <div className="space-y-3 pt-2">
                <div className="text-sm font-medium">{yupuriDownloadInfo?.available ? "ファイルを更新" : "ファイルをアップロード"}</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="upload-version" className="text-xs">バージョン（任意）</Label>
                    <Input
                      id="upload-version"
                      placeholder="1.0.0"
                      value={uploadVersion}
                      onChange={(e) => setUploadVersion(e.target.value)}
                      data-testid="input-upload-version"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="upload-description" className="text-xs">説明（任意）</Label>
                    <Input
                      id="upload-description"
                      placeholder="初回リリース"
                      value={uploadDescription}
                      onChange={(e) => setUploadDescription(e.target.value)}
                      data-testid="input-upload-description"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="upload-file" className="sr-only">ファイルを選択</Label>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      disabled={isUploading}
                      onClick={() => document.getElementById("upload-file")?.click()}
                      data-testid="button-upload-yupuri"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {isUploading ? `アップロード中... ${uploadProgress}%` : "ZIPファイルを選択"}
                    </Button>
                    <input
                      id="upload-file"
                      type="file"
                      accept=".zip,.exe,.msi"
                      className="hidden"
                      onChange={handleFileUpload}
                      data-testid="input-upload-file"
                    />
                    <span className="text-xs text-muted-foreground">ZIP / EXE / MSI（最大500MB）</span>
                  </div>
                  {isUploading && (
                    <div className="w-full bg-muted rounded-full h-2 mt-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                        data-testid="progress-upload"
                      />
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="w-5 h-5" />
                特定商取引法に基づく表記
              </CardTitle>
              <CardDescription>
                Stripeの審査や法的要件を満たすための表記ページを管理します。公開URL: <a href="/tokusho" target="_blank" rel="noopener noreferrer" className="text-primary underline">/tokusho</a>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {([
                { key: "sellerName", label: "販売業者名", placeholder: "株式会社〇〇" },
                { key: "representative", label: "代表者名", placeholder: "山田 太郎" },
                { key: "address", label: "所在地", placeholder: "〒000-0000 東京都〇〇区〇〇1-1-1" },
                { key: "phone", label: "電話番号", placeholder: "03-0000-0000" },
                { key: "email", label: "メールアドレス", placeholder: "info@example.com" },
                { key: "serviceUrl", label: "サービスURL", placeholder: "https://example.com" },
              ] as const).map(({ key, label, placeholder }) => (
                <div key={key} className="grid grid-cols-[180px_1fr] items-center gap-4">
                  <Label className="text-sm font-medium">{label}</Label>
                  <Input
                    value={tokushoForm[key]}
                    onChange={(e) => setTokushoForm(prev => ({ ...prev, [key]: e.target.value }))}
                    placeholder={placeholder}
                    data-testid={`input-tokusho-${key}`}
                  />
                </div>
              ))}
              {([
                { key: "priceDescription", label: "販売価格", placeholder: "各サービスページに表示される金額（税込）" },
                { key: "paymentMethods", label: "支払い方法", placeholder: "クレジットカード（Visa、Mastercard、American Express、JCB）" },
                { key: "paymentTiming", label: "支払い時期", placeholder: "クレジットカード決済の場合、ご利用月の翌月末日に引き落とし" },
                { key: "deliveryTiming", label: "商品の引渡し時期", placeholder: "決済完了後、即時ご利用いただけます" },
                { key: "returns", label: "返品・キャンセルについて", placeholder: "サービスの性質上、お支払い完了後の返金・キャンセルはお受けできません。ただし、サービスの不具合による場合はこの限りではありません。" },
                { key: "other", label: "その他", placeholder: "（必要に応じて記載）" },
              ] as const).map(({ key, label, placeholder }) => (
                <div key={key} className="grid grid-cols-[180px_1fr] items-start gap-4">
                  <Label className="text-sm font-medium pt-2">{label}</Label>
                  <Textarea
                    value={tokushoForm[key]}
                    onChange={(e) => setTokushoForm(prev => ({ ...prev, [key]: e.target.value }))}
                    placeholder={placeholder}
                    rows={3}
                    data-testid={`input-tokusho-${key}`}
                  />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <Button
                  onClick={() => saveTokushoMutation.mutate(tokushoForm)}
                  disabled={saveTokushoMutation.isPending}
                  data-testid="button-save-tokusho"
                >
                  {saveTokushoMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  保存
                </Button>
                <Button variant="outline" asChild data-testid="button-preview-tokusho">
                  <a href="/tokusho" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    ページを確認
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Hubsrev連携
              </CardTitle>
              <CardDescription>
                お問い合わせフォームの送信内容をHubsrevの統合受信ボックスへ自動転送します。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">連携を有効にする</Label>
                  <p className="text-xs text-muted-foreground mt-1">有効にすると、新しい問い合わせが自動的にHubsrevへ転送されます</p>
                </div>
                <Switch
                  checked={hubsrevEnabled}
                  onCheckedChange={(checked) => {
                    setHubsrevEnabled(checked);
                    saveHubsrevMutation.mutate({ enabled: checked });
                  }}
                  data-testid="switch-hubsrev-enabled"
                />
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                  <Label className="text-sm font-medium">エンドポイントURL</Label>
                  <Input
                    value={hubsrevEndpointUrl}
                    onChange={(e) => setHubsrevEndpointUrl(e.target.value)}
                    placeholder="https://your-domain.hubsrev.com"
                    data-testid="input-hubsrev-endpoint"
                  />
                </div>
                <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                  <Label className="text-sm font-medium">API Key</Label>
                  <Input
                    type="password"
                    value={hubsrevApiKey}
                    onChange={(e) => setHubsrevApiKey(e.target.value)}
                    placeholder={hubsrevSettings?.hasApiKey ? "（設定済み・変更する場合は入力）" : "hbr_xxxxxxxxxxxxxxxxxxxx"}
                    data-testid="input-hubsrev-apikey"
                  />
                </div>
                <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                  <div>
                    <Label className="text-sm font-medium">署名シークレット</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">Hubsrevの送信Webhook作成時に発行されるsigningSecret</p>
                  </div>
                  <Input
                    type="password"
                    value={hubsrevSigningSecret}
                    onChange={(e) => setHubsrevSigningSecret(e.target.value)}
                    placeholder={hubsrevSettings?.hasSigningSecret ? "（設定済み・変更する場合は入力）" : "署名シークレットを入力"}
                    data-testid="input-hubsrev-signing-secret"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button
                  onClick={() => {
                    const payload: { endpointUrl?: string; apiKey?: string; signingSecret?: string } = {};
                    if (hubsrevEndpointUrl) payload.endpointUrl = hubsrevEndpointUrl;
                    if (hubsrevApiKey) payload.apiKey = hubsrevApiKey;
                    if (hubsrevSigningSecret) payload.signingSecret = hubsrevSigningSecret;
                    saveHubsrevMutation.mutate(payload);
                  }}
                  disabled={saveHubsrevMutation.isPending}
                  data-testid="button-save-hubsrev"
                >
                  {saveHubsrevMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  保存
                </Button>
                <Button
                  variant="outline"
                  onClick={() => testHubsrevMutation.mutate()}
                  disabled={testHubsrevMutation.isPending || !hubsrevSettings?.hasApiKey || !hubsrevEndpointUrl}
                  data-testid="button-test-hubsrev"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {testHubsrevMutation.isPending ? "テスト中..." : "接続テスト"}
                </Button>
              </div>
              <div className="rounded-lg border bg-muted/40 p-3 space-y-3">
                {hubsrevSettings?.endpointUrl && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">ESCMSからHubsrevへの送信先 Webhook URL</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-xs bg-background border rounded px-2 py-1.5 break-all font-mono select-all" data-testid="text-hubsrev-outbound-url">
                        {hubsrevSettings.endpointUrl.replace(/\/+$/, "")}/api/webhook/inbox
                      </code>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="shrink-0 h-7 w-7"
                        data-testid="button-copy-outbound-url"
                        onClick={() => {
                          const url = hubsrevSettings.endpointUrl.replace(/\/+$/, "") + "/api/webhook/inbox";
                          navigator.clipboard.writeText(url);
                          toast({ title: "URLをコピーしました" });
                        }}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">HubsrevからESCMSへの受信 Webhook URL</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-xs bg-background border rounded px-2 py-1.5 break-all font-mono select-all" data-testid="text-hubsrev-incoming-url">
                      {window.location.origin}/api/webhooks/hubsrev
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 h-7 w-7"
                      data-testid="button-copy-incoming-url"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/hubsrev`);
                        toast({ title: "URLをコピーしました" });
                      }}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">HubsrevのOutbound Webhook設定でこのURLを登録してください</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 border-t">
                  {hubsrevSettings?.hasApiKey ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                      <span>API Key設定済み</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>API Keyが未設定です</span>
                    </>
                  )}
                  <span className="mx-1">·</span>
                  {hubsrevSettings?.hasSigningSecret ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                      <span>署名シークレット設定済み</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>署名シークレット未設定（受信Webhook検証なし）</span>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inquiries" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">問い合わせ一覧</CardTitle>
              <CardDescription>{inquiriesList.length}件の問い合わせ</CardDescription>
            </CardHeader>
            <CardContent>
              {inquiriesLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : inquiriesList.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">問い合わせはありません</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>種別</TableHead>
                        <TableHead>会社名</TableHead>
                        <TableHead>担当者</TableHead>
                        <TableHead>メール</TableHead>
                        <TableHead>電話</TableHead>
                        <TableHead>日時</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {inquiriesList.map((inquiry) => (
                        <TableRow key={inquiry.id} data-testid={`row-inquiry-${inquiry.id}`}>
                          <TableCell>
                            <Badge variant="secondary">
                              {inquiry.type === "document_request" ? "資料請求" : "問い合わせ"}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">{inquiry.companyName}</TableCell>
                          <TableCell>{inquiry.contactName}</TableCell>
                          <TableCell className="text-sm">{inquiry.email}</TableCell>
                          <TableCell className="text-sm">{inquiry.phone || "-"}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {format(new Date(inquiry.createdAt), "yyyy/MM/dd HH:mm", { locale: ja })}
                          </TableCell>
                          <TableCell>
                            <Badge variant={inquiry.status === "unread" ? "destructive" : inquiry.status === "replied" ? "default" : "secondary"}>
                              {inquiry.status === "unread" ? "未読" : inquiry.status === "read" ? "既読" : inquiry.status === "replied" ? "返信済" : "完了"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Select
                              value={inquiry.status}
                              onValueChange={(value) => updateInquiryStatusMutation.mutate({ id: inquiry.id, status: value })}
                            >
                              <SelectTrigger className="w-[120px]" data-testid={`select-inquiry-status-${inquiry.id}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="unread">未読</SelectItem>
                                <SelectItem value="read">既読</SelectItem>
                                <SelectItem value="replied">返信済</SelectItem>
                                <SelectItem value="closed">完了</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              {inquiriesList.some(i => i.message) && (
                <div className="mt-6 space-y-3">
                  <h4 className="text-sm font-semibold text-muted-foreground">メッセージ詳細</h4>
                  {inquiriesList.filter(i => i.message).map((inquiry) => (
                    <Card key={inquiry.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                          <span className="text-sm font-medium">{inquiry.companyName} - {inquiry.contactName}</span>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(inquiry.createdAt), "yyyy/MM/dd HH:mm", { locale: ja })}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{inquiry.message}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="applications" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle className="text-lg">申し込み管理</CardTitle>
                  <CardDescription>{applicationsList.length}件の申し込み</CardDescription>
                </div>
                <Select value={applicationStatusFilter} onValueChange={setApplicationStatusFilter}>
                  <SelectTrigger className="w-[160px]" data-testid="select-application-filter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">すべて</SelectItem>
                    <SelectItem value="applied">申し込み</SelectItem>
                    <SelectItem value="meeting_scheduled">面談予定</SelectItem>
                    <SelectItem value="contracted">成約</SelectItem>
                    <SelectItem value="rejected">却下</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {applicationsLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : applicationsList.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">申し込みはありません</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>種別</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>会社名</TableHead>
                        <TableHead>担当者</TableHead>
                        <TableHead>メール</TableHead>
                        <TableHead>月間注文数</TableHead>
                        <TableHead>申し込み日</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {applicationsList.map((app) => (
                        <TableRow key={app.id} data-testid={`row-application-${app.id}`}>
                          <TableCell>
                            <Badge
                              variant={app.inquiryType === "consultation" ? "outline" : app.inquiryType === "direct_register" ? "default" : "secondary"}
                              className={app.inquiryType === "consultation" ? "border-emerald-500 text-emerald-700 dark:text-emerald-400" : app.inquiryType === "direct_register" ? "bg-blue-600 text-white hover:bg-blue-700" : ""}
                              data-testid={`badge-inquiry-${app.id}`}
                            >
                              {app.inquiryType === "consultation" ? "相談" : app.inquiryType === "direct_register" ? "直接登録" : "申し込み"}
                            </Badge>
                          </TableCell>
                          <TableCell>{getApplicationStatusBadge(app.status)}</TableCell>
                          <TableCell className="font-medium">{app.companyName}</TableCell>
                          <TableCell>{app.contactName}</TableCell>
                          <TableCell className="text-sm">{app.email}</TableCell>
                          <TableCell className="text-sm">{app.monthlyOrderVolume || "-"}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {format(new Date(app.createdAt), "yyyy/MM/dd HH:mm", { locale: ja })}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openApplicationDetail(app)}
                              data-testid={`button-view-application-${app.id}`}
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              詳細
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

        <TabsContent value="tenant-analysis" className="space-y-4">
          {tenantHealthLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              <span>テナント分析データを読み込み中...</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card data-testid="card-total-tenants">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <Building2 className="w-3.5 h-3.5" />
                      テナント総数
                    </div>
                    <div className="text-2xl font-bold">{tenantHealthData?.summary?.totalTenants ?? 0}</div>
                  </CardContent>
                </Card>
                <Card data-testid="card-plan-breakdown">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <Package className="w-3.5 h-3.5" />
                      プラン内訳
                    </div>
                    <div className="flex gap-2 text-sm">
                      <Badge variant="outline">Free {tenantHealthData?.summary?.byPlan?.free ?? 0}</Badge>
                      <Badge variant="secondary">Std {tenantHealthData?.summary?.byPlan?.standard ?? 0}</Badge>
                      <Badge>Pro {tenantHealthData?.summary?.byPlan?.pro ?? 0}</Badge>
                    </div>
                  </CardContent>
                </Card>
                <Card data-testid="card-upsell-candidates">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <TrendingUp className="w-3.5 h-3.5" />
                      アップセル推奨
                    </div>
                    <div className="text-2xl font-bold text-amber-600">{tenantHealthData?.summary?.upsellCandidates ?? 0}</div>
                  </CardContent>
                </Card>
                <Card data-testid="card-total-orders">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <ShoppingCart className="w-3.5 h-3.5" />
                      月間注文合計
                    </div>
                    <div className="text-2xl font-bold">{(tenantHealthData?.summary?.totalMonthlyOrders ?? 0).toLocaleString()}</div>
                  </CardContent>
                </Card>
                <Card data-testid="card-total-revenue">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <DollarSign className="w-3.5 h-3.5" />
                      月間売上合計
                    </div>
                    <div className="text-2xl font-bold">¥{(tenantHealthData?.summary?.totalMonthlyRevenue ?? 0).toLocaleString()}</div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">テナント一覧</CardTitle>
                      <CardDescription>アップセルスコア順に表示</CardDescription>
                    </div>
                    <Select value={tenantPlanFilter} onValueChange={setTenantPlanFilter}>
                      <SelectTrigger className="w-[140px]" data-testid="select-plan-filter">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">すべて</SelectItem>
                        <SelectItem value="free">Free</SelectItem>
                        <SelectItem value="standard">Standard</SelectItem>
                        <SelectItem value="pro">Pro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent>
                  {filteredTenants.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">該当するテナントがありません</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>テナント名</TableHead>
                            <TableHead>プラン</TableHead>
                            <TableHead>SKU使用率</TableHead>
                            <TableHead className="text-center">店舗数</TableHead>
                            <TableHead className="text-right">月間注文</TableHead>
                            <TableHead className="text-right">月間売上</TableHead>
                            <TableHead className="text-center">スコア</TableHead>
                            <TableHead className="text-center">シグナル</TableHead>
                            <TableHead></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredTenants.map((tenant) => (
                            <TableRow
                              key={tenant.id}
                              className="cursor-pointer hover:bg-muted/50"
                              onClick={() => setSelectedTenant(tenant)}
                              data-testid={`row-tenant-${tenant.id}`}
                            >
                              <TableCell>
                                <div className="font-medium">{tenant.name}</div>
                                {!tenant.isActive && <Badge variant="outline" className="text-red-500 text-xs mt-0.5">無効</Badge>}
                              </TableCell>
                              <TableCell>
                                <Badge variant={tenant.planType === "pro" ? "default" : tenant.planType === "standard" ? "secondary" : "outline"}>
                                  {tenant.planType === "free" ? "Free" : tenant.planType === "standard" ? "Standard" : "Pro"}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {tenant.skuLimit > 0 ? (
                                  <div className="flex items-center gap-2 min-w-[100px]">
                                    <Progress
                                      value={tenant.skuUsageRate}
                                      className={`h-2 flex-1 ${tenant.skuUsageRate >= 80 ? "[&>div]:bg-amber-500" : ""} ${tenant.skuUsageRate >= 95 ? "[&>div]:bg-red-500" : ""}`}
                                    />
                                    <span className="text-xs text-muted-foreground w-8">{tenant.skuUsageRate}%</span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">無制限</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">{tenant.storeCount}</TableCell>
                              <TableCell className="text-right">
                                <div>{tenant.monthlyOrders.toLocaleString()}</div>
                                {tenant.orderGrowthRate !== null && (
                                  <span className={`text-xs ${tenant.orderGrowthRate >= 150 ? "text-green-600" : "text-muted-foreground"}`}>
                                    {tenant.orderGrowthRate >= 100 ? "+" : ""}{tenant.orderGrowthRate - 100}%
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="text-right">¥{tenant.monthlyRevenue.toLocaleString()}</TableCell>
                              <TableCell className="text-center">
                                {tenant.upsellScore > 0 ? (
                                  <Badge className={`${tenant.upsellScore >= 60 ? "bg-red-500" : tenant.upsellScore >= 30 ? "bg-amber-500" : "bg-blue-500"}`}>
                                    {tenant.upsellScore}
                                  </Badge>
                                ) : (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">
                                {tenant.upsellSignals.length > 0 ? (
                                  <div className="flex items-center justify-center gap-0.5">
                                    {tenant.upsellSignals.filter(s => s.severity === "high").length > 0 && (
                                      <AlertTriangle className="w-4 h-4 text-red-500" />
                                    )}
                                    <span className="text-xs">{tenant.upsellSignals.length}</span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <ChevronRight className="w-4 h-4 text-muted-foreground" />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="upsell-monitor" className="space-y-4">
          {upsellDashboardLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              <span>アップセルモニターデータを読み込み中...</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card data-testid="card-upsell-total-orgs">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <Building2 className="w-3.5 h-3.5" />
                      スコア対象組織
                    </div>
                    <div className="text-2xl font-bold">{upsellDashboardData?.ranking?.length ?? 0}</div>
                  </CardContent>
                </Card>
                <Card data-testid="card-upsell-alert-count">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      アラート発火中
                    </div>
                    <div className="text-2xl font-bold text-red-600">
                      {upsellDashboardData?.ranking?.filter(r => r.alertFired).length ?? 0}
                    </div>
                  </CardContent>
                </Card>
                <Card data-testid="card-upsell-avg-click-rate">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <MousePointerClick className="w-3.5 h-3.5" />
                      平均CTAクリック率
                    </div>
                    <div className="text-2xl font-bold">
                      {(() => {
                        const entries = upsellDashboardData?.ranking?.filter(r => r.offerStats.displayed > 0) ?? [];
                        if (entries.length === 0) return "—";
                        const avg = entries.reduce((sum, r) => sum + r.offerStats.clickRate, 0) / entries.length;
                        return `${Math.round(avg)}%`;
                      })()}
                    </div>
                  </CardContent>
                </Card>
                <Card data-testid="card-upsell-followed">
                  <CardContent className="pt-4 pb-3 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      フォロー済み
                    </div>
                    <div className="text-2xl font-bold text-green-600">{followedOrgs.size}</div>
                  </CardContent>
                </Card>
              </div>

              <Card data-testid="card-ab-metrics">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <BarChart3 className="w-5 h-5" />
                        効果測定（A/Bテスト）
                      </CardTitle>
                      <CardDescription>バリアント別のCTAクリック率・dismiss率・転換率とトリガー種別ごとの発火数・反応率</CardDescription>
                    </div>
                    <Select value={abPeriod} onValueChange={setAbPeriod}>
                      <SelectTrigger className="w-[140px]" data-testid="select-ab-period">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7d">過去7日</SelectItem>
                        <SelectItem value="30d">過去30日</SelectItem>
                        <SelectItem value="all">全期間</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent>
                  {abMetricsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      <span className="text-muted-foreground text-sm">読み込み中...</span>
                    </div>
                  ) : !abMetricsData || abMetricsData.totalOffers === 0 ? (
                    <p className="text-center text-muted-foreground py-8">効果測定データがありません</p>
                  ) : (
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                          <Zap className="w-4 h-4" />
                          バリアント別効果
                        </h4>
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>バリアント</TableHead>
                                <TableHead className="text-center">オファー数</TableHead>
                                <TableHead className="text-center">表示数</TableHead>
                                <TableHead className="text-center">クリック数</TableHead>
                                <TableHead className="text-center">Dismiss数</TableHead>
                                <TableHead className="text-center">CTAクリック率</TableHead>
                                <TableHead className="text-center">Dismiss率</TableHead>
                                <TableHead className="text-center">転換率</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {abMetricsData.variantMetrics.map((vm) => (
                                <TableRow key={vm.variant} data-testid={`row-ab-variant-${vm.variant}`}>
                                  <TableCell>
                                    <Badge variant={vm.variant === "A" ? "default" : "secondary"}>
                                      バリアント {vm.variant}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-center">{vm.total}</TableCell>
                                  <TableCell className="text-center">{vm.displayed}</TableCell>
                                  <TableCell className="text-center">{vm.clicked}</TableCell>
                                  <TableCell className="text-center">{vm.dismissed}</TableCell>
                                  <TableCell className="text-center">
                                    <span className={`font-medium ${vm.clickRate >= 30 ? "text-green-600" : ""}`}>
                                      {vm.clickRate}%
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <span className={vm.dismissRate >= 50 ? "text-red-600" : ""}>
                                      {vm.dismissRate}%
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <span className={`font-medium ${vm.conversionRate >= 20 ? "text-green-600" : ""}`}>
                                      {vm.conversionRate}%
                                    </span>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                          <Activity className="w-4 h-4" />
                          トリガー種別ごとの効果
                        </h4>
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>トリガー種別</TableHead>
                                <TableHead className="text-center">発火数</TableHead>
                                <TableHead className="text-center">表示数</TableHead>
                                <TableHead className="text-center">クリック数</TableHead>
                                <TableHead className="text-center">Dismiss数</TableHead>
                                <TableHead className="text-center">反応率</TableHead>
                                <TableHead className="text-center">クリック率</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {abMetricsData.triggerMetrics.map((tm) => {
                                const triggerLabels: Record<string, string> = {
                                  mall_limit_80pct: "モール上限80%",
                                  order_growth_150pct: "受注150%超",
                                  revenue_over_500k: "売上50万超",
                                  mall_add_failure: "モール追加失敗",
                                  unprocessed_orders_72h: "未処理放置72h",
                                  error_weekly_5plus: "エラー週5回以上",
                                  login_frequency_drop: "ログイン頻度低下",
                                  single_mall_dominance: "モール偏重",
                                  inventory_sync_daily: "在庫同期毎日",
                                  report_view_weekly_3plus: "レポート週3回",
                                  csv_export_frequent: "CSV頻出",
                                };
                                return (
                                  <TableRow key={tm.triggerType} data-testid={`row-ab-trigger-${tm.triggerType}`}>
                                    <TableCell>
                                      <span className="text-sm font-medium">{triggerLabels[tm.triggerType] || tm.triggerType}</span>
                                    </TableCell>
                                    <TableCell className="text-center">{tm.fired}</TableCell>
                                    <TableCell className="text-center">{tm.displayed}</TableCell>
                                    <TableCell className="text-center">{tm.clicked}</TableCell>
                                    <TableCell className="text-center">{tm.dismissed}</TableCell>
                                    <TableCell className="text-center">
                                      <span className={`font-medium ${tm.responseRate >= 50 ? "text-green-600" : ""}`}>
                                        {tm.responseRate}%
                                      </span>
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <span className={`font-medium ${tm.clickRate >= 30 ? "text-green-600" : ""}`}>
                                        {tm.clickRate}%
                                      </span>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div>
                    <CardTitle className="text-lg">スコアランキング（上位20件）</CardTitle>
                    <CardDescription>total_score降順・トリガー種別・クリック率・dismiss率を表示</CardDescription>
                  </div>
                </CardHeader>
                <CardContent>
                  {!upsellDashboardData?.ranking || upsellDashboardData.ranking.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">スコアデータがありません</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[30px]">#</TableHead>
                            <TableHead>組織名</TableHead>
                            <TableHead>プラン</TableHead>
                            <TableHead className="text-center">合計スコア</TableHead>
                            <TableHead className="text-center">Growth</TableHead>
                            <TableHead className="text-center">Issue</TableHead>
                            <TableHead className="text-center">Usage</TableHead>
                            <TableHead>トリガー</TableHead>
                            <TableHead className="text-center">表示</TableHead>
                            <TableHead className="text-center">クリック率</TableHead>
                            <TableHead className="text-center">Dismiss率</TableHead>
                            <TableHead className="text-center">最終計算</TableHead>
                            <TableHead className="text-center">フォロー済み</TableHead>
                            <TableHead className="text-center">抑制</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {upsellDashboardData.ranking.map((entry, idx) => (
                            <TableRow key={entry.organizationId} data-testid={`row-upsell-${entry.organizationId}`}>
                              <TableCell className="text-muted-foreground text-sm">{idx + 1}</TableCell>
                              <TableCell>
                                <div className="font-medium">{entry.organizationName}</div>
                                {entry.alertFired && (
                                  <Badge variant="destructive" className="text-xs mt-0.5">
                                    <AlertTriangle className="w-3 h-3 mr-0.5" />
                                    アラート
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge variant={entry.planType === "pro" ? "default" : entry.planType === "standard" ? "secondary" : "outline"}>
                                  {entry.planType === "free" ? "Free" : entry.planType === "standard" ? "Standard" : "Pro"}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge className={`${entry.totalScore >= 20 ? "bg-red-500" : entry.totalScore >= 10 ? "bg-amber-500" : "bg-blue-500"}`}>
                                  {entry.totalScore.toFixed(1)}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center text-sm">{entry.growthScore.toFixed(1)}</TableCell>
                              <TableCell className="text-center text-sm">{entry.issueScore.toFixed(1)}</TableCell>
                              <TableCell className="text-center text-sm">{entry.usageScore.toFixed(1)}</TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {entry.triggers.length > 0 ? entry.triggers.map((t) => {
                                    const triggerLabels: Record<string, string> = {
                                      mall_limit_80pct: "モール上限",
                                      order_growth_150pct: "受注増",
                                      revenue_over_500k: "売上50万超",
                                      mall_add_failure: "モール追加失敗",
                                      unprocessed_orders_72h: "未処理放置",
                                      error_weekly_5plus: "エラー多発",
                                      login_frequency_drop: "ログイン減",
                                      single_mall_dominance: "モール偏重",
                                      inventory_sync_daily: "在庫同期活用",
                                      report_view_weekly_3plus: "レポート活用",
                                      csv_export_frequent: "CSV頻出",
                                    };
                                    const label = triggerLabels[t.triggerType] || t.triggerType;
                                    const isGrowth = ["mall_limit_80pct", "order_growth_150pct", "revenue_over_500k", "mall_add_failure"].includes(t.triggerType);
                                    const isIssue = ["unprocessed_orders_72h", "error_weekly_5plus", "login_frequency_drop", "single_mall_dominance"].includes(t.triggerType);
                                    return (
                                      <Badge
                                        key={t.triggerType}
                                        variant="outline"
                                        className={`text-xs ${isGrowth ? "border-green-300 text-green-700 dark:text-green-400" : isIssue ? "border-red-300 text-red-700 dark:text-red-400" : "border-blue-300 text-blue-700 dark:text-blue-400"}`}
                                        data-testid={`badge-trigger-${t.triggerType}`}
                                      >
                                        {label}({t.count})
                                      </Badge>
                                    );
                                  }) : (
                                    <span className="text-xs text-muted-foreground">-</span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-center text-sm">{entry.offerStats.displayed}</TableCell>
                              <TableCell className="text-center">
                                {entry.offerStats.displayed > 0 ? (
                                  <span className={`text-sm font-medium ${entry.offerStats.clickRate >= 30 ? "text-green-600" : ""}`}>
                                    {entry.offerStats.clickRate}%
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">
                                {entry.offerStats.displayed > 0 ? (
                                  <span className={`text-sm ${entry.offerStats.dismissRate >= 50 ? "text-red-600" : ""}`}>
                                    {entry.offerStats.dismissRate}%
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center text-xs text-muted-foreground">
                                {entry.calculatedAt ? format(new Date(entry.calculatedAt), "MM/dd HH:mm", { locale: ja }) : "-"}
                              </TableCell>
                              <TableCell className="text-center">
                                <input
                                  type="checkbox"
                                  checked={followedOrgs.has(entry.organizationId)}
                                  onChange={(e) => {
                                    const next = new Set(followedOrgs);
                                    if (e.target.checked) {
                                      next.add(entry.organizationId);
                                    } else {
                                      next.delete(entry.organizationId);
                                    }
                                    setFollowedOrgs(next);
                                  }}
                                  className="h-4 w-4 rounded border-gray-300"
                                  data-testid={`checkbox-followed-${entry.organizationId}`}
                                />
                              </TableCell>
                              <TableCell className="text-center">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => suppressOrgMutation.mutate({ organizationId: entry.organizationId, suppressDays: 30 })}
                                  disabled={suppressOrgMutation.isPending}
                                  data-testid={`button-suppress-${entry.organizationId}`}
                                >
                                  <XCircle className="w-4 h-4 text-muted-foreground" />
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

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <MessageSquare className="w-5 h-5" />
                        通知文言設定
                      </CardTitle>
                      <CardDescription>アップセル通知のテンプレートを管理（A/Bバリアント対応）</CardDescription>
                    </div>
                    {!editingTemplates ? (
                      <Button
                        variant="outline"
                        onClick={() => setEditingTemplates(upsellTemplatesData ? JSON.parse(JSON.stringify(upsellTemplatesData)) : null)}
                        disabled={upsellTemplatesLoading || !upsellTemplatesData}
                        data-testid="button-edit-upsell-templates"
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        編集
                      </Button>
                    ) : (
                      <div className="flex gap-2 flex-wrap">
                        <Button
                          variant="outline"
                          onClick={() => setEditingTemplates(null)}
                          data-testid="button-cancel-upsell-templates"
                        >
                          キャンセル
                        </Button>
                        <Button
                          onClick={() => {
                            if (editingTemplates) {
                              saveUpsellTemplatesMutation.mutate(editingTemplates);
                              setEditingTemplates(null);
                            }
                          }}
                          disabled={saveUpsellTemplatesMutation.isPending}
                          data-testid="button-save-upsell-templates"
                        >
                          <Save className="w-4 h-4 mr-1" />
                          {saveUpsellTemplatesMutation.isPending ? "保存中..." : "保存"}
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {upsellTemplatesLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {(["growth", "issue", "churn_prevention"] as const).map((category) => {
                        const categoryLabels = {
                          growth: { label: "成長シグナル", icon: <TrendingUp className="w-4 h-4 text-green-600" /> },
                          issue: { label: "課題シグナル", icon: <AlertTriangle className="w-4 h-4 text-red-600" /> },
                          churn_prevention: { label: "チャーン防止", icon: <Activity className="w-4 h-4 text-amber-600" /> },
                        };
                        const info = categoryLabels[category];
                        const templates = editingTemplates || upsellTemplatesData;
                        if (!templates) return null;
                        const categoryData = templates[category];

                        return (
                          <div key={category} className="border rounded-md p-4 space-y-4" data-testid={`template-category-${category}`}>
                            <div className="flex items-center gap-2">
                              {info.icon}
                              <span className="font-medium text-sm">{info.label}</span>
                            </div>
                            {(["A", "B"] as const).map((variant) => {
                              const variantData = categoryData[variant];
                              return (
                                <div key={variant} className="space-y-3 pl-4 border-l-2 border-muted" data-testid={`template-${category}-${variant}`}>
                                  <Badge variant="outline" className="text-xs">バリアント {variant}</Badge>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div className="md:col-span-3 space-y-1">
                                      <Label className="text-xs text-muted-foreground">メッセージ</Label>
                                      {editingTemplates ? (
                                        <Textarea
                                          value={variantData.message}
                                          onChange={(e) => {
                                            const updated = { ...editingTemplates };
                                            updated[category][variant] = { ...updated[category][variant], message: e.target.value };
                                            setEditingTemplates(updated);
                                          }}
                                          rows={2}
                                          data-testid={`input-template-message-${category}-${variant}`}
                                        />
                                      ) : (
                                        <p className="text-sm p-2 bg-muted/50 rounded" data-testid={`text-template-message-${category}-${variant}`}>{variantData.message}</p>
                                      )}
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-xs text-muted-foreground">CTAテキスト</Label>
                                      {editingTemplates ? (
                                        <Input
                                          value={variantData.ctaText}
                                          onChange={(e) => {
                                            const updated = { ...editingTemplates };
                                            updated[category][variant] = { ...updated[category][variant], ctaText: e.target.value };
                                            setEditingTemplates(updated);
                                          }}
                                          data-testid={`input-template-cta-text-${category}-${variant}`}
                                        />
                                      ) : (
                                        <p className="text-sm p-2 bg-muted/50 rounded" data-testid={`text-template-cta-text-${category}-${variant}`}>{variantData.ctaText}</p>
                                      )}
                                    </div>
                                    <div className="space-y-1 md:col-span-2">
                                      <Label className="text-xs text-muted-foreground">CTA URL</Label>
                                      {editingTemplates ? (
                                        <Input
                                          value={variantData.ctaUrl}
                                          onChange={(e) => {
                                            const updated = { ...editingTemplates };
                                            updated[category][variant] = { ...updated[category][variant], ctaUrl: e.target.value };
                                            setEditingTemplates(updated);
                                          }}
                                          data-testid={`input-template-cta-url-${category}-${variant}`}
                                        />
                                      ) : (
                                        <p className="text-sm p-2 bg-muted/50 rounded font-mono text-xs" data-testid={`text-template-cta-url-${category}-${variant}`}>{variantData.ctaUrl}</p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="global-triggers" className="space-y-4">
          <GlobalTriggersSection />
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
              <div>
                <CardTitle className="text-lg flex items-center gap-2" data-testid="title-backup-management">
                  <Download className="w-5 h-5" />
                  データベースバックアップ
                </CardTitle>
                <CardDescription>
                  バックアップを作成してダウンロードできます。バックアップは30日間保存されます。
                </CardDescription>
              </div>
              <Button
                onClick={async () => {
                  setIsCreatingBackup(true);
                  try {
                    await apiRequest("POST", "/api/admin/backups", {});
                    toast({ title: "バックアップを作成しました" });
                    refetchBackups();
                  } catch (e: any) {
                    toast({ title: "バックアップの作成に失敗しました", description: e?.message, variant: "destructive" });
                  } finally {
                    setIsCreatingBackup(false);
                  }
                }}
                disabled={isCreatingBackup}
                data-testid="button-create-backup"
              >
                {isCreatingBackup ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                バックアップ作成
              </Button>
            </CardHeader>
            <CardContent>
              {backupsLoading ? (
                <div className="flex items-center py-4 text-muted-foreground">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />読み込み中...
                </div>
              ) : !backupsData || backupsData.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4" data-testid="text-no-backups">バックアップはまだありません</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>作成日時</TableHead>
                      <TableHead>サイズ</TableHead>
                      <TableHead>ステータス</TableHead>
                      <TableHead>備考</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {backupsData.map((backup) => (
                      <TableRow key={backup.id} data-testid={`row-backup-${backup.id}`}>
                        <TableCell className="text-sm">{new Date(backup.createdAt).toLocaleString("ja-JP")}</TableCell>
                        <TableCell className="text-sm">{backup.sizeBytes ? `${(backup.sizeBytes / 1024 / 1024).toFixed(1)} MB` : "-"}</TableCell>
                        <TableCell>
                          <Badge variant={backup.status === "completed" ? "default" : "destructive"}>
                            {backup.status === "completed" ? "完了" : "失敗"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{backup.note || "-"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {backup.filename && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => window.open(`/api/admin/backups/${backup.id}/download`, "_blank")}
                                data-testid={`button-download-backup-${backup.id}`}
                              >
                                <Download className="w-3 h-3 mr-1" />DL
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={async () => {
                                if (!confirm("このバックアップを削除しますか？")) return;
                                await apiRequest("DELETE", `/api/admin/backups/${backup.id}`, {});
                                refetchBackups();
                              }}
                              data-testid={`button-delete-backup-${backup.id}`}
                            >
                              <X className="w-3 h-3" />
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

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
              <div>
                <CardTitle className="text-lg flex items-center gap-2" data-testid="title-audit-logs">
                  <Shield className="w-5 h-5" />
                  監査ログ
                </CardTitle>
                <CardDescription>
                  システム管理者の操作履歴を確認できます
                </CardDescription>
              </div>
              <Button variant="outline" onClick={() => refetchAuditLogs()} disabled={auditLogsLoading} data-testid="button-refresh-audit-logs">
                <RefreshCw className={`w-4 h-4 mr-2 ${auditLogsLoading ? "animate-spin" : ""}`} />
                更新
              </Button>
            </CardHeader>
            <CardContent>
              {auditLogsLoading ? (
                <div className="flex items-center py-4 text-muted-foreground">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />読み込み中...
                </div>
              ) : !auditLogsData?.logs || auditLogsData.logs.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4" data-testid="text-no-audit-logs">監査ログはまだありません</p>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground mb-3">全 {auditLogsData.total} 件（最新50件表示）</p>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto">
                    {auditLogsData.logs.map((log) => (
                      <div key={log.id} className="flex items-start gap-3 p-3 border rounded-lg text-sm" data-testid={`row-audit-log-${log.id}`}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="font-mono text-xs">{log.action}</Badge>
                            {log.entityType && <span className="text-muted-foreground text-xs">{log.entityType}{log.entityId ? ` #${log.entityId}` : ""}</span>}
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString("ja-JP")}
                            {log.ipAddress && ` · ${log.ipAddress}`}
                            {log.userId && ` · UID:${log.userId.slice(0, 8)}…`}
                          </div>
                          {log.details && Object.keys(log.details as object).length > 0 && (
                            <div className="mt-1 text-xs font-mono text-muted-foreground truncate">
                              {JSON.stringify(log.details)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Sheet open={!!selectedTenant} onOpenChange={(open) => !open && setSelectedTenant(null)}>
        <SheetContent className="w-[450px] sm:max-w-[450px] overflow-y-auto" data-testid="sheet-tenant-detail">
          {selectedTenant && (
            <>
              <SheetHeader>
                <SheetTitle className="text-xl">{selectedTenant.name}</SheetTitle>
                <SheetDescription>テナント詳細・アップセル分析</SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5">
                    <Building2 className="w-4 h-4" />
                    基本情報
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">プラン</span>
                      <div className="mt-0.5 flex items-center gap-2">
                        <Badge variant={selectedTenant.planType === "pro" ? "default" : selectedTenant.planType === "standard" ? "secondary" : "outline"}>
                          {selectedTenant.planType === "free" ? "Free" : selectedTenant.planType === "standard" ? "Standard" : "Pro"}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-5 px-1.5 text-xs text-muted-foreground hover:text-foreground"
                          data-testid="button-change-plan"
                          onClick={() => {
                            setPlanChangeTenantId(selectedTenant.id);
                            setPlanChangeTenantName(selectedTenant.name);
                            setPlanChangeValue(selectedTenant.planType);
                            setShowPlanChangeDialog(true);
                          }}
                        >
                          変更
                        </Button>
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">ステータス</span>
                      <div className="mt-0.5">
                        <Badge variant={selectedTenant.isActive ? "default" : "destructive"}>
                          {selectedTenant.isActive ? "有効" : "無効"}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">プラン開始</span>
                      <div className="mt-0.5 font-medium">
                        {selectedTenant.planStartedAt ? format(new Date(selectedTenant.planStartedAt), "yyyy/MM/dd", { locale: ja }) : "-"}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">作成日</span>
                      <div className="mt-0.5 font-medium">
                        {format(new Date(selectedTenant.createdAt), "yyyy/MM/dd", { locale: ja })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5">
                    <Activity className="w-4 h-4" />
                    利用状況
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>SKU使用率</span>
                        <span>{selectedTenant.skuCount} / {selectedTenant.skuLimit > 0 ? selectedTenant.skuLimit : "∞"}</span>
                      </div>
                      {selectedTenant.skuLimit > 0 && (
                        <Progress
                          value={selectedTenant.skuUsageRate}
                          className={`h-2.5 ${selectedTenant.skuUsageRate >= 80 ? "[&>div]:bg-amber-500" : ""} ${selectedTenant.skuUsageRate >= 95 ? "[&>div]:bg-red-500" : ""}`}
                        />
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="bg-muted/50 rounded-lg p-3">
                        <div className="text-muted-foreground text-xs flex items-center gap-1"><Store className="w-3 h-3" />接続店舗</div>
                        <div className="text-lg font-bold mt-0.5">{selectedTenant.storeCount}</div>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <div className="text-muted-foreground text-xs flex items-center gap-1"><ShoppingCart className="w-3 h-3" />月間注文</div>
                        <div className="text-lg font-bold mt-0.5">{selectedTenant.monthlyOrders.toLocaleString()}</div>
                        {selectedTenant.orderGrowthRate !== null && (
                          <div className={`text-xs ${selectedTenant.orderGrowthRate >= 150 ? "text-green-600 font-medium" : "text-muted-foreground"}`}>
                            前月比 {selectedTenant.orderGrowthRate >= 100 ? "+" : ""}{selectedTenant.orderGrowthRate - 100}%
                          </div>
                        )}
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <div className="text-muted-foreground text-xs flex items-center gap-1"><DollarSign className="w-3 h-3" />月間売上</div>
                        <div className="text-lg font-bold mt-0.5">¥{selectedTenant.monthlyRevenue.toLocaleString()}</div>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <div className="text-muted-foreground text-xs flex items-center gap-1"><Activity className="w-3 h-3" />最終同期</div>
                        <div className="text-sm font-medium mt-0.5">
                          {selectedTenant.lastSyncAt ? format(new Date(selectedTenant.lastSyncAt), "MM/dd HH:mm", { locale: ja }) : "未同期"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedTenant.upsellSignals.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4" />
                      アップセルシグナル
                      <Badge className="bg-amber-500 ml-auto">{selectedTenant.upsellScore}pt</Badge>
                    </h3>
                    <div className="space-y-2">
                      {selectedTenant.upsellSignals.map((signal, idx) => (
                        <div key={idx} className="border rounded-lg p-3 space-y-1" data-testid={`signal-${signal.type}`}>
                          <div className="flex items-center gap-2">
                            <AlertTriangle className={`w-4 h-4 ${signal.severity === "high" ? "text-red-500" : signal.severity === "medium" ? "text-amber-500" : "text-blue-500"}`} />
                            <span className="font-medium text-sm">{signal.label}</span>
                            <Badge variant="outline" className={`text-xs ml-auto ${signal.severity === "high" ? "border-red-300 text-red-600" : signal.severity === "medium" ? "border-amber-300 text-amber-600" : "border-blue-300 text-blue-600"}`}>
                              {signal.severity === "high" ? "高" : signal.severity === "medium" ? "中" : "低"}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{signal.description}</p>
                          <div className="flex items-start gap-1.5 mt-1 bg-muted/50 rounded p-2">
                            <ArrowUpRight className="w-3.5 h-3.5 text-primary mt-0.5 flex-shrink-0" />
                            <p className="text-xs text-primary">{signal.recommendation}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedTenant.upsellSignals.length === 0 && (
                  <div className="text-center py-6 text-muted-foreground">
                    <Check className="w-8 h-8 mx-auto mb-2 text-green-500" />
                    <p className="text-sm">現在アップセルシグナルはありません</p>
                  </div>
                )}

                {selectedTenant.planType !== "pro" && selectedTenant.upsellScore > 0 && (
                  <div className="border-t pt-4">
                    <h3 className="text-sm font-semibold mb-2">推奨アクション</h3>
                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
                      <p className="text-sm font-medium">
                        {selectedTenant.planType === "free" ? "→ Standardプランへのアップグレード提案" : "→ Proプランへのアップグレード提案"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {selectedTenant.planType === "free"
                          ? "自動化ルール、詳細分析、広告費管理などが利用可能になります"
                          : "AI分析、月次自動レポート、API連携、判断OSが利用可能になります"}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Application Detail Dialog */}
      <Dialog open={showApplicationDetail} onOpenChange={setShowApplicationDetail}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>申し込み詳細</DialogTitle>
            <DialogDescription className="flex items-center gap-2">
              {selectedApplication?.companyName} — 
              {selectedApplication && (
                <Badge
                  variant={selectedApplication.inquiryType === "consultation" ? "outline" : selectedApplication.inquiryType === "direct_register" ? "default" : "secondary"}
                  className={selectedApplication.inquiryType === "consultation" ? "border-emerald-500 text-emerald-700 dark:text-emerald-400" : selectedApplication.inquiryType === "direct_register" ? "bg-blue-600 text-white hover:bg-blue-700" : ""}
                  data-testid="badge-detail-inquiry"
                >
                  {selectedApplication.inquiryType === "consultation" ? "相談" : selectedApplication.inquiryType === "direct_register" ? "直接登録" : "申し込み"}
                </Badge>
              )}
              {selectedApplication && getApplicationStatusBadge(selectedApplication.status)}
            </DialogDescription>
          </DialogHeader>
          {selectedApplication && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">会社名</Label>
                  <p className="font-medium" data-testid="text-app-company">{selectedApplication.companyName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">担当者名</Label>
                  <p className="font-medium" data-testid="text-app-contact">{selectedApplication.contactName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">メールアドレス</Label>
                  <p className="text-sm" data-testid="text-app-email">{selectedApplication.email}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">電話番号</Label>
                  <p className="text-sm">{selectedApplication.phone || "-"}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">月間注文件数</Label>
                  <p className="text-sm">{selectedApplication.monthlyOrderVolume || "-"}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">申し込み日</Label>
                  <p className="text-sm">{format(new Date(selectedApplication.createdAt), "yyyy/MM/dd HH:mm", { locale: ja })}</p>
                </div>
              </div>

              {selectedApplication.platforms && selectedApplication.platforms.length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">利用中プラットフォーム</Label>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {selectedApplication.platforms.map((p) => (
                      <Badge key={p} variant="secondary" className="text-xs">{p}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedApplication.message && (
                <div>
                  <Label className="text-xs text-muted-foreground">課題・要望</Label>
                  <p className="text-sm mt-1 whitespace-pre-wrap p-3 bg-muted/50 rounded-md">{selectedApplication.message}</p>
                </div>
              )}

              {selectedApplication.status !== "contracted" && selectedApplication.status !== "rejected" && (
                <>
                  <div className="space-y-3 border-t pt-4">
                    <div>
                      <Label>面談日時</Label>
                      <Input
                        type="datetime-local"
                        value={applicationMeetingDate}
                        onChange={(e) => setApplicationMeetingDate(e.target.value)}
                        data-testid="input-meeting-date"
                      />
                    </div>
                    <div>
                      <Label>メモ</Label>
                      <Textarea
                        value={applicationMeetingNote}
                        onChange={(e) => setApplicationMeetingNote(e.target.value)}
                        placeholder="面談メモ、社内共有事項など"
                        rows={3}
                        data-testid="textarea-meeting-note"
                      />
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          updateApplicationMutation.mutate({
                            id: selectedApplication.id,
                            data: {
                              status: "meeting_scheduled",
                              meetingNote: applicationMeetingNote,
                              meetingDate: applicationMeetingDate || null,
                            },
                          });
                        }}
                        disabled={updateApplicationMutation.isPending}
                        data-testid="button-schedule-meeting"
                      >
                        <Calendar className="h-3.5 w-3.5 mr-1" />
                        面談予定に変更
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          updateApplicationMutation.mutate({
                            id: selectedApplication.id,
                            data: { meetingNote: applicationMeetingNote },
                          });
                        }}
                        disabled={updateApplicationMutation.isPending}
                        data-testid="button-save-note"
                      >
                        <Save className="h-3.5 w-3.5 mr-1" />
                        メモを保存
                      </Button>
                    </div>
                  </div>

                  <div className="flex gap-2 border-t pt-4">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button className="bg-green-600 hover:bg-green-700 text-white gap-1" data-testid="button-contract">
                          <Handshake className="h-4 w-4" />
                          成約
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>成約処理を実行しますか？</AlertDialogTitle>
                          <AlertDialogDescription>
                            以下の処理が自動実行されます：<br />
                            ・組織「{selectedApplication.companyName}」を作成<br />
                            ・ユーザーアカウントを作成（{selectedApplication.email}）<br />
                            ・組織管理者ロールを付与<br />
                            ・招待メールを送信（SMTP設定済みの場合）
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>キャンセル</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => contractApplicationMutation.mutate(selectedApplication.id)}
                            className="bg-green-600 hover:bg-green-700"
                            data-testid="button-confirm-contract"
                          >
                            成約を実行
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" className="gap-1" data-testid="button-reject">
                          <Ban className="h-4 w-4" />
                          却下
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>この申し込みを却下しますか？</AlertDialogTitle>
                          <AlertDialogDescription>却下理由を入力してください。</AlertDialogDescription>
                        </AlertDialogHeader>
                        <Textarea
                          value={applicationRejectReason}
                          onChange={(e) => setApplicationRejectReason(e.target.value)}
                          placeholder="却下理由"
                          rows={3}
                          data-testid="textarea-reject-reason"
                        />
                        <AlertDialogFooter>
                          <AlertDialogCancel>キャンセル</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => {
                              updateApplicationMutation.mutate({
                                id: selectedApplication.id,
                                data: { status: "rejected", rejectedReason: applicationRejectReason },
                              });
                              setShowApplicationDetail(false);
                            }}
                            data-testid="button-confirm-reject"
                          >
                            却下する
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </>
              )}

              {contractResult && (
                <div className="border-t pt-4">
                  <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                    <div className="flex items-center gap-2 mb-2">
                      <Check className="h-5 w-5 text-green-600" />
                      <p className="font-medium text-green-800 dark:text-green-200">{contractResult.message}</p>
                    </div>
                    {contractResult.tempPassword && (
                      <div className="mt-3 p-3 bg-white dark:bg-background rounded border">
                        <p className="text-sm text-muted-foreground mb-1">初期パスワード（お客様にお伝えください）:</p>
                        <div className="flex items-center gap-2">
                          <code className="text-sm font-mono bg-muted px-2 py-1 rounded" data-testid="text-temp-password">
                            {contractResult.tempPassword}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              navigator.clipboard.writeText(contractResult.tempPassword!);
                              toast({ title: "コピーしました" });
                            }}
                            data-testid="button-copy-password"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedApplication.status === "contracted" && selectedApplication.createdOrgId && (
                <div className="border-t pt-4">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-sm"><span className="text-muted-foreground">作成済みユーザーID:</span> {selectedApplication.createdUserId}</p>
                    <p className="text-sm"><span className="text-muted-foreground">作成済み組織ID:</span> {selectedApplication.createdOrgId}</p>
                    {selectedApplication.contractedAt && (
                      <p className="text-sm"><span className="text-muted-foreground">成約日:</span> {format(new Date(selectedApplication.contractedAt), "yyyy/MM/dd HH:mm", { locale: ja })}</p>
                    )}
                  </div>
                </div>
              )}

              {selectedApplication.status === "rejected" && (
                <div className="border-t pt-4">
                  <div className="p-3 rounded-lg bg-destructive/10">
                    <p className="text-sm"><span className="text-muted-foreground">却下理由:</span> {selectedApplication.rejectedReason || "-"}</p>
                    {selectedApplication.rejectedAt && (
                      <p className="text-sm"><span className="text-muted-foreground">却下日:</span> {format(new Date(selectedApplication.rejectedAt), "yyyy/MM/dd HH:mm", { locale: ja })}</p>
                    )}
                  </div>
                </div>
              )}

              {selectedApplication.meetingNote && selectedApplication.status !== "applied" && (
                <div className="border-t pt-4">
                  <Label className="text-xs text-muted-foreground">メモ</Label>
                  <p className="text-sm mt-1 whitespace-pre-wrap">{selectedApplication.meetingNote}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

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

      <Dialog open={showPlanChangeDialog} onOpenChange={setShowPlanChangeDialog}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>プラン変更</DialogTitle>
            <DialogDescription>
              <span className="font-medium">{planChangeTenantName}</span> のプランを変更します。
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">新しいプラン</label>
              <Select value={planChangeValue} onValueChange={setPlanChangeValue}>
                <SelectTrigger data-testid="select-new-plan">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="pro">Pro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              変更は即時反映されます。プランの変更により利用可能な機能が変わります。
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPlanChangeDialog(false)}>
              キャンセル
            </Button>
            <Button
              data-testid="button-confirm-plan-change"
              disabled={changeOrgPlanMutation.isPending}
              onClick={() => {
                if (planChangeTenantId) {
                  changeOrgPlanMutation.mutate({ id: planChangeTenantId, planType: planChangeValue });
                }
              }}
            >
              {changeOrgPlanMutation.isPending ? "変更中..." : "変更する"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmAction}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={confirmAction?.title || ""}
        description={confirmAction?.description || ""}
        confirmLabel="削除"
        onConfirm={() => {
          confirmAction?.onConfirm();
          setConfirmAction(null);
        }}
      />
    </div>
  );
}

function GlobalTriggersSection() {
  const { toast } = useToast();

  interface GlobalTriggerData {
    triggers: Array<{
      id: number;
      triggerKey: string;
      threshold: number;
      featureKeys: string[];
      triggeredAt: string | null;
      triggeredBy: string | null;
      announcementSentAt: string | null;
    }>;
    activeOrgCount: number;
  }

  const { data, isLoading } = useQuery<GlobalTriggerData>({
    queryKey: ["/api/admin/global-stats"],
  });

  const checkMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/global-triggers/check");
      return res.json();
    },
    onSuccess: (result: { triggered: string[]; activeOrgCount: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/global-stats"] });
      if (result.triggered.length > 0) {
        toast({ title: `${result.triggered.length}件のトリガーが達成されました` });
      } else {
        toast({ title: "新たに達成されたトリガーはありません" });
      }
    },
    onError: () => {
      toast({ title: "チェックに失敗しました", variant: "destructive" });
    },
  });

  if (isLoading) {
    return <div className="flex items-center gap-2 p-8"><Loader2 className="h-5 w-5 animate-spin" /> 読み込み中...</div>;
  }

  return (
    <div className="space-y-4">
      <Card data-testid="card-global-trigger-overview">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="h-5 w-5" />
                全体トリガー概要
              </CardTitle>
              <CardDescription>アクティブ組織数に基づく機能一斉解放</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">アクティブ組織数</p>
                <p className="text-2xl font-bold" data-testid="text-active-org-count">
                  {data?.activeOrgCount ?? 0}社
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => checkMutation.mutate()}
                disabled={checkMutation.isPending}
                data-testid="button-check-triggers"
              >
                {checkMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <Play className="h-4 w-4 mr-1" />
                )}
                手動チェック
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>トリガー</TableHead>
                <TableHead>閾値</TableHead>
                <TableHead>解放機能</TableHead>
                <TableHead>ステータス</TableHead>
                <TableHead>達成日時</TableHead>
                <TableHead>告知送信</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.triggers?.map((trigger) => {
                const isReached = !!trigger.triggeredAt;
                const progressPct = Math.min(100, Math.round(((data?.activeOrgCount ?? 0) / trigger.threshold) * 100));
                return (
                  <TableRow key={trigger.triggerKey} data-testid={`row-trigger-${trigger.triggerKey}`}>
                    <TableCell className="font-medium">{trigger.triggerKey}</TableCell>
                    <TableCell>{trigger.threshold}社</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {trigger.featureKeys.map((fk) => (
                          <Badge key={fk} variant="outline" className="text-xs">
                            {featureKeyLabels[fk as FeatureKey] ?? fk}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {isReached ? (
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          <Check className="h-3 w-3 mr-1" />
                          達成済
                        </Badge>
                      ) : (
                        <div className="space-y-1">
                          <Badge variant="secondary">{progressPct}%</Badge>
                          <Progress value={progressPct} className="h-1.5 w-20" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {trigger.triggeredAt
                        ? format(new Date(trigger.triggeredAt), "yyyy/MM/dd HH:mm", { locale: ja })
                        : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {trigger.announcementSentAt
                        ? format(new Date(trigger.announcementSentAt), "yyyy/MM/dd HH:mm", { locale: ja })
                        : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">アクティブ組織の定義</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>以下の条件を両方満たす組織がアクティブとしてカウントされます：</p>
          <ul className="list-disc list-inside space-y-1">
            <li>モール接続済み（storesテーブルに1件以上のレコードあり）</li>
            <li>直近30日以内にメンバーがログインあり</li>
          </ul>
          <p className="text-xs">集計は1時間ごとのキャッシュ値を使用しています。</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default AdminPage;
