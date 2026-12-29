"""Run with Python 3 in the same folder as retail-index-data.csv. No third-party packages."""
import json,csv,datetime as dt,statistics as st
from pathlib import Path
import urllib.request
root=Path(__file__).parent
labels=['Watches & Jewellery','Cosmetics, Toiletries & Medical Goods','Wearing Apparel & Footwear','Total (Excluding Motor Vehicles, Parts & Accessories)']
def source(id):
 out=[{} for _ in labels]
 for off in [0,5000]:
  local=root.parent/'data'/f'{id}-{"2" if off else "full"}.json'
  a=json.loads(local.read_bytes() if local.exists() else urllib.request.urlopen('https://tablebuilder.singstat.gov.sg/api/table/tabledata/'+id+'?offset='+str(off),timeout=40).read())['Data']
  assert a['frequency']=='Monthly' and '2025 = 100' in a['title'] and a['adjustmentType']=='Non-seasonally Adjusted'
  for r in a['row']:
   if r['rowText'] in labels:
    k=labels.index(r['rowText'])
    for c in r['columns']:
     if '2019'<=c['key'][:4]<='2026':
      month=dt.datetime.strptime(c['key'],'%Y %b').strftime('%Y-%m')
      if month<='2026-10':out[k][month]=float(c['value'])
 assert all(len(x)==94 and min(x.values())>0 for x in out)
 return out
v=source('M602121');q=source('M602201')
with (root/'retail-index-data.csv').open(encoding='utf-8-sig') as f: raw=list(csv.DictReader(f))
assert len(raw)==144 and len({(r['month'],r['category'])for r in raw})==144
orig=[[float(x['retail_sales_index'])for x in sorted(raw,key=lambda r:r['month'])if x['category']==label]for label in labels[:3]+['Total (Excluding Motor Vehicles)']]
assert all(len(a)==36 for a in orig)
with (root/'singstat-retail.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['Month','Category','CurrentPriceIndex','ChainedVolumeIndex'])
 for i,l in enumerate(labels):
  for m in sorted(v[i]):w.writerow([m+'-01',l,v[i][m],q[i][m]])
data=[orig]+[[[r[m] for m in sorted(r)]for r in src]for src in (v,q)]
(root/'series.js').write_text('const series='+json.dumps(data,separators=(',',':'))+';\n')
for t in data:
 for s in t:
  print(' '.join(str(round(100*(sum(s[i:i+12])/sum(s[i-12:i-12+len(s[i:i+12])])-1),2)) for i in range(12,len(s),12)))
 print('---')
