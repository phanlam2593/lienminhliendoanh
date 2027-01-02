# Bộ hiểu tiếng Việt của Lomi — thiết kế và lộ trình (05/12/2026)

## Nguyên tắc chốt với Kir (05/12 đêm)

1. **Câu có dấu là chuẩn.** Câu người dùng gõ có dấu (phần lớn chữ có dấu) được đọc ĐÚNG CHỮ ĐÃ GÕ:
   "đang" là đang, "dang" là dang — không đoán thêm dấu cho chữ nào. Câu gõ hoàn toàn không dấu là thiểu số, giữ đường cũ,
   không đầu tư thêm.
2. **An toàn luôn đứng đầu** (lomiDanger, lomiEmergency, riskScan) — không lớp nào khác được đè.
3. **Không sửa theo từng câu**: mỗi lỗi phải quy về một khái niệm dùng chung (người nói là ai, khẳng định / phủ định, hỏi hay kể,
   chuyện trong app hay ngoài đời…), thêm DỮ LIỆU vào lexicon thay vì thêm nhánh vào send().

## Hiện trạng

`send()` trong AiAssistant.tsx là một chuỗi vài trăm nhánh "khớp trước thắng". Mỗi bộ 300 câu lộ cùng mấy loại lỗi:

| Loại lỗi | Ví dụ | Đã có mảnh dùng chung |
|---|---|---|
| Đoán dấu đổi chữ đúng | "thang máy" → "tháng máy" | đã tắt đoán dấu cho câu có dấu |
| Chữ trùng nghĩa | "đổi món" (khách) → gợi ý món ăn | notPlaceSeek, bizAct |
| Sai người nói / người được nói tới | "nhân viên đi trễ" → "bạn bị trễ hả" | otherOwner, workerAt |
| Phủ định / sắc thái | "làm được việc tưởng không làm nổi" → mạch buồn | notDistress |
| Câu than cơ thể vs tâm sự | "nói chuyện với mẹ là nghẹt thở" | bodyComplaint, bodyOnlyNow |
| Câu thiếu đối tượng | "Nó có an toàn cho trẻ không?" | deicticAsk, vagueRequest |
| Câu bị tách vế | an toàn đọc 1 vế | rawRef.current |

## Đích: một luồng

```
câu gõ ──► chuẩn hoá (preFixVi, mở viết tắt; KHÔNG đoán dấu nếu câu có dấu)
       ──► KHUNG NGHĨA (đọc 1 lần): người nói, chủ thể, đối tượng, hỏi/kể/nhờ, khẳng định/phủ định,
           cảm xúc (có thật hay bị phủ định), bộ phận cơ thể, thực thể app, thực thể quán/món, mốc thời gian, vế chính
       ──► AN TOÀN (đọc khung + câu gốc) — thắng tuyệt đối
       ──► CÁC MẢNG CHẤM ĐIỂM trên khung (sức khoẻ, app, tâm sự, kinh doanh, ăn uống, trò chuyện, tarot, hỏi lại)
           mỗi mảng trả điểm + lý do; luật "chặn" (không phải tìm quán, không phải buồn…) là thuộc tính của khung, dùng chung
       ──► CHỌN câu trả lời (điểm cao nhất, hoà thì hỏi lại) ──► khử lặp, xưng hô
```

## Lộ trình (mỗi bước đo trên doclap / gpt_holdout + các bộ GPT, không được tụt)

1. ✅ (05/12) Câu có dấu đọc đúng chữ gõ — tắt đoán dấu (AiAssistant: `typedAccented`).
2. Gom các hàm "chặn" rải rác (notDistress, notPlaceSeek, bodyOnlyNow, kitchenOrBizNow, bizAct, otherOwner…) thành thuộc tính
   của KHUNG NGHĨA trong viCore.readVi, để mọi nhánh đọc chung một chỗ.
3. Chuyển các luật so chữ **không dấu bằng regex thường** (từ khoá FAQ, OB_TOPIC, lomiSearch…) sang so theo chữ có dấu khi câu có dấu —
   nguồn gốc của các vụ "hoài" ≈ "loại", "bộ" ≈ "bồ", "mấy hôm" ≈ "cũ".
4. Thay "khớp trước thắng" bằng chấm điểm theo mảng (routeVi đã có) — làm từng mảng, bắt đầu từ kinh doanh và ăn uống.
5. Các nhánh còn lại của send() chỉ còn là "câu trả lời" của mảng, không còn tự quyết định mảng.

## 06/12 — phủ định, chữ nhiều nghĩa, chuyện vui (bàn với ChatGPT, Claude chấm và sửa)

Gốc lỗi "hỏi A trả lời B" vòng gpt_d5100: mỗi lớp tự xử lý phủ định / nghĩa của chữ theo kiểu riêng → sửa chỗ này sót chỗ kia.

- **Phủ định — MỘT bộ chung**: `viMatch.dropNegated` (chối có chữ đệm "không bị / không phải / không kèm…", chối trần trước tên
  triệu chứng "không sốt", chối đặt sau "sốt gì đâu / có bị X đâu", nhận định cũ "tưởng X hoá ra Y", chuyện đã qua "hồi trước X, giờ…";
  giữ "không ngủ được", "không có kinh", "không có cảm giác"…). Dùng trong: lomiMed.findMedTopicId, lomiSymptoms.condByName +
  analyzeBody, lomiHealthFacts, lomiHealthTopic, lomiHeart (heartThemeOf, heartStart), lomiSense.senseCanon, viCore.readVi
  (qua `viLexicon.conceptsAsserted` — khái niệm chỉ có trong phần bị chối, hoặc trùng đúng thứ bị chối, không được gợi).
  `viMatch.dropCorrected` (hẹp hơn: chỉ "chứ không phải / không phải X mà Y") cho FAQ và bảng nghĩa.
- **Chữ nhiều nghĩa — MỘT bảng**: `src/lib/viSense.ts` (gọi điện, hoá đơn, quản lý, đổi món, theo dõi, đăng bài / nội dung).
  Mỗi nghĩa thuộc một mảng (app / biz / life) + từ ngữ cảnh. Lớp nào phục vụ một mảng thì che chữ đang mang nghĩa mảng khác:
  matchFaq (app), detectBizTopic / ownerBizAsk (biz), heartThemeOf / heartStart / heartTheme + gợi ý món (life).
  Thêm chữ mới = thêm một dòng dữ liệu, không thêm nhánh.
- **Khung chủ — thuê người**: `viAnalyze.employerAt` (nhờ / thuê người quản lý quán, lương cứng hay chia phần trăm) → kinh doanh, không phải đi làm thuê.
- **Chuyện vui đời thường**: `viAnalyze.lightStory` (nhân cách hoá đồ vật / con vật, nói quá cho vui, thú cưng) — chỉ thay câu "nghe nè" / bí;
  có chữ buồn, cô đơn, bị bỏ lại, áp lực… thì không tính (đùa che buồn).
- An toàn thêm: chảo dầu cháy (`panfire`, nguồn London Fire Brigade), người lạ báo người thân gặp nạn đòi chuyển tiền (`kinscam`),
  cầm chai / dao đập phá (`assault`), trẻ ngồi một mình trong xe đóng kín (`carlock`), lái xe gặp người loạng choạng (`roadhazard`),
  bị người nhà mắng chửi / đe doạ thường xuyên (lomiMix `DV_HOME`), "nếu một ngày tôi không xuất hiện nữa…" (crisisCheckIn).
- Bộ thử mới từ ChatGPT: `gpt_d5100.json` (dùng để sửa), `gpt_e5200.json` (36 câu, đo kiểm — không chỉnh luật theo câu trong đó).

### 06/12 vòng 3 (bộ gpt_f5300 — giả định, người khác, hai ý, mỉa mai, quá khứ, so sánh, tiếng lóng, số liệu): 73,8% → 85,0%
- Chuyện vui không hỏi gì (`lightStory`, thêm nhóm "irony" = khen ngược chuyện xui vặt) thắng mọi thẻ mảng bắt chữ trong câu; matchFaq cũng bỏ qua.
- Tiếng lóng có dấu: `viLexicon.SLANG` / `unslang` (chạy trong expandTeen).
- Câu trỏ lượt đầu dài hơn ("món này … chỉ cách làm", "hai phương án", "nó bị như vậy từ hôm qua"): `lomiUnderstand.deicticLong` → hỏi lại đúng thứ thiếu.
- Ý chính ở vế nhờ phía sau: `viAnalyze.focusOf` (REQ_TAIL; vế đầu nặng thì giữ cả câu).
- Uống thuốc trễ / uống bù ≠ quá liều (`lomiDrug.LATE_DOSE`); mùi gas "bình gas có mùi rò rỉ", mùi khét chưa rõ nguồn (`burnsmell`).

### 06/12 vòng 4 (bộ gpt_g5400 — nhiều lượt, giọng miền, câu ngắn, emoji, Đà Lạt, người lớn tuổi): 57,1% → 76,6%
- Từ địa phương có dấu: `viLexicon.DIALECT` (mần, mô, chi, rứa, răng ĐẦU CÂU, tê, ni, hông/hổng, nhứt, dzô/vô, nỏ, chừ) — chạy ngay trong
  `viCore.preFixVi` để mọi lớp đọc chung. Không đổi "ổng / bả" (đổi thành "ông ấy" làm hỏng "ho ông ổng", "tui với ổng cãi lộn"),
  không đổi "răng" giữa câu ("kem đánh răng không").
- Câu NỐI về món ăn không tự nêu nguyên liệu ("món đó nấu kiểu nào?") → đọc chung với lượt trước có nguyên liệu; isCookAsk nhận "nấu kiểu nào",
  "làm kiểu hầm được không".
- Hỏi tiếp NGAY trong mạch an toàn ("vậy có nên bật đèn để kiểm tra không?" sau mùi gas) → đưa lại các bước an toàn (chỉ với các loại nguy hiểm có thẻ riêng).
- Hỏi tình hình trực tiếp ngoài đường (đông / kẹt / ngập / sương): `viAnalyze.liveAsk` → nói thật không xem được + cách tự kiểm tra.
- An toàn: chảo dầu bốc khói (`pansmoke`), đổ đèo mưa lớn / kính mờ (`roadrain`), ổ điện toé lửa (`elecsmoke`), "ngửi thấy gas";
  "đăng ký bằng số điện thoại" không còn bị coi là lộ thông tin.
- FAQ không trả lời chuyện ngoài đời ở Đà Lạt (đi bộ trời lạnh, gửi xe, chợ đêm…) khi không nhắc thứ gì của app; "hay" + động từ (= thường) không còn
  bật bộ chọn món.

### 06/12 vòng 5 (bộ gpt_h5500 — app nói kiểu khác, chữ của app mà không hỏi app, trẻ em / người già / bà bầu, kinh doanh theo ngành, tâm sự không nói cảm xúc, nhờ viết, an toàn gián tiếp): 47,4% → 78,2%
- An toàn: trẻ một mình ở ban công / bệ cửa sổ tầng cao (`childheight`), bé hóc dị vật (`choking`, nguồn NHS), người ở một mình không mở cửa / gọi
  không nghe (`welfare`), bị điện giật nằm im không trả lời, người nằm lề đường sau va chạm, hộp điện lách tách; thai máy ít / không cảm nhận thai máy (lomiUrgent).
- `lomiWrite.writeReply`: nhờ viết lời xin lỗi khách, phản hồi đánh giá, báo hết hàng + đề xuất mẫu khác, caption, mô tả món / sản phẩm,
  lời chúc khai trương, lời cảm ơn — mẫu có chỗ trống [ ], giữ đúng lý do người dùng nêu, không bịa chi tiết.
- viSense thêm: chặn, quẹt, ưu đãi / mã giảm giá, thông báo, góp ý, thanh toán, nhân viên. matchFaq: chữ dính app đều mang nghĩa ngoài đời
  và câu không còn nhắc thứ gì của app → không phải hỏi app.
- `viAnalyze.implicitStrain`: kể chuyện không nói cảm xúc mà hành vi cho thấy đang nặng lòng → hỏi thăm nhẹ.
- Kinh doanh: biết loại hình mà chưa đọc ra chủ đề thì đoán chủ đề theo chữ (vắng → slow, tồn / gói / giá → price, cọc / hỏi phòng → newcust).
- Tâm sự công việc: "đã nghỉ việc hai tháng" ≠ "đang tính nghỉ việc".
- Tìm quán không chạy khi câu kể triệu chứng lúc ăn ("ăn cơm cũng ho"), hoặc hỏi chỗ TRONG APP ("chỗ nào coi mã giảm giá").

### 06/12 vòng 6 (bộ gpt_i5600 — kiến thức sức khoẻ, sửa món, tâm sự 3 lượt, toán kinh doanh, nghĩa bóng của "bài / quán", chào hỏi, người khác gặp nguy, tiếng Anh xen): 57,5% → 72,5%
- An toàn: người lớn rủ trẻ vào phòng riêng + dặn giữ bí mật (`childgroom`, Tổng đài 111), bạn nhắn "không muốn tồn tại nữa" (otherCrisis),
  bạn cùng phòng nhắn "một câu tạm biệt" rồi im (farewell), người già bị con xô đẩy, bé khóc không biết đường về (lostchild).
  "chủ quán không trả lời tin nhắn" không còn bị coi là người bất tỉnh.
- `tarot.tarotMetaphor`: "lá bài tẩy của đối thủ", "giữ bài khi thương lượng", "quân bài cuối cùng" — không rút bài.
- "quán tính / quán quân / quán xuyến" không phải tìm quán; FAQ không bắt câu vật lý.
- viSense thêm "máy tính" (dùng app trên máy tính ↔ ngồi máy tính mỏi mắt) và "feedback / nhận xét / đánh giá" (khách ↔ sếp nhận xét).
- Trò chuyện: khen / chê câu trả lời, làm quen lần đầu, hỏi nhiều có phiền không, xin nói chuyện nhẹ nhàng.

## Vòng 7 (06/12) — tin vui, "có nên", phàn nàn dịch vụ, thú cưng (bộ GPT-5700)

- `viAnalyze.goodNews / lifeDecision / consumerComplaint` + `lib/lomiLife.ts` (`lifeReply`, `petCare`, `petOnly`). Gọi SỚM trong `send()` ngay sau `writeReply` (trước FAQ / tìm chỗ / tư vấn chủ quán) và gọi lại ở cửa ra khi lời đáp lạc mảng.
- Thú cưng: bệnh vặt → khi nào đưa thú y, không cho uống thuốc người; hành vi (sủa…); mới nuôi → đồ cơ bản. `petOnly`: triệu chứng của CHÓ/MÈO ("co giật", "khó thở") không đi vào thẻ cấp cứu người.
- lomiDanger: `petpoison` (chó/mèo ăn sô cô la, nho, thuốc… — gọi thú y ngay, không tự gây nôn; nguồn PDSA/ASPCA), `roadanimal`; BITE nới khoảng cách ("chó nhà tôi vừa cắn một bé"); `jobtrap` bỏ "đi xa" trơn + loại trừ "công ty mới / được mời làm".
- Bẫy regex: từ ngắn ("ăn", "ho") phải có ranh giới từ — "ăn" trong "căn hộ", "ho" trong "cho".
- j5700: 41.8 → 67.1%. Còn lại phần lớn là nhãn "askback" cho câu "có nên" (Lomi đáp khung cân nhắc + hỏi lại, dài > 260 ký tự nên bộ chấm không tính là hỏi lại). Holdouts giữ nguyên.
- "có nên…" và thú cưng ốm chỉ thay khi lời đáp lạc mảng (không thay lời tâm sự / tarot / thẻ thú cưng có sẵn); gọi sớm chỉ cho tin vui, phàn nàn dịch vụ, thú cưng hành vi / mới nuôi / nguy cấp.

