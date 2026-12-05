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
