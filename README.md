# HSK Studio — Hệ Thống Học & Thi Tiếng Trung HSK 3.0 Toàn Diện

Trang web chính thức: **https://tamhsk-web.github.io/**

## 4 Trụ cột HSK 3.0 (Đề cương 2025)

1. **Làm bài thi & Luyện tập (`index.html`):**
   - Ngân hàng **600 câu hỏi HSK 1–6** (100 câu/cấp: Từ vựng, Điền từ, Ngữ pháp, Đọc hiểu).
   - Chấm điểm hoàn toàn trên máy chủ Supabase (không lộ đáp án ở trình duyệt), hỗ trợ mã đề thi từ giáo viên, đồng hồ đếm ngược, phát âm `zh-CN` và bật/tắt Pinyin.
2. **Hệ thống Từ vựng HSK 3.0 (`vocab.html`):**
   - Lộ trình chuẩn đề cương HSK 2025 (HSK 1: 300 → HSK 7–9: 11.000 từ tích lũy), đầy đủ 8 trường dữ liệu.
   - Bộ máy tìm kiếm trên máy chủ (`pg_trgm` + `unaccent`) hỗ trợ gõ **Pinyin không dấu**, **Tiếng Việt không dấu**, phân trang mượt mà, chế độ **Flashcard**, và liên kết trực tiếp sang tập viết từng chữ Hán.
3. **Thư viện Ngữ pháp HSK 3.0 (`grammar.html`):**
   - **593 điểm ngữ pháp từ HSK 1 đến HSK 7–9**, chia chuẩn theo **8 nhóm lớn** (Từ loại, Thành phần câu, Các loại câu, Cấu trúc câu đặc biệt, Bổ ngữ, Trợ từ và thể, Liên từ và câu phức, Cấu trúc biểu đạt đặc biệt).
   - Có công thức, cách dùng tiếng Việt, ví dụ có phát âm, lưu ý lỗi thường gặp và nút luyện bài tập ngay.
4. **Học Chữ Hán (`hanzi.html`):**
   - Tích hợp **Hanzi Writer** hiển thị khung ô chữ điền (`田字格`), hoạt ảnh thứ tự nét, chế độ **tự tập viết chấm nét trực tiếp**, tra nhanh >9.000 chữ giản thể, kèm bộ thủ, số nét, âm Hán Việt, cấu tạo chữ & mẹo nhớ.
5. **Cổng Quản trị Giáo viên (`teacher.html`):**
   - Bảo vệ bằng đăng nhập Supabase Auth, hỗ trợ soạn đề, xem bảng điểm lớp, xuất Excel (CSV), in đề PDF (có/không đáp án), và **Nhập hàng loạt từ Excel / CSV** cho cả Câu hỏi, Từ vựng, Ngữ pháp và Chữ Hán.
