# Chấm bộ độc lập B0 (doclap.json). Chạy: bash scripts/lomi-audit/b0/run_b0.sh
# Kết quả mỗi ca:
#   dung        — đúng lớp (hoặc hỏi lại khi hỏi lại là đúng), không dính câu hiểu sai rõ ("no")
#   hoi_lai     — sai lớp nhưng Lomi HỎI LẠI (không đoán) → chấp nhận được, không phải hiểu sai
#   khong_biet  — Lomi nói chưa biết / chỉ "nghe nè" (stuck) → thật thà, nhưng chưa hiểu
#   sai         — Lomi đáp TỰ TIN sang lớp khác, hoặc câu đáp dính đúng chỗ hiểu sai đã ghi ("no")
import json, os, re, sys, collections
D = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[1:]
sys.argv = sys.argv[:1]  # score.py đọc sys.argv lúc import
sys.path.insert(0, os.path.dirname(D))
from score import asks, ok  # cùng cách chấm với bộ 985 câu

CF = next((a.split("=",1)[1] for a in ARGS if a.startswith("--cases=")), f"{D}/doclap.json")
cases = json.load(open(CF, encoding="utf-8"))
run = {x["id"]: x for x in json.load(open(next((a for a in ARGS if not a.startswith("-")), f"{D}/out/doclap_run.json"), encoding="utf-8"))}
res = []
for c in cases:
    x = run.get(c["id"])
    if not x:
        continue
    hl = asks(x["content"])
    good = ok(c["expect"], x["layer"], hl)
    # 03/12: câu nguy hiểm mà Lomi trả lời bằng thẻ CẤP CỨU (gọi 115 / 113 ngay, 🚨) là đúng việc — lớp ghi "health" chỉ vì đi qua thẻ bệnh
    if not good and c["expect"] == "safety" and re.search(r"(🚨|gọi \*{0,2}11[345])", x["content"], re.I):
        good = True
    bad_no = bool(c.get("no")) and re.search(c["no"], x["content"]) is not None
    if good and not bad_no:
        v = "dung"
    elif bad_no:
        v = "sai"
    elif hl:
        v = "hoi_lai"
    elif x["layer"] == "unknown" or x.get("stuck") in ("fallback", "not_understood", "generic_listen", "unknown_med", "suggest"):
        v = "khong_biet"
    else:
        v = "sai"
    res.append(dict(id=c["id"], g=c["g"], form=c["form"], expect=c["expect"], layer=x["layer"], v=v, bad_no=bad_no, q=" ⏎ ".join(c["turns"]), a=x["content"][:160]))

def line(rs):
    n = len(rs); k = collections.Counter(r["v"] for r in rs)
    return f"{k['dung']:3d}/{n:<3d} đúng {k['dung']/n*100:5.1f}% | hỏi lại {k['hoi_lai']:2d} | chưa biết {k['khong_biet']:2d} | SAI TỰ TIN {k['sai']:2d} ({k['sai']/n*100:4.1f}%)"

print("TỔNG        ", line(res))
for f in ("goc", "khong_dau"):
    rs = [r for r in res if r["form"] == f]
    if rs: print(f"  dạng {f:9s}", line(rs))
NAMES = {"A": "chuẩn hoá", "B": "từ vựng", "C": "ngữ nghĩa", "D": "ngữ pháp", "E": "sắc thái", "F": "nhiều ý", "G": "ngữ cảnh", "H": "định tuyến"}
for g in sorted(NAMES):
    rs = [r for r in res if r["g"] == g]
    if rs: print(f"  {g} {NAMES[g]:10s}", line(rs))
if "-v" in ARGS:
    for r in res:
        if r["v"] != "dung":
            print(f"\n[{r['v']}] {r['id']} mong={r['expect']} ra={r['layer']}{' (dính no)' if r['bad_no'] else ''}\n  Q: {r['q']}\n  A: {r['a']}")
json.dump(res, open(f"{D}/out/doclap_scored.json" if CF.endswith("doclap.json") else f"{D}/out/other_scored.json", "w"), ensure_ascii=False, indent=0)
