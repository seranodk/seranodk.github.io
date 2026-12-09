#!/usr/bin/env python3
"""Bygger Kiplings-kortet: satellitbillede som ét fladt billede, huse fra OpenStreetMap og seneste salgspriser fra Boliga.
Køres af GitHub Actions (se .github/workflows/kiplings-byg.yml). Skriver kiplings/kort.jpg, kiplings/data.json og kiplings/byg/log.txt."""
import io, json, math, os, sys, time, traceback, hashlib, collections, datetime
import urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
UA = 'kiplings-kort/1.0 (+https://github.com/seranodk/seranodk.github.io)'
LOG = []
def log(*a):
    m = ' '.join(str(x) for x in a); LOG.append(m); print(m, flush=True)
def save_log():
    open(os.path.join(HERE, 'log.txt'), 'w', encoding='utf-8').write('\n'.join(LOG) + '\n')

# Kiplings Allé og området (den grønne streg) i de gamle kortdatas egne meter (x mod øst, y mod syd)
KIP = [[[-965.4,-1596.1],[-966.1,-1592.3],[-966.3,-1590.6],[-966.6,-1588.8],[-968.4,-1578.1],[-971.2,-1562.9],[-975.9,-1545.6],[-984.9,-1523.7],[-996.2,-1502.8],[-1009.7,-1483.2],[-1025.2,-1465.1],[-1042.6,-1448.9],[-1054.4,-1439.9],[-1065.5,-1432.7]],[[-1029.8,-1605.5],[-1030.4,-1601.7],[-1030.6,-1600.0],[-1030.9,-1598.2],[-1032.4,-1588.0],[-1036.6,-1570.0],[-1043.3,-1555.6],[-1052.1,-1542.4],[-1062.4,-1529.8],[-1074.8,-1519.3]],[[-911.3,-1588.1],[-915.1,-1588.7],[-932.0,-1591.1],[-965.4,-1596.1],[-973.3,-1597.2],[-1029.8,-1605.5],[-1053.8,-1609.1],[-1089.9,-1614.6],[-1138.9,-1621.6],[-1162.8,-1625.1],[-1174.3,-1626.8]],[[-1163.7,-1576.0],[-1112.2,-1575.0]],[[-1166.4,-1486.9],[-1130.7,-1486.5],[-1101.1,-1488.0]],[[-1169.0,-1400.8],[-1149.7,-1401.8],[-1130.2,-1403.7],[-1114.2,-1405.9],[-1099.6,-1408.3]],[[-1162.8,-1625.1],[-1163.2,-1619.2],[-1163.9,-1597.2],[-1163.7,-1576.0],[-1165.4,-1536.1],[-1166.4,-1486.9],[-1168.2,-1434.2],[-1169.0,-1400.8],[-1170.1,-1364.4]],[[-1140.7,-1660.9],[-1139.1,-1624.3],[-1138.9,-1621.6]],[[-1140.7,-1660.9],[-1144.0,-1661.3],[-1232.0,-1673.7],[-1238.0,-1675.3],[-1243.1,-1679.1],[-1251.3,-1693.4],[-1253.1,-1699.6],[-1253.7,-1706.4],[-1252.6,-1714.6],[-1250.3,-1720.1],[-1246.4,-1723.9],[-1242.5,-1726.1],[-1238.0,-1726.9],[-1208.8,-1723.9],[-1184.5,-1720.9],[-1153.3,-1715.2],[-1147.9,-1712.6],[-1144.1,-1708.7],[-1142.3,-1704.2],[-1141.6,-1683.1],[-1140.7,-1660.9]],[[-975.9,-1677.2],[-975.9,-1673.5],[-974.2,-1632.4]],[[-1043.0,-1686.3],[-1043.5,-1683.2],[-1053.4,-1611.8],[-1053.8,-1609.1]],[[-956.6,-1674.6],[-975.9,-1677.2],[-1043.0,-1686.3],[-1064.3,-1689.2]]]
AREA = [[-1084.7,-1735.1],[-1055.4,-1734.2],[-1010.3,-1725.2],[-965.3,-1717.1],[-918.0,-1711.2],[-915.7,-1654.0],[-913.5,-1591.0],[-913.5,-1554.9],[-915.7,-1527.9],[-927.0,-1487.4],[-947.3,-1455.8],[-969.8,-1428.8],[-1001.3,-1401.8],[-1037.4,-1379.3],[-1064.4,-1365.7],[-1091.4,-1362.1],[-1118.5,-1347.7],[-1145.5,-1339.6],[-1190.5,-1339.6],[-1226.6,-1345.5],[-1251.3,-1361.2],[-1257.2,-1379.3],[-1258.1,-1419.8],[-1253.6,-1460.3],[-1241.0,-1509.9],[-1239.2,-1554.9],[-1241.0,-1600.0],[-1249.1,-1622.5],[-1267.1,-1638.3],[-1294.1,-1654.0],[-1312.1,-1672.0],[-1316.6,-1694.6],[-1309.9,-1721.6],[-1294.1,-1748.6],[-1280.6,-1764.4],[-1258.1,-1771.1],[-1222.1,-1773.4],[-1177.0,-1770.2],[-1132.0,-1759.9],[-1100.4,-1746.4]]

