#!/usr/bin/env python3
"""門市同期儀表板＋實體門市總覽 工具（tcs-store-yoy-dashboard skill 用）

子指令：
  period    --start --end                 印出期間、去年同期、去年來源（erp 或 72）與查詢網址
  since     <device_list_dir 結果 json> <HHMMSS>   列出 Downloads 中請求時間晚於 HHMMSS 的匯出檔
  assemble  --start --end --code CODE FILE...      依內容分類下載檔、改名、格式處理、對帳 → <work>/data/ST{code}/
  store     --start --end --code CODE              以 c7 儀表板內嵌資料產出單店 HTML → <work>/out/
  overview  --start --end [--links links.json] [--data overview_data.json]  計算總覽數據並產出總覽 HTML → <work>/out/

共用：--work 工作資料夾（預設 ~/yoy_run/<起日年月>）。日期格式 YYYY-MM-DD。
去年同期 = 起訖日各減一年（2/29 改 2/28）。
去年來源：去年同期起日 ≥ ERP_FROM（2025-01-01）從 erp 抓；早於就整段從 72 抓（erp 沒有更早的資料）。
"""
import argparse, base64, datetime as dt, json, math, os, pathlib, re, shutil, sys

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
DASH = REPO / 'dashboard' / 'yoy' / 'index.html'
CONF = json.loads((HERE / 'stores.json').read_text(encoding='utf8'))['stores']
BYCODE = {s['code']: s for s in CONF}
ERP_FROM = dt.date(2025, 1, 1)   # erp 最早有資料的日期（含切換前轉入的資料）
CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"'


# ---------- 共用 ----------
def d(s): return dt.date.fromisoformat(s)

def minus_year(x):
    try: return x.replace(year=x.year - 1)
    except ValueError: return x.replace(year=x.year - 1, day=28)

def period(a):
    s, e = d(a.start), d(a.end)
    ls, le = minus_year(s), minus_year(e)
    work = pathlib.Path(a.work or os.path.expanduser(f'~/yoy_run/{s:%Y%m}'))
    return s, e, ls, le, work

WK = '一二三四五六日'
def label(s, e):
    return f'{s:%Y/%m/%d}（{WK[s.weekday()]}）– {e:%m/%d}（{WK[e.weekday()]}）'

def tag(s, e): return f'{s:%Y%m%d}-{e:%Y%m%d}'

def ly_source(ls): return 'erp' if ls >= ERP_FROM else '72'

def is_new(st, ls):
    o = st.get('opened')
    return bool(o) and d(o) > ls

def openpyxl_rows(p):
    import openpyxl
    return list(openpyxl.load_workbook(p, data_only=True).worksheets[0].iter_rows(values_only=True))


# ---------- period ----------
def cmd_period(a):
    s, e, ls, le, work = period(a)
    src = ly_source(ls)
    o = dict(start=str(s), end=str(e), ly_start=str(ls), ly_end=str(le), days=(e - s).days + 1, work=str(work), ly_source=src,
        erp_minor='https://erp.tcsb.com.tw/#/pos/report/r/sale-by-minor-category',
        erp_daily='https://erp.tcsb.com.tw/#/pos/report/r/sale-by-date',
        erp_resp='https://erp.tcsb.com.tw/#/pos/responsibility/list')
    if src == '72':
        o.update(url72_minor=f'http://10.100.99.72/reports/sales_statistic_by_minor_category?q[sale_date_gteq]={ls:%Y/%m/%d} 00:00&q[sale_date_lteq]={le:%Y/%m/%d} 23:59',
            url72_daily=f'http://10.100.99.72/reports/sales_statistic_by_date?q[date_gteq]={ls:%Y/%m/%d} 00:00&q[date_lteq]={le:%Y/%m/%d} 23:59&q[accounting_date_gteq]={ls:%Y/%m/%d}&q[accounting_date_lteq]={le:%Y/%m/%d}&per_page=100',
            url72_switch='http://10.100.99.72/users/1242/switch_store?current_store={id72}')
    o['stores'] = [dict(code=x['code'], name=x['name'], id72=x['id72'], erp_label=x['erp_label'], new=is_new(x, ls)) for x in CONF]
    print(json.dumps(o, ensure_ascii=False, indent=1))