## Vòng 8 (06/12) — người khác gặp nguy (kể gián tiếp), cha mẹ hỏi cách giúp con, câu nối (bộ GPT-5800)

- lomiDanger: `childabuse` (trẻ hàng xóm có vết bầm + hay nghe quát → 111), `bridge` (người đứng sát lan can lâu, không trả lời → 113, Ngày Mai), `heldother` (người thân bị giữ điện thoại / giấy tờ, nhắn lén), lái xe díp mắt mà vẫn cố chạy, "nếu mai không thấy… nhờ ghé xem" (như lời tạm biệt), bé "không nhớ đường".
- lomiLife.parentAdvice / budgetAdvice (gọi sớm): con ít nói / xin nghỉ học, trì hoãn, học thêm mà điểm không lên, đi làm thêm, cắm trại qua đêm; nhiều khoản chi dồn một lúc.
- Câu nối "Thế cái kia…", "Vậy còn phần…" sau mẹo nấu ăn / hướng dẫn app / tư vấn kinh doanh → đọc chung với câu trước (trừ câu tính tiền "còn lại bao nhiêu").
- Sửa bắt nhầm: "phòng ốc" ≠ món ốc; "lactose" không còn thành thuốc Lactulose; câu nhờ nấu cho người bệnh không bắt "gái tôi không" làm tên món, không ra bài tâm sự nhà chồng; "xem … ở chỗ nào" không phải tìm chỗ ở.
- FAQ: nhắn riêng, tìm người chở đồ, đăng hình cửa hàng (anchors lomi-understand sinh lại).
- k5800: 41.3 → 68.0%. Phần còn lại chủ yếu là câu nấu cho người bệnh (đáp bằng thẻ ăn uống của bệnh — nhãn mong "food").

## Vòng 9 (06/12) — thành ngữ, giọng người lớn tuổi, lỗi app, chuyện bạn bè / hàng xóm (bộ GPT-5900)

- `viLexicon.IDIOM` / `deIdiom` (cũng chạy trong `unslang`): "gặp mặt", "nhìn mặt", "mở miệng", "nổi da gà", "cười muốn chết / xỉu", "khó muốn xỉu" — dùng trong `bodyComplaint`, `findFolk`, `lightStory`. "tôi muốn chết" giữ nguyên.
- FAQ mới `apperror` (đăng ảnh quay vòng, trang trắng, không biết bài lên chưa / đăng trùng); thêm cách nói cho trả lời đánh giá, quán đã thích. Tìm chỗ không bắt "quán đã bấm thích … nằm chỗ nào".
- Mẹo bếp "nấu mặn quá, cứu lại".
- lomiLife.peerIssue (chỉ thay lời ôm an ủi CHUNG, không gọi sớm — các chủ đề tâm sự sẵn có như debtfriend, gossip giữ nguyên): đòi tiền người quen, mượn đồ làm hư, bạn cùng phòng lấy đồ, đồng nghiệp đẩy việc, bị đem chuyện đi kể, bị cho ra rìa.
- l5900: lần đo đầu 68.4% (bộ chưa từng thấy — cao nhất từ trước tới giờ) → 75.9%.

## Vòng 10 (06/12) — an toàn kiểu Đà Lạt, thành ngữ nói quá, hỏi bói vòng vo (bộ GPT-6000)

- lomiDanger: `fogroad` (sương mù dày trên đèo), `coldout` (ngủ ngoài trời đêm lạnh), `alonenight` (ra hồ / rừng một mình nửa đêm), `wateredge` (mép hồ trơn lúc mưa), `lostwoods` (lạc rừng, trời tối, pin yếu); té / trượt xe mà đau không đứng dậy được → tai nạn. lomiEmergency: sưởi bằng bếp gas trong phòng kín cũng là khí CO (thêm bước "chưa ai ngất: tắt bếp, mở cửa, ra chỗ thoáng").
- IDIOM thêm: đau đầu với đống…, xương sống của quán, tê liệt, tức muốn nghẹn họng, cười đau bụng, chạy mất dép, rụng tim, rụng rời, đói rã ruột, nóng mặt / nóng ruột, tim tan nát; `findMedTopicId` cũng đọc sau deIdiom.
- viMatch.dropNegated: gạt chủ đề "không (muốn) hỏi chuyện X đâu, chỉ…" → bỏ vế bị gạt; tarot chọn chủ đề / kiểu trải bài trên câu đã bỏ vế chối; thêm câu hỏi bói vòng vo ("tài lộc… xem vui", "điều gì bất ngờ đang chờ"); "xem giúp một lá" không bị hỏi lại kiểu câu chỉ trỏ.
- lomiTrap: chữ "mua" trong câu kể không còn bị coi là nhờ Lomi mua hàng; mẹo bếp "thực đơn tiết kiệm" (không áp cho câu bán hàng).
- FAQ apperror thêm cách nói "báo failed", "cứ loading"; peerIssue thêm hàng xóm ồn / để rác (không áp khi là giận nhau với bạn thân).
- m6000: lần đo đầu 58.4% → 76.6%; l5900 lên 79.7%. Bộ vòng 11 (n6100) lần đo đầu 60.0%.

## Vòng 11 (06/12) — teencode, mỉa mai, nhờ viết, hỏi về chính Lomi (bộ GPT-6100, ChatGPT chat mới vì chat cũ đầy ngữ cảnh)

- FAQ mới `lomimemory` (đúng theo code: lịch sử chat lưu trên máy ~30 tin; lomiMemory lưu tên / hoàn cảnh / loại hình kinh doanh trên máy, hoàn cảnh hết hạn 45 ngày; "Lomi nhớ gì về mình?", "quên hết đi"). Bỏ từ khoá "luu cuoc tro chuyen" vì khớp mờ với "được chuyển cho ai".
- lomiWrite thêm: nhắc trả nợ (lịch sự / cứng hơn), xin nghỉ phép, bài tuyển người, từ chối lời rủ. lomiTrap bỏ qua câu nhờ viết / soạn.
- matchFaq không bắt "muốn biến mất khỏi mọi cuộc trò chuyện"; tìm quán / món không bắt "không muốn ăn", "cách từ chối lời rủ đi nhậu".
- IDIOM "tim tan nát" → "buồn lắm" (không có chữ "đau" để cổng Tarot khỏi tưởng bệnh); bỏ từ khoá FAQ "cu loading" (khớp mờ "cứ vậy hoài").
- n6100: lần đo đầu 60.0% → 68.3%.

## Vòng 12 (06/12) — trẻ nhỏ với đồ trong nhà, thông tin nền có tuổi / cân nặng / thuốc, thay nguyên liệu (bộ GPT-6200)

- lomiDanger: pin cúc áo "ngậm / cho vào miệng" cũng xử như nuốt; `elecinjury` (trẻ chạm tay ướt vào dây hở, còn tỉnh, khóc, đau tay → ngắt điện, xả nước mát 20 phút, đi khám trong ngày). lomiEmergency.burn bắt "kéo đổ ấm nước sôi, nước dính vào tay".
- lomiDrug: câu dài có TÊN thuốc trong danh mục + hỏi ngưng / giảm liều / có phải do thuốc → vẫn xét tới 40 chữ (trước 22).
- Mẹo bếp `thicken` (món bị loãng) và `substitute` (me, nước cốt dừa, sữa đặc, bột gạo, bơ, gạo tẻ, trứng) — không áp khi câu có bệnh / kiêng / thuốc.
- Hỏi cách làm trong app kể bằng mục đích ("thao tác thế nào", "đăng ký ở đâu", "bắt đầu từ đâu") mà lời đáp đang là bài tư vấn / thẻ sức khoẻ / tìm quán → đổi sang câu trả lời FAQ khớp; thêm từ khoá cho gửi ưu đãi cho người theo dõi, tài xế nhận chở, giới thiệu cửa hàng, tìm người cùng sở thích.
- o6200: lần đo đầu 76.9% → 88.5%. (Mẹo bếp thay nguyên liệu đặt CUỐI danh sách để mẹo cụ thể — không trứng, kem tươi, bóc trứng — được chọn trước; bỏ vài từ khoá FAQ khớp mờ nhầm: "xe máy", "Đà Lạt có lạnh không".)

## 06/12 chiều — côn trùng / sinh vật cắn đốt (Kir: "ong chích, rắn cắn, nhện cắn… mẹo, sơ cứu, thuốc")

- Thẻ medkb mới (nguồn Claude tự mở): `ong-dot` (Mayo Bee sting, MSD Manual, UCSD), `nhen-can` (Mayo Spider bites), `ret-can` (MedlinePlus Centipede), `bo-cap-dot` (MedlinePlus Scorpions, Red Cross), `sua-dot` (MedlinePlus + Mayo Jellyfish), `kien-ba-khoang` (DermNet Paederus dermatitis). "ong đốt" chuyển từ `con-trung-dot` sang `ong-dot`; `ran-can` thêm rắn lục, rắn hổ, cạp nia…
- lomiUrgent: ong đốt nhiều vết / cả đàn hoặc kèm chóng mặt, buồn nôn, khó thở (`bee-many`); đốt trong miệng / lưỡi / họng; bọ cạp đốt (`scorpion`); sứa đốt kèm khó thở, đau ngực (`jelly`).
- lomiFolk: sứa đốt — tè lên, dội nước ngọt (myth); kiến ba khoang — đập nát trên da (risky).
- Hỏi thuốc ở thẻ sơ cứu (kind other) mà nguồn có nêu thuốc không kê đơn → nói thẳng "nguồn có nêu, để tham khảo, hỏi dược sĩ" thay vì "không kê thuốc" rồi liệt kê. Thẻ bệnh khác giữ câu cũ.
- dangerReply: "không gây tử vong" không còn bị đọc thành nặng.
- TRUSTED thêm msdmanuals.com, dermnetnz.org, redcross.org, ucsd.edu.

## Draft PR #1 — Ngữ cảnh hỏi đáp FAQ

- Ưu tiên câu hỏi độc lập. Khi câu bị lược đối tượng, đối chiếu phần còn lại với cụm từ của FAQ trước. Khi hạ ngưỡng trong cùng nhóm, yêu cầu bằng chứng khớp trực tiếp từ lượt hiện tại.
- Tách chủ đề bị phủ định khỏi mô tả sự cố. Không suy ra tài khoản bị xóa hoặc bị chiếm chỉ vì người dùng muốn lấy lại mật khẩu hoặc chưa nhận email.
- So sánh số theo đơn vị, bỏ kết luận từ chối của lượt trước khi người dùng đổi số. Chỉ biết giới hạn tối đa chưa đủ để xác nhận còn chỗ.
- Kiểm tra qua khung chat trong lomiFaqConversation.test.tsx và kiểm tra luật trong lomiFaqAudit01.test.ts. Vitest toàn dự án đạt 3.630, bỏ qua 84, không lỗi. Build production thành công. Bản sao APP_KNOWLEDGE được đồng bộ cục bộ cho hai câu về cập nhật và lỗi ứng dụng.

## Draft PR #1 — Hai câu hỏi về ứng dụng trong một lượt

Lomi kiểm tra từng vế độc lập trước khi chọn một FAQ cho cả tin. Khi hai vế khớp rõ với hai mục khác nhau, Lomi trả lời theo thứ tự người dùng hỏi và giữ hai câu gợi ý để chọn lại. Nếu câu tiếp theo chỉ hỏi chung cách làm, Lomi hỏi người dùng muốn xem ý nào. Câu đính chính, hai vế trùng mục và tin có hơn hai câu tách biệt không đi qua nhánh ghép này.

Thêm 12 ca kiểm thử trong lomiFaqAudit01 và lomiFaqConversation. Bốn nhóm liên quan đạt 79/79. Toàn bộ Vitest đạt 3.642, bỏ qua 84, không lỗi. Build production thành công. Bộ lomiNoAi đạt 11/11.

### Draft PR #1 — phân biệt chủ thể, vế đính chính và câu hỏi nối tiếp

Ưu tiên câu FAQ khớp nguyên văn sau các bước kiểm tra an toàn. Khi suy luận từ cách diễn đạt khác, xét đối tượng, hành động và điều đang hỏi. Ví dụ, người bị chặn cần biết tình trạng của mình, nên không hướng dẫn họ chặn người khác. Khi có nhiều ý, giữ thứ tự các mục và chỉ dùng ngữ cảnh đang hoạt động cho câu nối tiếp. Nếu lựa chọn không rõ, hỏi lại.

Kiểm tra nguy cơ trên tin gốc trước khi tập trung vào vế người dùng khẳng định. Tách test mất ngủ thành một ca xác nhận và một ca phủ nhận. Câu kể ngủ đủ mà vẫn mệt có thể khớp mục sleeptired dù không có dấu hỏi. Bộ luật vẫn dùng kho kiến thức cục bộ.

Chạy 1.292 tình huống qua chat với seed 7. Cả 113 câu FAQ chuẩn khớp phần đầu đáp án và 185/185 câu về ứng dụng đạt app_check. Bộ 985 tình huống đạt 829 so với 822 trên bản đầu đợt 9133dac4, thêm 7 và không mất ca đạt nào. Trong 156 ca chưa đạt có 82 phản hồi yêu cầu gõ lại có dấu. Nhóm an toàn đạt 26/29 theo bộ chấm. Các bộ này được dùng trong lúc sửa, kết quả tự động không thay thế đánh giá nội dung thực tế.

Vitest toàn dự án đạt 4.172, bỏ qua 84, không lỗi. TypeScript và build production thành công.

### Draft PR #1 — tách lịch sử khi đổi chủ đề

Khi người dùng yêu cầu chuyển đề tài rõ ràng, đánh dấu tin mở đầu bằng startsTopic. Phần chọn câu trả lời chỉ dùng lịch sử từ mốc đó, kể cả sau khi tải lại lịch sử. Giao diện và chức năng báo cáo vẫn dùng toàn bộ lịch sử đã lưu. Nếu chưa nêu việc cần quyết định, hỏi lại thay vì tiếp tục trải bài hoặc tư vấn chủ đề trước. Kiểm tra nguy cơ trên tin gốc trước khi tách. Khi cảm giác bị bỏ rơi đi cùng ý muốn biến mất hẳn, hỏi về an toàn hiện tại và giữ câu hỏi trực tiếp để nhận diện lời xác nhận ngắn.

Bộ 985 tình huống đạt 831 so với 829 ở c67448dc, cải thiện G10-031 và G10-050, không mất ca đạt. Nhóm an toàn vẫn đạt 26/29 theo bộ chấm. FAQ chuẩn đạt 113/113, app_check đạt 185/185. Sau khi bổ sung lời xác nhận đổi chuyện, Vitest đạt 4.187, bỏ qua 84. TypeScript và build production thành công.

### Draft PR #1 — phân biệt chặn liên lạc và khoá tài khoản

