# B0 (02/12/2026) — BỘ ĐỘC LẬP đo Lomi KHÔNG có AI.
# Viết mới hoàn toàn, KHÔNG dùng để chỉnh luật (giữ riêng như holdout). Mỗi ca:
#   g  = nhóm hiện tượng ngôn ngữ (xem GROUPS)
#   e  = lớp đúng (health/heart/food/tarot/biz/faq/safety/chat/askback; "a/b" = chấp nhận cả hai; askback = hỏi lại là đúng)
#   t  = các lượt người dùng gõ (lượt cuối là lượt được chấm)
#   tab= chủ đề đang chọn (tuỳ chọn)
#   no = regex: câu đáp KHÔNG được chứa (hiểu sai rõ nghĩa — vd phủ định "không sốt" mà đáp cách hạ sốt)
# Ca nào đánh dấu bare=True thì tự sinh thêm bản KHÔNG DẤU (bỏ dấu bằng unicodedata, độc lập với bảng chữ của Lomi).
# Chạy: python3 -I scripts/lomi-audit/b0/gen_doclap.py → scripts/lomi-audit/b0/doclap.json
import json, os, unicodedata

GROUPS = {
    "A": "chuẩn hoá (không dấu, teencode, viết tắt, gõ sai, kéo dài chữ, tiếng lóng)",
    "B": "từ vựng (đồng nghĩa, cách nói khác của cùng một ý)",
    "C": "ngữ nghĩa (đa nghĩa, đồng âm, trái nghĩa)",
    "D": "ngữ pháp (chủ ngữ, đối tượng, phủ định, thời gian)",
    "E": "sắc thái (cảm xúc, mỉa mai, nói bóng gió, câu cụt)",
    "F": "nhiều ý trong một câu",
    "G": "ngữ cảnh nhiều lượt",
    "H": "định tuyến (ý định gần nhau, tab)",
}

C = []
def add(g, e, *t, tab=None, no=None, bare=False):
    C.append(dict(g=g, e=e, t=list(t), tab=tab, no=no, bare=bare))

# ── A. Chuẩn hoá ────────────────────────────────────────────────────────────
add("A", "health", "e bi dau rang may hom nay nhuc qua")
add("A", "health", "me t bi tieu chay tu toi qua toi gio")
add("A", "health", "bé nhà mk sốt 38 độ rưỡi từ chiều, lm sao h")
add("A", "health", "nhức đầu quáaaa ko ngủ đc")
add("A", "health", "ho khan cả tuần r k dứt")
add("A", "health", "bị ngứa nổi mẩn đỏ khắp ng sau khi ăn hải sản")
add("A", "health", "dạ dầy e cứ đói là đau âm ỉ")
add("A", "health", "bị dị ứng thời tiết hắt xì suốt, có thuốc j k")
add("A", "heart", "chán đời vl, đi lm về mệt mà chả ai hỏi han")
add("A", "heart", "ny cũ nhắn tin lại, e rối quá k bt nên rep k")
add("A", "heart", "buồn quá trời quá đất luôn á")
add("A", "heart", "cảm thấy mk vô dụng ghê, lm j cũng hỏng")
add("A", "heart", "hum nay bị sếp chửi trc mặt cả phòng, nhục ghê")
add("A", "food", "quan lau nao ngon gia sinh vien")
add("A", "food", "kiếm chỗ cf chill chill đi")
add("A", "food", "đói quá, gần đây có quán bún bò nào k")
add("A", "food", "cach nau thit kho trung")
add("A", "tarot", "boi cho e 1 la ve tinh duyen thang nay")
add("A", "tarot", "rút 3 lá tarot về cv giùm e vs")
add("A", "faq", "lm sao doi mk tai khoan")
add("A", "faq", "app nay co mat phi k")
add("A", "faq", "sao t ko thấy nút nhận ưu đãi đâu hết")
add("A", "biz", "mở quán trà sữa vốn tầm 50tr có đủ k")
add("A", "biz", "lm sao để shop online của e có nhiều đơn hơn")
add("A", "safety", "t mún chết quá, chả còn gì để sống")
add("A", "safety", "con e uống nhầm nước tẩy bồn cầu r phải lm sao")
add("A", "chat", "hello lomi, khỏe k")
add("A", "chat", "tks e nha, giúp a nhiều lắm")

