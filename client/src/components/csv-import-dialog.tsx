import { useState, useRef, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Upload, FileText, Loader2, CheckCircle, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface CsvImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "customers" | "orders";
}

interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
}

const customerHeaderMap: Record<string, string> = {
  "名前": "name",
  "メール": "email",
  "電話番号": "phone",
  "住所": "address",
  "郵便番号": "postalCode",
  "市区町村": "city",
  "国": "country",
  "name": "name",
  "email": "email",
  "phone": "phone",
  "address": "address",
  "postalcode": "postalCode",
  "city": "city",
  "country": "country",
};

const orderHeaderMap: Record<string, string> = {
  "注文ID": "externalOrderId",
  "プラットフォーム": "platform",
  "顧客名": "customerName",
  "顧客メール": "customerEmail",
  "金額": "totalAmount",
  "通貨": "currency",
  "ステータス": "status",
  "注文日": "orderDate",
  "externalorderid": "externalOrderId",
  "platform": "platform",
  "customername": "customerName",
  "customeremail": "customerEmail",
  "totalamount": "totalAmount",
  "currency": "currency",
  "status": "status",
  "orderdate": "orderDate",
};

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        fields.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseCsv(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = parseCsvLine(lines[0]);
  const rows = lines.slice(1).map((line) => parseCsvLine(line));
  return { headers, rows };
}

export function CsvImportDialog({ open, onOpenChange, type }: CsvImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [mappedHeaders, setMappedHeaders] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const headerMap = type === "customers" ? customerHeaderMap : orderHeaderMap;

  const resetState = useCallback(() => {
    setFile(null);
    setParsedHeaders([]);
    setParsedRows([]);
    setMappedHeaders([]);
    setImporting(false);
    setResult(null);
  }, []);

  const handleOpenChange = useCallback((open: boolean) => {
    if (!open) {
      resetState();
    }
    onOpenChange(open);
  }, [onOpenChange, resetState]);

  const processFile = useCallback((f: File) => {
    setFile(f);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const { headers, rows } = parseCsv(text);
      setParsedHeaders(headers);
      setParsedRows(rows);

      const mapped = headers.map((h) => {
        const normalized = h.trim().toLowerCase();
        return headerMap[h.trim()] || headerMap[normalized] || h.trim();
      });
      setMappedHeaders(mapped);
    };
    reader.readAsText(f);
  }, [headerMap]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  }, [processFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f && f.name.endsWith(".csv")) {
      processFile(f);
    }
  }, [processFile]);

  const handleImport = useCallback(async () => {
    if (parsedRows.length === 0) return;

    setImporting(true);
    try {
      const rows = parsedRows.map((row) => {
        const obj: Record<string, string> = {};
        mappedHeaders.forEach((key, i) => {
          if (row[i] !== undefined && row[i] !== "") {
            obj[key] = row[i];
          }
        });
        return obj;
      });

      let processedRows: any[];
      if (type === "customers") {
        processedRows = rows.map((r) => ({
          name: r.name || "",
          email: r.email || undefined,
          phone: r.phone || undefined,
          address: r.address || undefined,
          postalCode: r.postalCode || undefined,
          city: r.city || undefined,
          country: r.country || undefined,
        }));
      } else {
        processedRows = rows.map((r) => ({
          externalOrderId: r.externalOrderId || "",
          platform: r.platform || "",
          customerName: r.customerName || "",
          customerEmail: r.customerEmail || undefined,
          totalAmount: parseFloat(r.totalAmount) || 0,
          currency: r.currency || undefined,
          status: r.status || undefined,
          orderDate: r.orderDate || undefined,
        }));
      }

      const endpoint = type === "customers" ? "/api/import/customers" : "/api/import/orders";
      const res = await apiRequest("POST", endpoint, { rows: processedRows });
      const data: ImportResult = await res.json();
      setResult(data);

      const queryKey = type === "customers" ? "/api/customers" : "/api/orders";
      queryClient.invalidateQueries({ queryKey: [queryKey] });

      if (data.imported > 0) {
        toast({
          title: "インポート完了",
          description: `${data.imported}件をインポートしました${data.skipped > 0 ? `（${data.skipped}件スキップ）` : ""}`,
        });
      }

      if (data.imported > 0 && data.errors.length === 0) {
        setTimeout(() => {
          handleOpenChange(false);
        }, 1500);
      }
    } catch (error) {
      toast({
        title: "エラー",
        description: error instanceof Error ? error.message : "インポートに失敗しました",
        variant: "destructive",
      });
    } finally {
      setImporting(false);
    }
  }, [parsedRows, mappedHeaders, type, toast, handleOpenChange]);

  const previewRows = parsedRows.slice(0, 5);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto" data-testid="dialog-csv-import">
        <DialogHeader>
          <DialogTitle>
            CSVインポート - {type === "customers" ? "顧客" : "注文"}
          </DialogTitle>
        </DialogHeader>

        {!file ? (
          <div
            className={`border-2 border-dashed rounded-md p-12 text-center cursor-pointer transition-colors ${
              dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25"
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm font-medium mb-1">
              CSVファイルをドラッグ＆ドロップ
            </p>
            <p className="text-xs text-muted-foreground">
              またはクリックしてファイルを選択
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
              data-testid="input-csv-file"
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium" data-testid="text-csv-filename">{file.name}</span>
              <Badge variant="secondary" className="text-xs">
                {parsedRows.length}行
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={resetState}
                disabled={importing}
              >
                変更
              </Button>
            </div>

            {parsedHeaders.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">カラムマッピング</p>
                <div className="flex gap-2 flex-wrap">
                  {parsedHeaders.map((h, i) => (
                    <Badge key={i} variant="outline" className="text-xs">
                      {h} → {mappedHeaders[i]}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {previewRows.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  プレビュー（先頭{Math.min(5, parsedRows.length)}行）
                </p>
                <div className="overflow-auto max-h-[250px] border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {mappedHeaders.map((h, i) => (
                          <TableHead key={i} className="text-xs whitespace-nowrap">
                            {h}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewRows.map((row, ri) => (
                        <TableRow key={ri}>
                          {mappedHeaders.map((_, ci) => (
                            <TableCell key={ci} className="text-xs whitespace-nowrap">
                              {row[ci] || ""}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {result && (
              <div className="space-y-2 p-4 border rounded-md bg-muted/30">
                <div className="flex items-center gap-4 flex-wrap">
                  {result.imported > 0 && (
                    <div className="flex items-center gap-1 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>{result.imported}件インポート</span>
                    </div>
                  )}
                  {result.skipped > 0 && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <span>{result.skipped}件スキップ</span>
                    </div>
                  )}
                  {result.errors.length > 0 && (
                    <div className="flex items-center gap-1 text-sm text-destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <span>{result.errors.length}件エラー</span>
                    </div>
                  )}
                </div>
                {result.errors.length > 0 && (
                  <div className="overflow-auto max-h-[120px] text-xs text-destructive space-y-1">
                    {result.errors.map((err, i) => (
                      <p key={i}>{err}</p>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={importing}
              >
                キャンセル
              </Button>
              <Button
                onClick={handleImport}
                disabled={importing || parsedRows.length === 0}
                data-testid="button-start-import"
              >
                {importing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    インポート中...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    インポート実行
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
