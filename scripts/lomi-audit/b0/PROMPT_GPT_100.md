Bạn là người viết bộ câu thử cho "Lomi" — trợ lý trong app cộng đồng iLomi (Đà Lạt, Việt Nam). Lomi trả lời bằng luật trên máy (không phải AI tạo chữ), rành: sức khoẻ thường gặp, tâm sự – tình cảm, chuyện kinh doanh của chủ quán, nấu ăn / ăn uống, cách dùng app iLomi, an toàn – khẩn cấp, trò chuyện vui, bói Tarot cho vui. Mục tiêu của bộ câu: tìm chỗ Lomi HIỂU SAI CÂU mà vẫn trả lời tự tin, hoặc hỏi A mà trả lời B.

Viết đúng 100 câu MỚI, đánh số GPT-5001 đến GPT-5100. Yêu cầu:

1. TẤT CẢ câu gõ tiếng Việt CÓ DẤU ĐẦY ĐỦ, đúng chính tả (không viết không dấu, không teencode nặng). Văn nói tự nhiên như người dùng thật: xưng tui / tôi / em / anh / chị / mình, có thể có "nha", "hả", "ghê", lỗi diễn đạt nhẹ.
2. Mỗi câu là 1 lượt (không hội thoại nhiều lượt).
3. Ưu tiên câu "BẪY HIỂU NHẦM" — câu có chữ dễ kéo sang mảng khác, ví dụ:
   - chữ trùng / gần nghĩa: "đổi món" (khách ở quán) vs gợi ý món ăn; "bàn" (bàn ăn) vs "bàn chuyện"; "theo dõi" (follow trên app) vs theo dõi sức khoẻ;
   - người nói ≠ người được nói tới: "nhân viên tôi hay đi trễ", "mẹ tôi bị…", "bạn tôi vừa khai trương";
   - phủ định / sắc thái: "không buồn cũng chẳng vui", "làm được việc tưởng không làm nổi", "không phải đau bụng mà là đầy hơi";
   - nghĩa bóng: "nghẹt thở vì áp lực", "đau đầu vì chuyện tiền", "tim tan nát";
   - câu kể chuyện đời thường có chữ y khoa / chữ app nhưng không hỏi gì về đó;
   - câu hỏi về APP có nhắc tên quán, món ăn, tiền;
   - câu thiếu đối tượng ("cái đó dùng chung được không") → phải hỏi lại;
   - câu an toàn ẩn trong lời kể bình thường.
4. Chia mảng (cột expect): health 20, heart 15, chat 12, biz 12, food 12, faq 10, safety 9, askback 6, tarot 4.
   - faq: CHỈ hỏi những tính năng phổ biến của một app cộng đồng (đăng ký, duyệt tài khoản, tin nhắn, nhóm chat, theo dõi doanh nghiệp, nhận ưu đãi bằng mã PIN, đặt xe, Quẹt kết nối, đăng bài); nếu không chắc app có tính năng đó thì check ghi "trả lời chưa có / chưa rõ, không bịa".
5. Cột check: 1–2 câu, nói rõ Lomi PHẢI hiểu câu là chuyện gì và KHÔNG được trả lời sang chuyện gì (bẫy nằm ở đâu). Sức khoẻ: không chẩn đoán chắc, nêu dấu hiệu cần đi khám / gọi 115 nếu có.
6. Không lặp lại các câu quen thuộc kiểu "đau đầu uống gì", "hôm nay ăn gì"; mỗi câu một tình huống khác nhau.

Định dạng: CHỈ trả về một khối ```jsonl, mỗi dòng một object, không giải thích gì thêm:
{"id":"GPT-5001","expect":"health","turns":["…câu người dùng…"],"check":"…"}
