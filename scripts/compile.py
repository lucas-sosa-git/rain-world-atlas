"""Compile the community map exports into room outlines, tags and local connections."""
from fetch import cache, cats


def bounds(f):
    x, y = zip(*f["geometry"]["coordinates"][0])
    return [min(x), -max(y), max(x), -min(y)]


def rooms(j):
    return {
        f["properties"]["name"].upper(): bounds(f)
        for f in j["room_features"]
        if "offscreen" not in f["properties"]["name"].lower()
    }


from pathlib import Path
from collections import defaultdict
import json
from scipy.spatial import cKDTree

out = Path("public/maps")
out.mkdir(exist_ok=True)


def compact(f, data):
    f.write_text(json.dumps(data, separators=(",", ":")), encoding="utf8")


def path(lines):
    # Merge collinear segments, retain slopes. Coordinates are in game pixels.
    byaxis = defaultdict(list)
    commands = []
    for line in lines:
        for (a, b), (c, d) in zip(line, line[1:]):
            a, b, c, d = map(round, (a, -b, c, -d))
            if a == c:
                byaxis[("V", a)].append((min(b, d), max(b, d)))
            elif b == d:
                byaxis[("H", b)].append((min(a, c), max(a, c)))
            else:
                commands.append(f"M{a} {b}L{c} {d}")
    for (kind, v), pairs in byaxis.items():
        stack = []
        for a, b in sorted(pairs):
            if stack and stack[-1][1] >= a:
                stack[-1][1] = max(stack[-1][1], b)
            else:
                stack.append([a, b])
        for a, b in stack:
            x, y = (v, a) if kind == "V" else (a, v)
            commands.append(f"M{x} {y}{kind}{b}")
    return "".join(commands)


def compilemap(j, key):
    rs = rooms(j)
    geos = {
        f["properties"]["room"].upper(): f["geometry"]["coordinates"]
        for f in j["geo_features"]
    }
    names = list(rs)
    points = []
    ids = []
    shapes = []
    for i, n in enumerate(names):
        lines = geos.get(n, [])
        pts = [(round(x), round(-y)) for line in lines for x, y in line]
        points.extend(pts)
        ids.extend([i] * len(pts))
        shapes.append(path(lines))
    tree = cKDTree(points)

    def nearest(x, y):
        d, p = tree.query([x, y])
        if d > 80:
            options = [
                i
                for i, (a, b, c, d) in enumerate(rs.values())
                if a <= x <= c and b <= y <= d
            ]
            if len(options) == 1:
                return options[0]
        return ids[p]

    links = []
    for f in j["connection_features"]:
        points = [(round(x), round(-y)) for x, y in f["geometry"]["coordinates"]]
        a, b = nearest(*points[0]), nearest(*points[-1])
        if a == b:
            print("self", key, names[a], points)
        links.append([a, b, *[v for xy in points for v in xy]])
    tags = defaultdict(list)
    for f in j["roomtag_features"]:
        tag = f["properties"]["tag"]
        if tag in (
            "SHELTER",
            "ANCIENTSHELTER",
            "SCAVOUTPOST",
            "SWARMROOM",
            "SCAVTRADER",
        ):
            tags[f["properties"]["room"].upper()].append(tag)
    compact(
        out / (key + ".json"),
        dict(rooms=[[n, *map(round, rs[n]), tags[n]] for n in names], links=links),
    )
    compact(out / (key + ".geo.json"), shapes)
    groups = [{i} for i in range(len(names))]
    for a, b, *_ in links:
        s = next(s for s in groups if a in s)
        t = next(t for t in groups if b in t)
        if s != t:
            s.update(t)
            groups.remove(t)
    print(
        key,
        len(names),
        [
            ",".join(names[i] for i in g if names[i].startswith("GATE_") or len(g) < 4)
            + f"({len(g)})"
            for g in sorted(groups, key=len, reverse=True)
        ],
    )


for cat, info in cats.items():
    info["files"] = {}
    for region in info["regions"]:
        key = f"{cat}-{region}"
        data = json.load(open(cache / (key + ".json")))
        if "copyingrooms" in data:
            key = f"{data['copyingrooms']}-{region}"
        else:
            compilemap(data, key)
        info["files"][region] = key
compact(Path("src/campaigns.json"), cats)