# ---------- since ----------
def cmd_since(a):
    raw = json.load(open(a.listing, encoding='utf8'))
    if isinstance(raw, list) and raw and isinstance(raw[0], dict) and 'text' in raw[0]: raw = json.loads(raw[0]['text'])
    ents = raw['entries'] if isinstance(raw, dict) else raw
    out = []
    for x in ents:
        m = re.search(r'(\d{8})(\d{6})', x['name'])
        if m and m.group(2) > a.after and x['name'].endswith('.xlsx'): out.append((m.group(1) + m.group(2), x['name'], x.get('size')))
        elif x['name'].endswith('.crdownload'): out.append(('pending', x['name'], x.get('size')))
    for o in sorted(out): print(*o, sep='\t')


# ---------- assemble ----------
def total(rows, col):
    h = next(i for i, r in enumerate(rows) if r and col in r); ix = rows[h].index(col)
    return sum((r[ix] or 0) for r in rows[h + 1:] if r and r[0] not in (None, '合計'))

def cmd_assemble(a):
    import openpyxl
    s, e, ls, le, work = period(a)
    code = a.code; st = BYCODE[code]; name = st['name']
    out = work / 'data' / f'ST{code}'; shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    got, problems = {}, []
    src = ly_source(ls)
    for f in a.files:
        rows = openpyxl_rows(f); head = [str(v) if v is not None else '' for v in rows[0]]
        top = ' '.join(str(v) for r in rows[:6] for v in r if v is not None)
        fn = pathlib.Path(f).name
        if head[:2] == ['小分類編號', '小分類名稱']:                       # 72 小分類（去年）
            if src == 'erp': problems.append(f'{fn} 是 72 的檔，但去年同期 {ls} 起應從 erp 抓')
            k = 'ly_cat'; shutil.copy(f, out / f'小分類_ST{code}_{tag(ls, le)}.xlsx'); info = total(rows, '銷貨金額')
        elif head[0] == 'Date ymd':                                          # 72 結帳日期（去年）
            if src == 'erp': problems.append(f'{fn} 是 72 的檔，但去年同期 {ls} 起應從 erp 抓')
            k = 'ly_daily'
            hdr = ['日期' if h == 'Date ymd' else '銷貨數量' if h == '數量' else h for h in head]
            data = [list(r) for r in rows[1:] if r and r[0] and f'{ls:%Y/%m/%d}' <= str(r[0])[:10] <= f'{le:%Y/%m/%d}']
            days = [str(r[0])[:10] for r in data]
            want = (le - ls).days + 1
            if not data or days[0] != f'{ls:%Y/%m/%d}' or days[-1] != f'{le:%Y/%m/%d}' or len(days) != want:
                problems.append(f'去年結帳日期 {days[0] if days else "-"}~{days[-1] if days else "-"} 共 {len(days)} 天（應為 {want} 天；無營業日可忽略）')
            wb = openpyxl.Workbook(); w = wb.active; w.title = '依結帳日期-銷售統計表'
            for r in [['墊腳石國際股份有限公司'], [None], ['依結帳日期-銷售統計表'], [f'門市：{code} {name}'],
                      [f'銷售日期：{ls} ~ {le}'], [None], hdr] + data: w.append(r)
            wb.save(out / f'結帳日期_ST{code}_{tag(ls, le)}.xlsx')
            info = sum(r[hdr.index('銷貨金額')] or 0 for r in data)
        elif '依小分類' in top or '依結帳日期' in top:                      # erp（今年；去年 ≥ 2025-01-01 也從 erp）
            m = re.search(r'門市：(\d+)', top); sc = m.group(1) if m else '?'
            if sc != code: problems.append(f'{fn} 門市是 {sc}，不是 {code}（右上角沒切對店）')
            if f'{s} ~ {e}' in top: ly, a0, a1 = False, s, e
            elif f'{ls} ~ {le}' in top:
                ly, a0, a1 = True, ls, le
                if src == '72': problems.append(f'{fn} 是 erp 的去年檔，但去年同期 {ls} 早於 {ERP_FROM}，應從 72 抓')
            else:
                problems.append(f'{fn} 日期不是今年 {s} ~ {e}，也不是去年同期 {ls} ~ {le}'); continue
            if '依小分類' in top:
                k = 'cat'; dst = out / f'小分類_ST{code}_{tag(a0, a1)}.xlsx'; info = total(rows, '銷售金額')
            else:
                k = 'daily'; dst = out / f'結帳日期_ST{code}_{tag(a0, a1)}.xlsx'; info = total(rows, '銷貨金額')
            if ly: k = 'ly_' + k
            shutil.copy(f, dst)
        elif head[:3] == ['#', '代碼', '名稱']:                              # erp 權責分類設定
            k = 'resp'; shutil.copy(f, out / f'權責對照_ST{code}_{dt.date.today():%Y%m%d}.xlsx'); info = f'{len(rows) - 1} 筆'
        else:
            problems.append(f'{fn} 無法辨識'); continue
        if k in got: problems.append(f'{k} 重複（{fn}）')
        got[k] = info
    need = ['cat', 'daily', 'resp'] + ([] if is_new(st, ls) else ['ly_cat', 'ly_daily'])
    for k in need:
        if k not in got: problems.append(f'缺 {k}')
    recon = {}
    for a1, a2, lab in [('cat', 'daily', '今年'), ('ly_cat', 'ly_daily', '去年')]:
        if a1 in got and a2 in got:
            diff = round(got[a2] - got[a1])
            recon[lab] = diff
            if diff: problems.append(f'{lab}結帳日期 − 小分類 = {diff:+,}（系統報表差異，頁首會顯示對帳警示）')
    (out / '_check.json').write_text(json.dumps(dict(got={k: v for k, v in got.items()}, recon=recon, problems=problems), ensure_ascii=False, default=str), encoding='utf8')
    print(f'ST{code}', {k: (f'{v:,.0f}' if isinstance(v, (int, float)) else v) for k, v in got.items()})
    print('PROBLEMS:', problems or 'none')