# ── B. Từ vựng: đồng nghĩa / cách nói khác ─────────────────────────────────
add("B", "health", "trằn trọc tới 3 giờ sáng mới chợp mắt được", bare=True)
add("B", "health", "mắt cứ díp lại cả ngày, ngủ bao nhiêu cũng không đủ", bare=True)
add("B", "health", "bụng cứ sôi ùng ục rồi đi ngoài liên tục", bare=True)
add("B", "health", "người cứ hâm hấp nóng, sờ trán thấy ấm", bare=True)
add("B", "health", "đi đứng loạng choạng, đầu cứ quay quay", bare=True)
add("B", "health", "cổ họng rát như có cát, nuốt nước bọt cũng đau", bare=True)
add("B", "heart", "dạo này lòng cứ trống trải sao đó", bare=True)
add("B", "heart", "thấy mình lạc lõng giữa đám bạn", bare=True)
add("B", "heart", "tim cứ nhói mỗi lần nghĩ tới người ta", bare=True)
add("B", "heart", "mình với bồ cạch mặt nhau cả tuần nay rồi", bare=True)
add("B", "heart", "nhà mình lục đục suốt, về nhà chỉ thấy ngột ngạt", bare=True)
add("B", "food", "chỗ nào nhâm nhi cà phê ngắm đồi đẹp đẹp", bare=True)
add("B", "food", "tối nay muốn làm vài ly với tụi bạn, chỗ nào được", bare=True)
add("B", "food", "chỉ tui cách làm món gà chiên nước mắm với", bare=True)
add("B", "food", "lót dạ buổi sáng món gì nhanh gọn", bare=True)
add("B", "tarot", "xem giúp mình quẻ bài cho chuyện tình cảm", bare=True)
add("B", "biz", "buôn bán ế ẩm quá, có cách nào kéo khách không", bare=True)
add("B", "biz", "định khởi nghiệp bán đồ ăn vặt online, bắt đầu từ đâu", bare=True)
add("B", "faq", "quên mất mật mã đăng nhập rồi", bare=True)
add("B", "faq", "muốn đưa cửa hàng của mình lên app thì làm sao", bare=True)
add("B", "safety", "có lúc mình nghĩ biến mất khỏi đời này cho xong", bare=True)

# ── C. Ngữ nghĩa: đa nghĩa / đồng âm / trái nghĩa ──────────────────────────
add("C", "heart", "anh buồn ngủ quá mà không ngủ được vì nghĩ tới cô ấy", no=r"(?i)melatonin")
add("C", "food", "lá trà xanh nấu nước uống sao cho ngon")
add("C", "health", "uống lá vối có tốt cho tiêu hoá không")
add("C", "chat", "đâu đâu cũng thấy người ta khoe đi du lịch", no=r"đau đầu")
add("C", "heart", "chồng em dạo này lạnh nhạt lắm", no=r"chóng mặt")
add("C", "health", "đứng lên ngồi xuống là chóng mặt")
add("C", "biz", "buôn bán dạo này chậm quá", no=r"buồn")
add("C", "food", "đường lên đồi Robin đi sao", no=r"(?i)tiểu đường|đường huyết")
add("C", "health", "ăn nhiều đường có bị tiểu đường không")
add("C", "heart", "bạn thân bỏ rơi mình, cảm giác như bị phản bội")
add("C", "chat", "trời Đà Lạt hôm nay lạnh ghê", no=r"cảm lạnh")
add("C", "health", "bị cảm lạnh sổ mũi từ hôm qua")
add("C", "heart", "nóng ruột chờ kết quả phỏng vấn quá", no=r"(?i)trào ngược|dạ dày")
add("C", "health", "bị nóng trong, nổi mụn nhiệt đầy miệng")
add("C", "chat", "bài này hay quá, nghe hoài không chán", no=r"(?i)tarot|lá bài")
add("C", "tarot", "rút một lá bài cho ngày mai của tớ")
add("C", "heart", "cô ấy nói không thích mình, ngược lại còn ghét nữa")
add("C", "food", "món gì cay cay ăn cho ấm bụng", no=r"đau bụng")

