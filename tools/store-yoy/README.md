# tools/store-yoy — 門市同期儀表板＋實體門市總覽

`tcs-store-yoy-dashboard` skill 使用的工具。每月從 erp 抓今年與去年同期（去年同期早於 2025-01-01 時改從 72 抓），產出 13 家單店儀表板（同期版 c7）與實體門市總覽（不含網路商城）。

| 檔案 | 用途 |
| --- | --- |
| `yoy.py` | 主程式：`period`、`since`、`assemble`、`store`、`overview` 子指令（`python3 yoy.py -h`） |
| `stores.json` | 門市設定：代碼、店名、72 的 id、erp 選單文字、開幕日（新店判斷）、系統切換日 |
| `overview/` | 總覽頁的 CSS、HTML 本體、JS 模板（頁首、CSS token、主題切換取自 `dashboard/yoy/index.html`） |

## 流程

```bash
python3 yoy.py period --start 2026-11-01 --end 2026-11-30        # 印出去年同期、ly_source（erp／72）、門市清單
# …瀏覽器逐店匯出 5 份檔案到 Downloads，staged 到工作區…
python3 yoy.py since listing.json 091500                         # 依檔名時間戳列出新下載檔
python3 yoy.py assemble --start … --end … --code 09 檔案1 … 檔案5  # 分類、改名、對帳 → ~/yoy_run/YYYYMM/data/ST09/
python3 yoy.py store    --start … --end … --code 09               # → ~/yoy_run/YYYYMM/out/門市營運儀表板_ST09…html
python3 yoy.py overview --start … --end … --links links.json      # → 實體門市總覽_YYYYMM_….html
```

`links.json` 為 `{"01": "https://claude.ai/artifact/…", …}`，總覽頁店名連到各店儀表板。

## 規則摘要

- 去年同期 = 起訖日各減一年，同日期對齊；平日／假日各自依當年星期分組比日均。
- `opened` 晚於去年同期起日的門市視為新店：不需去年檔、不計入同店合計。
- 去年來源：`ly_source` = erp（去年同期起日 ≥ `ERP_FROM` 2025-01-01，erp 已含切換前轉入的資料）或 72（更早）。assemble 依 erp 檔表頭的銷售日期判斷今年／去年；來源不符會列在 PROBLEMS。
- 對帳：今年、去年各自比小分類 vs 結帳日期，差額寫入 `_check.json`，總覽口徑說明會列出。
- 單店 HTML 內嵌 SheetJS（U+FFFD 改跳脫）、資料注入最後一個 `</body>` 前，可直接發佈為 artifact。

完整規格見專案文件「實體門市總覽_開發規格.md」。
