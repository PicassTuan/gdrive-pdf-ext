# 📄 Drive Blob → PDF

![Downloads](https://img.shields.io/github/downloads/PicassTuan/gdrive-pdf-ext/total?style=flat-square&color=blue)
![Release](https://img.shields.io/github/v/release/PicassTuan/gdrive-pdf-extf?style=flat-square&color=green)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-orange?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square)

Extension giúp **gom các trang đang hiển thị trong trình xem Google Drive thành một file PDF chỉ bằng một cú click**. Không cần mở F12, không cần dán dòng lệnh vào Console nữa.

Hoạt động bằng cách tự phóng to trang, lăn nhanh tới cuối để Drive tải đủ các trang, thu các ảnh `blob:` của trình xem rồi ghép thành PDF ngay trên trình duyệt của bạn.

---

## ✨ Tính năng chính

- **Một cú click:** Bấm icon extension là xong, file PDF tự động được tải về.
- **Tự phóng to để ảnh nét hơn:** Drive chỉ render ảnh theo mức zoom hiện tại, nên extension tự bấm "Phóng to" trước khi thu ảnh để PDF không bị vỡ hạt khi zoom.
- **Lăn nhanh như lăn chuột:** Lăn một mạch tới cuối thay vì từng trang, rồi chờ tải xong một lần.
- **Tự phát hiện và vá trang bị sót:** Nếu có "lỗ hổng" giữa các trang đã thu, extension quay lại đúng chỗ đó để chụp bù.
- **Giữ nguyên kích thước từng trang:** Mỗi trang PDF dùng đúng kích thước và hướng (ngang/dọc) của ảnh gốc.
- **Hiện tiến trình ngay trên trang:** Thông báo nhỏ ở góc phải cho biết đang cuộn, thu ảnh hay tạo PDF.
- **Quét mọi iframe:** Trình xem của Drive thường nằm trong iframe, extension xử lý được cả trường hợp này.
- **Không phụ thuộc mạng ngoài:** Thư viện [jsPDF](https://github.com/parallax/jsPDF) được đóng gói sẵn, không tải từ CDN nên không bị chặn bởi CSP.
- **An toàn & riêng tư:** Chạy hoàn toàn local trên trình duyệt, không thu thập hay gửi dữ liệu ra ngoài.

---

## 📥 Tải xuống

👉 **[Tải bản mới nhất (`gdrive-pdf-ext.zip`)](https://github.com/YOUR_USERNAME/gdrive-blob-to-pdf/releases/latest/download/gdrive-pdf-ext.zip)**

Hoặc xem danh sách tất cả phiên bản tại trang **[Releases](https://github.com/YOUR_USERNAME/gdrive-blob-to-pdf/releases/latest)**.

> **Lưu ý:** Tải trực tiếp file `gdrive-pdf-ext.zip` ở link trên thay vì tải `Source code`.

---

## 🛠️ Hướng dẫn cài đặt (Chrome / Edge / Arc / Brave / Cốc Cốc)

1. **Giải nén** file `gdrive-pdf-ext.zip` vào một thư mục cố định *(không xóa thư mục này sau khi cài)*.
2. Mở trình duyệt, truy cập trang quản lý tiện ích:
   - Chrome / Arc / Brave / Cốc Cốc: `chrome://extensions`
   - Microsoft Edge: `edge://extensions`
3. Bật công tắc **Developer mode** *(Chế độ dành cho nhà phát triển)* ở góc trên.
4. Bấm **Load unpacked** *(Tải tiện ích đã giải nén)* -> chọn thư mục vừa giải nén.
5. *(Tùy chọn)* Bấm biểu tượng mảnh ghép trên thanh công cụ và **ghim** extension để bấm cho tiện.

---

## ▶️ Cách sử dụng

1. Mở file cần lưu trong Google Drive (trang `drive.google.com/file/d/.../view`).
2. Bấm vào icon extension trên thanh công cụ.
3. Đợi thông báo ở góc phải chạy xong. Khi hiện `✅ Đã tải xong`, file PDF đã nằm trong thư mục Downloads.

Tên file PDF lấy từ tên tài liệu trên Drive (đã bỏ đuôi ` - Google Drive` và các ký tự không hợp lệ).

---

## ⚙️ Tùy chỉnh nâng cao (Tùy chọn)

Mở file `content.js`, chỉnh cụm hằng số trong phần `CẤU HÌNH` ở đầu file rồi bấm **Reload** extension trong `chrome://extensions`:

| Tham số | Mặc định | Ý nghĩa |
| :--- | :--- | :--- |
| `ZOOM_CLICKS` | `4` | Số lần bấm "Phóng to" trước khi quét. Càng cao càng nét nhưng file càng nặng và quét càng lâu. Đặt `0` để không zoom. |
| `JPEG_QUALITY` | `0.95` | Chất lượng nén JPEG (0 → 1). |
| `USE_PNG` | `false` | Đặt `true` để dùng PNG, chữ sắc nét nhất nhưng file rất nặng. |
| `SWEEP_STEP` | `1.5` | Mỗi nhịp lăn bằng bao nhiêu màn hình. Giảm xuống `1` nếu bị thiếu trang. |
| `SWEEP_DELAY` | `40` | Số ms giữa các nhịp lăn. Giảm để nhanh hơn. |
| `SETTLE_QUIET` | `500` | Số ms không có thay đổi thì coi là các trang đã tải xong. Tăng lên 800–1000 nếu mạng chậm. |
| `SETTLE_MAX` | `10000` | Thời gian tối đa (ms) chờ các trang tải xong sau khi lăn tới cuối. |

---

## 🔍 Cơ chế hoạt động

1. Chèn `jspdf.umd.min.js` và `content.js` vào tất cả các frame của tab hiện tại.
2. Tìm các thẻ `<img>` có nguồn `blob:https://drive.google.com/...`. Frame nào không có ảnh thì bỏ qua.
3. Bấm nút "Phóng to" để Drive render ảnh có độ phân giải cao hơn.
4. Lăn nhanh tới cuối, chờ cho tới khi số ảnh và độ phân giải không đổi nữa.
5. Thu toàn bộ ảnh qua `<canvas>`, kiểm tra khoảng trống giữa các trang và vá trang bị sót.
6. Ghép các ảnh thành PDF bằng jsPDF và tải về.

---

## ❓ Câu hỏi thường gặp

**PDF xuất ra bị vỡ hạt khi zoom?**
Drive hiển thị trang dưới dạng ảnh raster theo mức zoom hiện tại, nên PDF cũng là ảnh chứ không phải chữ vector. Hãy tăng `ZOOM_CLICKS`, hoặc đặt `USE_PNG = true`.

**PDF bị thiếu trang?**
Tăng `SETTLE_QUIET` lên 800–1000, hoặc giảm `SWEEP_STEP` xuống `1`. Mạng chậm hoặc file rất dài thường gặp trường hợp này.

**Báo "Không tìm thấy nút Phóng to"?**
Extension tìm nút theo nhãn `Zoom in` hoặc `Phóng to`. Nếu Google đổi giao diện, hãy tự zoom thủ công rồi bấm lại, hoặc sửa hàm `findZoomIn` trong `content.js`.

**Bấm icon mà không có gì xảy ra?**
Hãy chắc rằng bạn đang ở trang xem file của Drive và các trang đã hiển thị. Nếu Google đổi tiền tố ảnh, hãy sửa `BLOB_PREFIX` trong `content.js`.

**Quá trình tạo PDF rất lâu hoặc trình duyệt báo hết bộ nhớ?**
Giảm `ZOOM_CLICKS` xuống 2–3. Càng zoom nhiều, mỗi trang càng lớn.

---

## ⚠️ Lưu ý sử dụng

- Extension phụ thuộc vào cấu trúc trình xem của Google Drive, nên có thể ngừng hoạt động nếu Google thay đổi giao diện.
- Chỉ nên sử dụng với các tài liệu mà bạn có quyền truy cập và quyền sử dụng. Nếu chủ sở hữu đã tắt quyền tải xuống, hãy xin họ cấp quyền thay vì vượt qua hạn chế đó.
- Dự án này không liên kết với Google.

---

## 📦 Thư viện sử dụng

- [jsPDF](https://github.com/parallax/jsPDF) 2.5.2 (MIT) — tạo file PDF phía trình duyệt.

---

## 📄 Giấy phép

Phát hành theo giấy phép [MIT](LICENSE).
