import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, ArrowLeft, Loader2 } from "lucide-react";

interface TokushoData {
  sellerName?: string;
  representative?: string;
  address?: string;
  phone?: string;
  email?: string;
  serviceUrl?: string;
  priceDescription?: string;
  paymentMethods?: string;
  paymentTiming?: string;
  deliveryTiming?: string;
  returns?: string;
  other?: string;
}

function Row({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <tr className="border-b last:border-0">
      <th className="py-3 pr-6 text-left text-sm font-medium text-muted-foreground whitespace-nowrap align-top w-48">
        {label}
      </th>
      <td className="py-3 text-sm whitespace-pre-wrap align-top">{value}</td>
    </tr>
  );
}

export default function Tokusho() {
  const { data, isLoading } = useQuery<TokushoData>({
    queryKey: ["/api/tokusho"],
  });

  const isEmpty =
    !isLoading &&
    data &&
    !Object.values(data).some((v) => v && String(v).trim() !== "");

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <ShoppingBag className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold">ESCMS</span>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/auth">
              <Button data-testid="button-login">ログイン</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <Link href="/">
            <Button variant="ghost" className="mb-6 gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              トップページに戻る
            </Button>
          </Link>

          <h1 className="text-3xl md:text-4xl font-bold mb-2">特定商取引法に基づく表記</h1>
          <p className="text-muted-foreground mb-8">Specified Commercial Transaction Act</p>

          <Card>
            <CardContent className="p-6">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : isEmpty ? (
                <p className="text-muted-foreground text-sm py-8 text-center">
                  現在この情報は準備中です。
                </p>
              ) : (
                <table className="w-full">
                  <tbody>
                    <Row label="販売業者名" value={data?.sellerName} />
                    <Row label="代表者名" value={data?.representative} />
                    <Row label="所在地" value={data?.address} />
                    <Row label="電話番号" value={data?.phone} />
                    <Row label="メールアドレス" value={data?.email} />
                    <Row label="サービスURL" value={data?.serviceUrl} />
                    <Row label="販売価格" value={data?.priceDescription} />
                    <Row label="支払い方法" value={data?.paymentMethods} />
                    <Row label="支払い時期" value={data?.paymentTiming} />
                    <Row label="商品の引渡し時期" value={data?.deliveryTiming} />
                    <Row label="返品・キャンセルについて" value={data?.returns} />
                    {data?.other && <Row label="その他" value={data?.other} />}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} ESCMS. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
