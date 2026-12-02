# So bộ chấm điểm (routeshadow) với chuỗi hiện tại (đã chấm bằng score_b0 → other_scored/doclap_scored).
# python3 shadow_cmp.py cases.json shadow.json scored.json
import json, sys, collections
cases = {c["id"]: c for c in json.load(open(sys.argv[1]))}
sh = {x["id"]: x for x in json.load(open(sys.argv[2]))}
sc = {x["id"]: x for x in json.load(open(sys.argv[3]))}
M = {"app": "faq"}
k = collections.Counter(); ex = collections.defaultdict(list)
for i, c in cases.items():
    if i not in sh or i not in sc: continue
    top = sh[i]["top"]; t = M.get(top, top)
    pipe_ok = sc[i]["v"] == "dung"
    if top is None: k["scorer_none"] += 1; continue
    sc_ok = t == c["expect"] or (c["expect"] == "safety" and t == "safety")
    k["scorer_conf"] += 1; k["scorer_ok"] += sc_ok
    if sc_ok and not pipe_ok: k["win"] += 1; ex["win"].append((i, c["expect"], top, sc[i]["layer"], c["turns"][-1][:60]))
    if pipe_ok and not sc_ok: k["lose"] += 1; ex["lose"].append((i, c["expect"], top, sc[i]["layer"], c["turns"][-1][:60], sh[i]["why"][:4]))
print(dict(k))
for t in ("win", "lose"):
    print(f"--- {t}")
    for e in ex[t][:40]: print(" ", e)
