# Project Rules — iLomi

## Bất biến (không bao giờ vi phạm)
1. Tên app luôn là "iLomi" (đổi từ "Liên Minh Liên Doanh" ngày 30/10/2026 theo yêu cầu của Kir) — không đổi, không viết tắt, không dịch, ở bất kỳ đâu (code, UI, metadata, docs). Khẩu hiệu "Một cộng đồng – Nhiều giá trị" giữ nguyên.
2. 9 loại hình doanh nghiệp là cố định (food, service, stay, travel, creator, freelance, broker, shopping, other — "shopping" thêm ngày 01/08) — không thêm, bớt, đổi tên key hay label.
3. Không bật lại auto-approve cho business hoặc member — admin duyệt tay.
4. Không đổi cơ chế auth username+password / email giả @lienminh.local.
5. Không đổi route paths, tên component, tên file, tên bảng/cột DB trừ khi được yêu cầu rõ ràng.

## Phạm vi thay đổi
6. Chỉ sửa đúng những file liên quan trực tiếp đến yêu cầu. Không "tiện tay" refactor, đổi format, xóa comment, hay tối ưu file khác.
7. Giữ nguyên mọi tính năng không được nhắc đến. Nếu thay đổi có nguy cơ ảnh hưởng tính năng khác, phải nêu rõ TRƯỚC khi làm.
8. Tái sử dụng pattern sẵn có: shadcn/ui, React Query, useAuth() (isAdmin, isApproved).

## Quy ước code
9. UI mới: tiếng Việt, theme emerald→blue (gradient-brand).
10. Notification mới phải có target_id + target_type hợp lệ và điều hướng được. Messaging dùng Inbox toàn cục hiện có.
11. Thay đổi DB: migration SQL rõ ràng, kèm RLS policy cho bảng mới. Không nới lỏng RLS hiện có.
12. Mutation nhạy cảm của admin đi qua edge function, không gọi trực tiếp từ client.

## Sau khi sửa
13. Build không lỗi TypeScript, test luồng liên quan end-to-end trước khi kết thúc.
14. Nếu sửa PWA/Service Worker, nhắc user cần đóng hẳn app + mở lại để thấy bản mới.
15. Tóm tắt: đã sửa file nào, vì sao, rủi ro gì.

## Trợ lý Lomi & AI (27–29/11)
16. An toàn trước hết: câu khủng hoảng / cấp cứu / nguy hiểm luôn do phần trên máy trả lời, KHÔNG gửi AI. Không nới lớp này.
17. Lomi gọi AI qua edge function lomi-claude (mode talk cho tab Tâm sự, mode route cho các tab khác). Lời dặn AI nằm ở supabase/functions/_shared (lomiTalkPrompt, lomiRoutePrompt); KIẾN THỨC VỀ APP sinh từ src/lib/lomiFaq.ts — sửa FAQ thì chạy `GEN_ROUTE=1 npx vitest run src/test/lomiRouteSync.test.ts`.
18. Gọi AI qua _shared/lomiLLM (Anthropic → Groq → Gemini → OpenRouter). Giữ lời dặn GỌN: mỗi token đều tốn tiền, và gói miễn phí Groq chỉ cho 8.000 token/phút.
19. Đo AI: chạy ÍT câu (chỉ câu từng sai), ưu tiên gói miễn phí (lomi-eval provider groq/gemini/openrouter). Ngày 28/11 bộ đo ~1.250 lượt đã làm hết tiền tài khoản Anthropic của Kir.
20. Chữ hiện cho người dùng KHÔNG nêu tên nhà cung cấp AI — chỉ ghi "AI". Đổi cách gửi dữ liệu cho AI thì PHẢI sửa cả Điều khoản, Chính sách bảo mật, Chính sách cookie (i18n termsPage / privacyPage / cookiePage, cả VI và EN).
21. Sửa file dưới supabase/functions/ rồi push KHÔNG tự deploy — phải nhờ Lovable deploy edge function.

## Nội dung sức khoẻ có nguồn (29/11)
22. Thẻ bệnh Long Châu (lc-*): viết file scripts/medkb-gpt/lc-NNN.rewrite.json → `python3 scripts/medkb-rewrite.py <file>` (CHỈ chạy 1 lần mỗi file) → `node scripts/medkb-check.mjs` (mốc 1075 lỗi, không được tăng). Ghi "lượt trong ngày", không ghi "lần/ngày". Không viết lại lc-di-vat-trong-tai.
23. Mẹo dân gian (src/lib/lomiFolk.ts): mỗi ý phải có trong trang nguồn mà Claude TỰ MỞ đọc — kết quả ChatGPT chỉ là gợi ý. Mục mới thêm cuối mảng FOLK, dùng `ctx` để không giành câu hỏi thường; thêm test vào src/test/lomiFolk.test.ts.