# ---------- store ----------
def sheetjs():
    p = pathlib.Path(os.path.expanduser('~/.cache/yoy/xlsx.full.min.js'))
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        os.system(f'cd {p.parent} && npm pack xlsx@0.18.5 --silent >/dev/null 2>&1 && tar xzf xlsx-0.18.5.tgz && cp package/dist/xlsx.full.min.js .')
    return p.read_text(encoding='utf8').replace('�', '\\uFFFD')   # U+FFFD 改跳脫，發佈時才不會被擋

def cmd_store(a):
    s, e, ls, le, work = period(a)
    st = BYCODE[a.code]; data = work / 'data' / f'ST{a.code}'
    html = DASH.read_text(encoding='utf8')
    i = html.index(CDN); j = html.index('</script>', i) + len('</script>')
    html = html[:i] + '<script>' + sheetjs() + '</script>' + html[j:]
    files = [{'name': p.name, 'b64': base64.b64encode(p.read_bytes()).decode()} for p in sorted(data.glob('*.xlsx'))]
    boot = """<script>
(function(){const EMB=%s;const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const list=EMB.map(f=>{const b=atob(f.b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new File([u],f.name,{type:mime});});
const go=()=>{try{addFiles(list);}catch(e){console.error('embedded load failed',e);}};
if(document.readyState==='complete')go();else window.addEventListener('load',go);})();
</script>""" % json.dumps(files, ensure_ascii=False)
    k = html.rindex('</body>')                     # SheetJS 原始碼裡也有 "</body>"，要用最後一個
    html = html[:k] + boot + '\n' + html[k:]
    html = html.replace('<title>', f'<title>ST{a.code} {st["name"]} {s:%Y/%m}｜', 1)
    (work / 'out').mkdir(parents=True, exist_ok=True)
    o = work / 'out' / f'門市營運儀表板_ST{a.code}{st["name"]}_{s:%Y%m}_{dt.datetime.now():%Y%m%d-%H%M}.html'
    o.write_text(html, encoding='utf8'); print(o)


# ---------- overview ----------
def daily(p):
    rows = openpyxl_rows(p)
    h = next(i for i, r in enumerate(rows) if r and '日期' in r); H = list(rows[h]); out = {}
    for r in rows[h + 1:]:
        if not r or r[0] in (None, '合計'): continue
        m = re.match(r'(\d{4})[-/](\d{1,2})[-/](\d{1,2})', str(r[0]))
        if not m: continue
        out[dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))] = dict(
            s=float(r[H.index('銷貨金額')] or 0), t=float(r[H.index('交易筆數')] or 0), q=float(r[H.index('銷貨數量')] or 0))
    return out

