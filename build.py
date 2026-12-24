"""Build visitor data from verified, dated extracts, including older quarters."""
import csv,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
folder=ROOT/'captures'
dest=ROOT/'web' if (ROOT/'web').is_dir() else ROOT
records={}
history={}
for file in sorted(folder.glob('check-*.json')):
    meta=json.loads(file.read_text())
    sources={s['url']:s['retrieved_utc'] for s in meta['sources']}
    rows={}
    for out in meta['outputs']:
        p=folder/out['file']
        if hashlib.sha256(p.read_bytes()).hexdigest()!=out['sha256']: raise ValueError(p)
        rows[p.name.split('-')[0]]=list(csv.DictReader(p.open()))
    key=lambda r:'|'.join([r['group'],r['start'],r['number']])
    countries={}
    for c in rows.get('countries',[]):
        countries.setdefault(key(c),[]).append([c['country'],int(c['used_kg']) if c['used_kg'] else None])
    for r in rows['quotas']:
        k=key(r)
        d=sources[r['url']]
        for col in ['number','quota_kg','used_kg','remaining_kg','country_subtotal_kg']:
            r[col]=int(r[col]) if r.get(col) else None
        if r['used_kg']+r['remaining_kg']!=r['quota_kg']: raise ValueError('Quota mismatch')
        r.update(countries=countries.get(k,[]),captured=d)
        records[k]=r
        history.setdefault(k,{})[d[:10]]=r['remaining_kg']
for k,r in records.items():
    r['history']=list(history[k].items())
(dest/'data.js').write_text('const STEEL='+json.dumps(list(records.values()),separators=(',',':'))+';\n')
print(len(records),'classes and periods',sum(len(r['countries'])for r in records.values()),'country values')