def http(url, data=None, timeout=90, tries=3, headers=None):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers=dict({'User-Agent': UA, 'Accept': '*/*'}, **(headers or {})))
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:
            last = e; time.sleep(2 + 3 * i)
    raise last

# ---------- geometri ----------
def norm(a):
    return ' '.join(str(a or '').split(',')[0].lower().replace('é', 'e').split())
def pip(pt, ring):
    x, y = pt[1], pt[0]; ins = False; j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][1], ring[i][0]; xj, yj = ring[j][1], ring[j][0]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: ins = not ins
        j = i
    return ins
def centroid(r):
    return [sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r)]
def area_m2(r):
    la = math.radians(centroid(r)[0]); kx = 111320 * math.cos(la); ky = 110540; s = 0
    for i in range(len(r)):
        p = r[i]; q = r[(i + 1) % len(r)]
        s += (p[1] * kx) * (q[0] * ky) - (q[1] * kx) * (p[0] * ky)
    return abs(s) / 2
def dist(a, b):
    la = math.radians(a[0])
    return math.hypot((a[1] - b[1]) * 111320 * math.cos(la), (a[0] - b[0]) * 110540)
def median(v):
    v = sorted(v); return v[len(v) // 2]
def nearest(lines, e, n):
    best = 1e18; bx = by = 0
    for r in lines:
        for i in range(len(r) - 1):
            ax, ay = r[i]; dx = r[i + 1][0] - ax; dy = r[i + 1][1] - ay; l = dx * dx + dy * dy
            t = max(0, min(1, ((e - ax) * dx + (n - ay) * dy) / l)) if l else 0
            px = ax + t * dx; py = ay + t * dy; d = (px - e) ** 2 + (py - n) ** 2
            if d < best: best = d; bx = px; by = py
    return math.sqrt(best), bx, by

def fit(osm):
    """Lægger Kiplings Allé fra de gamle kortdata oven på Kiplings Allé i OpenStreetMap og returnerer (lokal punkt -> [lat, lon])."""
    la = [p[0] for r in osm for p in r]; lo = [p[1] for r in osm for p in r]
    lat0 = (min(la) + max(la)) / 2; lon0 = (min(lo) + max(lo)) / 2
    kx = 111320 * math.cos(math.radians(lat0)); ky = 110540
    om = [[((p[1] - lon0) * kx, (p[0] - lat0) * ky) for p in r] for r in osm]
    xs = [p[0] for r in KIP for p in r]; ys = [p[1] for r in KIP for p in r]
    cx = (min(xs) + max(xs)) / 2; cy = (min(ys) + max(ys)) / 2
    best = None
    for f in (1, -1):
        dx = dy = 0; err = 0
        for _ in range(10):
            vx = []; vy = []; ds = []
            for r in KIP:
                for p in r:
                    e = p[0] - cx + dx; n = f * (cy - p[1]) + dy
                    d, qx, qy = nearest(om, e, n); vx.append(qx - e); vy.append(qy - n); ds.append(d)
            err = median(ds); dx += median(vx); dy += median(vy)
        if best is None or err < best[0]: best = (err, f, dx, dy)
    err, f, dx, dy = best
    log('fit: median afvigelse %.1f m, y-retning %s' % (err, 'syd' if f == 1 else 'nord'))
    if err > 12: raise RuntimeError('Kunne ikke placere området (afvigelse %.1f m)' % err)
    return lambda p: [lat0 + (f * (cy - p[1]) + dy) / ky, lon0 + (p[0] - cx + dx) / kx]

# ---------- OpenStreetMap ----------
QUERY = ('[out:json][timeout:60];'
         'way["highway"]["name"~"^Kiplings All[eé]$"](56.8,9.8,57.3,10.4)->.r;'
         'way(around.r:130)["building"]->.b;'
         'node(around.r:130)["addr:housenumber"]->.a;'
         '(.b;.a;.r;);out geom;')
ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
def overpass():
  for runde in range(6):
    if runde: log('overpass: venter 40 s og proever igen'); time.sleep(40)
    for u in ENDPOINTS:
        try:
            d = json.loads(http(u, ('data=' + urllib.parse.quote(QUERY)).encode()))
            if d.get('elements'): log('overpass ok:', u, len(d['elements']), 'elementer'); return d
        except Exception as e:
            log('overpass fejl', u, repr(e)[:150])
  raise RuntimeError('Overpass svarer ikke')

OUTB = set('garage garages shed carport roof outbuilding greenhouse service hut cabin storage_tank barn farm_auxiliary'.split())
def huse(d):
    roads = []; bld = []; adr = []
    for e in d['elements']:
        t = e.get('tags') or {}
        if e['type'] == 'way' and t.get('highway') and e.get('geometry'):
            roads.append([[g['lat'], g['lon']] for g in e['geometry']])
        elif e['type'] == 'way' and t.get('building') and len(e.get('geometry') or []) > 2:
            ring = [[g['lat'], g['lon']] for g in e['geometry']]
            bld.append({'id': e['id'], 'tags': t, 'ring': ring})
        elif e['type'] == 'node' and t.get('addr:housenumber'):
            adr.append({'pt': [e['lat'], e['lon']], 'nr': t['addr:housenumber'], 'st': t.get('addr:street', '')})
    to_ll = fit(roads)
    area = [to_ll(p) for p in AREA]
    used = set()
    for b in bld:
        t = b['tags']; b['area'] = area_m2(b['ring']); b['c'] = centroid(b['ring']); b['nr'] = None; b['st'] = ''
        # carporte, garager og skure: bygninger under 90 m2 er ikke boliger her
        b['out'] = t['building'] in OUTB or b['area'] < 90
        if b['out']: continue
        if t.get('addr:housenumber'):
            b['nr'] = t['addr:housenumber']; b['st'] = t.get('addr:street', '')
        else:
            for i, a in enumerate(adr):
                if i not in used and pip(a['pt'], b['ring']):
                    b['nr'] = a['nr']; b['st'] = a['st']; used.add(i); break
    for i, a in enumerate(adr):
        if i in used: continue
        best = None; bd = 25
        for b in bld:
            if b['out'] or b['nr']: continue
            dd = dist(a['pt'], b['c'])
            if dd < bd: bd = dd; best = b
        if best: best['nr'] = a['nr']; best['st'] = a['st']; used.add(i)
    inside = [b for b in bld if not b['out'] and pip(b['c'], area)]
    log('huse i omraadet:', len(inside), 'af', len(bld), 'bygninger')
    return area, inside

# ---------- satellitbillede som ét fladt billede ----------
ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/%d/%d/%d'
def gpx(lat, lon, z):
    n = 256 * 2 ** z
    return (lon + 180) / 360 * n, (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n

def billede(area):
    from PIL import Image
    s = min(p[0] for p in area); n = max(p[0] for p in area); w = min(p[1] for p in area); e = max(p[1] for p in area)
    pad = 0.00006  # lidt luft, så kanten aldrig skæres for hårdt
    s -= pad; n += pad; w -= pad * 1.8; e += pad * 1.8
    # billedet gøres så højt, at det fylder en høj telefonskærm (ca. iPhone 17 Pro Max, 440 x 956) uden tomme bånd
    X0, Y0 = gpx(n, w, 19); X1, Y1 = gpx(s, e, 19)
    need = (X1 - X0) / 0.46
    if need > Y1 - Y0:
        ext = (need - (Y1 - Y0)) / 2
        ylat = lambda py: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * py / (256 * 2 ** 19)))))
        n = ylat(Y0 - ext); s = ylat(Y1 + ext)
        log('billedet udvidet lodret med', round(ext * 2 * 0.162), 'm')
    for z in (19, 18):
        x0, y0 = gpx(n, w, z); x1, y1 = gpx(s, e, z)
        tx0, ty0, tx1, ty1 = int(x0 // 256), int(y0 // 256), int(x1 // 256), int(y1 // 256)
        coords = [(x, y) for y in range(ty0, ty1 + 1) for x in range(tx0, tx1 + 1)]
        log('zoom', z, ':', len(coords), 'fliser')
        def get(c):
            try: return c, http(ESRI % (z, c[1], c[0]), timeout=60)
            except Exception as ex: return c, None
        with ThreadPoolExecutor(4) as ex: res = dict(ex.map(get, coords))
        miss = [c for c, b in res.items() if not b]
        counts = collections.Counter(hashlib.md5(b).hexdigest() for b in res.values() if b)
        dup = counts.most_common(1)[0][1] if counts else 0
        log('manglende fliser:', len(miss), ' mest ens flise forekommer', dup, 'gange')
        if miss or (dup >= 4 and z == 19):
            log('zoom', z, 'er ikke brugbar, proever lavere'); continue
        W = (tx1 - tx0 + 1) * 256; H = (ty1 - ty0 + 1) * 256
        mos = Image.new('RGB', (W, H))
        for (x, y), b in res.items():
            mos.paste(Image.open(io.BytesIO(b)).convert('RGB'), ((x - tx0) * 256, (y - ty0) * 256))
        box = (round(x0 - tx0 * 256), round(y0 - ty0 * 256), round(x1 - tx0 * 256), round(y1 - ty0 * 256))
        img = mos.crop(box)
        img.save(os.path.join(OUT, 'kort.jpg'), 'JPEG', quality=76, optimize=True, progressive=True)
        log('kort.jpg', img.size, os.path.getsize(os.path.join(OUT, 'kort.jpg')) // 1024, 'kB, zoom', z)
        return [[s, w], [n, e]], img.size, z
    raise RuntimeError('Satellitbilledet kunne ikke hentes')

# ---------- salgspriser (Boliga.dk) ----------
BOLIGA = 'https://api.boliga.dk/api/v2/sold/search/results'
def salg(streets):
    sales = collections.defaultdict(list)
    def side(st, page):
        q = {'page': page, 'pageSize': 100, 'sort': 'date-d', 'searchTab': 1, 'zipcodeFrom': 9260, 'zipcodeTo': 9260}
        if st: q['street'] = st
        return json.loads(http(BOLIGA + '?' + urllib.parse.urlencode(q), timeout=60))
    def tag(res, onlystreet=None):
        n = 0
        for r in res.get('results', []):
            if r.get('address') and r.get('price'):
                if onlystreet and not norm(r['address']).startswith(onlystreet): continue
                sales[norm(r['address'])].append(r); n += 1
        return n
    ok = False
    for st in streets:
        try:
            p = 1
            while True:
                d = side(st, p); ok = True
                if p == 1: log('boliga', st, 'meta:', json.dumps(d.get('meta'))[:200], 'noegler:', sorted((d.get('results') or [{}])[0].keys()))
                got = tag(d, norm(st))
                tp = (d.get('meta') or {}).get('totalPages') or 1
                if got == 0 or p >= tp or p >= 30: break
                p += 1
        except Exception as e:
            log('boliga fejl', st, repr(e)[:200])
    if not ok: return {}
    log('salg fundet paa', len(sales), 'adresser')
    out = {}
    for k, lst in sales.items():
        lst = [r for r in lst if r.get('soldDate')]
        if not lst: continue
        reg = [r for r in lst if r.get('saleType') in ('Alm. Salg', 'Auktion')] or lst
        by = max((x.get('buildYear') or 0) for x in reg)
        efter = [x for x in reg if by and int(x['soldDate'][:4]) >= by] or ([] if by else reg)
        r = max(efter or reg, key=lambda x: x['soldDate'])
        size = r.get('size') or 0
        out[k] = {'p': r['price'], 'd': r['soldDate'][:10], 'a': size, 'q': r.get('sqmPrice') or (round(r['price'] / size) if size else 0),
                  't': r.get('saleType') or '', 'b': r.get('buildYear') or 0, 'r': r.get('rooms') or 0, 'l': r.get('lotSize') or 0}
        if not efter and by: out[k]['g'] = 1   # kun salg fra før huset blev bygget = byggegrund
    return out


# ---------- offentlige ejendomsvurderinger (Vurderingsportalen) ----------
VUR = 'https://api-fs.vurderingsportalen.dk/%s/_search'
VUR_INDEX = ['properties', 'preliminaryproperties']
def tal(x):
    if isinstance(x, (int, float)): return int(x)
    d = ''.join(ch for ch in str(x or '') if ch.isdigit())
    return int(d) if d else 0
def vsearch(idx, body):
    return json.loads(http(VUR % idx, json.dumps(body).encode(), timeout=60, tries=2, headers={'Content-Type': 'application/json'}))
def vurderinger(streets):
    docs = {}   # norm(adresse) -> bedste dokument
    for idx in VUR_INDEX:
        try:
            d = vsearch(idx, {'size': 1, 'track_total_hits': True, 'query': {'term': {'zipcode': 9260}}})
            h = d.get('hits', {})
            log('vurdering', idx, 'total:', json.dumps(h.get('total')), 'noegler:', sorted((h.get('hits') or [{}])[0].get('_source', {}).keys()))
        except Exception as e:
            log('vurdering', idx, 'fejl', repr(e)[:160]); continue
        for st in streets:
            navne = sorted({st, st.replace(' Alle', ' Allé') if st.endswith(' Alle') else st})
            try:
                d = vsearch(idx, {'size': 1000, 'query': {'bool': {'filter': [{'term': {'zipcode': 9260}}],
                     'should': [{'term': {'roadName.keyword': n}} for n in navne], 'minimum_should_match': 1}}})
            except Exception as e:
                log('vurdering', idx, st, 'fejl', repr(e)[:160]); continue
            hits = [x.get('_source', {}) for x in d.get('hits', {}).get('hits', [])]
            aar = collections.Counter(str(x.get('vurderingsaar')) for x in hits)
            log('vurdering', idx, st, ':', len(hits), 'dokumenter, aar:', dict(aar))
            for x in hits:
                if not x.get('houseNumber'): continue
                k = norm(str(x.get('roadName', '')) + ' ' + str(x['houseNumber']))
                nøgle = (tal(x.get('vurderingsaar')), 0 if (x.get('door') or x.get('floor')) else 1, 1 if idx == 'properties' else 0)
                if k not in docs or nøgle > docs[k][0]: docs[k] = (nøgle, x)
    out = {}
    for k, (nøgle, x) in docs.items():
        e = tal(x.get('propertyValue')); g = tal(x.get('groundValue'))
        if not e and not g: continue
        out[k] = {'y': nøgle[0], 'e': e, 'g': g, 'c': x.get('juridiskUnderkategori') or x.get('juridiskKategori') or ''}
    log('vurderinger fundet paa', len(out), 'adresser')
    return out

def main():
    d = overpass()
    area, inside = huse(d)
    bounds, size, z = billede(area)
    streets = sorted({b['st'] for b in inside if b['st']})
    log('gader:', streets)
    try: sales = salg(streets)
    except Exception as e:
        log('salg fejlede:', repr(e)[:200]); sales = {}
    try: vur = vurderinger(streets)
    except Exception as e:
        log('vurdering fejlede:', repr(e)[:200]); vur = {}
    hs = []; hit = 0; vhit = 0
    for b in inside:
        k = norm((b['st'] + ' ' + b['nr']) if b['nr'] else '')
        s = sales.get(k) if b['nr'] else None
        if s: hit += 1
        v = vur.get(k) if b['nr'] else None
        if v: vhit += 1
        hs.append({'id': b['id'], 'r': [[round(p[0], 6), round(p[1], 6)] for p in b['ring']], 'n': b['nr'] or '', 's': b['st'] or '',
                   'm': round(b['area']), 'k': s, 'v': v})
    log('huse med salgspris:', hit, 'af', len(hs), '; med vurdering:', vhit)
    data = {'bounds': bounds, 'img': 'kort.jpg', 'size': size, 'zoom': z, 'area': [[round(p[0], 6), round(p[1], 6)] for p in area],
            'houses': hs, 'bygget': datetime.date.today().isoformat(), 'v': int(time.time()), 'salgOK': bool(sales), 'vurOK': bool(vur)}
    json.dump(data, open(os.path.join(OUT, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    log('data.json', os.path.getsize(os.path.join(OUT, 'data.json')) // 1024, 'kB')

if __name__ == '__main__':
    try: main()
    except Exception:
        log(traceback.format_exc()); save_log(); sys.exit(1)
    save_log()
