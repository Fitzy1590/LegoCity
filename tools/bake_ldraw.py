"""Bake LDraw set models into compact triangle files for the game.

Usage: python tools/bake_ldraw.py <dir holding lib/ldraw and omr/*.mpd>
Parts: https://library.ldraw.org/library/updates/complete.zip
Models: https://library.ldraw.org/library/omr/<set>-1.mpd
Writes assets/models/<name>.bin.gz (gzipped int16 xyz, LDU * 2) and assets/models/index.json.
Then run tools/simplify_models.mjs.
"""
import gzip, json, math, os, re, sys
import numpy as np

# name: (set file, submodel or None for the main model, substrings of submodels to leave out)
MODELS = {
    'detective': ('10246', None, []), 'bank': ('10251', None, ['minifig']),
    'garagehouse': ('10264', None, []), 'station': ('10278', None, []), 'firehouse': ('10197', None, []),
    'sports': ('75892', '75892 - car.ldr', []), 'police': ('7236', None, []),
    'fire': ('4208', '4208 - car.ldr', []), 'garbage': ('4432', None, ['container complete']),
    'digger': ('7248', '7248 - digger.ldr', []), 'dozer': ('7685', '7685 - dozer.ldr', []),
    'flatbed': ('60017', '60017 - flatbed.ldr', []),
    'snowplough': ('60083', '60083 - truck.ldr', []), 'logger': ('60059', '60059 - truck.ldr', []),
}
# Sets that come with a figure or prop beside the vehicle: keep only parts at or past this x.
MIN_X = {'police': -140}
# Underside studs and tubes are never seen from outside; studs are replaced by a light 8-sided one.
HIDDEN = re.compile(r'^(stud3|stud4|stud6|stud16|stud20|stud[^/]*logo)')
STUD = re.compile(r'^(stud|stud2|stud10|stud15)\.dat$')

root = sys.argv[1]
lib = os.path.join(root, 'lib', 'ldraw')
files = {}


def index(folder, prefix=''):
    for name in os.listdir(folder):
        path = os.path.join(folder, name)
        if os.path.isdir(path):
            index(path, prefix + name.lower() + '/')
        else:
            files[prefix + name.lower()] = path


index(os.path.join(lib, 'parts'))
index(os.path.join(lib, 'p'))
colors = {}
for line in open(os.path.join(lib, 'LDConfig.ldr'), encoding='utf-8', errors='ignore'):
    m = re.search(r'CODE\s+(\d+)\s+VALUE\s+#([0-9A-Fa-f]{6})(.*)', line)
    if m:
        a = re.search(r'ALPHA\s+(\d+)', m.group(3))
        colors[int(m.group(1))] = (int(m.group(2), 16), int(a.group(1)) / 255 if a else 1)

stud_tris = []
for i in range(8):
    a, b = i * math.pi / 4, (i + 1) * math.pi / 4
    p, q = (6 * math.cos(a), 6 * math.sin(a)), (6 * math.cos(b), 6 * math.sin(b))
    stud_tris += [((p[0], 0, p[1]), (q[0], 0, q[1]), (q[0], -4, q[1])),
                  ((p[0], 0, p[1]), (q[0], -4, q[1]), (p[0], -4, p[1])),
                  ((0, -4, 0), (p[0], -4, p[1]), (q[0], -4, q[1]))]

cache = {}


def parse(text):
    """Lines of one file as (subfile refs, faces)."""
    refs, faces = [], []
    for line in text.splitlines():
        t = line.split()
        if not t or t[0] not in ('1', '3', '4'):
            continue
        code = int(t[1], 0)
        if t[0] == '1':
            v = [float(x) for x in t[2:14]]
            refs.append((code, v, ' '.join(t[14:]).lower().replace('\\', '/')))
        else:
            n = 3 if t[0] == '3' else 4
            p = [tuple(float(x) for x in t[2 + 3 * i:5 + 3 * i]) for i in range(n)]
            faces.append((code, (p[0], p[1], p[2])))
            if n == 4:
                faces.append((code, (p[0], p[2], p[3])))
    return refs, faces


def resolve(name, local, skip):
    """All triangles of a file in its own coordinates, grouped by colour (16 = inherit)."""
    if name in cache:
        return cache[name]
    out = {}
    if STUD.match(name):
        out[16] = stud_tris
    elif not HIDDEN.match(name) and not any(s in name for s in skip):
        if name in local:
            refs, faces = parse(local[name])
        elif name in files:
            refs, faces = parse(open(files[name], encoding='utf-8', errors='ignore').read())
        else:
            refs, faces = [], []
        for code, tri in faces:
            out.setdefault(code, []).append(tri)
        for code, v, sub in refs:
            x, y, z, a, b, c, d, e, f, g, h, i = v
            for sub_code, tris in resolve(sub, local, skip).items():
                dest = out.setdefault(code if sub_code == 16 else sub_code, [])
                for tri in tris:
                    dest.append(tuple((a * px + b * py + c * pz + x, d * px + e * py + f * pz + y,
                                       g * px + h * py + i * pz + z) for px, py, pz in tri))
    cache[name] = out
    return out