CL = {'1': '圖書', '2': '文具', '6': '生活百貨', '7': '電腦3C'}
def cats(p):
    rows = openpyxl_rows(p)
    h = next(i for i, r in enumerate(rows) if r and r[0] in ('小分類代號', '小分類編號')); H = list(rows[h])
    si = H.index('銷售金額') if '銷售金額' in H else H.index('銷貨金額'); out = {}
    for r in rows[h + 1:]:
        if not r or r[0] in (None, '合計'): continue
        c = CL.get(str(r[0]).zfill(4)[0], '未分類／其他'); out[c] = out.get(c, 0) + float(r[si] or 0)
    return out

def smalls(p):
    """小分類代號 → [名稱, 金額]（總覽大類表的中分類／小分類階層用）"""
    rows = openpyxl_rows(p)
    h = next(i for i, r in enumerate(rows) if r and r[0] in ('小分類代號', '小分類編號')); H = list(rows[h])
    si = H.index('銷售金額') if '銷售金額' in H else H.index('銷貨金額'); out = {}
    for r in rows[h + 1:]:
        if not r or r[0] in (None, '合計'): continue
        c = str(r[0]).zfill(4)
        out.setdefault(c, [str(r[1] or c), 0])[1] += float(r[si] or 0)
    return out

def catmap():
    """單店儀表板內建的中分類對照：小分類代號 → [小分類名稱, '中分類代號_名稱']"""
    t = DASH.read_text(encoding='utf8'); i = t.index('const CATMAP=') + len('const CATMAP=')
    return json.JSONDecoder().raw_decode(t[i:])[0]

def cmd_overview(a):
    s, e, ls, le, work = period(a)
    links = json.loads(pathlib.Path(a.links).read_text(encoding='utf8')) if a.links else {}
    if a.data:  # 直接用存好的 overview_data.json 重產（改版時不必重抓檔）
        D0 = json.loads(pathlib.Path(a.data).read_text(encoding='utf8')); S, M = D0['S'], D0['M']
        for r in S: r['url'] = links.get(r['code'][2:], r.get('url', '#'))
        return build_overview(s, work, S, M)
    S, recon = [], []
    names = {}
    def sm_of(p):
        o = smalls(p)
        for c, (n, _) in o.items(): names.setdefault(c, n)
        return {c: v for c, (_, v) in o.items()}
    wdN = weN = wdNly = weNly = 0
    for st in CONF:
        D = work / 'data' / f'ST{st["code"]}'
        cf, df = D / f'小分類_ST{st["code"]}_{tag(s, e)}.xlsx', D / f'結帳日期_ST{st["code"]}_{tag(s, e)}.xlsx'
        if not df.exists(): print(f'略過 ST{st["code"]}：沒有今年結帳日期表'); continue
        cur = daily(df)
        lyf = D / f'結帳日期_ST{st["code"]}_{tag(ls, le)}.xlsx'
        new = is_new(st, ls) or not lyf.exists()
        ly = {} if new else daily(lyf)
        days = [s + dt.timedelta(n) for n in range((e - s).days + 1)]
        keys = [x for x in days if x in cur and (new or minus_year(x) in ly)]
        A = {x: sum(cur[k][x] for k in keys) for x in 'stq'}
        def split(src, shift):
            o = {'wd': dict(s=0, t=0, q=0, n=0), 'we': dict(s=0, t=0, q=0, n=0)}
            for k in keys:
                kk = minus_year(k) if shift else k; g = 'we' if kk.weekday() >= 5 else 'wd'
                for x in 'stq': o[g][x] += src[kk][x]
                o[g]['n'] += 1
            return o
        rec = dict(code='ST' + st['code'], name=st['name'], opened=st.get('opened'), url=links.get(st['code'], '#'),
                   cur=A, days=len(keys), cls=cats(cf) if cf.exists() else {}, sm=sm_of(cf) if cf.exists() else {}, dt=split(cur, False))
        lcf = D / f'小分類_ST{st["code"]}_{tag(ls, le)}.xlsx'
        if not new:
            rec['prev'] = {x: sum(ly[minus_year(k)][x] for k in keys) for x in 'stq'}
            rec['dtPrev'] = split(ly, True)
            rec['clsPrev'] = cats(lcf) if lcf.exists() else None
            rec['smPrev'] = sm_of(lcf) if lcf.exists() else None
            wdN, weN = rec['dt']['wd']['n'], rec['dt']['we']['n']
            wdNly = sum(1 for k in keys if minus_year(k).weekday() < 5); weNly = len(keys) - wdNly
        S.append(rec)
        ck = D / '_check.json'
        if ck.exists():
            for lab, v in json.loads(ck.read_text(encoding='utf8')).get('recon', {}).items():
                if v: recon.append(f'ST{st["code"]} {lab} {v:+,} 元')
    M = dict(start=str(s), end=str(e), lyStart=str(ls), lyEnd=str(le), label=label(s, e), lyLabel=f'{ls:%Y/%m/%d} – {le:%m/%d}',
             wdN=wdN, weN=weN, wdNly=wdNly, weNly=weNly, recon='、'.join(recon))
    cm = catmap()
    M['cat'] = {c: cm.get(c, [n, '']) for c, n in sorted(names.items())}   # 對不到中分類的第二欄留空
    (work / 'out').mkdir(parents=True, exist_ok=True)
    (work / 'out' / 'overview_data.json').write_text(json.dumps(dict(S=S, M=M), ensure_ascii=False), encoding='utf8')
    build_overview(s, work, S, M)