## Lomi không AI (02/12)
24. AI của Lomi TẮT (Kir: "tạm tắt", mục tiêu Lomi chạy không cần mô hình AI). Công tắc duy nhất: src/lib/lomiAi.ts (bật lại: VITE_LOMI_AI=on). Mọi lời gọi lomi-claude / ai-assistant / lomi-understand PHẢI qua aiInvoke(); test src/test/lomiNoAi.test.tsx hỏng nếu có gọi AI lọt. Quy tắc 16–19 chỉ áp dụng khi bật lại.
25. Hiểu tiếng Việt trên máy: đọc cấu trúc câu ở src/lib/viAnalyze.ts, cách nói theo khái niệm ở src/lib/viLexicon.ts — thêm DỮ LIỆU / nhóm từ ở đó thay vì thêm regex cho từng câu. Đo bằng scripts/lomi-audit/b0 (doclap.json, gpt_holdout.json là bộ giữ riêng — KHÔNG chỉnh luật theo câu trong đó; chỉnh theo dev_b*.json).
26. LÕI HIỂU CÂU (03/12): src/lib/viCore.ts — preFixVi (sửa cách gõ, đã chuyển khỏi send), readVi (đọc câu MỘT lần: các dạng chữ, khái niệm, tín hiệu tính lười, dùng chung), routeVi (chấm điểm mảng theo bằng chứng, có danh sách lý do). AiAssistant dùng routeVi ở lớp "nghe nè" cuối send() và ở lưới chót của localReply (chỉ thay câu Lomi BÍ / nghe chung chung, không thay câu trò chuyện, không thay khi đang theo mạch nhiều lượt). Thêm bằng chứng mới → thêm vào routeVi / viLexicon, không thêm nhánh vào send(). Đo lõi riêng: scripts/lomi-audit/b0/routeshadow.test.ts + shadow_cmp.py; reply có `origin` (dòng gọi localReply, chỉ khi DEV) để biết nhánh nào giành câu.
27. BỘ PHÂN LOẠI MẢNG CÂU (03/12 tối): src/lib/lomiClassify.ts + lomiClassModel.json (hồi quy logistic trên mảnh chữ, chạy trên máy, không phải AI tạo chữ). Dạy lại: `python3 scripts/lomi-classify/train.py` (đo câu chưa thấy: `--loso`; giấu một bộ: `--exclude=<bộ>`), xong chạy src/test/lomiClassify.test.ts. Chỉ là BẰNG CHỨNG cho lõi (routeVi, tối đa +3) và lưới chót lượt đầu (≥ 85%, chỉ thay câu bí / nghe chung) — không bao giờ quyết lời an toàn. Không dạy bằng doclap / gpt_holdout.
28. VÒNG CHATGPT (06/12): mỗi vòng lấy bộ câu MỚI (scripts/lomi-audit/b0/gpt_*.json — lần đo đầu là bộ CHƯA THẤY), sửa GỐC (không vá từng câu), rồi đo lại các bộ cũ theo cặp (tối đa 2 bộ cùng lúc, không chạy cùng vitest — hết RAM) + toàn bộ test, mới commit / push / deploy; đổi từ khoá FAQ → `GEN_ROUTE=1 npx vitest run src/test/lomiRouteSync.test.ts` + `python3 scripts/lomi-understand-build.py` + deploy edge lomi-understand. Ghi từng vòng ở docs/LOMI_ENGINE.md. Các lớp mới: viMatch.dropNegated (chối / gạt chủ đề), viLexicon IDIOM/deIdiom (thành ngữ, nói quá), viSense (chữ nhiều nghĩa), lomiLife (tin vui, "có nên", phàn nàn dịch vụ, thú cưng, cha mẹ, chi tiêu, bạn bè), lomiWrite (nhờ viết), lomiDanger (nguy hiểm kể gián tiếp, an toàn kiểu Đà Lạt). Từ khoá FAQ mới phải thử khớp mờ với câu khác (vd "luu cuoc tro chuyen" ≈ "được chuyển cho ai").
