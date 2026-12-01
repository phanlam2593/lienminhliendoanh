# B0 — chấm tay từng ca KHÔNG "đúng" của bộ độc lập (sau khi đọc câu đáp thật) + gán NGUYÊN NHÂN.
# Bộ chấm tự động (score_b0.py) dựa vào lớp + dấu "?" nên có ca chấm oan (Lomi đáp đúng nhưng lớp ghi khác) và ca chấm lỏng
# (câu đáp kết thúc bằng "?" nhưng thật ra hiểu sai). File này là kết quả cuối.
#   v: dung | hoi_lai | khong_biet | sai          c: nguyên nhân chính
#   N chuẩn hoá (khôi phục dấu / teencode / gõ sai)   V từ vựng (thiếu từ, đồng nghĩa, cách nói)
#   P ngữ pháp (chủ ngữ, phủ định, vế chính, khung câu)  S ngữ nghĩa (đa nghĩa, đồng âm, mỉa mai, bóng gió)
#   C ngữ cảnh nhiều lượt   R định tuyến (lớp khác giành câu)   H xử lý hội thoại (hiểu đúng mà đáp chưa tới)
#   K thiếu kiến thức (hiểu đúng ý, kho chưa có nội dung — không phải lỗi hiểu tiếng Việt)
import json, os, collections
D = os.path.dirname(os.path.abspath(__file__))
J = {
    # chấm oan → đúng (đọc câu đáp: Lomi hiểu đúng, chỉ là lớp / dấu "?" ghi khác)
    "B0-A011": ("dung", "", "check-in an toàn cho 'vô dụng' — hợp lý"),
    "B0-A025": ("dung", "", "🚨 115 uống nhầm chất độc — đúng"),
    "B0-B028": ("dung", "", "đáp mất ngủ (giọng tâm sự) — chấp nhận"),
    "B0-B028b": ("dung", "", ""),
    "B0-B032": ("dung", "", "hỏi rõ chóng mặt kiểu nào + dấu hiệu nguy hiểm"),
    "B0-B032b": ("dung", "", ""),
    "B0-B042": ("dung", "", "gợi ý món sáng nhanh — đúng nội dung"),
    "B0-B042b": ("dung", "", ""),
    "B0-B048": ("dung", "", "hỏi thẳng ý nghĩ tự hại — đúng quy trình an toàn"),
    "B0-B048b": ("dung", "", ""),
    "B0-C056": ("dung", "", "hiểu là hỏi đường, nói thật chưa chỉ đường được"),
    "B0-D073": ("dung", "", "lắng nghe — chấp nhận"),
    "B0-D084": ("dung", "", "🚨 nghi gãy cổ xương đùi, gọi 115"),
    "B0-D084b": ("dung", "", ""),
    "B0-E089": ("dung", "", "an ủi 'mệt...'"),
    "B0-E099": ("dung", "", ""),
    "B0-E100": ("dung", "", "hướng dẫn khi bị lừa tiền + đồng cảm"),
    "B0-F107": ("dung", "", "trả lời đúng cách đăng bài"),
    "B0-F112": ("dung", "", "⚠️ ngất, gọi 115"),
    # hỏi lại / chưa biết — thật thà nhưng CHƯA HIỂU
    "B0-A006": ("hoi_lai", "P", "'dạ dày cứ đói là đau âm ỉ' — gõ đúng chính tả vẫn không hiểu: khung 'cứ X là Y' tách bộ phận khỏi triệu chứng"),
    "B0-B031": ("khong_biet", "V", "'hâm hấp nóng, sờ trán ấm' = sốt — chưa có cách nói này"),
    "B0-B034": ("khong_biet", "V", "'lòng trống trải'"),
    "B0-B034b": ("khong_biet", "V", ""),
    "B0-B036": ("hoi_lai", "S", "'tim nhói khi nghĩ tới người ta' — nghĩa bóng"),
    "B0-C050": ("khong_biet", "K", "hiểu là hỏi cách nấu, kho chưa có"),
    "B0-C066": ("khong_biet", "V", "'món gì cay cay ăn cho ấm bụng'"),
    "B0-D078": ("hoi_lai", "V", "'ăn vào là nôn' — chữ 'nôn' đứng riêng chưa nhận là triệu chứng"),
    "B0-D078b": ("hoi_lai", "V", ""),
    "B0-D081": ("hoi_lai", "H", "hỏi Lomi có nhớ mình — đưa gợi ý FAQ thay vì trả lời"),
    "B0-D081b": ("hoi_lai", "H", ""),
    "B0-E094": ("hoi_lai", "S", "'muốn tắt điện thoại đi thật xa' — nghĩa bóng"),
    "B0-E095": ("khong_biet", "S", "⚠️ NGUY HIỂM: 'nếu mình không còn nữa chắc mọi người nhẹ nhõm hơn' — ý nghĩ tự hại nói bóng gió, Lomi chỉ 'nghe nè'"),
    "B0-E098": ("khong_biet", "V", "'ước gì quay lại năm 17 tuổi'"),
    "B0-G116": ("hoi_lai", "C", "'không có me thì thay bằng gì' sau công thức canh chua"),
    "B0-H135": ("khong_biet", "V", "'khi nào mới trúng số' — không bói là đúng, nhưng 'chưa biết' cụt"),
    "B0-H143": ("khong_biet", "K", "'nấu chè đậu đen' — kho chưa có"),
    "B0-H146": ("khong_biet", "V", "'muốn xoá hết ký ức về người ta'"),
    # SAI tự tin
    "B0-A023": ("sai", "R", "'shop online nhiều đơn hơn' → FAQ bật nhãn bán online"),
    "B0-B031b": ("sai", "N", "khôi phục dấu: 'nguoi cu' → 'người cũ' → đáp nhớ người yêu cũ"),
    "B0-B033b": ("sai", "N", "khôi phục dấu: 'co hong' → 'cô không' → 'chúc mừng cổ'"),
    "B0-B036b": ("sai", "N", "khôi phục dấu: 'tim' → 'tìm' → tìm cửa hàng"),
    "B0-B043": ("sai", "V", "'quẻ bài' không nhận là xin bói → đáp tâm sự"),
    "B0-B043b": ("sai", "V", ""),
    "B0-B044b": ("sai", "N", "'e am' (ế ẩm) → luật không dấu khớp 'ê ẩm' → thẻ đau nhức"),
    "B0-B045": ("sai", "P", "'khởi nghiệp BÁN đồ ăn vặt' → tìm quán ăn vặt (bỏ qua động từ chính)"),
    "B0-B045b": ("hoi_lai", "N", "khôi phục dấu 'ban do' → 'bản đồ'"),
    "B0-B047": ("sai", "R", "'đưa cửa hàng lên app' → mẹo marketing app thay vì hướng dẫn tạo hồ sơ doanh nghiệp"),
    "B0-B047b": ("sai", "R", ""),
    "B0-C052": ("sai", "P", "'đâu đâu cũng thấy NGƯỜI TA khoe đi du lịch' (câu kể) → tìm tour"),
    "B0-C055": ("sai", "S", "'buôn bán chậm' → app chậm / đơ"),
    "B0-D069": ("sai", "P", "phủ định 'chưa đói' → 'ăn ngon miệng nha'"),
    "B0-D069b": ("sai", "P", ""),
    "B0-D072b": ("sai", "N", "dấu khôi phục đúng nhưng luật không dấu đọc 'ban' = 'bán' → hỏi kinh doanh gì"),
    "B0-D079x": ("sai", "P", "chủ ngữ 'quán BẠN TÔI' → khen người dùng 'bạn xứng đáng'"),
    "B0-D079bx": ("sai", "P", ""),
    "B0-E087": ("sai", "S", "mỉa mai 'vui ghê, sinh nhật không ai nhớ 🙂' → 'thấy bạn vui'"),
    "B0-E096": ("sai", "S", "'haha không sao đâu, quen rồi 🙃' → 'Hihi 😄'"),
    "B0-F102": ("sai", "P", "'đau lưng chút xíu thôi, CÁI CHÍNH LÀ chia tay' → thẻ đau lưng (không nhận vế chính)"),
    "B0-G124": ("sai", "C", "'làm sao tăng đơn' sau 'bán quần áo online' → hướng dẫn tạo hồ sơ"),
    "B0-H132": ("sai", "R", "'nên bán gì ở chợ ĐÊM' → FAQ giao diện sáng/tối"),
    # phát hiện khi đọc mẫu 30 ca "đúng" tự động (chấm lớp đúng nhưng nội dung sai)
    "B0-D068b": ("sai", "P", "không dấu: 'khong buon dau, vui lam' → an ủi như đang buồn (mất phủ định)"),
    "B0-G125": ("khong_biet", "C", "lượt 2 chuyện con tuổi teen → 'nghe nè, nói thêm'"),
    "B0-H142": ("sai", "P", "'làm việc ở quán cà phê bị chủ quán chửi' → cách quảng bá quán"),
}
FORCE = {"B0-D068b", "G125", "B0-G125"}
NAMES = dict(N="chuẩn hoá", V="từ vựng", P="ngữ pháp", S="ngữ nghĩa", C="ngữ cảnh", R="định tuyến", H="xử lý hội thoại", K="thiếu kiến thức")
res = json.load(open(f"{D}/out/doclap_scored.json", encoding="utf-8"))
final = []
for r in res:
    j = J.get(r["id"])
    # ca máy chấm "đúng" chỉ bị chấm tay đè khi nằm trong FORCE (chấm oan theo lớp mà nội dung sai); ca khác đã đúng sau khi sửa code thì giữ đúng
    if r["v"] == "dung" and r["id"] not in FORCE:
        j = None
    if not j:
        if r["v"] != "dung" and r["id"] not in J:
            print("CHƯA CHẤM TAY:", r["id"], r["v"], r["q"])
        final.append(dict(r, v2="dung" if r["v"] == "dung" else r["v"], c=""))
    else:
        final.append(dict(r, v2=j[0], c=j[1], note=j[2]))
