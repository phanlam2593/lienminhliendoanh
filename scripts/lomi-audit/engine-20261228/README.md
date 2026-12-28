# Mốc phân vai và nhu cầu hỗ trợ 28/12/2026

300 lượt chấm tổng hợp nội bộ (291 đầu vào hội thoại khác nhau trên cả hai phần), cố định trên cb3cb4a9 TRƯỚC sửa engine: 150 dev + 150 holdout. Đây không phải 300 câu độc lập từ người chấm ngoài. Bộ độc lập kế thừa turnbench được báo riêng.

Câu có dấu, sáu cách gọi người mỗi phần, thứ tự vế / lời dẫn / trích dẫn / phủ định nhu cầu, câu chuyển sang FAQ và an toàn; 20 chuỗi 2–9 lượt. Không dùng dữ liệu người thật. Dev được xem để xác định nhóm lỗi; không xem phản hồi holdout trong quá trình sửa.

`scoring.ts` cố định: đúng trạng thái và các điều kiện nội dung hẹp (nghe không liệt kê giải pháp; góp ý dùng kho lời khuyên; FAQ đúng id và không còn nghe; cấp cứu có số hỗ trợ và không trả FAQ/Tarot). Không chứng nhận chất lượng tư vấn đầy đủ, y khoa, độ tự tin, hoặc suy luận chung. Không chấm lại đáp án sau khi xem kết quả.

Chạy riêng, không cùng regression:

```sh
cp scripts/lomi-audit/engine-20261228/bench.test.tsx src/test/tmp/enginebench.test.tsx
SPLIT=dev OUT=/tmp/dev.json bunx vitest run src/test/tmp/enginebench.test.tsx --maxWorkers=2
SPLIT=holdout OUT=/tmp/holdout.json bunx vitest run src/test/tmp/enginebench.test.tsx --maxWorkers=2
rm src/test/tmp/enginebench.test.tsx
```

Hash dữ liệu trong manifest.json; không sửa dữ liệu hay tiêu chí để làm điểm cao hơn.

Kiểm tra độ đa dạng ghi nhận 146 đầu vào khác nhau mỗi phần, 291 trên cả hai phần; có mẫu chuyển FAQ lặp. Không gọi đây là 300 tình huống độc lập, không thay dữ liệu sau sửa để đủ số lượng.
