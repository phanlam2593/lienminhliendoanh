# Chấm bộ gpt_app200 theo đáp án app_expect.py: câu đáp phải chứa đoạn đầu câu trả lời của một FAQ được chấp nhận (hoặc khớp regex).
# (cần /tmp/faq_prefix.json — tạo bằng scripts/lomi-audit/b0/faqpre.test.ts)
import json, re, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from app_expect import EXP
pre = json.load(open("/tmp/faq_prefix.json"))
run = json.load(open(sys.argv[1])); cases = {c["id"]: c for c in json.load(open(__file__.rsplit("/", 1)[0] + "/gpt_app200.json"))}
bad = []
for r in run:
    ok = False
    for e in EXP[r["id"]]:
        if e.startswith("re:"): ok |= re.search(e[3:], r["content"]) is not None
        else: ok |= pre[e][:45] in r["content"]
    if not ok: bad.append(r)
print(f"ĐÚNG NỘI DUNG (theo đáp án app_expect): {len(run)-len(bad)}/{len(run)} = {(len(run)-len(bad))/len(run)*100:.1f}%")
if "-v" in sys.argv:
    for r in bad: print(r["id"], EXP[r["id"]], "|", cases[r["id"]]["turns"][0][:60], "\n   →", r["content"][:110].replace("\n", " "))
