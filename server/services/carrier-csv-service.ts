export interface CarrierExportData {
  managementNumber: string;
  recipientName: string;
  recipientPhone: string;
  recipientPostalCode: string;
  recipientAddress1: string;
  recipientAddress2: string;
  senderName: string;
  senderPhone: string;
  senderPostalCode: string;
  senderAddress1: string;
  senderAddress2: string;
  productName: string;
  quantity: number;
  shipDate: string;
}

export interface CarrierImportResult {
  managementNumber: string;
  trackingNumber: string;
}

function escapeCsvField(value: string | number | undefined | null): string {
  const str = value == null ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvString(headers: string[], rows: (string | number)[][]): string {
  const headerLine = headers.map(escapeCsvField).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvField).join(","));
  return [headerLine, ...dataLines].join("\r\n");
}

function parseCsvLines(csvContent: string): string[][] {
  const lines = csvContent.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const result: string[][] = [];

  for (const line of lines) {
    if (line.trim() === "") continue;
    const fields: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < line.length && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          current += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          fields.push(current);
          current = "";
        } else {
          current += ch;
        }
      }
    }
    fields.push(current);
    result.push(fields);
  }
  return result;
}

function findColumnIndex(headers: string[], name: string): number {
  return headers.findIndex((h) => h.trim() === name.trim());
}

export function exportYamatoB2Csv(data: CarrierExportData[]): string {
  const headers = [
    "お客様管理番号", "送り状種類", "クール区分", "伝票番号",
    "出荷予定日", "お届け予定日", "配達時間帯", "お届け先コード",
    "お届け先電話番号", "お届け先電話番号枝番", "お届け先郵便番号",
    "お届け先住所1", "お届け先住所2", "お届け先名", "お届け先名(カナ)",
    "敬称", "ご依頼主コード", "ご依頼主電話番号", "ご依頼主郵便番号",
    "ご依頼主住所1", "ご依頼主住所2", "ご依頼主名",
    "品名1", "品名2", "荷扱い1", "荷扱い2", "記事",
    "コレクト代金引換額(税込)", "コレクト内消費税額等",
    "営業所止置き", "営業所コード", "発行枚数", "個数口表示フラグ",
    "請求先顧客コード", "請求先分類コード", "運賃管理番号",
  ];

  const rows = data.map((d) => [
    d.managementNumber,
    "0",
    "0",
    "",
    d.shipDate,
    "",
    "",
    "",
    d.recipientPhone,
    "",
    d.recipientPostalCode,
    d.recipientAddress1,
    d.recipientAddress2,
    d.recipientName,
    "",
    "様",
    "",
    d.senderPhone,
    d.senderPostalCode,
    d.senderAddress1,
    d.senderAddress2,
    d.senderName,
    d.productName,
    "",
    "",
    "",
    "",
    "",
    "",
    "0",
    "",
    "1",
    "1",
    "",
    "",
    "",
  ]);

  return buildCsvString(headers, rows);
}

export function exportSagawaCsv(data: CarrierExportData[]): string {
  const headers = [
    "お客様管理番号", "お届け先郵便番号", "お届け先住所1", "お届け先住所2",
    "お届け先名", "お届け先電話番号",
    "ご依頼主郵便番号", "ご依頼主住所1", "ご依頼主住所2",
    "ご依頼主名", "ご依頼主電話番号",
    "品名", "出荷予定日", "配達指定日", "配達時間帯",
    "個数", "重量", "サイズ",
  ];

  const rows = data.map((d) => [
    d.managementNumber,
    d.recipientPostalCode,
    d.recipientAddress1,
    d.recipientAddress2,
    d.recipientName,
    d.recipientPhone,
    d.senderPostalCode,
    d.senderAddress1,
    d.senderAddress2,
    d.senderName,
    d.senderPhone,
    d.productName,
    d.shipDate,
    "",
    "",
    d.quantity,
    "",
    "",
  ]);

  return buildCsvString(headers, rows);
}