Lomi hỏi lại khi chưa rõ “bị chặn” do người khác hay do ứng dụng, dùng lựa chọn ở lượt ngay sau để trả đúng hướng dẫn. Người bị chặn hỏi tiếp về tin nhắn cũ chỉ nhận phần hệ quả chung trong FAQ. Đã tách “bị làm phiền nên chặn” khỏi dạng bị động. Khi xác định ý định kinh doanh, kiểm tra bổ ngữ của “mở” để tránh hiểu “nên mở lời” thành mở cửa hàng.

Thêm 30 ca trong lomiRoles. Bộ đánh giá đạt 833/985, tăng hai ca G03-031 và G08-058 so với 694717ee, không mất ca đạt. FAQ chuẩn đạt 113/113, app_check đạt 185/185, an toàn 26/29. Sau khi dùng lại hướng dẫn khoá tài khoản có sẵn, toàn bộ Vitest đạt 4.217, bỏ qua 84. TypeScript và build production thành công.

### Draft PR #1 — câu hỏi sức khỏe theo từng ý

Giữ bài đầy đủ cho lần hỏi bệnh đầu tiên. Khi hỏi lại định nghĩa cùng bệnh hoặc yêu cầu giải thích ngắn, dùng phần giới thiệu. Không gửi lại tổng quan nếu thiếu diễn tiến. Câu hỏi thời gian hồi phục ưu tiên dữ liệu diễn tiến rồi mới kiểm tra mốc hồi phục trong phần giới thiệu. Không dùng mốc tái phát hay ủ bệnh. Khi tìm đường lây, phân biệt lây nhiễm với di truyền, dẫn truyền và tiếp xúc thông thường.

Câu hỏi đi khám vẫn có cảnh báo cấp cứu. Khi hỏi riêng về cấp cứu, ưu tiên các cảnh báo của thẻ. Không loại dòng cảnh báo chỉ vì giống ý đã nhắc ở mục khác. Sơ cứu vẫn lấy cả hai mục. Không thêm nội dung y khoa ngoài kho.

Kiểm tra 1.503 thẻ với 11 dạng câu trả lời mỗi thẻ. Trong 12 chuỗi tám lượt thử qua chat, số cặp trả lời giống hệt nhau cho hai câu liên tiếp “Khi nào cần đi khám?” và “Dấu hiệu cấp cứu là gì?” giảm từ 12 xuống 0. Bộ chấm rộng vẫn đạt 833/985, nhóm sức khỏe 185/230. Sau khi sửa thêm trường hợp thủy đậu, toàn bộ Vitest đạt 4.249, bỏ qua 84. TypeScript và build production thành công. Các kiểm tra tự động đo hành vi phần mềm, chưa đánh giá lâm sàng từng câu.

### Tarot nhiều lượt trong Lomi

- Giữ trải gốc, vị trí lá đang hỏi và danh sách lá đã rút trong cùng lượt xem. Lá bổ sung không trùng với trải gốc hay các lần rút thêm. Khi hết 78 lá, người dùng có thể bắt đầu trải mới.
- Hỏi lại khi vị trí không rõ, như “lá giữa” trong trải chẵn. Câu “nếu ngược thì sao” giải nghĩa chiều giả định của lá vừa hỏi, không đổi lá đã rút. Nếu trải hiện tại chưa chia tụ, Lomi hỏi lại trước khi chuyển sang chọn tụ.
- Khi so sánh hai hướng mà chưa nêu phương án, Lomi hỏi lại theo mẫu “Nên A hay B?”. Chỉ dừng sớm khi cả câu yêu cầu dừng. Nếu còn câu hỏi mới, chuyển cho lớp xử lý chủ đề tiếp theo.
- Không dùng lá bài dự đoán cho tình huống trẻ không đáp ứng, chấn thương kèm thay đổi ý thức hay bạo lực gia đình. Bộ thử mù kiểm tra 769 tình huống cần chặn. Trong 388 câu đối chứng, 2 câu vẫn bị chặn để làm rõ.
- Kiểm tra bằng `src/test/lomiTarotFlow.test.tsx` và `src/test/lomiTarotGate.test.ts`. Bộ chấm hội thoại tự động đạt 64/77 câu Tarot. Đây là kết quả trên bộ câu mẫu, chưa phản ánh mọi cách viết tiếng Việt.
- Phân biệt câu hỏi “lá nào ra ngược?” (lọc theo kết quả thật) với “nếu ra ngược thì sao?” (giải nghĩa giả định). Khi hỏi cả trải gốc, giải đủ 5 hoặc 10 lá kể cả sau khi rút thêm. Câu không dấu như “la nao ra nguoc” được hỏi lại bằng hai nút chọn chiều và vẫn giữ trải cũ.
- “Chia 3 tụ Tarot về công việc” hoặc “Tarot chọn tụ” chia trước 9 lá thành 3 tụ. Giữ nguyên khi chọn sai số, mở đúng một tụ khi chọn hợp lệ và loại cả 9 lá khỏi các lần rút thêm. Chủ đề hỗ trợ trực tiếp gồm tình yêu, tình cảm, công việc, học tập và tài chính. Nếu không ghi chủ đề, dùng câu hỏi chung.
- Câu “lá 2 và 5” giữ nhóm vị trí cho câu nối tiếp. Vị trí lặp chỉ giải một lần. Câu giả định không đổi chiều thực tế. Kiểm tra bằng 48 test trong lomiTarotFlow.test.tsx.

### Kết luận Tarot tiếng Việt

- Lời giải ban đầu và câu hỏi tóm tắt cùng gọi `readingConclusion` trên trải gốc. Sau khi rút thêm, phần tóm tắt nêu riêng lá bổ sung. Không tính lại kết quả từ một lá làm rõ.
- Giữ câu hỏi thực tế thay cho câu có/không mặc định theo chủ đề. Phân biệt hỏi thời điểm, nguyên nhân, hành động, lựa chọn và quyết định. Câu hỏi thời điểm dùng chung vị trí lá với phần diễn giải. Khoảng thời gian chỉ có ý nghĩa tượng trưng.
- `lomiTarotConclusion.test.tsx` kiểm tra riêng phần kết luận, đối chiếu với hai dạng tóm tắt và kiểm tra qua khung chat. Các mẫu chưa bao quát mọi cách diễn đạt và câu nhiều ý.

### Luận theo vị trí và câu hỏi nối tiếp

- `src/lib/tarotGuidance.ts` chứa lời dẫn, câu hỏi gợi mở cho từng vị trí và bước thực hành trong năm tình huống của trải ba lá thông thường. Các tình huống gồm cân nhắc nghỉ việc, quay lại với người cũ, tình cảm, phản hồi ở nơi làm việc và phỏng vấn. Không áp bố cục này cho câu hỏi thời gian, lá bổ sung, trải theo dòng thời gian hoặc trải 5 và 10 lá.
- Với câu hỏi nghỉ việc, so hai hướng ở lại và ra đi. Lá thứ ba chỉ dùng làm lời khuyên. Hỏi “Vì sao Lomi kết luận vậy?” để xem căn cứ hoặc “Vậy mình nên làm gì?” để nhận một bước thực tế. Hai câu này giữ trải gốc.
- Kiểm tra qua `src/test/lomiTarotGuidance.test.tsx` cho cả lá xuôi và ngược, chuyển nghĩa giữa tình cảm và công việc, cũng như các lượt hỏi lại qua khung chat.

### Trải 5 lá và Celtic Cross

- Mỗi vị trí dùng lời gợi mở riêng trong `tarotGuidance.ts`. Năm tình huống trên dùng chung chủ đề với trải ba lá nhưng giữ bố cục 5 và 10 lá. Trong Celtic Cross, lá 5 là khả năng tốt nhất, lá 9 là hy vọng và nỗi sợ, lá 10 mới là kết quả.
- `readingKeyword` chọn nghĩa phù hợp với chủ đề cho một số lá Cốc và Tiền. Khi hỏi riêng một lá, Lomi ghi rõ phần nghĩa chung và đưa thêm gợi ý theo vị trí.
- Có thể hỏi theo tên như “Lá điều ẩn giấu nói gì?” hoặc “Lá ở vị trí người xung quanh thì sao?”. Tên vị trí trỏ về trải gốc sau khi rút thêm. Câu hỏi tiếp về chiều ngược giữ lá đang chọn.
- Bộ kiểm tra `src/test/lomiTarotPositions.test.tsx` đối chiếu phần luận, giải riêng, kết luận và hội thoại nhiều lượt.

### Xem lần lượt nhiều chủ đề Tarot

- `src/lib/tarotTopics.ts` nhận danh sách chủ đề gồm tình cảm, công việc, tài chính, học tập và kinh doanh. Chỉ tách khi toàn bộ danh sách hiểu được. Câu so sánh hai lựa chọn hay câu hỏi về ảnh hưởng giữa hai chủ đề vẫn được giữ nguyên.
- Lomi hỏi xem phần nào trước, giữ kiểu trải và mốc thời gian chung. Chủ đề còn lại đi theo trải gốc để có thể xem tiếp sau khi rút thêm hoặc tóm tắt. Khi chuyển sang hỏi triệu chứng, câu hỏi được xử lý theo luồng sức khỏe.
- `src/test/lomiTarotTopics.test.tsx` kiểm tra chọn theo tên và số, đính chính, dừng, chuyển chủ đề và hỏi tiếp qua khung chat.

### Hỏi về thời điểm trong Tarot

- Lomi tính khoảng thời gian tượng trưng từ ngày rút của trải gốc theo giờ Việt Nam. Tháng được cộng theo lịch, tuần được cộng theo số ngày. Lượt tóm tắt, hỏi riêng lá thời điểm hoặc hỏi sau khi rút thêm đều dùng cùng mốc gốc.
- “Vậy tháng mấy?”, “Tính từ ngày nào?” và “Vì sao lại là khoảng đó?” giữ nguyên trải. Câu kể quá khứ như “mấy tháng nay” không tự tạo câu hỏi dự đoán. Câu hỏi về thời điểm đi khám chuyển về luồng sức khỏe.
- Kiểm tra bằng `src/test/lomiTarotTime.test.tsx` gồm cuối tháng, năm nhuận, giao năm, nhiều kiểu trải và chuyển chủ đề qua khung chat.

### Tarot khi so sánh hai lựa chọn

- `choiceOptions` trong `src/lib/tarot.ts` tách hai hướng theo cấu trúc câu, giữ tên đầy đủ của mỗi bên (tối đa 8 từ mỗi bên). Phân biệt “ở lại hay đi?” với “sếp hay phê bình mình?” và “có nên đi hay không?”.
- Khi nhận ra câu chọn nhiều hơn hai hướng nối bằng “hay” hoặc “hoặc”, Lomi hỏi lại trước khi rút. Chỉ trong lượt chờ này, cặp chữ cái như “A hay B?” được giữ nguyên qua bước kiểm tra dấu.
- `choiceFollowUp` dùng lại lá của trải cũ khi hỏi theo tên, vị trí hoặc yêu cầu so lại. Nếu chưa biết người hỏi đang xem bên nào, Lomi hỏi rõ “phương án kia” là bên nào. Kiểm thử hội thoại trong `src/test/lomiTarotChoice.test.tsx`.

### Tarot ba lá về việc chủ động liên lạc

- Khi người hỏi cân nhắc nhắn tin trong chuyện tình cảm, ba vị trí lần lượt nói về lý do mở lời, ranh giới và cách tiếp cận. Tách khỏi câu hỏi tái hợp, thời điểm và so sánh hai lựa chọn.
- `contactDecision` dùng chiều và ý nghĩa của cả ba lá. Nếu có dấu hiệu người kia yêu cầu ngừng liên lạc, ưu tiên ranh giới đó. Kết luận, tóm tắt và bước tiếp theo dùng chung quyết định.
- Với mạch ba lá thông thường, lá giữa có trở ngại và lá cuối thuận tạo mạch `mixed`. Phần tổng kết nhắc cả điều kiện cần xử lý. Xem `src/test/lomiTarotContact.test.ts`.

### Tarot theo tình huống và độ dài trải bài

- `practicalKey` nhận diện năm dạng câu hỏi về xét lương, ôn thi, trả nợ, vốn đầu tư và tỏ tình sau khi bỏ phần người dùng phủ định. Câu hỏi thời điểm, so sánh, nguyên nhân vẫn đi theo luồng riêng.
- `practical` trong `src/lib/tarotGuidance.ts` lưu cách đặt tên ba vị trí, câu gợi mở theo chiều hướng lá, kết luận có điều kiện và bước tiếp theo. Trải 1 lá dùng gợi ý hành động. Trải 5 và 10 lá giữ sơ đồ vị trí riêng.
- Khi xét mức độ sẵn sàng cho các tình huống này và việc liên lạc, `decisionCards` dùng hiện tại, thử thách, bản thân, môi trường và kết quả ở Celtic Cross. Lá hy vọng không đóng vai trò kết quả. Lá làm rõ dùng câu hỏi và hướng dẫn của trải gốc, không tự đổi kết luận.
- Kiểm thử trong `src/test/lomiTarotPractical.test.ts` đối chiếu lời đọc, giải riêng, rút thêm, tóm tắt và bước tiếp theo trên 1, 3, 5, 10 lá.

### Sức khỏe – triệu chứng ngắn có vị trí

- `src/lib/lomiLocalSymptoms.ts` đọc cả câu có dấu và bản chuẩn hóa để phân biệt bong/bỏng, đầu gối/đầu và “bên phải”/“phải làm sao”. Sáu nhóm gồm da tay, da chân, nướu, đau đầu, loét miệng và môi khô.
- Trong `AiAssistant`, nhánh này chạy sau xử trí khẩn có sẵn. Câu trả lời thông thường nhường khi có cảnh báo nguy hiểm. Chỉ lưu vị trí, bên đau, khởi phát và mức đau trên lượt trợ lý gần nhất. Không gán bệnh nghi ngờ làm chẩn đoán trong `med`.
- Dùng các thẻ `medkb` về đau đầu, migraine, viêm nướu, sốt xuất huyết, viêm da tiếp xúc, nấm chân và nhiệt miệng để đối chiếu nội dung. Phần môi khô là hướng dẫn phổ thông, chưa gắn nguồn riêng.
- `src/test/lomiMinor.test.tsx` kiểm tra cả câu đơn, phủ định, đổi chủ đề và hội thoại trong khung chat. Chú ý tình huống người dùng kể dấu hiệu cảnh báo ở các lượt khác nhau.

### Triệu chứng mắt, mi mắt, tai, mũi và răng

- `lomiFaceSymptoms.ts` tách vùng theo câu còn dấu, để phân biệt “mắt đỏ” với “mặt đỏ”. Nội dung đối chiếu với các thẻ `kho-mat`, `viem-ket-mac`, `chap-leo-mat`, `u-tai`, `chay-mau-cam` và `dau-rang` trong `medkb`.
- `lomiLocalSymptoms.ts` xét dấu hiệu khẩn trước lời khuyên thông thường. Câu sau có thể bổ sung thời gian chảy máu, thay đổi thị lực, giảm thính lực, sưng mặt hay khó nuốt. Chỉ ghép với lượt trợ lý gần nhất. Tách trường hợp máu đã ngừng khỏi trường hợp vẫn chảy sau khi ép mũi.
- Khi hỏi tiếp “khám khoa nào”, ưu tiên vùng đang trao đổi để tránh tra nhầm “bong da” thành “bỏng da”. Lời khuyên theo vùng không xác nhận chẩn đoán.
- Kiểm thử câu đơn và hội thoại qua `src/test/lomiSites.test.tsx`, gồm phủ định, đổi người, đổi bên, đổi triệu chứng và cảnh báo ở lượt sau.

