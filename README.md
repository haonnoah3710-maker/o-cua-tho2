# Ổ của Thỏ — GitHub Pages

Bản đầy đủ đã chuyển từ gói GitHub → GGAI sang xuất bản trực tiếp bằng GitHub Pages. Giữ giao diện, Xưởng, ảnh, phông chữ, nền và video. Nội dung vẫn dùng Firebase project `ocuatho-archive`, cả hai nguồn `cms` và `cms/redesign`.

## Bật website

Đưa bộ này lên repository Public, rồi chọn **Settings → Pages → Deploy from a branch → main → /docs → Save**. Không cần nhập lại vào Google AI Studio hay cài npm. Hướng dẫn từng bước và cách dùng GitHub Desktop nằm trong `HUONG-DAN.txt`.

Để đăng nhập Google và vào Xưởng, thêm tên miền `TEN-GITHUB.github.io` trong **Firebase Authentication → Settings → Authorized domains**. Giữ Firebase config và Rules hiện tại.

## Dữ liệu và media

- `docs/` là bản xuất bản đã tạo sẵn; `public/` giữ nguyên nguồn của ZIP gốc. Bộ chuyển đổi không ghi dữ liệu hay thay Rules Firebase.
- Char và OW mới được đọc trực tiếp từ Firebase. Không tạo database mới hoặc nhập kho mẫu để chuyển web.
- Ảnh Drive dùng nguồn trực tiếp; ảnh tối ưu tiếp tục lấy từ Firebase.
- Đã đóng gói đủ 20 bài nhạc hiện tại trong `docs/assets/music/`. Nhạc không gọi máy chủ GGAI cũ. Nhạc Drive thêm sau này dùng link tải công khai, tùy quyền chia sẻ và giới hạn của Drive.
- `404.html` dựng hồ sơ Char/OW tạo sau ngày xuất bản mà không cần tạo thêm HTML. Khi mở trực tiếp URL chưa có tệp, GitHub trả mã HTTP 404 nhưng vẫn hiển thị hồ sơ qua trang tùy chỉnh. Điều hướng trong web dùng history và giữ nhạc.
- Hỗ trợ cả tên miền gốc và đường dẫn dưới tên repository bất kỳ.
- Bản nháp chưa lưu và đánh dấu trong trình duyệt không tự chuyển tên miền. Hồ sơ đã lưu Firebase vẫn dùng chung.

Gói này chứa mã và kho dự phòng gốc, không phải toàn bộ database tương tác. Bản sao Char/OW hiện tại được gửi riêng để giữ trên máy, không đưa vào repo công khai.

## Phát triển

Cần Node.js 20 trở lên, không có thư viện npm cần cài.

```sh
npm run dev
npm run build
npm test
```

Sau khi sửa giao diện trong `public/`, build lại rồi push `docs/`. Chỉnh nội dung qua Xưởng không cần build. `build-pages.mjs` chuyển đường dẫn và giữ âm thanh đã đóng gói. `pages/pages-runtime.js` xử lý gốc repository và media trực tiếp. `preview-pages.mjs` phục vụ bản tĩnh ở gốc hoặc `/preview-repo/`. `server.mjs` giữ làm tham khảo máy chủ cũ; Pages không chạy nó.

Đã chạy build, 82 kiểm tra tự động và mở thử bằng trình duyệt với Firebase hiện tại; tải được các hồ sơ mới và phát nhạc tĩnh. Chưa kiểm tra đăng nhập bằng tài khoản chủ xưởng hay ghi dữ liệu thật. Tên miền GitHub mới cần được thêm trong tài khoản Firebase của chủ web.

GitHub Pages thay phần phục vụ website. Firebase vẫn cần còn hoạt động theo hạn mức và trạng thái của project hiện có.
