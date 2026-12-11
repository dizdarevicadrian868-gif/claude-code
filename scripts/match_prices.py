"""Matches the 4000 most-rated perfumes in fra_cleaned.csv to ScentPrice retail prices.
Usage: python3 scripts/match_prices.py data/prices/scentprice-retail-<date>.json fra_cleaned.csv data/prices/top4000-price-matches.json
Strict: brand + name must match after normalization; a named concentration must match too; otherwise no price."""
import csv, json, re, sys, unicodedata, collections
SP, FRA, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
CONC_WORDS = ['extrait de parfum','eau de parfum','eau de toilette','eau de cologne','parfum','edp','edt','edc','extrait','cologne']
CONC_CODE = {'eau de parfum':'EDP','edp':'EDP','eau de parfum intense':'EDP','eau de toilette':'EDT','edt':'EDT','eau de toilette intense':'EDT','parfum':'Parfum','extrait de parfum':'Extrait','extrait':'Extrait','eau de cologne':'EDC','edc':'EDC','cologne':'EDC'}
def base(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    s=s.replace('&',' ').replace("'",'').replace('-',' ')
    s=re.sub(r'\band\b',' ',s)
    return re.sub(r'[^a-z0-9]+',' ',s).strip()
def compact(s): return s.replace(' ','')
BRAND_ALIAS={'ysl':'yves saint laurent','d g':'dolce gabbana','dg':'dolce gabbana','ck':'calvin klein'}
def nbrand(s):
    b=base(s); return compact(BRAND_ALIAS.get(b,b))
def split_conc(name):
    n=' '+base(name)+' '
    for w in CONC_WORDS:
        if f' {w} ' in n: return re.sub(r'\s+',' ',n.replace(f' {w} ',' ')).strip(), CONC_CODE[w]
    return n.strip(), None
def clean_name(name, brand):
    n,conc=split_conc(name)
    b=base(brand)
    # Strip a leading brand name: full brand first, otherwise its first word. Ordered, so runs are repeatable.
    for pre in (b, b.split(' ')[0]):
        if pre and n.startswith(pre+' ') and len(n)>len(pre)+2:
            n=n[len(pre)+1:]
            break
    return compact(n), conc

sp=json.load(open(SP))['items']
idx=collections.defaultdict(list)
for i in sp:
    n,c=clean_name(i['name'], i['brand'])
    idx[(nbrand(i['brand']),n)].append({**i,'_conc':i.get('concentration') or c})
rows=list(csv.DictReader(open(FRA,encoding='latin-1'),delimiter=';'))
rows.sort(key=lambda r:-int(r['Rating Count'] or 0))
out=[]; stats=collections.Counter()
for r in rows[:4000]:
    n,conc=clean_name(r['Perfume'], r['Brand'])
    cands=idx.get((nbrand(r['Brand']),n),[])
    # A women's perfume must not take a men's price (and vice versa). Unisex on either side is fine.
    fg=(r['Gender'] or '').strip().lower()
    before=len(cands)
    cands=[c for c in cands if not ((fg=='women' and c.get('gender')=='Men') or (fg=='men' and c.get('gender')=='Women'))]
    if before and not cands: stats['gender_mismatch']+=1
    pick=None; how=''
    if cands:
        if conc:
            m=[c for c in cands if (c['_conc'] or '').upper()==conc.upper()]
            if m: pick=m[0]; how='name+concentration'
        if conc and not pick:
            stats['concentration_mismatch']+=1   # dataset names a concentration we don't have: no guess
        elif not pick and len(cands)==1: pick=cands[0]; how='name'
        elif not pick and len(cands)>1:
            # several concentrations, none named in the dataset: use the EDT/EDP original if present
            pref=[c for c in cands if (c['_conc'] or '') in ('EDT','EDP')]
            if len(pref)==1: pick=pref[0]; how='name (default concentration)'
            else: stats['ambiguous']+=1
    stats['matched' if pick else 'unmatched']+=1
    out.append({'fra_brand':r['Brand'],'fra_perfume':r['Perfume'],'rating_count':r['Rating Count'],
                'price_usd':pick['retail_price_usd'] if pick else None,'sp_slug':pick['slug'] if pick else None,
                'sp_name':f"{pick['brand']} {pick['name']} {pick['_conc'] or ''}".strip() if pick else None,'match':how})
# One retail item = one perfume. Exact-concentration matches win; other rows that hit the same item lose the price.
rank={'name+concentration':0,'name':1,'name (default concentration)':2}
claims=collections.defaultdict(list)
for o in out:
    if o['sp_slug']: claims[o['sp_slug']].append(o)
for slug,rows_ in claims.items():
    if len(rows_)<2: continue
    rows_.sort(key=lambda o:(rank[o['match']], -int(o['rating_count'] or 0)))
    best=rows_[0]
    for o in rows_[1:]:
        o.update(price_usd=None, sp_slug=None, sp_name=None, match='')
        stats['matched']-=1; stats['unmatched']+=1; stats['shared_item_dropped']+=1
json.dump(out,open(OUT,'w'),indent=0)
print(dict(stats))
