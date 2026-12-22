import json, glob, os, sys
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from collections import defaultdict
tz = ZoneInfo("Europe/Paris")
day = sys.argv[1]
root = os.path.expanduser("~/.claude/projects")
sess = defaultdict(lambda: defaultdict(int))
meta = {}
seen = set()
for f in glob.glob(root + "/**/*.jsonl", recursive=True):
    try:
        lines = open(f, errors="ignore").readlines()
    except Exception:
        continue
    for line in lines:
        try:
            d = json.loads(line)
        except Exception:
            continue
        ts = d.get("timestamp")
        if not ts or d.get("type") != "assistant":
            continue
        t = datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(tz)
        if t.strftime("%Y-%m-%d") != day:
            continue
        m = d.get("message", {})
        u = m.get("usage") or {}
        key = (m.get("id"), d.get("requestId"))
        if key in seen and key != (None, None):
            continue
        seen.add(key)
        sid = d.get("sessionId", f)
        s = sess[sid]
        s["input"] += u.get("input_tokens", 0)
        s["output"] += u.get("output_tokens", 0)
        s["cache_read"] += u.get("cache_read_input_tokens", 0)
        s["cache_write"] += u.get("cache_creation_input_tokens", 0)
        s["calls"] += 1
        s["sidechain"] += 1 if d.get("isSidechain") else 0
        mm = meta.setdefault(sid, {"file": f, "first": t, "last": t, "models": set(), "cwd": d.get("cwd")})
        mm["first"] = min(mm["first"], t); mm["last"] = max(mm["last"], t)
        mm["models"].add(m.get("model"))
tot = defaultdict(int)
rows = []
for sid, s in sess.items():
    total = s["input"] + s["output"] + s["cache_read"] + s["cache_write"]
    for k, v in s.items(): tot[k] += v
    rows.append((total, sid, s))
rows.sort(reverse=True)
for total, sid, s in rows:
    mm = meta[sid]
    print(f"{total:>12,}  calls={s['calls']:<5} sub={s['sidechain']:<4} in={s['input']:,} out={s['output']:,} cr={s['cache_read']:,} cw={s['cache_write']:,}")
    print(f"     {mm['first']:%H:%M}-{mm['last']:%H:%M} {mm['cwd']} {sorted(x for x in mm['models'] if x)} {os.path.basename(mm['file'])}")
print("TOTAL", sum(r[0] for r in rows), dict(tot))