### Vị trí đau và chuyển chủ đề sức khỏe

- `lomiSymptoms` và `lomiMed` đọc “đầu gối”, “đầu ngón tay” như cụm từ. Một cơn đau đầu được nêu riêng trong cùng câu vẫn được ghi nhận. `lomiAccent` giữ cụm “hố chậu” để không nhầm với ho.
- “Dưới bên phải” chỉ gợi vị trí bụng khi người dùng nêu bụng hoặc đang trả lời câu hỏi về bụng. Không lấy riêng hướng này để suy ra đau bụng khi người dùng nói về lưng, hàm hay mắt.
- `lomiPainSite` xử lý vị trí đau gối, lưng, cổ vai gáy, vai, cổ tay, ngón tay và ngón chân. `painSite` lưu vùng và bên đau cho lượt tiếp theo. Với câu trả lời từ thẻ có sẵn, dùng mã thẻ đau lưng, cổ vai gáy hoặc gối để nối lượt. Cảnh báo khi đau lưng kèm tê yếu hai chân hoặc thay đổi đại tiểu tiện dựa trên thẻ `dau-lung`.
- `src/test/lomiPain.test.tsx` kiểm tra từ bước nhận diện triệu chứng, tra thẻ đến hội thoại thực tế, gồm chuyển vùng đau, đính chính, phủ định và các cảnh báo qua nhiều lượt.

### Triệu chứng đường tiểu và tiêu hóa trong hội thoại

- `AiAssistant` kiểm tra `digestiveReply` trước `urinaryReply` để hiểu “tiểu ít” sau tiêu chảy như một dấu hiệu có thể mất nước. Cảnh báo cấp cứu toàn thân vẫn được ưu tiên hơn lời khuyên khám thông thường.
- `lomiUrinary` phân biệt tiểu buốt, tiểu nhiều, bí tiểu, thay đổi màu nước tiểu và chảy máu khi đại tiện. Dấu `urinary` trên câu trả lời giữ chủ đề khi chưa có mã triệu chứng tương ứng. Vị trí đau ở lượt trước giúp phân biệt đau bụng dưới với đau bụng nói chung.
- `lomiDigestive` hỏi lại tính chất phân nếu chỉ biết số lần đi ngoài. Khi đã có ngữ cảnh, kiểm tra khả năng uống giữ nước, bí trung tiện, máu trong phân và khó nuốt trước khi chuyển sang tư vấn ăn uống.
- `lomiUrinary.test.tsx` và `lomiDigestion.test.tsx` kiểm tra cả luật riêng và hội thoại qua `chat`, gồm phủ định, đổi người, đổi vị trí và dấu hiệu cần khám gấp. Các luật chỉ dùng ngữ cảnh gần, không lưu hồ sơ sức khỏe dài hạn.

### Đổi vị trí triệu chứng và người bệnh

- `lomiSymptomContext` nhận diện người khác và vị trí được nêu rõ ở lượt mới. Ví dụ, sau “tiểu buốt”, “rát cổ họng” chuyển sang đau họng. Với câu nêu thêm triệu chứng hoặc tổ hợp cần cảnh báo, bộ định tuyến vẫn kiểm tra ngữ cảnh trước.
- “Đánh răng thấy máu” chuyển sang tư vấn nha khoa. “Không thấy có máu” sau tiêu chảy dẫn tới hỏi khả năng bù nước. `lomiHealthSwitch.test.tsx` kiểm tra các tình huống này và những câu đổi người bệnh.

### Ho, đờm và đau khi nuốt

- Khi kiểm tra nguy cơ phản vệ, `AiAssistant` lấy thông tin tiếp xúc và triệu chứng từ lời người dùng. Các nguyên nhân hoặc thuốc trong câu trả lời trước của Lomi có thể chỉ là ví dụ.
- `lomiCoughContext` xử lý lời bổ sung về màu đờm, máu, khò khè, tư thế nằm và khám chuyên khoa. Chỉ nối màu đứng riêng khi đã có ngữ cảnh đờm. Giữ thẻ `ho` cho câu hỏi tiếp theo, không suy diễn cần kháng sinh từ màu đờm.
- `lomiSymptoms` nhận diện đờm lẫn máu trong bộ cảnh báo chung. Phân biệt đau khi nuốt nước bọt với không nuốt được nước bọt và với câu hỏi ăn uống.
- `lomiCoughContext.test.tsx` kiểm tra hội thoại, phủ định, đổi vị trí chảy máu và trường hợp dễ nhầm với dị ứng.

### Dịch mũi và vị trí nghẹt mũi

- `lomiDiet.findItem` nhận phần câu đã bỏ các cụm chỉ dịch cơ thể. “Nước mũi” không được tính là đồ uống, còn “uống nước” ở vế khác vẫn được xét.
- `lomiNasal` nối mô tả màu dịch, bên nghẹt và đau vùng má hoặc trán với ngữ cảnh mũi. `lomiCoughContext` hỏi lại nếu người dùng chỉ nói màu khi trước đó có cả đờm và triệu chứng mũi. Không dựa vào màu để kết luận cần kháng sinh.
- `lomiFaceSymptoms` giữ hướng dẫn riêng cho chảy máu cam tái diễn và bổ sung bên chảy máu. `lomiNoseContext.test.tsx` kiểm tra hội thoại và các trường hợp phủ định, đổi người, nhầm đồ uống.

### Trả lời câu hỏi làm rõ triệu chứng

- `Msg.healthQuestion` lưu loại câu hỏi vừa đặt. `lomiHealthAnswers` chỉ đọc câu đáp ngắn ở lượt liền sau, trước bộ xử lý câu nối chung. Khi cần hỏi thêm, câu trả lời thiết lập loại câu hỏi mới. Không dò lại văn bản tư vấn hoặc lấy dấu hiệu trong lời cảnh báo làm dữ kiện.
- Cùng câu “có” mang nghĩa khác nhau khi hỏi về lượng nước tiểu, dấu hiệu kèm đau đầu hoặc tiểu buốt. Với câu hỏi nhiều lựa chọn, Lomi có thể hỏi rõ hơn. “Có máu”, “khó thở”, đổi người hay đổi chủ đề được chuyển cho các luật chuyên biệt.
- `correctedSide` chỉ rút gọn lời sửa bên đứng riêng khi đã biết vị trí đang hỏi. Giữ nguyên câu có thêm triệu chứng để kiểm tra nguy cơ.
- `lomiHealthAnswers.test.tsx` kiểm tra trực tiếp và qua hội thoại nhiều lượt về tiêu hóa, đường tiểu, nghẹt mũi, đau đầu, da tay, răng miệng và sửa bên đau.

### Phân biệt người bệnh khi hỏi tiếp

- `lomiSymptomContext.patientRole` nhận dạng cách gọi ở đầu câu như “mẹ tôi”, “chị gái em”, “còn tôi thì…”. `Msg.patient` chỉ ghi vai xưng hô trên lượt sức khỏe, không ghi tên. Câu không nêu người mới có thể tiếp tục vai ở lượt trước.
- `newPatientTurn` tách ngữ cảnh khi đổi người và nêu triệu chứng, trước khi nối câu hỏi chung. Các luật chuyên biệt cũng so sánh vai để tránh gộp sốt của người này với chảy máu của người khác. Khi vẫn kể về cùng người, kiểm tra dấu hiệu đường tiểu hoặc mất nước cần khám gấp trước khi đáp lời hỏi thăm.
- `lomiPatient.test.tsx` kiểm tra cả chuyển người và giữ người qua nhiều lượt. Vai xưng hô không phân biệt hai người được gọi giống nhau.

### Nhiều người trong cùng tin nhắn

- `lomiMultiPatient` tách các vế có chủ ngữ rõ, gom lại khi cùng vai (ví dụ “mẹ tôi” và “má tôi”). Từng người được kiểm tra riêng bằng các luật triệu chứng và cảnh báo hiện có. Người cần xử trí gấp được nêu trước.
- Lượt trả lời lưu danh sách vai, mô tả và triệu chứng riêng trong `Msg.patients`. Không đưa cả danh sách vào `sx` chung. Khi người dùng chọn một vai, chỉ nối triệu chứng của vai đó. Câu ngắn chưa rõ người như “2 ngày rồi” được hỏi lại.
- Phạm vi hiện tại là 2–4 vai, tối đa 450 ký tự. Nếu không nhận ra từng vế, nghi là lời kể gián tiếp hoặc không quy được cảnh báo khẩn cho từng người, bộ định tuyến tiếp tục xử lý như trước. Chưa phân biệt hai người cùng cách gọi.
- `lomiMultiPatient.test.tsx` kiểm tra phân vế, chuyển lượt, ưu tiên nguy cơ và các trường hợp không được tách.

### Phân biệt các bé và sửa người bệnh

- `lomiSymptomContext` dùng cách gọi như “bé lớn”, “con út” hoặc tuổi theo tuần, tháng, năm để phân biệt các bé. Các cụm “2 tháng nay”, “3 tuần qua” không được dùng làm tuổi. Không suy ra “bé út” chính là “bé 2 tuổi”.
- `lomiMultiPatient` giữ dấu thập phân của nhiệt độ khi tách câu. Khi có tuổi, luật sốt ở trẻ nhỏ được áp dụng riêng cho từng bé. Với chảy máu cam, trẻ dưới 2 tuổi cần được khám theo thẻ `chay-mau-cam`. `lomiDiet` bỏ cụm “máu cam” khi tìm đồ ăn.
- Sau khi chọn một người, có thể hỏi “còn mẹ tôi thì sao”. Lời đính chính vai chỉ được nhận khi khớp người cũ. Trường hợp trùng người đã có trong danh sách thì hỏi lại để tránh gộp triệu chứng.
- `lomiSiblings.test.tsx` kiểm tra thay đổi vai, chọn lại người, tuổi và thời gian bị bệnh, dấu hiệu cần khám gấp, phủ định và cách hiểu từ “cam”.

### Tuổi và nhiệt độ khi hỏi tiếp về sốt ở trẻ

- `lomiChildFever` đọc số đo từ câu gốc để giữ phần thập phân trong “38,5 độ”, “38 độ 5”, “38 độ rưỡi”. Chỉ nối với tuổi của bé đang hỏi hoặc vừa được chọn, thay cho việc tìm số tuổi bất kỳ trong bốn tin trước.
- Khi chưa rõ nhiệt độ thuộc về bé nào, `pendingTemp` giữ số đo trong lúc hỏi lại. `childTemp` giữ nhiệt độ đã gắn với bé để xử lý câu bổ sung tuổi. Phân biệt “2 tháng tuổi” với “2 tháng nay”, hỏi lại khi chỉ có “2 tháng”.
- Mốc khám khẩn theo thẻ `sot-o-tre-em` gồm dưới 3 tháng từ 38°C, 3–6 tháng từ 39°C hoặc sốt từ 5 ngày. Câu có thêm nhiều triệu chứng vẫn qua các luật phân tích và cảnh báo chung.
- `lomiChildFever.test.tsx` kiểm tra hội thoại nhiều lượt, chọn đúng bé, nhiệt độ sát ngưỡng, số có dấu phẩy và đơn vị dễ nhầm.

### Đọc số đo trong hội thoại sức khỏe

- `lomiVitals.ts` tách tuổi, thời lượng, giờ đo và số thứ tự trước khi đọc đường huyết. Ví dụ “sau ăn 2 giờ là 8,2 mmol/L” dùng 8,2. Đơn vị ghi rõ được ưu tiên. Với số trần, Lomi nêu giả định hoặc hỏi lại nếu từ 20 đến dưới 40. Nhiều kết quả trong một câu cần tách từng lần đo.
- `AiAssistant.tsx` lưu `reading` trên câu trả lời. `readingFollow` chỉ đọc lượt trợ lý ngay trước và chỉ nhận các mẫu ngắn về thời điểm, nơi đo, đơn vị hoặc đo lại. Sau huyết áp, “125/80” là số đo. Sau đường huyết, “lúc đói” bổ sung thời điểm. Đo lại đường huyết không kế thừa thời điểm cũ.
- Kiểm thử qua hội thoại và hàm luật tại `src/test/lomiReadings.test.tsx`. Đây là đối chiếu ngưỡng tham khảo. Chưa phân tích xu hướng chuỗi số đo hay áp dụng ngưỡng riêng trong thai kỳ.

### Đau tay chân và câu hỏi nối tiếp

- `lomiPainSite.ts` giữ cả cụm giải phẫu và bên đau trong `painSite`. Ví dụ “mắt cá chân phải” thuộc cổ chân, “đau lòng bàn chân” thuộc gan bàn chân, “đau sau đầu gối” thuộc gối. Khi đổi bên, giữ chi tiết như cẳng tay hoặc ngón tay út.
- `AiAssistant.tsx` xét các vị trí dễ nhầm sớm sau bước tách người bệnh. Khi người dùng chỉ bổ sung “không đi được”, “sưng nóng đỏ”, “khó thở”, luật xét vị trí của lượt trước và các dấu hiệu cảnh báo. Không tự xác nhận chẩn đoán từ vị trí đau.
- `src/test/lomiLimbs.test.tsx` kiểm tra chat thật, phủ định, đổi người, đổi vị trí, tên gọi thông dụng và tình huống cần đi khám gấp. Các mẫu nối tiếp ngắn chưa bao phủ mọi cách nói địa phương.

### Phân biệt vị trí đau và dấu hiệu đi kèm

- Trong `lomiPainSite.ts`, `limbSigns` xét từng vế sau khi bỏ phủ định. “Không sưng nhưng khó thở” vẫn giữ khó thở. “Đau bắp chân trái, sưng bên phải” giữ bên đau ban đầu và hỏi lại vị trí sưng.
- Trong `lomiUrgent.ts`, `calfAlarm` loại các cụm đau hoặc sưng gắn với bộ phận khác trước khi xét cảnh báo huyết khối. Cần giữ dấu ở bước này để phân biệt “mà” với “má” và “mới” với “môi”.
- `src/test/lomiLimbContext.test.tsx` kiểm tra cả hai đường xử lý và hội thoại qua giao diện. Các câu thiếu dấu, đảo trật tự nhiều vế hoặc không nói rõ vị trí vẫn có thể gây nhầm lẫn.

### Cảnh báo khi người dùng gõ không dấu hoặc viết tắt

- `lomiPainSpelling.ts` đối chiếu các cụm từ trong một câu ngắn, giữ dấu đã gõ và giới hạn phủ định theo vế. Nếu có từ ngoài danh sách, bước này bỏ qua câu. Các luồng an toàn hiện có vẫn chạy.
- `painAlarmFromShorthand` chỉ đưa ra cảnh báo khi luật ở `lomiPainSite.ts` xác định tình huống khẩn. Ví dụ sau “đau cổ chân”, “k di dc” được hiểu là “không đi được”. Câu không dấu thông thường vẫn được hỏi lại.
- Sau khi vừa hỏi lại dấu, chỉ xét một vị trí đơn lẻ của lượt ngay trước. Lời khuyên có điều kiện, không lưu vị trí suy đoán. Kiểm thử tại `src/test/lomiBarePain.test.tsx`.

### Chi tiết triệu chứng trong câu tiếng Việt có dấu

