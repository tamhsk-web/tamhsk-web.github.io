# HSK Studio — Trang Ra Đề & Làm Bài Tập HSK

Ứng dụng web tĩnh (HTML/CSS/JS thuần) giúp giáo viên tiếng Trung tạo đề kiểm tra HSK 1–4, chia sẻ link làm bài trực tiếp cho học viên hoặc in đề PDF, hoạt động hoàn toàn miễn phí trên **GitHub Pages**.

## Tính năng nổi bật

- **Chế độ Học viên:**
  - Chọn cấp độ (HSK 1 – HSK 4), dạng bài (Từ vựng, Điền từ, Ngữ pháp, Đọc hiểu), số lượng câu và thời gian.
  - Bật/tắt Pinyin linh hoạt, hỗ trợ **nghe phát âm tiếng Trung (zh-CN)** cho từng câu.
  - Chấm điểm tự động, xem lại câu sai kèm giải thích tiếng Việt chi tiết.
- **Chế độ Giáo viên:**
  - Ngân hàng 40 câu hỏi mẫu chuẩn HSK 1–4, hỗ trợ chọn ngẫu nhiên hoặc lọc từng câu.
  - Tự soạn thêm câu hỏi mới, xuất/nhập bộ câu hỏi bằng file JSON.
  - **Tạo link gửi học viên:** Mã hóa đề thi ngay trên URL (không cần máy chủ/database).
  - **In đề thi / Xuất PDF:** Có 2 chế độ *In đề cho học viên* và *In kèm đáp án cho giáo viên*.

## Cách đưa lên GitHub Pages

1. Truy cập https://github.com/new và tạo một repository mới (ví dụ: `hsk-test-web`), chọn **Public**.
2. Chạy các lệnh sau trong thư mục dự án:

```bash
git remote add origin https://github.com/<TEN_TAI_KHOAN>/hsk-test-web.git
git push -u origin main
```

3. Trên GitHub, vào **Settings → Pages**:
   - Mục **Build and deployment → Source**: chọn `Deploy from a branch`.
   - Mục **Branch**: chọn `main` và thư mục `/ (root)`, rồi bấm **Save**.
4. Chờ 1–2 phút, trang web sẽ hoạt động tại:
   `https://<TEN_TAI_KHOAN>.github.io/hsk-test-web/`
