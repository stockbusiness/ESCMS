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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Upload, FileText, Loader2, CheckCircle, AlertTriangle, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface ProductCsvImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ImportResult {
  imported: number;
  updated: number;
  skipped: number;
  errors: string[];
}

const PRODUCT_FIELDS = [
  { key: "__skip__", label: "（スキップ）" },
  { key: "name", label: "商品名", required: true },
  { key: "sku", label: "SKU / 商品コード" },
  { key: "janCode", label: "JANコード" },
  { key: "category", label: "カテゴリ" },
  { key: "unitPrice", label: "販売価格" },
  { key: "costPrice", label: "原価" },
  { key: "quantity", label: "在庫数" },
  { key: "description", label: "説明" },
] as const;

type ProductFieldKey = typeof PRODUCT_FIELDS[number]["key"];

const ASP_PRESETS: Record<string, { name: string; mappings: Record<string, ProductFieldKey> }> = {
  rakuten: {
    name: "楽天市場",
    mappings: {
      "商品名": "name",
      "商品管理番号": "sku",
      "商品番号": "sku",
      "jan/isbn": "janCode",
      "janコード": "janCode",
      "jan_code": "janCode",
      "ジャンル名": "category",
      "販売価格": "unitPrice",
      "表示価格": "unitPrice",
      "原価": "costPrice",
      "商品説明": "description",
      "pc用商品説明文": "description",
      "商品説明文": "description",
      "item_name": "name",
      "item_number": "sku",
      "item_price": "unitPrice",
      "genre_name": "category",
      "在庫数": "quantity",
      "在庫": "quantity",
      "stock": "quantity",
      "quantity": "quantity",
    },
  },
  yahoo: {
    name: "Yahoo!ショッピング",
    mappings: {
      "name": "name",
      "title": "name",
      "商品名": "name",
      "code": "sku",
      "商品コード": "sku",
      "product-code": "sku",
      "jan": "janCode",
      "jan-code": "janCode",
      "janコード": "janCode",
      "path": "category",
      "カテゴリ": "category",
      "category": "category",
      "price": "unitPrice",
      "販売価格": "unitPrice",
      "original-price": "unitPrice",
      "caption": "description",
      "explanation": "description",
      "商品説明": "description",
      "在庫数": "quantity",
      "在庫": "quantity",
      "stock": "quantity",
      "quantity": "quantity",
    },
  },
  amazon: {
    name: "Amazon",
    mappings: {
      "item-name": "name",
      "product-name": "name",
      "商品名": "name",
      "title": "name",
      "seller-sku": "sku",
      "sku": "sku",
      "出品者sku": "sku",
      "asin": "janCode",
      "product-id": "janCode",
      "jan": "janCode",
      "price": "unitPrice",
      "your-price": "unitPrice",
      "item-price": "unitPrice",
      "販売価格": "unitPrice",
      "item-description": "description",
      "product-description": "description",
      "商品説明": "description",
      "quantity": "quantity",
      "在庫数": "quantity",
      "在庫": "quantity",
      "stock": "quantity",
    },
  },
  shopify: {
    name: "Shopify",
    mappings: {
      "title": "name",
      "handle": "sku",
      "variant sku": "sku",
      "sku": "sku",
      "barcode": "janCode",
      "type": "category",
      "product type": "category",
      "variant price": "unitPrice",
      "price": "unitPrice",
      "cost per item": "costPrice",
      "variant cost": "costPrice",
      "body (html)": "description",
      "body": "description",
      "variant inventory qty": "quantity",
      "inventory qty": "quantity",
      "quantity": "quantity",
      "在庫数": "quantity",
    },
  },
  base: {
    name: "BASE",
    mappings: {
      "商品名": "name",
      "title": "name",
      "商品id": "sku",
      "identifier": "sku",
      "jan": "janCode",
      "janコード": "janCode",
      "カテゴリ": "category",
      "価格": "unitPrice",
      "price": "unitPrice",
      "説明": "description",
      "detail": "description",
      "在庫数": "quantity",
      "在庫": "quantity",
      "stock": "quantity",
      "quantity": "quantity",
    },
  },
  colorme: {
    name: "カラーミーショップ",
    mappings: {
      "商品名": "name",
      "name": "name",
      "型番": "sku",
      "商品型番": "sku",
      "model_number": "sku",
      "janコード": "janCode",
      "jan_code": "janCode",
      "カテゴリー": "category",
      "category": "category",
      "販売価格": "unitPrice",
      "sell_price": "unitPrice",
      "原価": "costPrice",
      "cost": "costPrice",
      "説明": "description",
      "説明(pc)": "description",
      "expl": "description",
      "在庫数": "quantity",
      "在庫": "quantity",
      "stock": "quantity",
      "quantity": "quantity",
    },
  },
  qoo10: {
    name: "Qoo10",
    mappings: {
      "商品名": "name",
      "item_title": "name",
      "販売者商品コード": "sku",
      "seller_code": "sku",
      "janコード": "janCode",
      "jan_code": "janCode",
      "カテゴリ": "category",
      "販売価格": "unitPrice",
      "sell_price": "unitPrice",
      "商品説明": "description",
      "item_detail": "description",
      "在庫数": "quantity",
      "在庫": "quantity",
      "stock": "quantity",
      "quantity": "quantity",
    },
  },
  makeshop: {
    name: "MakeShop",
    mappings: {
      "商品名": "name",
      "独自商品コード": "sku",
      "商品コード": "sku",
      "janコード": "janCode",
      "カテゴリ": "category",
      "販売価格": "unitPrice",
      "原価": "costPrice",
      "商品説明": "description",
      "在庫数": "quantity",
      "在庫": "quantity",
      "stock": "quantity",
      "quantity": "quantity",
    },
  },
  generic: {
    name: "汎用（自動検出）",
    mappings: {
      "商品名": "name",
      "name": "name",
      "品名": "name",
      "product_name": "name",
      "sku": "sku",
      "商品コード": "sku",
      "品番": "sku",
      "型番": "sku",
      "product_code": "sku",
      "item_code": "sku",
      "code": "sku",
      "janコード": "janCode",
      "jan": "janCode",
      "jan_code": "janCode",
      "barcode": "janCode",
      "カテゴリ": "category",
      "category": "category",
      "ジャンル": "category",
      "販売価格": "unitPrice",
      "価格": "unitPrice",
      "price": "unitPrice",
      "unit_price": "unitPrice",
      "売価": "unitPrice",
      "定価": "unitPrice",
      "税込価格": "unitPrice",
      "原価": "costPrice",
      "仕入価格": "costPrice",
      "仕入値": "costPrice",
      "cost": "costPrice",
      "cost_price": "costPrice",
      "説明": "description",
      "description": "description",
      "商品説明": "description",
      "在庫数": "quantity",
      "在庫": "quantity",
      "stock": "quantity",
      "quantity": "quantity",
      "数量": "quantity",
      "inventory": "quantity",
    },
  },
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
      } else if (char === "," || char === "\t") {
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
  const bom = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
  const lines = bom.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = parseCsvLine(lines[0]);
  const rows = lines.slice(1).map((line) => parseCsvLine(line));
  return { headers, rows };
}

