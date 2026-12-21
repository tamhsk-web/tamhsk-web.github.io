# HSK Studio — Hệ Thống Ra Đề & Chấm Điểm HSK (Có Backend Supabase)

Trang web chính thức: **https://tamhsk-web.github.io/**

## Kiến trúc bảo mật (Frontend + Backend)

- **Cổng Học viên (`index.html`):**
  - Nhập mã đề hoặc mở link `?exam=<ma-de>` của giáo viên để làm bài.
  - **Không chứa đáp án trong mã nguồn công khai** — đáp án được lưu kín trên máy chủ Supabase và chỉ trả về sau khi máy chủ chấm bài.
  - Hỗ trợ chế độ tự luyện tập HSK 1–4, phát âm tiếng Trung (`zh-CN`), bật/tắt Pinyin, đồng hồ đếm ngược.
- **Cổng Giáo viên (`teacher.html`):**
  - Đăng nhập bảo mật bằng tài khoản Email/Mật khẩu (Supabase Auth).
  - Soạn câu hỏi mới lưu trên mây (đồng bộ mọi thiết bị), tạo đề thi có mã ngắn gọn, khóa/mở nhận bài bất cứ lúc nào.
  - Xem **Bảng điểm lớp học** tự động và **Xuất Excel (CSV)**, hoặc in đề PDF (có/không đáp án).
