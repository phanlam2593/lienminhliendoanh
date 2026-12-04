# Bộ phân loại mảng câu cho Lomi (03/12): hồi quy logistic trên đặc trưng mảnh chữ — chạy trên máy (src/lib/lomiClassify.ts), không gọi AI.
# Đặc trưng (phải trùng y hệt bên TS): chữ thường NFC, bỏ dấu câu; từ đơn + cặp từ ("w:"), mảnh 2–4 ký tự trong từ có đệm khoảng trắng ("c:");
# lấy trên cả câu có dấu và bản bỏ dấu ("b:" cho bản bỏ dấu); có/không (nhị phân), chuẩn hoá L2.
# Dữ liệu: các bộ gpt_* và dev_* một lượt (KHÔNG dùng doclap, gpt_holdout — bộ giữ riêng). Chạy: python3 scripts/lomi-classify/train.py [--loso]
import json, glob, os, re, sys, unicodedata, math, numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
B = "scripts/lomi-audit/b0/"
HOLD = {"doclap", "gpt_holdout"} | {os.path.basename(f)[:-5] for f in glob.glob(B + "*_oos.json")} | {a.split("=",1)[1] for a in sys.argv if a.startswith("--exclude=")}
def bare(t): return unicodedata.normalize("NFC", "".join(c for c in unicodedata.normalize("NFD", t) if not unicodedata.combining(c))).replace("đ", "d")
def clean(t):
    t = unicodedata.normalize("NFC", t).lower()
    t = re.sub(r"[^\w\s]|_", " ", t)
    return re.sub(r"\s+", " ", t).strip()
def feats(text):
    out = set()
    for pre, s in (("", clean(text)), ("b:", bare(clean(text)))):
        w = s.split()
        for i, x in enumerate(w):
            out.add(f"{pre}w:{x}")
            if i + 1 < len(w): out.add(f"{pre}w:{x} {w[i+1]}")
            p = f" {x} "
            for n in (2, 3, 4):
                for j in range(len(p) - n + 1): out.add(f"{pre}c:{p[j:j+n]}")
    return list(out)
def load(f): return [(r["turns"][0], r["expect"].split("/")[0]) for r in json.load(open(f)) if len(r["turns"]) == 1]
sets = {os.path.basename(f)[:-5]: load(f) for f in glob.glob(B + "*.json") if re.match(r"(gpt_|dev_|doclap)", os.path.basename(f))}
def fit(rows):
    v = TfidfVectorizer(analyzer=feats, use_idf=False, binary=True, norm="l2", min_df=2)
    X = v.fit_transform([t for t, _ in rows])
    m = LogisticRegression(max_iter=4000, C=6, class_weight="balanced").fit(X, [y for _, y in rows])
    return v, m
if "--loso" in sys.argv:
    for t in ["gpt_fresh", "gpt_n700", "gpt_n900", "gpt_n1100", "gpt_n1300", "gpt_clean", "gpt_holdout", "doclap"]:
        tr = [x for k, rows in sets.items() if k != t and k not in HOLD for x in rows]
        v, m = fit(tr); te = sets[t]
        print(f"{t:12s} {np.mean(m.predict(v.transform([x for x,_ in te])) == np.array([y for _,y in te]))*100:5.1f}%")
    sys.exit()
rows = [x for k, r in sets.items() if k not in HOLD for x in r]
v, m = fit(rows)
voc = v.vocabulary_; W = m.coef_  # (lớp, đặc trưng)
keep = [(f, i) for f, i in voc.items() if True]  # giữ hết: TS chuẩn hoá theo số đặc trưng có trong bảng, bỏ bớt thì lệch
scale = float(np.abs(W).max() / 127)
model = {"v": 1, "classes": list(m.classes_), "b": [round(float(x), 4) for x in m.intercept_], "scale": scale,
         "f": {f: [int(round(x / scale)) for x in W[:, i]] for f, i in sorted(keep)}}
json.dump(model, open("src/lib/lomiClassModel.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
# câu đối chiếu cho test TS (xác suất từ mô hình đã lượng tử hoá — giống hệt cách TS tính)
probe = [t for t, _ in rows[::97]][:20]
def qprob(t):
    fs = [f for f in set(feats(t)) if f in voc]; n = len(fs)
    s = np.array(model["b"], dtype=float)
    for f in fs:
        if f in model["f"]: s += np.array(model["f"][f]) * scale / math.sqrt(n)
    e = np.exp(s - s.max()); return (e / e.sum()).round(4).tolist()
json.dump([{"t": t, "p": qprob(t)} for t in probe], open("src/test/lomiClassify.fixture.json", "w", encoding="utf8"), ensure_ascii=False)
print("câu dạy:", len(rows), "đặc trưng giữ:", len(keep), "/", len(voc), "lớp:", model["classes"], "KB:", os.path.getsize("src/lib/lomiClassModel.json") // 1024)
