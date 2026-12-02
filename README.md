# Ổ của Thỏ — GitHub Pages 2.6.0

Bản đầy đủ đã chuyển từ gói GitHub → GGAI sang xuất bản trực tiếp bằng GitHub Pages. Giữ giao diện, Xưởng, ảnh, phông chữ, nền và video. Nội dung vẫn dùng Firebase project `ocuatho-archive`, cả hai nguồn `cms` và `cms/redesign`.

## Bật website

Đưa bộ này lên repository Public, rồi chọn **Settings → Pages → Deploy from a branch → main → /docs → Save**. Không cần nhập lại vào Google AI Studio hay cài npm. Hướng dẫn từng bước và cách dùng GitHub Desktop nằm trong `HUONG-DAN.txt`.

Để đăng nhập Google và vào Xưởng, thêm tên miền `TEN-GITHUB.github.io` trong **Firebase Authentication → Settings → Authorized domains**. Giữ Firebase config hiện tại. Rules cho khung avatar có sẵn trong `Firebase-Rules-Khung-Avatar.json`; chỉ Publish một lần nếu chưa cập nhật.

## Dữ liệu và media

- `docs/` là bản xuất bản đã tạo sẵn; `public/` chứa mã nguồn hiện tại, đã tích hợp khung avatar. Bộ chuyển đổi không ghi dữ liệu hay thay Rules Firebase.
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

Đã chạy build, 88 kiểm tra tự động và mở thử bằng trình duyệt với Firebase hiện tại; tải được các hồ sơ mới và phát nhạc tĩnh. Chưa kiểm tra đăng nhập bằng tài khoản chủ xưởng hay ghi dữ liệu thật. Tên miền GitHub mới cần được thêm trong tài khoản Firebase của chủ web.

GitHub Pages thay phần phục vụ website. Firebase vẫn cần còn hoạt động theo hạn mức và trạng thái của project hiện có.

## Khung avatar

Người dùng chọn khung ngay trong cửa sổ tài khoản “Chào…”, xem thử trên avatar và bấm Lưu khung avatar. Có lựa chọn Không khung; ảnh avatar gốc không bị ghép đè. Lựa chọn được lưu riêng ở `profileFrames/<uid>` và đọc công khai để hiển thị trong bình luận, lời nhắn và các khu vực dùng avatar.

Chủ web mở **Xưởng → Khung avatar** để thêm từ Drive hoặc tải file, xóa vùng nền trắng, chỉnh kích thước/vị trí avatar, sửa và ẩn/hiện khung. Khung đã xử lý được lưu trong `cms/redesign/avatarFrames` theo quyền CMS chỉ dành cho chủ web. Thêm khung sau này không cần đưa lại mã lên GitHub.

Ảnh Usagi mẫu 736 × 736 px được giữ nguyên trong nguồn. Công cụ chạy Canvas trên trình duyệt, xóa vùng trắng nối với mép và vùng trắng trong lòng khung, giữ phần trắng được nét viền bao kín. PNG/WebP trong suốt có thể dùng nguyên bản. Đây không phải tách nền AI cho ảnh nhiều màu. Xem trước trước khi lưu; có thể xử lý lại từ ảnh gốc và điều chỉnh mức xóa.

Cần xuất bản Rules mới trước khi người dùng lưu lựa chọn. File Rules đầy đủ có sẵn trong ZIP, chỉ thêm nhánh `profileFrames`, giữ các nhánh hiện có. Không thêm trường lạ vào `profiles`. Đây là gói đầy đủ, không cần ghép bản cập nhật cũ; cách chép vào repo hiện tại nằm trong `HUONG-DAN.txt`. Các thử nghiệm chọn/lưu/ẩn/thêm khung dùng adapter cục bộ, không ghi dữ liệu lên Firebase thật.
