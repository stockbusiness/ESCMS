# ゆうプリR自動化ツール ESCMS連携仕様書

## 概要

ゆうプリR自動化ツール（EXE）に結果JSON出力機能を追加し、ESCMS（EC受注一元管理システム）とGoogle Drive経由で双方向連携を実現する。

**連携フロー全体像:**

```
ESCMS → Google Drive inbox/ → EXEツール → ゆうプリR印刷
                                    ↓
ESCMS ← Google Drive result/ ← EXEツール（結果JSON出力）
```

---

## Google Driveフォルダ構成

ESCMSが自動作成する。EXE側はGoogle Driveデスクトップアプリ経由でローカル同期されたフォルダを使う。

```
ESCMS/
  yupuri/
    inbox/       ← ESCMS がCSVを置く。EXEが監視するフォルダ
    processing/  ← EXEが処理中のCSVを一時的に移動（任意）
    done/        ← 印刷完了CSVの保管先
    error/       ← エラーCSVの保管先
    result/      ← ★ EXEが結果JSONを出力する先（ESCMSが取得）
    logs/        ← ESCMSが処理済みJSONを移動する先（EXE側は触らない）
```

**Google Drive同期先パスの例:**
```
G:\マイドライブ\ESCMS\yupuri\inbox\
G:\マイドライブ\ESCMS\yupuri\result\
```

---

## EXE側の変更一覧

| 項目 | 内容 | 優先度 |
|------|------|--------|
| 結果JSON出力機能 | 印刷完了/エラー時にJSONファイルを `result/` フォルダへ出力 | **必須** |
| 結果出力先フォルダ設定 | GUI設定画面に出力先パスの項目を追加 | **必須** |
| batchId抽出ロジック | CSVファイル名から `yupuri_` プレフィックスを除去して取得 | **必須** |
| ESCMSベースフォルダ設定 | 1つのパス設定でサブフォルダを自動決定（簡易設定） | 推奨 |
| processingフォルダ移動 | 処理中CSVを `processing/` へ移動 | 任意 |
| errorフォルダ移動 | エラーCSVを `error/` へ移動 | 推奨 |

---

## 1. CSVファイル名とbatchIdの関係

ESCMSが出力するCSVファイル名は以下のパターン:

```
yupuri_<batchId(UUID)>.csv
```

**ファイル名の例:**
```
yupuri_f47ac10b-58cc-4372-a567-0e02b2c3d479.csv
```

**batchId** はESCMSのデータベース上のバッチ管理ID（UUID）で、結果JSONにこの値を含めることでESCMSが印刷結果をバッチと紐付ける。

### batchIdの抽出方法（Python）

```python
import os

def extract_batch_id(csv_filename):
    """CSVファイル名からbatchIdを抽出する"""
    name = os.path.splitext(csv_filename)[0]
    # "yupuri_" プレフィックスを除去するだけ
    if name.startswith("yupuri_"):
        return name[len("yupuri_"):]
    return name
```

---

## 2. 結果JSONファイルの出力仕様

### 2-1. 出力タイミング

| タイミング | 動作 |
|-----------|------|
| 印刷成功時 | `result/` フォルダに `status: "DONE"` のJSONを出力 |
| 印刷エラー時 | `result/` フォルダに `status: "ERROR"` のJSONを出力 |

### 2-2. ファイル名

```
result_<batchId>_<タイムスタンプ>.json
```

**例:**
```
result_f47ac10b-58cc-4372-a567-0e02b2c3d479_20260225_143500.json
```

### 2-3. JSONフォーマット

```json
{
  "batchId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "status": "DONE",
  "printedCount": 5,
  "errorMessage": "",
  "startedAt": "2026-02-25T14:30:22.000Z",
  "finishedAt": "2026-02-25T14:35:00.000Z",
  "machine": "PC-WAREHOUSE-01"
}
```

### 2-4. フィールド詳細

| フィールド | 型 | 必須 | 説明 |
|-----------|-----|------|------|
| `batchId` | string | **必須** | CSVファイル名から抽出したUUID |
| `status` | string | **必須** | `"DONE"` = 印刷成功、`"ERROR"` = 印刷失敗 |
| `printedCount` | number | **必須** | 実際に印刷された送り状の枚数（エラー時は0でもOK） |
| `errorMessage` | string | 任意 | エラー時のメッセージ。成功時は空文字 `""` |
| `startedAt` | string | 任意 | 印刷処理開始時刻（ISO 8601形式） |
| `finishedAt` | string | 任意 | 印刷処理完了時刻（ISO 8601形式） |
| `machine` | string | 任意 | 実行PCのホスト名 |

---

## 3. GUI設定画面への追加項目

### 個別設定の場合

| 設定項目 | 説明 | デフォルト値 |
|---------|------|-------------|
| 結果JSON出力先フォルダ | 結果JSONを書き込むフォルダパス | （空欄 = 出力しない） |

### 簡易設定の場合（推奨）

「ESCMSベースフォルダ」を1つだけ設定すれば、サブフォルダは自動で決定:

| 設定名 | 説明 |
|-------|------|
| ESCMSベースフォルダ | 例: `G:\マイドライブ\ESCMS\yupuri` |

```python
# ベースフォルダから各サブフォルダを自動決定
escms_base = r"G:\マイドライブ\ESCMS\yupuri"
inbox_dir = os.path.join(escms_base, "inbox")      # 監視対象
done_dir = os.path.join(escms_base, "done")         # 印刷完了CSV移動先
error_dir = os.path.join(escms_base, "error")       # エラーCSV移動先
result_dir = os.path.join(escms_base, "result")     # 結果JSON出力先
```

