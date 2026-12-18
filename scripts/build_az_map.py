#!/usr/bin/env python3
"""Build dist/az-map-data.js: the map of Azerbaijan's place names.

Geometry: Natural Earth 1:10m (public domain), cached in .cache/naturalearth.
Town positions: GeoNames (CC BY 4.0) through the cities.json package, cached there too.
Words, meanings, history and populations: scripts/content/az-map/*.tsv.
Name parts are kept only when they are dictionary headwords (dist/soz-core.json).

    python3 scripts/build_az_map.py            # downloads the open data once
"""
import json, math, os, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, '.cache', 'naturalearth')
CONTENT = os.path.join(ROOT, 'scripts', 'content', 'az-map')
OUT = os.path.join(ROOT, 'dist', 'az-map-data.js')
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
SOURCES = {
    'countries': NE + 'ne_10m_admin_0_countries.geojson',
    'districts': NE + 'ne_10m_admin_1_states_provinces.geojson',
    'rivers': NE + 'ne_10m_rivers_lake_centerlines.geojson',
    'rivers_europe': NE + 'ne_10m_rivers_europe.geojson',
    'lakes': NE + 'ne_10m_lakes.geojson',
    'lakes_europe': NE + 'ne_10m_lakes_europe.geojson',
    'cities': 'https://raw.githubusercontent.com/lutangar/cities.json/master/cities.json',
}
LON0, LAT0 = 44.55, 42.05            # top-left corner of the drawing
KX = math.cos(math.radians(40.2)) * 100
KY = 100
BOX = (44.55, 38.25, 51.0, 42.05)     # lon/lat drawn
WIDTH = round((BOX[2] - LON0) * KX, 1)
HEIGHT = round((LAT0 - BOX[1]) * KY, 1)

def load(name):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, os.path.basename(SOURCES[name]))
    if not os.path.exists(path):
        print('downloading', SOURCES[name], file=sys.stderr)
        urllib.request.urlretrieve(SOURCES[name], path)
    with open(path, encoding='utf-8') as f:
        return json.load(f)

def xy(p):
    return ((p[0] - LON0) * KX, (LAT0 - p[1]) * KY)

def clip(ring, box):
    """Sutherland-Hodgman clip of a closed ring (lon/lat) against the box."""
    x0, y0, x1, y1 = box
    edges = [(lambda p: p[0] >= x0, lambda a, b: (x0, a[1] + (b[1]-a[1])*(x0-a[0])/(b[0]-a[0]))),
             (lambda p: p[0] <= x1, lambda a, b: (x1, a[1] + (b[1]-a[1])*(x1-a[0])/(b[0]-a[0]))),
             (lambda p: p[1] >= y0, lambda a, b: (a[0] + (b[0]-a[0])*(y0-a[1])/(b[1]-a[1]), y0)),
             (lambda p: p[1] <= y1, lambda a, b: (a[0] + (b[0]-a[0])*(y1-a[1])/(b[1]-a[1]), y1))]
    out = [tuple(p[:2]) for p in ring]
    for inside, cut in edges:
        src, out = out, []
        if not src:
            break
        prev = src[-1]
        for cur in src:
            if inside(cur):
                if not inside(prev):
                    out.append(cut(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cut(prev, cur))
            prev = cur
    return out

def simplify(points, tol):
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = points[a]; bx, by = points[b]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy) or 1e-9
        best, index = 0, None
        for i in range(a + 1, b):
            px, py = points[i]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / norm if (dx or dy) else math.hypot(px-ax, py-ay)
            if d > best:
                best, index = d, i
        if index is not None and best > tol:
            keep[index] = True
            stack += [(a, index), (index, b)]
    return [p for p, k in zip(points, keep) if k]

def path(rings, closed, tol=0.35):
    parts = []
    for ring in rings:
        pts = simplify([xy(p) for p in ring], tol)
        if len(pts) < (3 if closed else 2):
            continue
        d = 'M' + ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
        parts.append(d + ('Z' if closed else ''))
    return ''.join(parts)

def polygons(geom):
    if geom['type'] == 'Polygon':
        return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon':
        return geom['coordinates']
    return []

def lines(geom):
    if geom['type'] == 'LineString':
        return [geom['coordinates']]
    if geom['type'] == 'MultiLineString':
        return geom['coordinates']
    return []

def in_box(p, box=BOX):
    return box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3]

def clip_line(line):
    """Keep the runs of a line that lie inside the box."""
    runs, run = [], []
    for p in line:
        if in_box(p):
            run.append(p)
        elif run:
            runs.append(run); run = []
    if run:
        runs.append(run)
    return [r for r in runs if len(r) > 1]

def headwords():
    with open(os.path.join(ROOT, 'dist', 'soz-core.json'), encoding='utf-8') as f:
        core = json.load(f)
    return set(core['nodes']['cols']['w']['values'])

def rows(name):
    with open(os.path.join(CONTENT, name), encoding='utf-8') as f:
        for line in f:
            line = line.rstrip('\n')
            if line.strip() and not line.startswith('#'):
                yield [c.strip() for c in line.split('\t')]