def visible(tris, opaque, step=2.0, tol=3.0):
    """Mask of triangles seen from above or the sides (the camera never goes below or inside)."""
    edge = np.max([np.linalg.norm(tris[:, i] - tris[:, (i + 1) % 3], axis=1) for i in range(3)], axis=0)
    div = np.clip(np.ceil(edge / step).astype(int), 1, 80)
    pts, ids = [], []
    for n in np.unique(div):
        sel = np.nonzero(div == n)[0]
        bary = np.array([(i + 1 / 3, j + 1 / 3) for i in range(n) for j in range(n - i)]) / n
        w = np.column_stack([1 - bary.sum(1), bary])
        pts.append(np.einsum('kc,tcx->tkx', w, tris[sel]).reshape(-1, 3).astype(np.float32))
        ids.append(np.repeat(sel, len(w)))
    pts, ids = np.concatenate(pts), np.concatenate(ids)
    solid = opaque[ids]
    seen = np.zeros(len(tris), bool)
    views = [(0, 90)] + [(a, e) for a in range(0, 360, 30) for e in (8, 35, 60)]
    for az, el in views:
        a, e = math.radians(az), math.radians(el)
        d = np.array([math.cos(e) * math.sin(a), -math.sin(e), math.cos(e) * math.cos(a)], np.float32)  # y is down
        u = np.array([math.cos(a), 0, -math.sin(a)], np.float32)
        v = np.cross(d, u).astype(np.float32)
        x, y, depth = pts @ u, pts @ v, -(pts @ d)
        x = ((x - x.min()) / 1.5).astype(np.int64)
        y = ((y - y.min()) / 1.5).astype(np.int64)
        pix = y * (x.max() + 1) + x
        buf = np.full(pix.max() + 1, np.inf, np.float32)
        np.minimum.at(buf, pix[solid], depth[solid])
        seen[ids[depth <= buf[pix] + tol]] = True
    return seen


def main():
    os.makedirs('assets/models', exist_ok=True)
    manifest, authors = {}, []
    for name, (number, sub, skip) in MODELS.items():
        text = open(os.path.join(root, 'omr', number + '.mpd'), encoding='utf-8', errors='ignore').read()
        local, order = {}, []
        for block in re.split(r'(?m)^0 FILE ', text)[1:]:
            title, _, body = block.partition('\n')
            key = title.strip().lower().replace('\\', '/')
            local[key] = body
            order.append(key)
        if name in MIN_X:
            for key, body in local.items():
                local[key] = '\n'.join(l for l in body.splitlines()
                                       if not (l.startswith('1 ') and float(l.split()[2]) < MIN_X[name]))
        cache.clear()
        groups = resolve(sub or order[0], local, skip)
        pts = [p for tris in groups.values() for t in tris for p in t]
        lo = [min(p[k] for p in pts) for k in range(3)]
        hi = [max(p[k] for p in pts) for k in range(3)]
        cx, cz = (lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2
        codes = sorted(groups)
        look = [colors.get(4 if c == 16 else c, (0x9ba19d, 1)) for c in codes]
        tris = np.array([t for c in codes for t in groups[c]], np.float64)
        owner = np.repeat(np.arange(len(codes)), [len(groups[c]) for c in codes])
        keep = visible(tris, np.array([alpha == 1 for _, alpha in look])[owner])
        tris, owner = tris[keep], owner[keep]
        # LDraw is y-down; turn 180 degrees about x so y is up, floor at 0.
        out = np.round((tris - [cx, hi[1], cz]) * [2, -2, -2]).astype('<i2')
        ranges, start = [], 0
        for i, (rgb, alpha) in enumerate(look):
            count = int((owner == i).sum()) * 3
            if count:
                ranges.append([rgb, round(alpha, 2), start, count])
                start += count
        with open('assets/models/%s.bin.gz' % name, 'wb') as f:
            f.write(gzip.compress(out.tobytes(), 9, mtime=0))
        size = [round(hi[k] - lo[k]) for k in range(3)]
        manifest[name] = {'size': size, 'ranges': ranges}
        author = re.search(r'(?m)^0 Author: (.+?)\s*$', text)
        authors.append('- %s.bin.gz: LDraw OMR set %s-1, model by %s' % (name, number, author.group(1) if author else 'unknown'))
        print(name, size, len(keep), '->', len(tris), 'tris')
    json.dump(manifest, open('assets/models/index.json', 'w'), separators=(',', ':'))
    open('assets/models/CREDITS.md', 'w', encoding='utf-8').write(
        '# Model credits\n\nBuilt from the LDraw parts library and Official Model Repository (ldraw.org), '
        'redistributed under CCAL 2.0 (Creative Commons Attribution). See CAlicense.txt and CAreadme.txt.\n'
        'Changes: converted to triangle meshes, studs simplified, hidden underside detail removed, meshes simplified.\n\n'
        + '\n'.join(authors) + '\n')
    for doc in ('CAlicense.txt', 'CAreadme.txt'):
        open('assets/models/' + doc, 'wb').write(open(os.path.join(lib, doc), 'rb').read())


main()
