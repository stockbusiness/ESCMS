import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Eye, Truck, Package, CheckCircle, ExternalLink, Download } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { PlatformBadge } from "@/components/status-badge";
import { formatJapaneseDate, getCarrierLabel, getTrackingUrl } from "@/lib/format";
import type { Shipment, Order, PlatformType } from "@shared/schema";

interface ShipmentWithOrder extends Shipment {
  order: Order;
}

export default function Shipments() {
  const { data: shipments, isLoading } = useQuery<ShipmentWithOrder[]>({
    queryKey: ["/api/shipments"],
  });

  if (isLoading) {
    return <ShipmentsSkeleton />;
  }

  const handleExportCSV = () => {
    window.location.href = "/api/export/shipments";
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">出荷管理</h1>
          <p className="text-muted-foreground">登録済みの出荷情報を確認</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportCSV} data-testid="button-export-shipments">
            <Download className="mr-2 h-4 w-4" />
            CSV出力
          </Button>
          <ManualHelpButton sectionId="shipments" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Truck className="h-4 w-4" />
            出荷履歴
          </CardTitle>
          <CardDescription>
            {shipments?.length ?? 0}件の出荷
          </CardDescription>
        </CardHeader>
        <CardContent>
          {shipments && shipments.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-semibold">注文番号</TableHead>
                    <TableHead className="font-semibold">EC</TableHead>
                    <TableHead className="font-semibold">配送業者</TableHead>
                    <TableHead className="font-semibold">追跡番号</TableHead>
                    <TableHead className="font-semibold">出荷日時</TableHead>
                    <TableHead className="font-semibold">外部連携</TableHead>
                    <TableHead className="font-semibold text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shipments.map((shipment) => (
                    <TableRow key={shipment.id} data-testid={`row-shipment-${shipment.id}`}>
                      <TableCell className="font-mono text-sm">
                        {shipment.order?.externalOrderId}
                      </TableCell>
                      <TableCell>
                        {shipment.order && (
                          <PlatformBadge platform={shipment.order.platform as PlatformType} />
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        {getCarrierLabel(shipment.carrier)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {(() => {
                          const url = getTrackingUrl(shipment.carrier, shipment.trackingNumber);
                          return url ? (
                            <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline" data-testid={`link-tracking-${shipment.id}`}>
                              {shipment.trackingNumber}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            shipment.trackingNumber
                          );
                        })()}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatJapaneseDate(shipment.shippedAt)}
                      </TableCell>
                      <TableCell>
                        {shipment.syncedToExternal ? (
                          <Badge variant="outline" className="text-green-600 border-green-300 dark:text-green-400 dark:border-green-800">
                            <CheckCircle className="mr-1 h-3 w-3" />
                            同期済み
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            未同期
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/orders/${shipment.orderId}`}>
                          <Button variant="ghost" size="icon" data-testid={`button-view-order-${shipment.orderId}`}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium">出荷履歴がありません</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                受注一覧から出荷登録を行うと、ここに履歴が表示されます
              </p>
              <Link href="/orders">
                <Button variant="outline" className="mt-6" data-testid="link-go-to-orders">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  受注一覧へ
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ShipmentsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-48 mt-2" />
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-3 w-16" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
