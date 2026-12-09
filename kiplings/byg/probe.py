import json, urllib.request, urllib.parse
UA = 'Mozilla/5.0 (kiplings-kort)'
def get(u):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA, 'Accept': 'application/json'}), timeout=40)
        return r.status, r.read().decode('utf8', 'replace')
    except Exception as e:
        return 'ERR', repr(e)[:200]
def show(u, n=900):
    s, b = get(u); print('\n###', u, '->', s, len(b)); print(b[:n])
    try: return json.loads(b)
    except Exception: return None
d = show('https://api.dataforsyningen.dk/adresser?postnr=9260&vejnavn=' + urllib.parse.quote('Kiplings Allé') + '&struktur=mini&per_side=3', 500)
ids = [a['id'] for a in d] if isinstance(d, list) else []
print('dawa ids', ids)
for i in ids[:2]:
    j = show('https://api.boligsiden.dk/addresses/' + i, 400)
    if isinstance(j, dict):
        print('KEYS', sorted(j.keys()))
        print('VALU', {k: j[k] for k in j if any(t in k.lower() for t in ('valu', 'vurd', 'bfe', 'municipalitycode'))})
for u in ['https://api.boligsiden.dk/search/addresses?zipCodes=9260&per_page=2',
          'https://api.boligsiden.dk/addresses?zipCode=9260&roadName=' + urllib.parse.quote('Kiplings Allé') + '&per_page=2']:
    j = show(u, 600)
    if isinstance(j, dict):
        print('KEYS', sorted(j.keys()))
        for k, v in j.items():
            if isinstance(v, list) and v and isinstance(v[0], dict):
                print('ITEM KEYS', k, sorted(v[0].keys()))
                print('VALU', {a: v[0][a] for a in v[0] if any(t in a.lower() for t in ('valu', 'vurd', 'bfe'))})