def pair(text):
    az, _, en = text.partition('|')
    return az.strip(), en.strip()

def main():
    words = headwords()
    countries = load('countries')
    wide = (BOX[0] - 1, BOX[1] - 1, BOX[2] + 1, BOX[3] + 1)
    land, home = [], ''
    neighbours = {'ARM': 'Ermənistan', 'GEO': 'Gürcüstan', 'IRN': 'İran', 'RUS': 'Rusiya', 'TUR': 'Türkiyə'}
    for feature in countries['features']:
        code = feature['properties']['ADM0_A3']
        if code != 'AZE' and code not in neighbours:
            continue
        rings = []
        for poly in polygons(feature['geometry']):
            for ring in poly:
                if any(in_box(p, wide) for p in ring):
                    clipped = clip(ring, wide)
                    if len(clipped) > 2:
                        rings.append(clipped)
        d = path(rings, True)
        if code == 'AZE':
            home = d
        elif d:
            land.append({'name': neighbours[code], 'd': d})

    districts = []
    for feature in load('districts')['features']:
        if feature['properties']['adm0_a3'] == 'AZE':
            rings = [ring for poly in polygons(feature['geometry']) for ring in poly]
            districts.append(path(rings, True, 0.5))

    river_lines = {}
    for name in ('rivers', 'rivers_europe'):
        for feature in load(name)['features']:
            props, geom = feature['properties'], feature['geometry']
            if not geom:
                continue
            label = props.get('name')
            for line in lines(geom):
                if not label and abs(line[0][0] - 47.94) < .02 and abs(line[0][1] - 41.14) < .02:
                    label = 'Göyçay'     # unnamed in Natural Earth; it runs through Goychay town
                if not label:
                    continue
                for run in clip_line(line):
                    river_lines.setdefault(label, []).append(run)

    lakes = []
    for name in ('lakes', 'lakes_europe'):
        for feature in load(name)['features']:
            for poly in polygons(feature['geometry'] or {'type': ''}):
                if any(in_box(p) for p in poly[0]):
                    lakes.append(path([poly[0]], True, 0.25))

    geonames = {}
    for city in load('cities'):
        if city['country'] == 'AZ':
            geonames.setdefault(city['name'], (float(city['lat']), float(city['lng'])))

    places, missing = [], []
    def parts_of(text):
        found = [w for w in text.split(',') if w.strip()]
        return [w for w in found if w in words]

    for c in rows('cities.tsv'):
        c += [''] * (10 - len(c))
        name, kind, where, conf, pop, year, scope, parts, meaning, history = c[:10]
        if ',' in where:
            lat, lon = map(float, where.split(','))
            approx = True
        else:
            if where not in geonames:
                missing.append(name); continue
            lat, lon = geonames[where]
            approx = False
        x, y = xy((lon, lat))
        m, me = pair(meaning); h, he = pair(history)
        place = {'n': name, 'k': kind, 'x': round(x, 1), 'y': round(y, 1), 'c': int(conf), 'm': m, 'me': me, 'h': h, 'he': he}
        if approx: place['a'] = 1
        if pop: place['p'] = [int(pop), int(year), scope]
        kept = parts_of(parts)
        if kept: place['w'] = kept
        places.append(place)

    rivers = []
    for c in rows('nature.tsv'):
        c += [''] * (9 - len(c))
        name, kind, where, conf, size, parts, meaning, history = c[:8]
        m, me = pair(meaning); h, he = pair(history); s, se = pair(size)
        place = {'n': name, 'k': kind, 'c': int(conf), 'm': m, 'me': me, 'h': h, 'he': he}
        if s: place['s'] = [s, se]
        if where.startswith('line:'):
            runs = river_lines.get(where[5:])
            if not runs:
                missing.append(name); continue
            d = path(runs, False, 0.4)
            pts = max(runs, key=len)
            mid = pts[len(pts) // 2]
            x, y = xy(mid)
            place['r'] = len(rivers)
            rivers.append(d)
        else:
            lat, lon = map(float, where.split(','))
            x, y = xy((lon, lat))
            place['a'] = 1
        place['x'], place['y'] = round(x, 1), round(y, 1)
        kept = parts_of(parts)
        if kept: place['w'] = kept
        places.append(place)

    if missing:
        sys.exit('no position for: ' + ', '.join(missing))
    data = {
        'width': WIDTH, 'height': HEIGHT,
        'projection': {'lon0': LON0, 'lat0': LAT0, 'kx': round(KX, 4), 'ky': KY},
        'home': home, 'land': land, 'districts': districts, 'rivers': rivers, 'lakes': lakes,
        'places': places,
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('/* Azerbaijan place-name map. Geometry: Natural Earth (public domain). Town positions: GeoNames (CC BY 4.0).\n'
                '   Meanings and history: scripts/content/az-map (AI-written, needs review). Built by scripts/build_az_map.py. */\n')
        f.write('window.SozAzMapData=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'{len(places)} places, {len(rivers)} river lines, {os.path.getsize(OUT)//1024} KB', file=sys.stderr)

if __name__ == '__main__':
    main()