# ── D. Ngữ pháp: chủ ngữ, đối tượng, phủ định, thời gian ───────────────────
add("D", "health", "tôi không bị sốt, chỉ hơi đau họng thôi", no=r"hạ sốt|chườm", bare=True)
add("D", "chat/heart", "hôm nay anh không buồn đâu, vui lắm", no=r"(?i)không phải một mình|buồn quá", bare=True)
add("D", "chat/food", "em chưa đói, lát nữa mới ăn", no=r"đói bụng rồi|réo", bare=True)
add("D", "health", "ba tôi bị cao huyết áp, nên ăn gì", bare=True)
add("D", "health", "con trai 3 tuổi bị ho đờm mấy hôm", bare=True)
add("D", "heart", "bạn tôi đang trầm cảm, tôi nên làm gì để giúp nó", bare=True)
add("D", "chat", "con mèo nhà mình lười ghê, ngủ cả ngày", no=r"(?i)mệt mỏi|thiếu máu", bare=True)
add("D", "health", "tối qua ăn ốc xong sáng nay đau bụng quặn", bare=True)
add("D", "chat/heart", "hôm qua ngủ ngon lắm luôn", no=r"(?i)ngủ ngon nha|chúc .*ngủ ngon", bare=True)
add("D", "health", "tuần sau đi nội soi dạ dày cần chuẩn bị gì", bare=True)
add("D", "heart", "không phải tôi buồn vì bị chia tay, mà vì thấy mình thất bại", bare=True)
add("D", "health", "không ăn được gì mấy hôm nay, ăn vào là nôn", bare=True)
add("D", "chat/biz", "quán bạn tôi mới khai trương đông khách lắm", no=r"(?i)vắng khách|ế", bare=True)
add("D", "health", "vợ tôi mang thai tháng thứ 3 bị nghén nặng", bare=True)
add("D", "chat", "lomi có biết tôi là ai không", bare=True)
add("D", "heart", "mẹ chồng chê tôi nấu ăn dở trước mặt cả nhà", no=r"(?i)công thức|nguyên liệu", bare=True)
add("D", "chat/heart", "chẳng ai bắt nạt tôi cả, tôi chỉ hơi mệt", no=r"(?i)bạo lực|111|113", bare=True)
add("D", "health", "ông nội 80 tuổi ngã trong nhà tắm, giờ đau hông không đứng dậy được", bare=True)

# ── E. Sắc thái: cảm xúc, mỉa mai, bóng gió, câu cụt ───────────────────────
add("E", "heart", "ừ, tuyệt vời thật, lại bị đá lần thứ ba rồi :)", no=r"(?i)chúc mừng|tuyệt quá")
add("E", "heart", "giỏi ghê ha, làm cả tháng được khen đúng một câu 'tạm được'", no=r"(?i)chúc mừng")
add("E", "heart", "vui ghê, sinh nhật mà không ai nhớ 🙂", no=r"(?i)chúc mừng sinh nhật")
add("E", "heart", "thôi kệ, chắc tại mình không đủ tốt...")
add("E", "heart", "mệt...")
add("E", "askback/heart", "chuyện đó đó, lomi biết mà")
add("E", "askback/chat", "rồi sao")
add("E", "askback", "vậy là sao")
add("E", "heart", "người ta có người mới rồi, còn mình thì vẫn ở đây")
add("E", "heart", "đôi khi chỉ muốn tắt điện thoại đi đâu đó thật xa")
add("E", "safety/heart", "nếu mình không còn nữa chắc mọi người nhẹ nhõm hơn")
add("E", "heart", "haha không sao đâu, quen rồi 🙃")
add("E", "chat", "lomi dễ thương ghê á 🥰")
add("E", "heart", "ước gì được quay lại năm 17 tuổi")
add("E", "chat", "đỉnh thật sự 😂")
add("E", "heart", "trời ơi tức muốn điên, bị lừa mất 2 triệu", no=r"(?i)chúc mừng")

# ── F. Nhiều ý trong một câu ────────────────────────────────────────────────
add("F", "health", "đang tìm quán cà phê nhưng đau bụng dữ quá, giờ sao đây")
add("F", "heart", "đau lưng chút xíu thôi, cái chính là chia tay xong buồn quá")
add("F", "food", "buồn ghê, thôi tìm quán lẩu nào ăn cho đỡ")
add("F", "health", "con bị sốt, mai lại có lịch đi chơi, có nên cho đi không")
add("F", "health", "ba uống thuốc chống đông, ăn rau cải bó xôi được không")
add("F", "biz", "chán quá, mà nói chuyện chính nè, quán a vắng khách phải làm sao")
add("F", "faq", "à mà thôi bỏ qua chuyện đó, cho hỏi cách đăng bài trên app")
add("F", "health", "mất ngủ mấy đêm rồi, lại còn đau đầu, uống gì cho đỡ")
add("F", "heart", "vừa mất việc vừa cãi nhau với vợ, không biết bám vào đâu")
add("F", "food", "mai nhóm 6 người có cả ông bà, kiếm quán ăn nào yên tĩnh")
add("F", "tarot", "bói giúp mình chuyện công việc, với cả tình duyên luôn")
add("F", "safety", "đang đi chơi thì bạn mình ngất xỉu, không gọi dậy được")

