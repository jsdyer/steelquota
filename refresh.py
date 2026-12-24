"""Global Affairs Canada steel TRQs. Snapshot the current and previous periods."""
from archive_io import *
from urllib.parse import urljoin
from zoneinfo import ZoneInfo
import re
INDEX='https://www.international.gc.ca/trade-commerce/controls-controles/steel-acier/trq_data-donnees_tarifaires.aspx?lang=eng'
def reports(backfill=False):
    output=[]
    today=datetime.now(ZoneInfo('America/Toronto')).date()
    for a in html(INDEX).select('a[href]'):
        url=urljoin(INDEX,a['href'])
        if not re.fullmatch(r'https://www\.eics-scei\.gc\.ca/report-rapport/TRQ_N?FTA-(?:Y\d+)?[QP]\d+\.htm',url,re.I):
            continue
        dates=re.findall(r'[A-Z][a-z]+ \d+, \d{4}',text(a))
        if not dates: continue
        begin,end=[datetime.strptime(d,'%B %d, %Y').date() for d in dates]
        group='non-FTA' if '_NFTA-' in url.upper() else 'FTA'
        output.append((begin,end,group,url))
    for group in ['FTA','non-FTA']:
        matches=sorted([r for r in output if r[2]==group and r[0]<=today],reverse=True)
        if not matches or matches[0][1]<today:
            raise ValueError('No active quarter listed, review the source index')
        yield from (matches if backfill else matches[:2])
def parse(start,end,group,url):
    lines=[' '.join(t.split()) for t in html(url).stripped_strings]
    stamp=next(x for x in lines if x.startswith('Report updated on '))
    if not any(start.strftime('%B %-d, %Y') in t and end.strftime('%B %-d, %Y') in t for t in lines):
        raise ValueError('Report dates disagree with index')
    startrow=lines.index('Remaining quota (KGM)')+1
    result=[]
    while startrow<len(lines) and lines[startrow].isdigit():
        code,label,quota,cap,used,percent,remaining=lines[startrow:startrow+7]
        source_label=used if used=='Max Utilized' else ''
        if source_label:
            if integer(remaining)!=0 or percent!='Max Utilized':
                raise ValueError('Review non-numeric label')
            used,percent=quota,'100'
        if int(code)!=len(result)+1 or integer(quota)-integer(used)!=integer(remaining):
            raise ValueError('Invalid quota class or balance')
        result.append(dict(start=start,end=end,group=group,number=code,product=label,quota_kg=integer(quota),
          max_country_share_pct=cap.rstrip('%'),used_kg=integer(used),used_pct=percent.rstrip('%'),
          remaining_kg=integer(remaining),source_label=source_label,updated_et=stamp.removeprefix('Report updated on '),url=url))
        startrow+=7
    if len(result)!=23:
        raise ValueError('Review class or format change')

    countries=[]
    for row in result:
        idx=lines.index('Country',startrow)
        if not lines[startrow].startswith(row['number']+'.'):
            raise ValueError(f'Unexpected country section {lines[startrow]}')
        startrow=idx+3
        total=0
        has_rows=unknown=False
        while lines[startrow]!='Total':
            country,amount,pct=lines[startrow:startrow+3]
            has_rows=True
            unknown |= amount=='Max Utilized'
            amount=integer(amount) if amount!='Max Utilized' else None
            total+=amount or 0
            countries.append(dict(start=start,end=end,group=group,number=row['number'],country=country,
                      used_kg=amount,published_pct=pct.rstrip('%')))
            startrow+=3
        subtotal=lines[startrow+1] if has_rows else '0'
        row['country_subtotal_kg']=integer(subtotal) if subtotal!='Max Utilized' else None
        if not unknown and subtotal!='Max Utilized' and total!=row['country_subtotal_kg']:
            raise ValueError('Check country subtotal')
        startrow+=3 if has_rows else 1
    return result,countries

if __name__=='__main__':
    import sys
    rows,countries=[],[]
    for entry in reports('--backfill' in sys.argv):
        product,details=parse(*entry)
        rows.extend(product)
        countries.extend(details)
    # A new period can have no country utilization yet.
    save(dict(quotas=rows, **({'countries':countries} if countries else {})))