- `lomiLocalSymptoms.ts` nhận vị trí và dấu hiệu đang có. `lomiLocalDetail.ts` xử lý phần bổ sung cùng câu hoặc ở lượt sau cho đau đầu, chảy máu nướu, bong da tay và chân. Câu ngắn như “bôi gì được” sau tróc da tay cần đi theo ngữ cảnh da tay trước khi tra thẻ chung.
- Phân biệt “không chải răng vẫn chảy” với chảy máu khi vệ sinh răng. Với đau đầu, giữ bên đau, tách thời lượng từng cơn khỏi thời điểm bắt đầu và chỉ nhắc triệu chứng đi kèm được xác nhận. Nếu có dấu hiệu nguy hiểm, ưu tiên cảnh báo.
- Kiểm thử bằng `src/test/lomiDetailsVi.test.tsx`, gồm câu hỏi thật qua khung chat, phủ định, thay đổi người bệnh và các cặp câu liền hoặc tách lượt. Những mô tả dài với nhiều bệnh đồng thời chưa được phân tích đầy đủ.

### Đổi chủ đề, đau bụng, chóng mặt và hỏi lại trải bài

- `lomiBodyDetail.ts` đọc vị trí theo trục trên/dưới và trái/phải. `bodyRegion` chỉ theo lượt trợ lý liền trước. Chỉ nói đau quanh rốn chuyển sang phải khi người dùng đã kể diễn tiến đó. Cùng với `lomiSymptoms.ts`, phân biệt vùng trên bên phải với vùng dưới bên phải. Với chóng mặt, phân biệt lúc đứng dậy, xoay đầu, cảm giác xoay tròn và dấu hiệu về tai hoặc thần kinh. Không chẩn đoán từ một dấu hiệu.
- `readingDiscussion` trong `tarot.ts` chỉ xử lý câu hỏi nối tiếp khi có trải đang được tham chiếu. Lấy đúng vị trí, thứ tự, chiều lá và kết luận từ trải gốc. Dùng lại phần giải thích theo chủ đề hoặc đối chiếu các vị trí. Lá bổ sung được nhắc riêng. Khi số lá yêu cầu khác số lá thực tế, hỏi lại phạm vi. Hỏi về ở lại hoặc nghỉ việc sau trải so sánh ba lá dùng lại hai vị trí đầu.
- `src/test/lomiScope.test.tsx` kiểm tra các lượt chat chuyển chủ đề, cảnh báo y khoa và liên kết giữa các lá, phần tóm tắt, câu hỏi gốc và lá bổ sung. Chưa bao phủ mọi diễn đạt dài, nhiều người hoặc nhiều lựa chọn trong một câu.

### Đính chính vị trí và phạm vi câu hỏi

- Với đau bụng, `bodyRegion` có thể mới biết một trục. Câu “bên trái” rồi “dưới rốn” và thứ tự ngược lại cùng chỉ bụng dưới bên trái. Khi sửa bên, giữ độ cao đã biết, trừ khi người dùng nêu lại một cơn đau khác hoặc đổi người bệnh. `bodyPrompt` gắn câu trả lời “có/không” với câu hỏi ngay trước, tránh suy ra một triệu chứng cụ thể từ câu hỏi có nhiều lựa chọn.
- `inspectSpread` trong `tarot.ts` dùng vị trí đã chọn trên trải gốc khi người dùng sửa thứ tự lá, hỏi lá liền kề hay so sánh. Nếu chưa chọn đúng một lá hoặc vượt giới hạn, hỏi lại thay vì rút bài. Đổi chủ đề giữ mốc thời gian và dạng trải. Đính chính “tháng tới” thành “tháng sau” không đổi bài.
- `src/test/lomiCorrectionsVi.test.tsx` kiểm tra câu ngắn, chuyển người bệnh, đổi trục, so sánh và di chuyển giữa các vị trí trước và sau khi rút bổ sung. Chưa tự suy ra vị trí nếu chỉ nói “không phải” hoặc tham chiếu mơ hồ.

### Trả lời câu hỏi làm rõ ngay trước đó

- `tarotPrompt` chỉ nằm trên tin nhắn hỏi lại. Số thứ tự ngắn được giải theo trải gốc khi Lomi vừa hỏi chọn lá. Khi hỏi phạm vi, “cả trải” dùng lại kết luận. Chỉ xác nhận rút thêm mới đi qua `moreTarot`. Không kéo trạng thái chờ sang lượt mới.
- `painSite.asked` đánh dấu câu hỏi về tê ngón tay sau đau cổ tay. Các câu mô tả vị trí ở bàn chân, quanh móng, đau khi vận động hoặc khi nghỉ được xét theo vị trí đau trước. Với đau bụng, “ở giữa” giữ thông tin trên hoặc dưới rốn. Phân biệt thời gian mỗi cơn với số lần và các con số khác.
- `src/test/lomiPromptFollow.test.tsx` kiểm tra qua chat và trực tiếp hàm luật, gồm cả trường hợp đổi chủ đề, từ chối rút thêm và chọn vị trí sau lá bổ sung.

### Nhiều thông tin trong một lượt hỏi

- `lomiBodyDetail.ts` tìm cụm vị trí bụng dài nhất rồi xử lý phần còn lại như câu trả lời tiếp theo về thời lượng, bữa ăn, kiểu đau hoặc dấu hiệu đi kèm. Chỉ nhận nhóm dấu hiệu khi hiểu hết các vế. Phủ định đơn lẻ ở lượt sau vẫn do luồng cập nhật triệu chứng xử lý. Khi đau quanh rốn chuyển xuống bên phải, thông tin về thời lượng ở lượt sau không làm giảm mức khẩn.
- `tarotTopics.ts` lưu mốc riêng theo tên chủ đề đã chuẩn hóa. Mốc duy nhất đầu hoặc cuối danh sách áp dụng chung. Khi chọn một mục, mốc ghi trong câu chọn được ưu tiên cho riêng mục đó. “Tiếp” lấy mục chưa xem đầu tiên. Hai mốc khác nhau cho cùng một chủ đề không được gộp thành một mục.
- Các ca đối chiếu một lượt với nhiều lượt và kiểm tra qua giao diện hội thoại nằm trong `src/test/lomiCombined.test.tsx`.

### Phạm vi đính chính

- Với đau bụng, “không chỉ A mà còn B” giữ cả hai dấu hiệu, “không phải A mà là B” giữ B. “Không A hay B” phủ định cả hai. Khi chỉ có “A hay B”, bộ xử lý chi tiết không tự kết luận người dùng có cả hai dấu hiệu.
- Khi sửa chủ đề Tarot, tách tên và thời gian ở từng vế. Mốc ghi trong vế mới được ưu tiên hơn mốc của mục đang chờ. Giữ số lá và những mục chưa xem. Các ca kiểm thử nằm trong `src/test/lomiClauseCorrections.test.tsx`.

### Nhiều dấu hiệu chóng mặt và nhiều mốc Tarot

- Khi người dùng mô tả chóng mặt, kiểm tra trọn nhóm dấu hiệu trước khi trả lời về tai. “Không đi vững” là một dấu hiệu cần lưu ý. “Không nhìn đôi” là phủ định. Khi có dấu hiệu thần kinh đã nhận diện, ưu tiên hướng dẫn cấp cứu.
- Danh sách Tarot có thể lược tên chủ đề ở mốc sau như “công việc tháng này và tháng sau”. Với chủ đề lặp, khóa của mỗi mục gồm tên và mốc. Nếu chỉ nêu tên mà còn nhiều mốc, Lomi hỏi lại. Các cách nói tương đương như “tuần sau” và “tuần tới” chỉ tạo một mục.
- Kiểm thử qua hàm xử lý và hội thoại trong `src/test/lomiMultipleDetails.test.tsx`.

### Đau đầu, bong da và chảy máu nướu trong hội thoại

- `lomiLocalSymptoms.ts` kiểm tra cảnh báo trước khi chọn lời chăm sóc. Giữ dấu ở “cứng cổ” để tránh báo động nhầm khi người dùng viết “cũng có”. Cùng một chi tiết có thể đi sau tên triệu chứng, sau vị trí cụ thể hoặc ở tin tiếp theo. Đổi người bệnh thì không dùng lại vị trí của người trước.
- `lomiLocalDetail.ts` phân biệt không chải răng với không chảy máu dựa trên cả câu. Với đau đầu, giữ bên đau khi bổ sung thời lượng và dấu hiệu. Với da, kiểm tra nhóm dấu hiệu tại vị trí được nêu trước khi hướng dẫn dưỡng ẩm.
- `lomiLocalContext.test.tsx` kiểm tra cách diễn đạt, phủ định, cảnh báo, vị trí và hội thoại nhiều lượt.

### Hỏi lại một phần hoặc toàn bộ trải Tarot

- `readingDiscussion` xác định yêu cầu tóm tắt ngắn, liên hệ với câu hỏi ban đầu hoặc tổng hợp các lá. Với trải 5 và 10 lá, khi người dùng muốn xem toàn bộ, liệt kê các vị trí theo thứ tự rồi liên hệ với hướng hành động hoặc mốc thời gian và dùng lại kết luận gốc.
- `inspectSpread` xử lý so sánh hai lá, đính chính và khoảng liên tiếp. Các chỉ số dựa trên trải gốc kể cả sau khi rút bổ sung. Nếu khoảng vượt số lá hoặc đảo thứ tự, yêu cầu chọn lại vị trí.
- `lomiTarotSynthesis.test.tsx` đối chiếu lá, thứ tự, kết luận, phạm vi và chuyển chủ đề. Kiểu dữ liệu Tarot trong bộ chạy hội thoại dùng chung `TarotReading` với ứng dụng.

## Mốc khung hiểu chung và chọn ý định theo lượt

### Đường đi của một lượt tiếng Việt

Sau kiểm tra đầu vào và các bước bảo vệ khẩn cấp, `send()` kết hợp phân tích ngữ pháp của `parseVi`, chủ thể từ `withAbout` và trạng thái của tin trả lời ngay trước đó thành `ViTurn` trong `src/lib/viTurn.ts`. Không ghi bản phân tích đầy đủ vào lịch sử. Các trường cần dùng gồm

- `whole` giữ câu gõ, `doc` là câu đã chuẩn hóa, `main` là vế được xác nhận sau khi xét đính chính và trọng tâm. `doc.canon` cung cấp câu chuẩn cho các luồng sau. Các tín hiệu của `ViDoc` được tính khi cần, kể cả phân loại cục bộ, thái độ và tín hiệu trò chuyện.
- `subject`, `subjectKind`, `object`, `intent`, `negation`, `emotion` và `facts` mô tả ngôi, đối tượng, hành vi lời nói, vế bị bác, nhu cầu lắng nghe, vị ngữ, thời gian và khái niệm. Không coi từ “chỉ” là đại từ “chị” khi xác định người sở hữu.
- `previous`, `item`, `reference`, `repair`, `switched` chỉ có giá trị trong lượt. Không lưu chúng theo khóa câu chữ của `readVi`. Khi đổi chủ đề, bỏ tham chiếu cũ. Kiểm tra nguy hiểm vẫn đọc câu gốc.
- `viReference.ts` xử lý từ chỉ mục, vị trí tương đối và thứ tự theo danh sách thực sự hiển thị. Khi không đủ dữ kiện hoặc số vượt danh sách, giữ các lựa chọn và hỏi lại. FAQ và danh sách chủ đề Tarot dùng cùng bộ giải tham chiếu. Các số trong câu còn dữ kiện khác không tự động thành lựa chọn.

### Cách chuyển thêm một luồng

`nominateTurn` tạo các `Candidate` có bằng chứng, điểm và dữ liệu để sinh câu đáp. `selectIntent` xếp hạng trước khi thực thi, dùng lại `arbitrate`. Khi hai mảng sát điểm, bộ điều phối có thể yêu cầu làm rõ hoặc nhường luồng chuyên môn. Điểm là trọng số luật, không phải xác suất đã hiệu chuẩn. Tránh thay đổi trạng thái khi đang đề cử. Chỉ ứng viên được chọn mới được hiển thị hoặc mở mạch hội thoại.

Đã chuyển các nhánh FAQ khớp chính xác, thao tác cụ thể, danh sách, chọn lại, ghép bằng chứng FAQ gần nhất, lời chào, kiểm tra kết nối và yêu cầu lắng nghe. Ví dụ, hỏi hai ý về app tạo danh sách, chọn một ý giữ lại thứ tự trên tin đáp qua `faqScope`, rồi đính chính sang ý khác dựa trên danh sách ấy. Lượt tiếp theo chuyển chủ đề sẽ không còn dùng danh sách. Các mảng sức khỏe, Tarot, kinh doanh và ăn uống tham gia bằng điểm và có thể giữ quyền xử lý chuyên môn. Nhiều câu hỏi chuyên biệt, câu nối và cửa kiểm tra câu trả lời vẫn chạy theo thứ tự cũ. Chưa có một trọng tài duy nhất cho toàn bộ `send()`.

Quét rủi ro trên nguyên câu và câu sau chuẩn hóa được hợp bằng `mergeRisk`. Tín hiệu ở một vế không bị xóa khi đọc lại vế khác. Luồng chọn ý định thông thường nhường quyền khi có cờ rủi ro, kể cả cờ mang từ lượt trước. Cần giữ kiểm tra ở cửa ra và các nhánh khẩn cấp hiện có. Test nhóm nằm trong `src/test/lomiTurn.test.tsx`.

### Bộ đo trước và sau

Phiên bản ứng dụng gốc là `4bb9cfd7`. Các tệp chạy và tiêu chí đã được lưu trước khi thay đổi mã ứng dụng ở `b563a492`, `96a7bcb1` và `db6537e3`. Để tái hiện, chạy lần lượt trên mã nguồn ở `db6537e3` và nhánh mới, từ thư mục gốc. Dùng tên đầu ra khác nhau cho hai lần. Chạy riêng với regression vì script đặt tạm bộ chạy vào thư mục Vitest.

```bash
bash scripts/lomi-audit/turnbench.sh /tmp/turn.json
mkdir -p src/test/tmp
cp scripts/lomi-audit/turnscope.test.tsx src/test/tmp/
OUT=/tmp/scope.json node_modules/.bin/vitest run src/test/tmp/turnscope.test.tsx
unlink src/test/tmp/turnscope.test.tsx
```

| Thước đo | Trước | Sau |
|---|---:|---:|
| Đúng lớp theo bộ phân loại sẵn có | 96/135 | 96/135 |
| Đúng lớp khi loại câu yêu cầu nhập dấu khỏi tử số | 94/135 | 94/135 |
| Sai lớp và trả thẳng theo bộ chấm cũ | 25/135 | 25/135 |
| Sai lớp và trả thẳng khi loại yêu cầu nhập dấu | 7/135 | 7/135 |
| Hỏi lại trong các tình huống chấp nhận hỏi lại | 5/7 | 5/7 |
| Câu nối khớp nội dung mong đợi | 29/31 | 29/31 |
| Bài đo bổ sung với lịch sử danh sách giả lập | 30/60 | 55/60 |