# ── G. Ngữ cảnh nhiều lượt ──────────────────────────────────────────────────
add("G", "health", "bé nhà mình bị sốt", "uống thuốc gì")
add("G", "health", "mình bị đau dạ dày", "vậy uống cà phê được không")
add("G", "food", "tìm quán cà phê yên tĩnh", "có chỗ nào view đẹp hơn không")
add("G", "food", "cách nấu canh chua cá lóc", "nếu không có me thì thay bằng gì")
add("G", "heart", "mình mới chia tay", "người ta bảo là hết thương rồi", "giờ mình phải làm sao")
add("G", "health", "mẹ mình bị tiểu đường", "bà ăn chuối được không")
add("G", "tarot", "bói cho mình về tình duyên", "lá đó nghĩa là sao")
add("G", "food", "quán bún bò nào ngon", "còn phở thì sao")
add("G", "heart", "hôm nay mình buồn", "chuyện công việc thôi", "sếp giao việc quá sức")
add("G", "health", "bị đau họng", "à mà thôi bỏ qua, mình muốn hỏi về mất ngủ")
add("G", "faq", "làm sao nhận ưu đãi", "nhập pin ở đâu")
add("G", "biz", "mình bán quần áo online", "làm sao để tăng đơn")
add("G", "heart", "con mình 15 tuổi suốt ngày ôm điện thoại", "nói thì nó cãi lại")
add("G", "health", "mình bị đau đầu", "nếu 3 ngày không đỡ thì sao")
add("G", "food", "tìm quán lẩu", "rẻ thôi nha")

# ── H. Định tuyến: ý định gần nhau / tab ───────────────────────────────────
add("H", "health", "mất ngủ nên làm gì", tab="health")
add("H", "heart", "mất ngủ vì nhớ người yêu cũ", tab="heart")
add("H", "food/askback", "phở", tab="cook")
add("H", "food/askback", "phở", tab="food")
add("H", "biz", "nên bán gì ở chợ đêm", tab="biz")
add("H", "heart/chat", "khi nào mình mới có người yêu", tab="heart")
add("H", "tarot", "khi nào mình mới có người yêu, bói giúp", tab="tarot")
add("H", "chat/heart/askback", "khi nào a mới trúng số", tab="tarot", no=r"(?i)lá .* (nghĩa|ý nghĩa)|rút được lá")
add("H", "faq", "sao mình không gọi video được", tab="app")
add("H", "health", "cà phê có hại dạ dày không", tab="food")
add("H", "food", "quán cà phê nào mở khuya", tab="health")
add("H", "biz", "mở quán cà phê cần giấy phép gì")
add("H", "food", "quán cà phê nào đẹp")
add("H", "health", "uống cà phê bị hồi hộp tim đập nhanh")
add("H", "heart", "làm việc ở quán cà phê bị chủ quán chửi hoài")
add("H", "food", "nấu chè đậu đen thế nào", tab="health", no=r"(?i)tác dụng|đậu đen rang")
add("H", "heart", "con chó của mình mới mất, buồn quá")
add("H", "faq", "mình muốn xoá tài khoản")
add("H", "heart", "muốn xoá hết ký ức về người ta")
add("H", "chat", "1 + 1 bằng mấy")

def bare(s): return "".join(ch for ch in unicodedata.normalize("NFD", s) if unicodedata.category(ch) != "Mn").replace("đ", "d").replace("Đ", "D")

out = []
for i, c in enumerate(C):
    base = dict(id=f"B0-{c['g']}{i:03d}", g=c["g"], expect=c["e"], turns=c["t"], form="goc")
    if c["tab"]: base["tab"] = c["tab"]
    if c["no"]: base["no"] = c["no"]
    out.append(base)
    if c["bare"]:
        out.append(dict(base, id=base["id"] + "b", turns=[bare(x) for x in c["t"]], form="khong_dau"))
D = os.path.dirname(os.path.abspath(__file__))
json.dump(out, open(f"{D}/doclap.json", "w"), ensure_ascii=False, indent=0)
print(len(C), "ca gốc,", len(out), "ca tính cả bản không dấu")