ESCMSベースフォルダが設定されている場合:
- 監視フォルダを `inbox/` に自動設定
- 完了後アクションを「doneフォルダへ移動」に自動設定（`done/` 使用）
- エラー時は `error/` へ移動
- 結果JSONは `result/` へ出力

---

## 4. 印刷完了後のファイル移動

| 処理タイミング | 動作 |
|--------------|------|
| 印刷開始前 | CSVを `inbox/` から取得（移動は任意） |
| 印刷成功後 | CSVを `done/` フォルダへ移動 + 結果JSONを `result/` へ出力 |
| 印刷エラー時 | CSVを `error/` フォルダへ移動 + 結果JSON（status=ERROR）を `result/` へ出力 |

---

## 5. Python実装コード

### 結果JSON出力関数

`core.py` に以下を追加:

```python
import json
import os
import socket
from datetime import datetime, timezone

def write_result_json(result_dir, csv_filename, status, printed_count,
                      error_message="", started_at=None, finished_at=None):
    """
    印刷結果をJSONファイルとして出力する

    Args:
        result_dir: 結果JSON出力先フォルダパス
        csv_filename: 処理したCSVのファイル名（例: yupuri_xxxx.csv）
        status: "DONE" または "ERROR"
        printed_count: 印刷した送り状の枚数
        error_message: エラーメッセージ（成功時は空文字）
        started_at: 処理開始時刻（datetime）。Noneなら省略
        finished_at: 処理完了時刻（datetime）。Noneなら現在時刻
    """
    if not result_dir:
        return None  # 出力先未設定なら何もしない

    os.makedirs(result_dir, exist_ok=True)

    batch_id = extract_batch_id(csv_filename)

    if finished_at is None:
        finished_at = datetime.now(timezone.utc)

    result = {
        "batchId": batch_id,
        "status": status,
        "printedCount": printed_count,
        "errorMessage": error_message or "",
        "startedAt": started_at.isoformat() if started_at else "",
        "finishedAt": finished_at.isoformat() if finished_at else "",
        "machine": socket.gethostname()
    }

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    json_filename = f"result_{batch_id}_{timestamp}.json"
    json_path = os.path.join(result_dir, json_filename)

    # .tmp で書き込み後にリネーム（原子的書き込み）
    tmp_path = json_path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, json_path)

    return json_path


def extract_batch_id(csv_filename):
    """CSVファイル名からbatchId（UUID）を抽出する"""
    name = os.path.splitext(csv_filename)[0]
    if name.startswith("yupuri_"):
        return name[len("yupuri_"):]
    return name
```

### 印刷枚数の取得

```python
def count_csv_rows(csv_path):
    """CSVファイルのデータ行数を取得（ヘッダー行を除く）"""
    with open(csv_path, "r", encoding="utf-8-sig") as f:
        lines = f.readlines()
    data_lines = [l for l in lines if l.strip()]
    return max(0, len(data_lines) - 1)
```

### 既存の印刷処理への組み込み例

```python
from datetime import datetime, timezone

# 設定から取得
result_dir = config.get("result_dir", "")  # ESCMSベースフォルダ/result/

# 印刷処理の前に開始時刻を記録
start_time = datetime.now(timezone.utc)

try:
    # --- 既存の印刷処理 ---
    printed_count = do_print(csv_path)  # 既存の印刷関数
    # --- 印刷成功 ---

    write_result_json(
        result_dir=result_dir,
        csv_filename=os.path.basename(csv_path),
        status="DONE",
        printed_count=printed_count,
        started_at=start_time
    )
    # CSVをdoneフォルダへ移動（既存処理）
    move_to_done(csv_path)

except Exception as e:
    # --- 印刷失敗 ---
    write_result_json(
        result_dir=result_dir,
        csv_filename=os.path.basename(csv_path),
        status="ERROR",
        printed_count=0,
        error_message=str(e),
        started_at=start_time
    )
    # CSVをerrorフォルダへ移動
    move_to_error(csv_path)
```

---

## 6. 連携テスト手順

1. ESCMSの管理画面でGoogle Drive接続 → フォルダ作成を実行
2. 印刷PCにGoogle Driveデスクトップアプリをインストール、同期を確認
3. EXEツールの設定:
   - 監視フォルダ（またはESCMSベースフォルダ）→ `G:\マイドライブ\ESCMS\yupuri\inbox\`
   - 結果JSON出力先 → `G:\マイドライブ\ESCMS\yupuri\result\`
   - 完了後アクション → doneフォルダへ移動
4. ESCMSからバッチ作成（CSV生成 & Drive送信）
5. Google Driveデスクトップアプリでローカルに同期されることを確認
6. EXEツールがCSVを検知し、自動で印刷実行を確認
7. `result/` フォルダにJSONファイルが出力されることを確認
8. ESCMSの「結果をDriveから取得」ボタンで結果が取得されることを確認
9. 注文ステータスが「shipped」に自動更新されることを確認

---

## 補足: ESCMSが結果JSONを取得する仕組み

1. ESCMSは `result/` フォルダ内の `.json` ファイルを一覧取得
2. 各JSONの `batchId` でバッチテーブルを検索
3. `status` が `"DONE"` の場合:
   - 対象注文の出荷データ（Shipment）を自動作成
   - 注文ステータスを「shipped」に自動更新
   - 各ECプラットフォームに追跡番号を自動同期
   - 変更履歴ログを自動記録
4. 処理済みのJSONファイルは `logs/` フォルダへ自動移動（EXE側の操作不要）