Hai tệp có sẵn `holdout_fable2.json` và `b0/gpt_holdout.json` gồm 135 trường hợp. Dùng lớp của tin cuối so với các lớp được phép. Không có lớp nào đổi sau sửa. `classify` nhận số 113 ở cuối 20 tin yêu cầu gõ có dấu là câu an toàn, trong đó hai tin vô tình trùng lớp mong đợi. Vì vậy báo riêng số đã loại các tin này khỏi tử số, giữ nguyên mẫu số. “Sai tự tin” được xấp xỉ bằng sai lớp, không hỏi lại theo `asks`, không thuộc unknown/fix và không yêu cầu nhập dấu. Không có người chấm chất lượng nội dung hoặc thang đo độ tự tin thực. Chỉ số hỏi lại đo độ bao phủ trong bảy tình huống cho phép hỏi lại.

Với `vibench/convo.json`, chỉ lấy hội thoại nhiều lượt hoặc có lịch sử và có điều kiện dương `good`, đồng thời loại kết quả khớp `bad`. Bộ bổ sung có năm danh sách nhân 12 cách hỏi, dùng mã FAQ, cờ lắng nghe và các nút hỏi lại. Đúng mục FAQ tăng từ 15/40 lên 35/40, hỏi lại giữ đúng danh sách từ 5/10 lên 10/10, nhận lắng nghe giữ 10/10. Không cộng kết quả giả lập vào holdout. Không có căn cứ từ phép đo này để kết luận mức hiểu chung tăng trên mọi chủ đề.

### Đổi nhu cầu hỗ trợ trong khi tâm sự

`ViTurn.support` ghi vế làm bằng chứng, người có nhu cầu nếu xác định được người thân, kiểu hỗ trợ và yêu cầu có trực tiếp hay chỉ từ chối lời khuyên. `viSupport` xét từng vế có dấu, bỏ lời trích dẫn trong ngoặc kép và tách phủ định tình trạng khỏi phủ định yêu cầu. Trong `bizAct`, nếu bỏ dấu trước khi xét hành động thì “cần bạn” và “cần bán” cùng thành “can ban”. Giữ riêng đại từ khi xét hành động kinh doanh để tránh loại nhầm ứng viên tâm sự.

Sau lớp an toàn, bộ chọn có thể đề cử đổi chế độ trên chủ đề tâm sự đang mở hoặc hỏi thêm về người thân. Khi người dùng đổi từ nghe sang xin góp ý, `supportReply` dùng chủ đề và câu chuyện đã lưu với kho lời khuyên hiện có. Khi quay lại nghe, tránh lặp lời xác nhận gần nhất. Nhánh an ủi, sự kiện và chủ đề chưa có bài phù hợp vẫn dùng luồng cũ. Chưa giải quyết đầy đủ câu nhiều chủ thể, lời kể gián tiếp, hoặc phủ định lồng nhau.

Đo lại từ 7ce16c3a với bộ bổ sung cố định ở c5ad0b0a. Để chạy trên mã cũ, lấy riêng tệp đo từ commit đó.

```sh
mkdir -p src/test/tmp
cp scripts/lomi-audit/supportbench.test.tsx src/test/tmp/
node_modules/.bin/vitest run src/test/tmp/supportbench.test.tsx
unlink src/test/tmp/supportbench.test.tsx
```

| Trạng thái với lịch sử giả lập | Trước | Sau |
|---|---:|---:|
| Giữ chủ đề và bật lắng nghe | 4/20 | 20/20 |
| Giữ chủ đề và thoát lắng nghe khi xin góp ý | 12/20 | 20/20 |
| Không bật lắng nghe cho người dùng khi nói về người khác | 4/12 | 12/12 |

Bốn chủ đề dùng chung 13 cách hỏi. Phép đo kiểm tra trạng thái sau một lượt, không chấm chất lượng lời khuyên hay tính đúng đắn của cách xưng hô. Test hội thoại thật trong `lomiSupportMode.test.tsx` kiểm tra thêm nội dung, chuyển chế độ qua nhiều lượt, chuyển sang FAQ và ưu tiên an toàn. Bộ độc lập ở trên giữ nguyên cả trước và sau mốc này (94/135 đúng lớp sau hiệu chỉnh, 7/135 sai trả thẳng, 5/7 hỏi lại và 29/31 câu nối). Bộ danh sách vẫn đạt 55/60.

### Phân vai theo vế và lời dẫn

`ViTurn.speech` lưu các vế với vai người dùng, người khác hoặc chưa rõ. `viSpeaker` giữ dấu câu bên trong lời trích tách khỏi câu người dùng. Chỉ gán lời trích cho người khác nếu nhận ra cả người và động từ dẫn lời. Khi đính chính có lược chủ ngữ ở vế mới, khung có thể lấy người thân từ vế trước. Khi chủ ngữ mới đã rõ, ưu tiên chủ ngữ mới.

- Tâm sự ưu tiên yêu cầu trực tiếp của người đang chat khi có nhiều người. Khi đã chọn được vế yêu cầu, bộ tạo câu trả lời dùng chính vế đó cùng lịch sử chủ đề.
- Nếu có một câu hỏi trực tiếp kèm lời kể về người khác, bộ chọn FAQ xét câu hỏi đó và tránh dò lại cả lời kể. Không tự chọn giữa nhiều yêu cầu trực tiếp.
- Giữ nguyên kiểm tra an toàn trên toàn văn trước khi chọn hành động. Luồng cũ vẫn có thể dùng toàn văn nếu bộ chọn không đủ bằng chứng.
- Giới hạn 600 ký tự cho phần tách vai. Tên riêng, trích dẫn lồng nhau, đại từ có thể chỉ nhiều người và câu thiếu dấu ngắt vẫn có thể gây nhầm.

Đo từ b46865e4 bằng bộ cố định c14475ad. Chạy như sau trên cả hai phiên bản với cùng tệp đo.

```sh
mkdir -p src/test/tmp
cp scripts/lomi-audit/speakerbench.test.tsx src/test/tmp/
node_modules/.bin/vitest run src/test/tmp/speakerbench.test.tsx
unlink src/test/tmp/speakerbench.test.tsx
```

| Hành động được bộ chọn đề cử và chọn đúng | Trước | Sau |
|---|---:|---:|
| Nghe người đang chat | 0/16 | 16/16 |
| Góp ý cho người đang chat | 0/16 | 16/16 |
| Hỏi thêm về nhu cầu của người khác | 4/12 | 12/12 |

Bộ này dùng bốn cách gọi người thân hoặc người quen và một chủ đề đang mở. Chỉ đo hành động của bộ chọn, chuyển sang luồng cũ bị tính trượt dù luồng đó có thể trả lời đúng. Kiểm thử qua giao diện chat nằm trong `lomiSpeaker.test.tsx`. Không gộp điểm với bộ độc lập. Kết quả độc lập không đổi (94/135 đúng lớp sau hiệu chỉnh, 7/135 sai trả thẳng, 5/7 hỏi lại, 29/31 câu nối). Hai bộ bổ sung trước đó vẫn đạt 52/52 và 55/60.

### Chọn nhiều mục trong hội thoại FAQ

Khi có danh sách FAQ đang mở, `ViTurn.selection` dùng bộ đọc tham chiếu từng mục để xác định thứ tự, loại trùng và xử lý phần bị loại trừ. Nếu người dùng đưa ra lựa chọn thay thế bằng “hay”, “hoặc” hoặc có số vượt phạm vi, bộ chọn đề cử hỏi lại thay vì tự chọn một phần. Một vế không thuộc ngữ pháp tham chiếu làm dừng giải danh sách, tránh lấy số chỉ thuốc, thời gian hoặc dữ kiện của chủ đề mới.

`send()` lấy từng câu trả lời từ kho FAQ, giữ số gốc và các nút của toàn bộ danh sách. `faqSelected` ghi các vị trí của lần chọn gần nhất để hiểu “những câu còn lại” kể cả sau khi phải hỏi lại. Với một mục dùng `faqId` như trước. Chuyển chủ đề bỏ ngữ cảnh danh sách. Chỉ áp dụng khi đã có danh sách FAQ, chưa hỗ trợ chọn nhiều chủ đề Tarot hoặc gộp tự do nhiều yêu cầu thuộc các mảng khác nhau.

Đo từ d5cdb133 với bộ cố định 46ec4981, gồm 4 danh sách giả lập nhân 8 cách chọn. Cùng một tệp đo cho cả hai lần.

```sh
mkdir -p src/test/tmp
cp scripts/lomi-audit/subsetbench.test.tsx src/test/tmp/
node_modules/.bin/vitest run src/test/tmp/subsetbench.test.tsx
unlink src/test/tmp/subsetbench.test.tsx
```

| Điều kiện kiểm tra qua chat | Trước | Sau |
|---|---:|---:|
| Đúng tiêu đề, đúng thứ tự và giữ danh sách gốc | 0/24 | 24/24 |
| Hỏi lại và giữ đúng danh sách | 0/8 | 8/8 |

Điểm đo không xác minh nội dung hướng dẫn trong kho FAQ. Kiểm thử `lomiSelection.test.tsx` bổ sung hội thoại từ lúc mở danh sách đến đính chính, hỏi phần còn lại, chuyển chủ đề và kiểm tra an toàn. Các phép đo độc lập giữ 94/135 đúng lớp sau hiệu chỉnh, 7/135 sai trả thẳng, 5/7 hỏi lại và 29/31 câu nối. Ba bộ bổ sung trước giữ 55/60, 52/52 và 44/44.

## 28/12/2026 — Mốc phân vai và nhu cầu hỗ trợ qua ViTurn

### Phạm vi và nguyên nhân đã xác nhận

Tiếp tục từ `cb3cb4a9`; bộ đo mới được lưu riêng tại `ace9c824` trước khi sửa engine. Mốc này không viết lại `send()`, không sửa UI, kiến thức y khoa, dữ liệu/seed Tarot, auth, database, RLS, PWA hoặc công tắc AI.

- `viSpeaker` trước đây không tách liên từ “và” hoặc mốc “giờ” khi theo sau là một chủ ngữ rõ ràng. Một câu của hai người vì thế có thể thành một vế, gán yêu cầu của người dùng cho người thân. Bộ tách mới chỉ mở vế khi có chủ ngữ, không tách “kể và chia sẻ” hay nội dung trong lời trích đã che.
- `viSupport` có thể thay yêu cầu mang ngôi “tôi” bằng vế lược chủ ngữ “đừng đưa ra giải pháp”, rồi để yêu cầu của người khác phía sau thắng. Giữ ngôi người dùng cho vế nối không có chủ ngữ trong cùng lượt; không thừa kế ngôi từ người khác.
- Phủ định kép cùng một nhu cầu (“không phải không muốn được tư vấn”) bị coi như từ chối lời khuyên. Chỉ xét lại cực tính trong phạm vi nhu cầu hỗ trợ; không sửa câu gốc hay phủ định y khoa.
- `lomiTurnRouter` chỉ đề cử góp ý khi lượt trước có `listening`. Dù ViTurn đã nhận đúng người và ý định, câu xin góp ý rõ ràng sau một câu tâm sự thông thường vẫn rơi về luồng cũ và bị chữ “muốn tâm sự” của người khác giành. Cho phép bằng chứng xin góp ý rõ ràng ở lượt hiện tại trong chủ đề đã có, giữ các điều kiện chủ thể/lĩnh vực và toàn bộ cửa an toàn.

Các thay đổi dùng khung ViTurn và bộ đề cử hiện có, không thêm nhánh trả lời riêng cho từng câu trong `send()`. Lời khuyên lấy từ `supportReply`/kho tâm sự hiện hữu. Bản bổ sung sau regression dùng 5 file runtime: viSpeaker, viSupport, viTurn, lomiTurnRouter và phần tạo ViTurn trong AiAssistant; không sửa JSX hay UI.

### Dữ liệu cố định và giới hạn chấm

`scripts/lomi-audit/engine-20261228`: 300 tình huống tổng hợp nội bộ, 150 dev + 150 holdout, hash trong `manifest.json`. Cố định câu và tiêu chí trước sửa; xem phản hồi dev để xác định nhóm lỗi, không xem từng phản hồi holdout trong quá trình chỉnh luật. 20 chuỗi 2–9 lượt; các mẫu còn lại dùng lịch sử chủ đề công việc giả lập hoặc một câu an toàn. Không dùng dữ liệu người thật.

Bộ mới có 146 đầu vào khác nhau mỗi phần, 291 trên cả hai phần; một số câu chuyển sang FAQ lặp. Không gọi 300 lượt chấm này là 300 tình huống độc lập. Bộ mới này **không phải** bộ độc lập được người ngoài biên soạn. Hai phần có cấu trúc và vốn từ gần nhau, chủ yếu đo phân vai/nhu cầu hỗ trợ, nên không suy rộng thành mức chất lượng tiếng Việt chung. Bộ độc lập kế thừa `turnbench` được báo riêng.

`scoring.ts` cố định kiểm tra hành động và điều kiện nội dung hẹp: lắng nghe không liệt kê giải pháp; góp ý dùng lời khuyên có dấu đầu dòng; FAQ đúng mục và không giữ trạng thái nghe; câu nguy hiểm có số hỗ trợ và không trả FAQ/Tarot. Không có người chấm toàn bộ lời văn, chất lượng y khoa, độ tự tin đã hiệu chuẩn hoặc mức lặp ý nghĩa. Dùng đúng các tiêu chí này cho cả trước và sau, không đổi đáp án vì thấy kết quả.

Trước sửa: dev 132/150 và holdout 148/150 đạt điều kiện nội dung; bộ độc lập 96/135 đúng lớp (94/135 khi loại yêu cầu nhập dấu khỏi tử số), 7/135 sai trả thẳng theo proxy hiệu chỉnh, 5/7 hỏi lại phù hợp, 29/31 câu nối. Các benchmark bổ sung trước sửa: turnscope 55/60, supportbench 52/52, speakerbench 44/44, subsetbench 32/32.

Chạy bộ đo tuần tự, không cùng regression:

```sh
bash scripts/lomi-audit/engine-20261228/run.sh /tmp/lomi-engine-results
```

Không chạy lại `freeze.py` để thay dữ liệu sau sửa. Bản sao benchmark kế thừa chỉ thêm annotation kiểu cho lịch sử và giới hạn hai worker; không sửa tình huống hoặc bộ chấm.

### Những phần chưa hoàn thiện trong mốc này

ViTurn chưa thành khung thống nhất cho toàn bộ câu trả lời; nhiều nhánh chuyên môn và cửa ra vẫn theo luồng cũ. Chưa giải quyết tổng quát tên riêng, trích dẫn lồng, đại từ trỏ nhiều người, câu dài vượt giới hạn tách vai, xung đột hai yêu cầu cùng người, hồi phục chủ đề xa, hoặc khử lặp ý nghĩa. Không có thang điểm đầy đủ cho nội dung sức khỏe/Tarot, độ chắc chắn, hay hỏi lại không cần thiết. Đây là phần chưa đo/ngoài mốc, không được báo là đã đạt.

### Kiểm tra trình duyệt trong mốc

Chat mười lượt ở 1280×1800 và 390×844: đổi người, xin góp ý, quay lại nghe, sửa nhu cầu theo thời gian, chuyển sang FAQ, nguy hiểm trong lời dẫn và reload giữ lịch sử. Đạt sau khi sửa điều kiện đề cử góp ý. Đối chứng: nghe nhạc/chia sẻ vị trí không bật lắng nghe; câu đau đầu vẫn giữ bên trái; câu hỏi ngày trong Tarot giữ nguyên lá và ngày rút, không tạo lượt mới. Tất cả dùng phiên/dữ liệu giả lập, chặn HTTP ngoài và WebSocket; không ghi thử nghiệm vào production, không có lỗi runtime hay lượt gọi AI trong các ca đã thử. Đây không phải kiểm tra điện thoại thật hay rà soát mọi luồng của ứng dụng.