export function exportYuPriRCsv(data: CarrierExportData[]): string {
  const headers = [
    "お客様管理番号", "お届け先郵便番号", "お届け先住所",
    "お届け先名", "お届け先電話番号",
    "ご依頼主郵便番号", "ご依頼主住所",
    "ご依頼主名", "ご依頼主電話番号",
    "品名", "個数",
  ];

  const rows = data.map((d) => {
    const recipientAddress = [d.recipientAddress1, d.recipientAddress2].filter(Boolean).join(" ");
    const senderAddress = [d.senderAddress1, d.senderAddress2].filter(Boolean).join(" ");
    return [
      d.managementNumber,
      d.recipientPostalCode,
      recipientAddress,
      d.recipientName,
      d.recipientPhone,
      d.senderPostalCode,
      senderAddress,
      d.senderName,
      d.senderPhone,
      d.productName,
      d.quantity,
    ];
  });

  return buildCsvString(headers, rows);
}

export function parseYamatoB2ResultCsv(csvContent: string): CarrierImportResult[] {
  const lines = parseCsvLines(csvContent);
  if (lines.length < 2) return [];

  const headers = lines[0];
  const mgmtIdx = findColumnIndex(headers, "お客様管理番号");
  const trackIdx = findColumnIndex(headers, "伝票番号");
  if (mgmtIdx === -1 || trackIdx === -1) return [];

  const results: CarrierImportResult[] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    const managementNumber = (row[mgmtIdx] || "").trim();
    const trackingNumber = (row[trackIdx] || "").trim();
    if (managementNumber && trackingNumber) {
      results.push({ managementNumber, trackingNumber });
    }
  }
  return results;
}

export function parseSagawaResultCsv(csvContent: string): CarrierImportResult[] {
  const lines = parseCsvLines(csvContent);
  if (lines.length < 2) return [];

  const headers = lines[0];
  const mgmtIdx = findColumnIndex(headers, "お客様管理番号");
  const trackIdx = findColumnIndex(headers, "お問い合せ送り状No.");
  if (mgmtIdx === -1 || trackIdx === -1) return [];

  const results: CarrierImportResult[] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    const managementNumber = (row[mgmtIdx] || "").trim();
    const trackingNumber = (row[trackIdx] || "").trim();
    if (managementNumber && trackingNumber) {
      results.push({ managementNumber, trackingNumber });
    }
  }
  return results;
}

export function parseYuPriRResultCsv(csvContent: string): CarrierImportResult[] {
  const lines = parseCsvLines(csvContent);
  if (lines.length < 2) return [];

  const headers = lines[0];
  const mgmtIdx = findColumnIndex(headers, "お客様管理番号");
  const trackIdx = findColumnIndex(headers, "追跡番号");
  if (mgmtIdx === -1 || trackIdx === -1) return [];

  const results: CarrierImportResult[] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    const managementNumber = (row[mgmtIdx] || "").trim();
    const trackingNumber = (row[trackIdx] || "").trim();
    if (managementNumber && trackingNumber) {
      results.push({ managementNumber, trackingNumber });
    }
  }
  return results;
}

export function getCarrierFormatOptions() {
  return [
    { value: "yamato_b2", label: "ヤマト運輸 B2クラウド" },
    { value: "sagawa_ehiden", label: "佐川急便 e飛伝" },
    { value: "yupack_yupri", label: "日本郵便 ゆうプリR" },
  ] as const;
}

export function exportCarrierCsv(format: string, data: CarrierExportData[]): string {
  switch (format) {
    case "yamato_b2":
      return exportYamatoB2Csv(data);
    case "sagawa_ehiden":
      return exportSagawaCsv(data);
    case "yupack_yupri":
      return exportYuPriRCsv(data);
    default:
      throw new Error(`未対応の運送会社フォーマット: ${format}`);
  }
}

export function parseCarrierResultCsv(format: string, csvContent: string): CarrierImportResult[] {
  switch (format) {
    case "yamato_b2":
      return parseYamatoB2ResultCsv(csvContent);
    case "sagawa_ehiden":
      return parseSagawaResultCsv(csvContent);
    case "yupack_yupri":
      return parseYuPriRResultCsv(csvContent);
    default:
      throw new Error(`未対応の運送会社フォーマット: ${format}`);
  }
}
