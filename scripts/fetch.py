from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json, requests, time

cache = Path("research/v2")
cache.mkdir(exist_ok=True, parents=True)
if not Path("research/newcats.json").exists():
    response = requests.get(
        "https://rain-world-downpour-map.github.io/slugcats.json", timeout=30
    )
    response.raise_for_status()
    Path("research/newcats.json").write_bytes(response.content)
cats = json.load(open(Path("research/newcats.json")))


def base(c, r):
    repo = "vanilla" if c in ("white", "yellow", "red") else "msc"
    return f"https://raw.githubusercontent.com/NobleCat57/{repo}-1.9.07b/v1.9.07b/{c}/{r.lower()}"


def fetch(job):
    c, r = job
    f = cache / f"{c}-{r}.json"
    if f.exists():
        return
    for i in range(3):
        try:
            d = requests.get(base(c, r) + "/region.json", timeout=25)
            d.json()
            f.write_bytes(d.content)
            return
        except Exception as e:
            time.sleep(2)
    print(c, r, "failed", flush=True)


if __name__ == "__main__":
    with ThreadPoolExecutor(6) as pool:
        list(
            pool.map(
                fetch, [(c, r) for c, data in cats.items() for r in data["regions"]]
            )
        )