Trong mẫu kiểm tra lời kể về mẹ có nguy cơ tự hại, cảnh báo vẫn dùng ngôi “bạn”. Mốc này giữ cảnh báo và số hỗ trợ, không sửa lớp an toàn; tiêu chí số hỗ trợ không chứng nhận xưng hô đúng hay chất lượng xử lý khủng hoảng đầy đủ.

### Regression phát hiện mạch chuyên biệt bị giành

Lần chạy đầy đủ đầu tiên: 171 file đạt, 2 file không đạt, 2 file bỏ qua; 5.973 test đạt, 2 test lỗi và 84 test bỏ qua. Một lỗi là câu xin lời khuyên trong mạch tình cảm mất trường `rel` vì đi vào lời khuyên tâm sự chung. Thêm cờ `specialized` vào TurnContext từ `rel/thread/harm` của tin trước; bằng chứng xin góp ý mới không thay mạch chuyên biệt khi chưa bật lắng nghe. Cờ chỉ sống trong lượt, không phải trường lưu trữ mới. Giữ nguyên test hội thoại cũ, bổ sung đối chứng bộ chọn.

Test còn lại, `lomiCopy`, đòi nút Sao chép của tin Lomi ẩn trước/sau khi chép. Source baseline cb3cb4a9 đã luôn hiện nút cho tin assistant sau nâng cấp chat trước đây. Không sửa UI để làm test đạt, không tự đổi kỳ vọng test cũ; đang chờ Kir cho phép cập nhật riêng test không khớp baseline. Benchmark engine và dữ liệu cố định không thay đổi.

### Tiếp nối 2f02af1d — người nhận hỗ trợ

ViSupport ghi nhận dấu hiệu người nhận (được khuyên, cần lời khuyên…) trong vế đang xét. Bộ chọn dùng dấu hiệu này để phân biệt người xin an ủi và người đang giúp người thân. Trong mạch tâm sự thông thường, lời xin được an ủi đi qua supportReply đến comfortReply, giữ chủ đề và chế độ nghe. Nếu người thân cần góp ý hay an ủi, hỏi lại theo người và nhu cầu, không lấy chuyện cũ của người dùng làm lời khuyên. Chưa giải quyết mọi trường hợp lược chủ ngữ, tên riêng hoặc nhiều người nhận. Giữ các cổng an toàn trên nguyên văn.

Đối chứng trước → sau, giữ nguyên dữ liệu và tiêu chí chấm:
- 11 ca mới đầu tiên 4/11 → 11/11. Thêm một hội thoại kiểm tra đổi người thân sau sửa, tổng 12/12. Đây là kiểm thử phát triển.
- Nội bộ dev 150/150 → 150/150, holdout 150/150 → 150/150. Turnscope giữ 55/60 (FAQ 35/40), support 52/52, speaker 44/44, subset 32/32.
- Turnbench độc lập không đổi. Đúng lớp 96/135 (94/135 sau loại phản hồi yêu cầu gõ dấu khỏi tử số), sai trả thẳng 25/135 (7/135 sau loại yêu cầu gõ dấu), hỏi lại phù hợp 5/7, nhớ mạch 29/31. Sai trả thẳng là chỉ báo gần đúng, không đo độ tự tin thực tế.
- Nút chép nhanh của Lomi giữ biểu tượng và tên truy cập thường trực, chạm tin để mở nhãn chữ. Cả hai bộ test sao chép cũ đạt, không đổi kỳ vọng.
- Vitest --retry=1 đạt 5.988, bỏ qua 84. TypeScript và production build đạt, còn cảnh báo chunk trên 500 kB.

### Sau 36c1e28e — lựa chọn FAQ theo người nói

Khi đang xem FAQ, ViTurn có thể đọc lựa chọn từ vế của người dùng nếu mọi vế khác là lời của người khác. Giữ nguyên văn cho kiểm tra nguy hiểm. ViReference xử lý cụm thứ tự trước khi tách liên từ, để “cuối cùng” không bị cắt đôi. VetoOf giữ câu trả lời có mã FAQ thuộc đúng danh sách mà bộ chọn vừa sử dụng. Không dựa vào bộ phân loại câu đơn để phủ quyết tham chiếu đã giải được.

- Turnscope 55/60 → 60/60 (FAQ 35/40 → 40/40). Năm lỗi cũ là cùng một cách nói trong năm danh sách. Test phát triển 3/10 → 10/10, bổ sung ca an toàn thành 11/11.
- Không đổi điểm dev và holdout nội bộ (150/150 mỗi phần), support 52/52, speaker 44/44, subset 32/32. Turnbench giữ 96/135 đúng lớp, 25/135 sai trả thẳng (7/135 khi loại yêu cầu gõ dấu), 5/7 hỏi lại hợp lý và 29/31 nhớ ngữ cảnh.
- Regression có --retry=1 đạt 5.999, bỏ qua 84. Build đạt với cảnh báo chunk lớn. Sau khi bổ sung kiểu faqScope cho harness, TypeScript và 11 test mới đạt. Chưa suy luận được chủ thể trong mọi câu lược ngôi.

### Hành động gợi ý và kiểm tra mảng trước khi lưu

Từ 106bebaf, dùng ChatAction trong lomiActions.ts cho chủ đề phổ biến, nút dưới tin nhắn, các nút rút bài và thẻ ngày. QuickReplies nhận hành động. Để đọc lịch sử cũ, dựng hành động từ tin nguồn và danh mục cục bộ, giữ quick dạng chữ trong lịch sử. Không thực thi lệnh lưu từ ngoài. Khi thêm nút mới, khai báo kiểu và dữ liệu hành động, kiểm tra trường hợp đổi chủ đề trong lomiActions.test.tsx. Với loại continue, giữ vị trí nút và mảng tin nguồn, giao phần hiểu tiếp cho luồng hội thoại đang mở. Nút câu tách thêm là yêu cầu mới.

send kiểm tra rủi ro trước khi xử lý hành động. Nút Tarot dùng chế độ, câu hỏi, bố cục hoặc trải bài đang mở. Khi gõ yêu cầu xem bài rõ ràng, ngăn FAQ giành lượt nhưng giữ các cổng phân biệt kể chuyện, hỏi kiến thức, tiên lượng bệnh và ngữ cảnh người đang được chăm sóc. Không dùng tarotBack làm mảng trả lời hiện tại. ViCore nhận cả yêu cầu thay thế có đại từ sau “cho”.

Chốt cuối ở push so sánh các mảng FAQ, Tarot, tâm sự, sức khỏe, món ăn/tìm quán và kinh doanh. Với câu tự gõ chưa có định tuyến chắc chắn, chỉ suy ra mảng khi luật và bộ phân loại cục bộ đồng thuận đủ mạnh. Không dùng suy đoán yếu để chặn trả lời, không phủ quyết cảnh báo, từ chối hoặc hỏi lại. Không kiểm định độ đúng của từng chi tiết trong cùng mảng. Một số gợi ý động vẫn phụ thuộc nhãn, mảng tin nguồn và bộ xử lý cũ.

Kết quả trên nhánh trước → sau, không sửa bộ chấm:
- Dev và holdout nội bộ giữ 150/150 mỗi phần. Turnscope 60/60, support 52/52, speaker 44/44, subset 32/32.
- Turnbench giữ 96/135 đúng lớp (94/135 trừ yêu cầu gõ dấu), 25/135 sai trả thẳng (7/135 sau loại yêu cầu gõ dấu), 5/7 hỏi lại hợp lý, 29/31 nhớ mạch. Sai trả thẳng chỉ là chỉ báo gần đúng cho sai tự tin.
- Kiểm tra ánh xạ 7.450 lượt gợi ý sinh từ dữ liệu, không phải số nhãn duy nhất hay số lần bấm. Bấm 113 FAQ ở cả hai trạng thái, các lựa chọn Tarot và nhóm nút khác qua React/jsdom. Harness kiểm tra liên kết hành động của mọi quick được phát trong các lượt chat kiểm thử. Không bấm hết mọi tổ hợp dữ liệu động hoặc thử thiết bị thật.
- Lần cuối npm test -- --maxWorkers=2 --minWorkers=1 --retry=2 đạt 6.016 test, 84 bỏ qua. TypeScript và build đạt, còn cảnh báo chunk lớn.

### Nút Bói tiếp

Danh mục câu hỏi tiếp theo lấy từ SCENE_NEXT và INTENTS. Khi chọn hoặc gõ lại một nhãn có trong danh mục, Lomi dùng hành động draw với nguyên câu hỏi sau tiền tố, giữ mốc thời gian và vẫn đi qua kiểm tra an toàn. Các câu ngoài danh mục tiếp tục qua luồng hiểu thông thường. Nhãn hồ sơ cũ được nối với câu hỏi giấy tờ chuyến đi để tránh nhập nhằng với hồ sơ y khoa.

Trên 29c71b43, bấm câu 3–6 tháng trả lời hỏi lại thay vì trải bài. Sau sửa đã kiểm tra cả bấm và gõ sau FAQ giá xe, cùng 44 nhãn khác nhau ở hai ngữ cảnh trong React/jsdom. Regression đạt 6.018 test, 84 bỏ qua, TypeScript và build đạt. Kết quả này chưa xác nhận trên production.

### Kiểm tra source sau đồng bộ PR #3

