# Công việc hiện tại
- [x] Đo baseline turnbench và bốn benchmark; cố định 300 lượt chấm nội bộ (291 đầu vào khác nhau), tách dev/holdout.
- [x] Mốc phân vai → ViTurn → chọn lời đáp: 184 test nhóm đạt, dev 150/150, chat 10 lượt ở 390/1280px đạt; không đổi UI.
- [x] Source 4886f603 (PR #3): regression không retry 6.018 đạt/84 bỏ qua/0 lỗi; các bộ đo cố định, TypeScript/build, offline và báo cáo trước/sau hoàn tất.
- [x] Kir chọn giữ nguyên test Sao chép; không đổi kỳ vọng. Source PR #3 đã sửa thao tác chép; test cũ đạt trong regression không retry. Không publish.
- [x] Xác nhận 8f4951c6; lập bảng luồng dữ liệu Lomi (trên máy / gửi máy chủ / ai xem / cách xoá).
- [x] Che email và dãy số dài trước khi câu chat rời máy; tách lựa chọn giao diện theo tài khoản; sửa lời mô tả riêng tư cho đúng hành vi.
- [x] Test hồi quy, thử đổi tài khoản / làm mới / mất mạng / xoá lịch sử bằng tài khoản giả lập; build và offline trên bản mới.
- [ ] Chờ Kir quyết định: các đề xuất backend trong báo cáo (quên mật khẩu, mật khẩu tạm, tài khoản thử, thông báo đẩy, ưu đãi thành viên, lưu câu bí ở mục nhạy cảm, quyền tự xoá góp ý).
- [ ] Chưa thử từng màn hình ngoài Lomi bằng hai tài khoản giả lập (hồ sơ, tin nhắn, ảnh riêng, chặn, quản trị); chưa thử thiết bị thật; 84 test bỏ qua chưa được kiểm tra.
