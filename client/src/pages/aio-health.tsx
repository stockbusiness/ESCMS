import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Activity, ArrowLeft, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { usePlan } from "@/hooks/use-plan";

interface HealthScore {
  id: string;
  scopeType: string;
  scopeId: string | null;
  scopeLabel: string | null;
  totalScore: number;
  attributeScore: number;
  faqScore: number;
  descriptionScore: number;
  brandScore: number;
  comparisonScore: number;
  priceStockScore: number;
  shippingScore: number;
  reviewScore: number;
  hasCriticalDefect: boolean;
  criticalDefectNote: string | null;
  recordedAt: string;
}

const WEIGHT_LABELS = [
  { key: "attributeScore", label: "属性充実度", weight: 25 },
  { key: "faqScore", label: "FAQ充実度", weight: 20 },
  { key: "descriptionScore", label: "説明文網羅性", weight: 20 },
  { key: "brandScore", label: "ブランド情報", weight: 10 },
  { key: "comparisonScore", label: "比較情報", weight: 10 },
  { key: "priceStockScore", label: "価格・在庫", weight: 7 },
  { key: "shippingScore", label: "配送・返品", weight: 5 },
  { key: "reviewScore", label: "レビュー", weight: 3 },
];

function ScoreBar({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.min((value / max) * 100, 100);
  const color = pct >= 80 ? "bg-green-500" : pct >= 60 ? "bg-yellow-500" : pct >= 40 ? "bg-orange-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-muted rounded-full h-1.5">
        <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs w-10 text-right font-medium">{Math.round(value)}点</span>
    </div>
  );
}

function ScoreLevel({ score }: { score: number }) {
  const s = Math.round(score);
  if (s >= 80) return <Badge className="bg-green-100 text-green-800 border-0">優秀</Badge>;
  if (s >= 60) return <Badge className="bg-yellow-100 text-yellow-800 border-0">良好</Badge>;
  if (s >= 40) return <Badge className="bg-orange-100 text-orange-800 border-0">要改善</Badge>;
  return <Badge className="bg-red-100 text-red-800 border-0">要対応</Badge>;
}

export default function AioHealth() {
  const { isPaid } = usePlan();

  const { data: scores, isLoading } = useQuery<HealthScore[]>({
    queryKey: ["/api/admin/aio/health-scores", "product"],
    queryFn: () => fetch("/api/admin/aio/health-scores?scopeType=product").then((r) => r.json()),
    enabled: isPaid,
  });

  const sorted = scores?.slice().sort((a, b) => a.totalScore - b.totalScore);
  const avg = scores && scores.length > 0 ? scores.reduce((s, x) => s + x.totalScore, 0) / scores.length : null;

  if (!isPaid) {
    return (
      <div className="p-6">
        <Link href="/aio"><Button variant="ghost" size="sm" className="mb-6"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-8 text-center">
            <Activity className="h-12 w-12 text-primary mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">AIOヘルススコア</h2>
            <p className="text-muted-foreground mb-4">Standardプラン以上でご利用いただけます</p>
            <Link href="/settings?tab=plan"><Button>プランをアップグレード</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/aio"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2"><Activity className="h-5 w-5" /> AIOヘルススコア</h1>
          <p className="text-sm text-muted-foreground">商品・全体のAIO状態をスコアで確認します</p>
        </div>
      </div>

      {/* スコア重み係数説明 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">スコア重み係数</CardTitle>
          <CardDescription>各項目の重み付きで100点満点換算します（致命欠損時は上限制御を適用）</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2">
            {WEIGHT_LABELS.map((w) => (
              <div key={w.key} className="flex items-center justify-between text-sm py-1.5 border-b last:border-0">
                <span>{w.label}</span>
                <Badge variant="outline" className="text-xs">{w.weight}%</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 平均スコア */}
      {avg !== null && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">全体平均スコア</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{Math.round(avg)}点</div>
              <ScoreLevel score={avg} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">診断済み商品数</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{scores?.length ?? 0}</div>
              <p className="text-xs text-muted-foreground">商品</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">致命欠損あり</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                {scores?.filter((s) => s.hasCriticalDefect).length ?? 0}
              </div>
              <p className="text-xs text-muted-foreground">商品</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 商品別スコア一覧 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">商品別スコア一覧</CardTitle>
          <CardDescription>スコアの低い順に表示しています</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : !sorted || sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Activity className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">まだスコアデータがありません</p>
              <p className="text-xs text-muted-foreground mt-1">商品診断を実行するとスコアが記録されます</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>商品名</TableHead>
                  <TableHead>総合スコア</TableHead>
                  <TableHead className="hidden md:table-cell">属性</TableHead>
                  <TableHead className="hidden md:table-cell">FAQ</TableHead>
                  <TableHead className="hidden md:table-cell">説明文</TableHead>
                  <TableHead className="hidden lg:table-cell">価格・在庫</TableHead>
                  <TableHead>評価</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((score) => (
                  <TableRow key={score.id} data-testid={`row-health-${score.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {score.hasCriticalDefect && <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" />}
                        <span className="font-medium text-sm">{score.scopeLabel ?? score.scopeId ?? "—"}</span>
                      </div>
                      {score.criticalDefectNote && (
                        <p className="text-xs text-red-600 mt-0.5">{score.criticalDefectNote}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm w-8">{Math.round(score.totalScore)}</span>
                        <ScoreBar value={score.totalScore} />
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <ScoreBar value={score.attributeScore} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <ScoreBar value={score.faqScore} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <ScoreBar value={score.descriptionScore} />
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <ScoreBar value={score.priceStockScore} />
                    </TableCell>
                    <TableCell><ScoreLevel score={score.totalScore} /></TableCell>
                    <TableCell>
                      <Link href="/aio/audits">
                        <Button variant="ghost" size="sm" data-testid={`button-audit-from-health-${score.id}`}>診断</Button>
                      </Link>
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