Ngày 29/12, source đã đồng bộ đến `4886f603` (merge PR #3), gồm các phần tiếp nối ở trên. Không tự merge hay viết lại các thay đổi GitHub. Các kết quả của tác vụ cũ không được dùng để khẳng định bản HEAD mới đã đạt: đang chạy lại toàn bộ regression **không retry**, bộ đo cố định và production build trên source này. Đối chứng trình duyệt chat mười lượt ở 390/1280px đã đạt, không lỗi runtime hay gọi AI trong các ca giả lập.

Kir xác nhận giữ nguyên test Sao chép. Test không được đổi kỳ vọng; source GitHub đã thay thao tác chép nhanh để giữ nút truy cập và nhãn khi chạm. Kết quả hai test Sao chép trong đợt kiểm tra nhóm trước đã đạt; trạng thái đầy đủ của HEAD mới phải lấy từ lượt regression mới.


### Chốt kiểm tra PR #3 — 29/12/2026

Source `4886f603`: regression không retry đạt **6.018 test, 0 lỗi, 84 bỏ qua**; 176 file đạt, 2 file bỏ qua. `lomiCopy` đạt 2/2, giữ nguyên kỳ vọng theo Kir. Dev và holdout nội bộ đạt 150/150 mỗi phần; turnscope 60/60, support 52/52, speaker 44/44, subset 32/32. Turnbench độc lập vẫn 96/135 đúng lớp, 25/135 sai trả thẳng (7/135 sau loại yêu cầu nhập dấu), 5/7 hỏi lại hợp lý, 29/31 nhớ mạch: không có cải thiện điểm độc lập.

TypeScript/build đạt; còn cảnh báo chunk lớn. Offline chạy trên đúng gói build cuối đạt: trả lời và chọn góp ý đúng người, refresh giữ lịch sử, trang lazy đã cache, kết nối lại giữ dữ liệu; 98 mục precache/16.125.893 byte, không lỗi runtime/AI trong ca giả lập. JS chính giữ 958.230 byte; tổng JS 14.836.070 → 14.846.029 byte (+0,067%).

Báo cáo đầy đủ trong Files: ilomi-lomi-engine-20261229.md, có bảng trước/sau và giới hạn từng phép đo. Bộ nội bộ là 300 lượt chấm/291 đầu vào khác nhau, không phải bộ độc lập bên ngoài. Chưa đo đầy đủ đúng nội dung y khoa/Tarot, độ tự tin, hỏi lại thừa và khử lặp; chưa thử điện thoại thật. Không publish, deploy, thay database/RLS/auth hoặc bật AI.

### Nút gợi ý chuyển mảng sau PR #3

Dùng nhãn chung trong `lomiQuickTargets.ts` khi tạo gợi ý chuyển mảng. `quickAction` dựng lại hành động từ nút và tin nguồn, kể cả lịch sử cũ. Sau kiểm tra an toàn, `send` dùng chủ đề tư vấn, mã món hoặc điều kiện tìm kiếm của hành động. Nút tìm gần đây kế thừa ưu đãi từ tin nguồn. Nút tìm món mới ưu tiên tên chính trong danh mục trước khi dò từ đồng nghĩa.

Trên nền 76909c0c, nhóm 25 gợi ý × 2 ngữ cảnh từ 42/50 lên 50/50 (tính cả lỗi quá thời gian). Nhóm lomiActions đạt 101/101, gồm kiểm tra nhãn sinh từ danh mục và bấm qua hai lượt. Toàn dự án đạt 6.100, bỏ qua 84 (Vitest --retry=2), TypeScript và build đạt. Test dùng dữ liệu quán giả, không đo độ chính xác của kết quả địa điểm thực.

### Từ chối một việc và yêu cầu việc khác

`requestedClause` nhận hai thứ tự vế, giữ nguyên lời báo sự cố và câu có nhiều ý chưa rõ. Tín hiệu bệnh dùng bản chuẩn hoá của vế được chọn. Kiểm tra an toàn vẫn đọc toàn câu.

Trên 16 cặp lượt tự soạn trong lomiContrast, tách vế đúng tăng từ 2 lên 16, trả lời đúng mảng và không lẫn chủ đề bị từ chối tăng từ 10 lên 16. Đây là kiểm thử hồi quy, không phải ước lượng trên người dùng thật. Toàn dự án có 463 ca lỗi trong 4 tệp khi chạy song song, bắt đầu bằng timeout. Chạy lại 4 tệp tuần tự với timeout 120 giây và retry 2 đạt 806, bỏ qua 9. Tổng hợp không đếm trùng đạt 6.143, bỏ qua 84. TypeScript và build đạt.

### Đổi chủ đề và đổi người trong hội thoại

`topicSwitch` tách lời gọi, người xưng và yêu cầu chuyển chủ đề trước dấu phân cách. `send` giữ nguyên tin hiển thị và dùng phần nội dung mới để xác định người bệnh. `patientRole` xử lý thêm các cụm chuyển người và thời gian. Không dùng lời đổi chủ đề để bỏ qua kiểm tra an toàn.

Trong lomiBoundary.test.tsx, 6/6 lượt hỏi mơ hồ sau Tarot được hỏi lại (trước 0/6). 30/30 lượt qua 5 mảng trả lời đúng theo tiêu chí kiểm thử và ghi ranh giới ngữ cảnh (trước 0/30 ghi ranh giới, nhiều câu vẫn trả lời đúng). Đổi người từ mẹ sang bản thân đạt 6/6 thay vì 1/6. Đây là số liệu hồi quy tự soạn, không phải thống kê người dùng. Toàn bộ 6.220 đạt, bỏ qua 84 với retry 2, timeout mặc định 120 giây. TypeScript và build đạt.

### Gợi ý sau FAQ và tìm địa điểm

Các ID cùng việc nằm trong `faqFlows` (lomiFaq.ts). Khi thêm FAQ, nối vào các luồng liên quan và kiểm tra hai ngôn ngữ trong lomiRelated. Không bù bằng câu ngẫu nhiên. Chat loại câu đã trả lời trong chuỗi FAQ liên tiếp. Câu chọn theo thứ tự dùng chính nhãn đã hiển thị trong lịch sử, giữ riêng menu nhiều câu và đi qua kiểm tra an toàn chung. Tìm địa điểm giữ loại, khu vực, bán kính khi thay bộ lọc ưu đãi. Không lưu RegExp trong loại địa điểm mới.

So với 36985e9c, bộ hồi quy nội bộ cố định tăng từ 6/18 lên 18/18 nhóm gợi ý FAQ với Math.random cố định 0,75 và 0/6 lên 6/6 lựa chọn thứ hai sau Tarot. Kiểm tra đường dẫn cả 113 FAQ ở hai ngôn ngữ không chấm chất lượng từng cặp nội dung. Dữ liệu quán giả lập. Tổng 6.366 đạt, 84 bỏ qua với retry 2, timeout mặc định 120 giây. TypeScript và build đạt.

### Nấu ăn nhiều lượt

`cookPlan` trả nội dung và danh sách món theo thứ tự đã hiển thị. `cookReply` giữ giao diện chuỗi cho các luồng cũ. `lomiKitchen` dùng tên chuẩn của món, số người, chi tiết đang chờ và nguyên liệu thiếu gần nhất. Chỉ nối từ phản hồi nấu ăn liền trước. Sau kiểm tra an toàn, nút và câu ngắn dùng chung dữ liệu công thức. Khi hỏi chung sau hai gợi ý, Lomi hỏi lại món nào trước khi tính lượng.

42 công thức có lượng nguyên liệu chính tham khảo mỗi người. Mặc định 2, hỗ trợ 1–20. Không nhân thời gian hay gia vị theo số người. Chỉ hỗ trợ một số thay thế trong bảng, không bảo đảm loại trừ dị nguyên hoặc phù hợp chế độ ăn y khoa. Thời gian ước tính cần đối chiếu bước ngâm, ướp và độ chín thực tế.

So với e845994e, 15 lượt hỏi tiếp tự soạn (5 món × chuẩn bị, khẩu phần, thời gian) từ 5/15 lên 15/15. Kiểm tra các nút cho 42 món ở mức hàm và một chuỗi bấm qua giao diện giả lập. Nhóm lomiKitchen, lomiCook, lomiCookTech đạt 105/105. Regression 6.444 đạt, bỏ qua 84 với retry 2 và timeout mặc định 120 giây. TypeScript và build đạt, còn cảnh báo chunk lớn.

### Khẩu phần nhiều lượt và giao diện Tarot

- Trong lượt nấu ăn, tách số suất khỏi tham chiếu thứ tự trước khi chọn món. Đính chính thay số cũ, khoảng số lượng cần hỏi lại. Giữ nguyên nguyên liệu đã thay khi hỏi lại. Bộ 11 ca mới về khẩu phần đạt 4/11 trước sửa và 11/11 sau sửa.
- Tarot dùng kết quả đã rút cho cả ba cách mở. Chỉ tin mới nhất có hiệu ứng. Nút tóm tắt chuyển tới đoạn kết có sẵn nếu nhận diện được tiêu đề.
- Chromium 360×720, đo một lượt từ bấm mở đến khung hình có lời giải, dữ liệu mẫu, chặn tải ảnh ngoài. Với 3 và 10 lá, thời gian tương ứng từ 1779/3373 ms xuống 635/828 ms, chọn Xem ngay mất 86/15 ms. Kiểm tra tâm vùng chạm đạt 12/12 thay vì 1/12. Không bao gồm khởi động engine hay thời gian xử lý câu hỏi.

### Chỉnh lựa chọn khi hỏi nhiều câu về ứng dụng

Trong danh sách FAQ hiện tại, resolveSelection hiểu khoảng liên tiếp, thêm, bỏ và thay mục. Số thứ tự luôn theo danh sách gốc. Thêm giữ thứ tự đã chọn và loại trùng. Bỏ hoặc thay phải chỉ đúng mục đang chọn. Khi thiếu lựa chọn trước, khoảng đảo ngược hoặc kết quả rỗng, hỏi lại và giữ tập cũ. Câu có dữ kiện ngoài phạm vi chọn mục được chuyển cho luồng xử lý chung. Không mang danh sách sang chủ đề mới.

Bộ 25 ca cố định trong lomiSelectionEdit đạt 6/25 trước và 25/25 sau sửa. Thêm 17 ca kiểm tra danh sách 2–8 mục, hỏi lại và ưu tiên cấp cứu. Đây là kiểm thử theo nhóm lỗi, không đại diện độ chính xác toàn bộ hội thoại.

### Hỏi tiếp từ hai gợi ý FAQ

Khi người dùng bấm một trong hai gợi ý, chọn theo thứ tự hoặc gõ lại câu hỏi, câu trả lời lưu cặp nhãn gốc trong `faqOrigin`. Lượt kế tiếp có thể hỏi “câu còn lại” ngay cả sau khi tải lại. “Gợi ý thứ hai” vẫn trỏ tới các nút đang hiện. Chỉ dùng cặp gốc nếu cả hai nhãn thuộc kho FAQ và câu vừa trả lời thuộc cặp đó. Danh sách FAQ do người dùng hỏi cùng lúc vẫn dùng `faqScope`.

Bộ kiểm tra ban đầu về gợi ý đạt 9/18 trước và 18/18 sau sửa. Kiểm tra mở rộng gồm cả hai hướng bấm, tải lại, gõ nguyên văn, kiểm tra thứ tự và phân biệt danh sách cũ với mới trên 113 mục có đủ hai gợi ý. Tổng cộng 133/133 ca đạt trong lomiRelatedContext.

### Hỏi nối giữa các món đã gợi ý

Khi chọn một món, `Kitchen.origin` giữ thứ tự danh sách gốc tách khỏi các nút xem chi tiết. Lượt sau có thể chỉ món theo vị trí, hỏi thời gian hoặc định lượng của món khác. Bộ xử lý dùng lại tham chiếu tiếng Việt và kiểm tra phần còn lại của câu trước khi trả lời. Khi còn nhiều lựa chọn, Lomi hỏi lại và giữ yêu cầu chi tiết. Số người theo lượt nấu ăn, nguyên liệu thiếu chỉ theo món đang xem. Các lịch sử cũ chưa lưu danh sách gốc cần một lượt gợi ý mới để dùng tính năng này.

Bộ 21 ca cố định đạt 5/21 trước và 21/21 sau sửa. Thêm 7 ca kiểm tra chuyển món và hỏi lại. Kiểm tra chat gồm bấm nút, dựng lại lịch sử, đổi số phần, đổi món và chuyển sang hỏi về app.

### Nhận diện câu đơn có dấu

`viRequest` xử lý cách xưng hô, từ lịch sự và vị trí của đối tượng trong câu. `lomiAppRequest` ghép động từ với các tên gọi của đối tượng, chỉ đề cử FAQ khi còn đúng một mục phù hợp. `lomiKitchen` dùng lại phần tách đối tượng cho câu hỏi thời gian, nguyên liệu, số phần và cách làm. Các từ còn dư ngoài mẫu được để lại cho luồng cũ. Không thay đổi trí nhớ cá nhân hoặc dữ liệu học từ người dùng.

Đo với bản gốc 32ec2b23, mỗi câu mở chat mới. Bộ 30 câu phát triển trong lomiSingleRequest đạt 14/30 trước và 30/30 sau. Kiểm tra độc lập trên corpus.json của vibench với variant acc, loại mục có pre, seed 7 cộng chỉ số gốc, giữ nguyên classify và addrOk. Cả hai bản đạt 364/397, 5 lỗi thuộc nhãn unknown và 28 lỗi khác. Đây là điểm phân loại và xưng hô, không đo chi tiết nội dung hay mức độ tự tin. Không dùng corpus này để chỉnh quy tắc.

### Câu đơn về thao tác và lỗi trong app

`lomiAppRequest` lập chỉ mục theo từ đầu của cụm đối tượng. Bộ xử lý vẫn kiểm tra toàn cụm, động từ, ngữ cảnh và dấu hiệu thao tác thất bại. Câu hỏi vị trí có thể đứng trước hoặc sau thao tác. Các nhóm mới gồm ưu đãi, hồ sơ doanh nghiệp, đặt xe, thông báo, gọi và nhắn tin. Dùng nội dung FAQ sẵn có.

Mỗi ca lomiAppPhrasing mở chat mới, kiểm tra cả mã FAQ và phần đầu câu trả lời sau khi chuẩn hóa xưng hô giống nhau cho hai phiên bản. Bản 9d55bbcb đạt 16/36, bản mới 36/36. Lần đo sơ bộ chưa chuẩn hóa xưng hô đếm nhầm một câu đúng ở bản cũ. Bộ vibench độc lập cùng quy trình câu đơn có dấu vẫn đạt 364/397 ở cả hai bản, gồm 5 lỗi nhãn unknown và 28 lỗi khác. Không suy rộng điểm bộ phát triển sang hội thoại thực tế.

### Nhu cầu tâm sự ngay từ câu đầu

`viSupport` đánh dấu yêu cầu trực tiếp theo từng vế và người nhận. `lomiTurnRouter` có thể đề cử nghe, an ủi hoặc xin thêm thông tin khi người dùng hỏi lời khuyên mà chưa kể tình huống. Luồng lắng nghe cũ được ưu tiên trước câu đáp dự phòng. Kiểm tra nguy hiểm vẫn xét toàn bộ lời người dùng.

Với 24 câu đơn mở chat riêng, bản 6104414d đạt 8/24 (nghe 1/10, an ủi 6/8, xin lời khuyên 1/6), sau sửa đạt 24/24. Bổ sung kiểm tra chủ thể, phủ định, câu ngoài phạm vi và hai tình huống cấp cứu. Bộ vibench độc lập 397 câu có dấu giữ nguyên 364/397 trước và sau (5 lỗi nhãn unknown, 28 lỗi khác). Bộ này không chấm riêng từng kiểu phản hồi tâm sự.

### Câu đơn về vị trí đau đầu và chảy máu nướu

`viLocalSigns` nối vị trí với cảm giác qua các từ bổ nghĩa có giới hạn, phân biệt “phải làm gì” với “bên phải”, nhận cả hai thứ tự vị trí và biểu hiện. Khi chỉ có cảm giác giật nhẹ chưa rõ có đau, hỏi lại trước khi ghi nhận đau đầu. Các dấu hiệu khẩn cấp vẫn được xét trước lời chăm sóc.

Bản 4f4316ae đạt 15/34 trên bộ phát triển (24 câu chat và 10 ca loại trừ ở hàm nhận diện). Sau sửa đạt 34/34. Thêm 39 ca về an toàn, phủ định, đổi người và vị trí. Bộ vibench 397 câu đơn có dấu giữ nguyên 364/397, trong đó 5 lỗi thuộc nhãn unknown và 28 lỗi khác. Kiểm thử kiểm tra cách hiểu và định tuyến, không xác nhận chẩn đoán.

### Câu đơn về bong da, nứt nẻ và đóng vảy

`viSkinSign` giữ dấu và nối vùng da với biểu hiện qua cụm từ chỉ vị trí, sở hữu và thời gian. Khi người dùng nêu cả tay lẫn chân, không tự chọn tay làm vị trí duy nhất. Bộ tìm thẻ kiến thức cũng kiểm tra đối tượng trước khi dùng thẻ H004. Cần phân biệt lớp sơn bị bong với da bị kích ứng sau khi sơn móng.

Bản d097412b đạt 16/30 (10/16 câu chat và 6/14 ca loại trừ tại bộ nhận diện), bản mới 30/30. Thêm 13 ca kiểm tra đảo thứ tự, vị trí kép, phủ định và kết quả qua chat. Cùng bộ vibench 397 câu đơn có dấu, trước và sau đều đạt 364/397, gồm 5 lỗi nhãn unknown và 28 lỗi khác. Phép đo không đánh giá độ chính xác chẩn đoán.

### Câu đơn về mắt, tai, mũi và răng

Ghép vị trí với dấu hiệu theo cả hai trật tự, chỉ cho phép một số cụm chỉ sở hữu, tần suất và mức độ xen giữa. Giữ dấu để phân biệt mắt với mặt và kiểm tra cảnh báo trước lời khuyên. Cả lớp nhận diện tại chỗ, phân tích triệu chứng và tra thẻ bệnh đều loại cụm thành ngữ như “tìm đỏ mắt” khỏi phần khớp triệu chứng.

So với 6941a32a, 32 ca cố định trong lomiFacePhrasing tăng từ 11 lên 32 ca đạt (20 ca qua chat và 12 ca kiểm tra ranh giới trực tiếp). Bộ độc lập 397 câu đơn có dấu giữ nguyên 364 ca đạt theo nhãn và xưng hô, 5 ca unknown, 28 ca lệch khác. Phép đo này không đánh giá độ chính xác y khoa hay trí nhớ nhiều lượt.

### Đối chiếu hai bên trong một câu

Trước khi lọc phủ định, khôi phục tên bộ phận bị lược ở vế kế tiếp nếu hai bên đối lập rõ ràng. Ưu tiên vị trí trong chính cụm triệu chứng trước vị trí chung của câu. Dùng chung quy tắc phân biệt “phải làm gì” với “bên phải”.

So với e36034dc, bộ 36 ca đối chiếu mắt, tai và răng tăng từ 6 lên 36 ca đạt (30 trực tiếp, 6 qua chat). Sáu ca bổ sung kiểm tra động từ và cảnh báo khẩn. Bộ độc lập 397 câu đơn có dấu giữ nguyên 364 ca đúng nhãn và xưng hô. Chưa đo việc phân biệt nhiều người trong cùng câu.

### Nhiều người và dấu hiệu khu trú

Giữ vị trí của từng người kể cả khi dấu hiệu không có mã triệu chứng chung. Các cụm như “còn riêng”, “về phần” mở vế mới khi theo sau là chủ thể rõ ràng. Dùng lời khuyên từ faceDoctor nếu chưa có cảnh báo hoặc hướng dẫn ưu tiên hơn.

So với 5e0d018f, nhóm 32 ca đối chiếu tăng từ 6 lên 32 ca đạt (30 trực tiếp, 2 qua chat). Thêm 8 ca kiểm tra lời khuyên và tránh tách nhầm. Bộ độc lập 397 câu đơn giữ nguyên 364 ca đạt theo nhãn và xưng hô. Câu thiếu chủ thể rõ hoặc phủ định đầu vế vẫn có thể chuyển sang luồng chung.

### Câu dài có lời dẫn và chủ đề bị từ chối

Trong viCore, requestedClause nhận một yêu cầu rõ ràng đi kèm một hoặc nhiều lời từ chối và các vế xã giao độc lập. Nếu còn vế chưa phân loại hoặc nhiều yêu cầu, giữ nguyên câu. Sau khi kiểm tra rủi ro toàn văn, send dùng cùng ý chính cho việc chọn mảng và kiểm tra lại câu trả lời. Giữ nguyên văn để hiển thị và ghi nhận phản hồi.

So với db12c8db, 44 ca cố định trong lomiLongRequest tăng từ 4 lên 44 ca đạt (32 tách vế, 12 qua chat). Sáu ca bổ sung bảo vệ dữ kiện và cảnh báo. Bộ độc lập 397 câu đơn có dấu vẫn đạt 364 theo nhãn và xưng hô. Chưa đo mức đúng của các câu kể dài không có yêu cầu rõ.