def build_overview(s, work, S, M):
    # 組 HTML：沿用儀表板的 CSS、TCS 頁首與主題切換
    SRC = DASH.read_text(encoding='utf8'); T = HERE / 'overview'
    head = SRC[:SRC.index('<header class="tcs-header">')]
    head = re.sub(r'<title>.*?</title>', f'<title>實體門市總覽 {s:%Y/%m}</title><meta name="claude:search" content="墊腳石實體門市月度同期總覽，比較各門市今年與去年同期的營業額、來客、客單價與件單價。頁首有重點決策導讀與決策卡，接著是同店 KPI、平日假日落差啞鈴圖、各店比較表、差額拆解圖與大類同期表。零售營運儀表板、門市業績月報。">', head, flags=re.S)
    header = SRC[SRC.index('<header class="tcs-header">'):SRC.index('</header>') + len('</header>')]
    i = SRC.find('function curTheme'); a0 = SRC.rfind('\n', 0, SRC.rfind('const ICON', 0, i))
    j = SRC.find('\npaintBtn();', SRC.find("localStorage.setItem('tcs-theme'", i)) + len('\npaintBtn();')
    theme = 'const root=document.documentElement, mq=matchMedia("(prefers-color-scheme: dark)");' + SRC[a0:j]
    js = (T / 'overview.js').read_text(encoding='utf8').replace('__DATA__', json.dumps(S, ensure_ascii=False)).replace('__META__', json.dumps(M, ensure_ascii=False))
    k = head.rindex('</style>') + len('</style>')
    html = head[:k] + '<style>' + (T / 'overview.css').read_text(encoding='utf8') + '</style>' + head[k:] + header + \
        (T / 'overview_body.html').read_text(encoding='utf8') + '<script>\n' + theme + '\n{' + js + '}\n</script>\n</body>\n</html>\n'
    o = work / 'out' / f'實體門市總覽_{s:%Y%m}_{dt.datetime.now():%Y%m%d-%H%M}.html'
    o.write_text(html, encoding='utf8'); print(o)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest='cmd', required=True)
    def common(x):
        x.add_argument('--start', required=True); x.add_argument('--end', required=True); x.add_argument('--work')
    x = sp.add_parser('period'); common(x); x.set_defaults(f=cmd_period)
    x = sp.add_parser('since'); x.add_argument('listing'); x.add_argument('after'); x.set_defaults(f=cmd_since)
    x = sp.add_parser('assemble'); common(x); x.add_argument('--code', required=True); x.add_argument('files', nargs='+'); x.set_defaults(f=cmd_assemble)
    x = sp.add_parser('store'); common(x); x.add_argument('--code', required=True); x.set_defaults(f=cmd_store)
    x = sp.add_parser('overview'); common(x); x.add_argument('--links'); x.add_argument('--data', help='overview_data.json，有給就不讀 data/ 原始檔'); x.set_defaults(f=cmd_overview)
    a = p.parse_args(); a.f(a)

if __name__ == '__main__':
    main()