function autoDetectPreset(headers: string[]): string {
  const normalizedHeaders = headers.map(h => h.trim().toLowerCase());

  const scores: Record<string, number> = {};
  for (const [presetKey, preset] of Object.entries(ASP_PRESETS)) {
    if (presetKey === "generic") continue;
    let score = 0;
    const mappingKeys = Object.keys(preset.mappings).map(k => k.toLowerCase());
    for (const h of normalizedHeaders) {
      if (mappingKeys.includes(h)) score++;
    }
    scores[presetKey] = score;
  }

  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] >= 2) return best[0];
  return "generic";
}

export function ProductCsvImportDialog({ open, onOpenChange }: ProductCsvImportDialogProps) {
  const [step, setStep] = useState<"upload" | "mapping" | "preview">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [columnMappings, setColumnMappings] = useState<ProductFieldKey[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<string>("generic");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const resetState = useCallback(() => {
    setStep("upload");
    setFile(null);
    setParsedHeaders([]);
    setParsedRows([]);
    setColumnMappings([]);
    setSelectedPreset("generic");
    setImporting(false);
    setResult(null);
  }, []);

  const handleOpenChange = useCallback((open: boolean) => {
    if (!open) resetState();
    onOpenChange(open);
  }, [onOpenChange, resetState]);

  const applyPresetMappings = useCallback((headers: string[], presetKey: string) => {
    const preset = ASP_PRESETS[presetKey] || ASP_PRESETS.generic;
    return headers.map((h) => {
      const normalized = h.trim().toLowerCase();
      for (const [pattern, field] of Object.entries(preset.mappings)) {
        if (pattern.toLowerCase() === normalized) return field;
      }
      for (const [pattern, field] of Object.entries(ASP_PRESETS.generic.mappings)) {
        if (pattern.toLowerCase() === normalized) return field;
      }
      return "__skip__" as ProductFieldKey;
    });
  }, []);

  const processFile = useCallback((f: File) => {
    setFile(f);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const { headers, rows } = parseCsv(text);
      setParsedHeaders(headers);
      setParsedRows(rows);

      const detected = autoDetectPreset(headers);
      setSelectedPreset(detected);
      const mappings = applyPresetMappings(headers, detected);
      setColumnMappings(mappings);
      setStep("mapping");
    };
    reader.readAsText(f);
  }, [applyPresetMappings]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  }, [processFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f && (f.name.endsWith(".csv") || f.name.endsWith(".tsv") || f.name.endsWith(".txt"))) {
      processFile(f);
    }
  }, [processFile]);

  const handlePresetChange = useCallback((preset: string) => {
    setSelectedPreset(preset);
    setColumnMappings(applyPresetMappings(parsedHeaders, preset));
  }, [parsedHeaders, applyPresetMappings]);

  const handleMappingChange = useCallback((index: number, value: ProductFieldKey) => {
    setColumnMappings(prev => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }, []);

  const hasRequiredMapping = columnMappings.includes("name");

  const handleGoToPreview = useCallback(() => {
    if (!hasRequiredMapping) {
      toast({
        title: "マッピングエラー",
        description: "「商品名」は必須です。いずれかのカラムに「商品名」を割り当ててください。",
        variant: "destructive",
      });
      return;
    }
    setStep("preview");
  }, [hasRequiredMapping, toast]);

  const getMappedRow = useCallback((row: string[]): Record<string, string> => {
    const obj: Record<string, string> = {};
    columnMappings.forEach((field, i) => {
      if (field !== "__skip__" && row[i] !== undefined && row[i] !== "") {
        if (!obj[field]) {
          obj[field] = row[i];
        }
      }
    });
    return obj;
  }, [columnMappings]);

  const handleImport = useCallback(async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);
    try {
      const products = parsedRows.map((row) => {
        const mapped = getMappedRow(row);
        return {
          name: mapped.name || "",
          sku: mapped.sku || null,
          janCode: mapped.janCode || null,
          category: mapped.category || null,
          unitPrice: mapped.unitPrice || null,
          costPrice: mapped.costPrice || null,
          quantity: mapped.quantity || null,
          description: mapped.description || null,
        };
      }).filter(p => p.name.trim() !== "");

      const res = await apiRequest("POST", "/api/products/import-csv", { products });
      const data: ImportResult = await res.json();
      setResult(data);

      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });

      if (data.imported > 0 || data.updated > 0) {
        toast({
          title: "インポート完了",
          description: `${data.imported}件追加、${data.updated}件更新${data.skipped > 0 ? `、${data.skipped}件スキップ` : ""}`,
        });
      }

      if ((data.imported > 0 || data.updated > 0) && data.errors.length === 0) {
        setTimeout(() => handleOpenChange(false), 1500);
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
  }, [parsedRows, getMappedRow, toast, handleOpenChange]);

  const previewRows = parsedRows.slice(0, 5);
  const activeFields = columnMappings.filter(f => f !== "__skip__");
  const uniqueActiveFields = Array.from(new Set(activeFields));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="dialog-product-csv-import">
        <DialogHeader>
          <DialogTitle data-testid="text-csv-import-title">
            商品CSVインポート
            {step === "mapping" && " - カラムマッピング"}
            {step === "preview" && " - プレビュー確認"}
          </DialogTitle>
        </DialogHeader>

        {step === "upload" && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              楽天、Yahoo!、Amazon、Shopifyなど各ECモールからエクスポートしたCSVファイルをそのままアップロードできます。次のステップでカラムのマッピングを行います。
            </p>
            <div
              className={`border-2 border-dashed rounded-md p-12 text-center cursor-pointer transition-colors ${
                dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25"
              }`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              data-testid="area-csv-drop"
            >
              <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
              <p className="text-sm font-medium mb-1">
                CSVファイルをドラッグ＆ドロップ
              </p>
              <p className="text-xs text-muted-foreground">
                またはクリックしてファイルを選択（CSV / TSV対応）
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt"
                className="hidden"
                onChange={handleFileChange}
                data-testid="input-product-csv-file"
              />
            </div>
          </div>
        )}

        {step === "mapping" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium" data-testid="text-csv-filename">{file?.name}</span>
              <Badge variant="secondary" className="text-xs">
                {parsedRows.length}行
              </Badge>
              <Button variant="ghost" size="sm" onClick={resetState} data-testid="button-change-file">
                ファイル変更
              </Button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">ASPプリセット</label>
              <p className="text-xs text-muted-foreground">
                エクスポート元のモールを選択すると、カラムが自動マッピングされます
              </p>
              <Select value={selectedPreset} onValueChange={handlePresetChange}>
                <SelectTrigger className="w-[240px]" data-testid="select-asp-preset">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ASP_PRESETS).map(([key, preset]) => (
                    <SelectItem key={key} value={key}>
                      {preset.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">カラムマッピング</label>
              <p className="text-xs text-muted-foreground">
                CSVの各カラムをESCMSのどの項目に対応させるかを選択してください。不要なカラムは「スキップ」のままにしてください。
              </p>
              <div className="border rounded-md overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs w-[40%]">CSVカラム名</TableHead>
                      <TableHead className="text-xs w-[10%] text-center" />
                      <TableHead className="text-xs w-[40%]">ESCMS項目</TableHead>
                      <TableHead className="text-xs w-[10%]">サンプル</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedHeaders.map((header, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-sm font-mono" data-testid={`text-csv-header-${i}`}>
                          {header}
                        </TableCell>
                        <TableCell className="text-center">
                          <ArrowRight className="h-4 w-4 text-muted-foreground mx-auto" />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={columnMappings[i] || "__skip__"}
                            onValueChange={(val) => handleMappingChange(i, val as ProductFieldKey)}
                          >
                            <SelectTrigger
                              className="w-full"
                              data-testid={`select-mapping-${i}`}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {PRODUCT_FIELDS.map((f) => (
                                <SelectItem key={f.key} value={f.key}>
                                  {f.label}{"required" in f && f.required ? " *" : ""}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground truncate max-w-[150px]" data-testid={`text-sample-${i}`}>
                          {parsedRows[0]?.[i] || "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {!hasRequiredMapping && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  「商品名」は必須です。いずれかのカラムに割り当ててください。
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => handleOpenChange(false)} data-testid="button-cancel-mapping">
                キャンセル
              </Button>
              <Button
                onClick={handleGoToPreview}
                disabled={!hasRequiredMapping}
                data-testid="button-go-preview"
              >
                プレビューへ
              </Button>
            </div>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{file?.name}</span>
              <Badge variant="secondary" className="text-xs">
                {parsedRows.length}行
              </Badge>
              <Badge variant="outline" className="text-xs">
                {uniqueActiveFields.length}項目マッピング済
              </Badge>
              <Button variant="ghost" size="sm" onClick={() => setStep("mapping")} data-testid="button-back-mapping">
                マッピング修正
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">
                プレビュー（先頭{Math.min(5, parsedRows.length)}行）
              </p>
              <div className="overflow-auto max-h-[300px] border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {uniqueActiveFields.map((field) => {
                        const fieldDef = PRODUCT_FIELDS.find(f => f.key === field);
                        return (
                          <TableHead key={field} className="text-xs whitespace-nowrap">
                            {fieldDef?.label || field}
                          </TableHead>
                        );
                      })}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewRows.map((row, ri) => {
                      const mapped = getMappedRow(row);
                      return (
                        <TableRow key={ri}>
                          {uniqueActiveFields.map((field) => (
                            <TableCell key={field} className="text-xs whitespace-nowrap">
                              {mapped[field] || "—"}
                            </TableCell>
                          ))}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            {result && (
              <div className="space-y-2 p-4 border rounded-md bg-muted/30">
                <div className="flex items-center gap-4 flex-wrap">
                  {result.imported > 0 && (
                    <div className="flex items-center gap-1 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>{result.imported}件追加</span>
                    </div>
                  )}
                  {result.updated > 0 && (
                    <div className="flex items-center gap-1 text-sm">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                      <span>{result.updated}件更新</span>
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
                data-testid="button-cancel-import"
              >
                キャンセル
              </Button>
              <Button
                onClick={handleImport}
                disabled={importing || parsedRows.length === 0}
                data-testid="button-execute-import"
              >
                {importing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    インポート中...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    {parsedRows.length}件をインポート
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