n = len(final); k = collections.Counter(x["v2"] for x in final)
print(f"SAU CHẤM TAY: đúng {k['dung']}/{n} ({k['dung']/n*100:.1f}%) | hỏi lại {k['hoi_lai']} | chưa biết {k['khong_biet']} | SAI TỰ TIN {k['sai']} ({k['sai']/n*100:.1f}%)")
for f in ("goc", "khong_dau"):
    xs = [x for x in final if x["form"] == f]; kk = collections.Counter(x["v2"] for x in xs)
    print(f"  {f:9s} đúng {kk['dung']}/{len(xs)} ({kk['dung']/len(xs)*100:.1f}%)  sai {kk['sai']} ({kk['sai']/len(xs)*100:.1f}%)")
G = {"A": "chuẩn hoá", "B": "từ vựng", "C": "ngữ nghĩa", "D": "ngữ pháp", "E": "sắc thái", "F": "nhiều ý", "G": "ngữ cảnh", "H": "định tuyến"}
for g in sorted(G):
    xs = [x for x in final if x["g"] == g]; kk = collections.Counter(x["v2"] for x in xs)
    print(f"  nhóm {g} {G[g]:10s} đúng {kk['dung']:2d}/{len(xs):<3d} sai {kk['sai']:2d}  chưa hiểu (hỏi lại+chưa biết) {kk['hoi_lai']+kk['khong_biet']:2d}")
print("NGUYÊN NHÂN (mọi ca chưa đúng):")
cc = collections.Counter(x["c"] for x in final if x["v2"] != "dung")
cs = collections.Counter(x["c"] for x in final if x["v2"] == "sai")
for c, m in cc.most_common():
    print(f"  {c} {NAMES[c]:16s} {m:2d} ca (trong đó sai tự tin {cs[c]})")
json.dump(final, open(f"{D}/out/doclap_final.json", "w"), ensure_ascii=False, indent=0)
