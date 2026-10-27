# Ổ của Thỏ — bản đầy đủ 2.5.0

Toàn bộ mã nguồn và tài sản đang dùng của website, dành cho GitHub → Google AI Studio. Chỉ cần bản này, không ghép thêm ZIP hoặc bản vá cũ.

## Đưa lên GitHub

1. Giải nén ZIP.
2. Đưa **các tệp và thư mục bên trong** lên gốc repository mới. Ở gốc phải thấy `package.json`, `server.mjs`, `build.mjs` và thư mục `public/`.
3. Giữ nguyên cấu trúc `public/`. Mỗi trang có tên `index.html` trong thư mục riêng; không đổi thành `index-1.html` và không gom các HTML vào một chỗ.
4. Nhập repository vào Google AI Studio theo cách đang dùng. Lệnh chạy: `npm run dev` hoặc `npm start`.

GitHub lưu mã nguồn. Ứng dụng dùng máy chủ Node cho hồ sơ mới và media Drive; GitHub Pages tĩnh không thay thế được máy chủ này.

## Chạy dự án

Cần Node.js 20 trở lên. Ứng dụng không có thư viện npm cần cài thêm.

```sh
npm run dev
```

Mặc định cổng 5173; hỗ trợ biến `PORT` hoặc tham số `--port`. `npm start` chạy cùng máy chủ. `npm run build` tạo `dist/` từ `public/`; `npm test` chạy các kiểm tra tự động. Không cần đưa `dist/` lên GitHub khi đã có `public/`.

## Các trang

| Mục | Đường dẫn |
| --- | --- |
| Trang chủ | `/` |
| Kho nhân vật | `/characters/` |
| Thế giới mở | `/worlds/` |
| Nhà của Usagi | `/gallery/` |
| Lệnh / Tips | `/share/` |
| Gửi lời | `/feedback/` |
| Request | `/requests/` |
| Đã đánh dấu | `/favorites/` |
| Xưởng của Thỏ | `/studio/` |
| Hồ sơ Char / OW | `/char/.../`, `/world/.../` |

Trang chủ có bảy ô chức năng và hai bảng xếp hạng. Trò vui mở từ ô riêng. Char và OW ở trang riêng, cùng kích thước thẻ. Hồ sơ mới tạo trong xưởng dùng khuôn chung, không cần tự tạo HTML.

## Firebase và tài khoản

Giữ cấu hình Firebase cũ trong `public/assets/catalog.js`, vùng nội dung `cms/redesign` và lớp đọc CMS cũ. Không cần tạo Firebase mới vì đổi repository. Bản này không thay Rules, không tự xuất bản lại kho mẫu.

Nội dung mới, chỉnh sửa trong xưởng, bình luận, request và lời nhắn tiếp tục đọc từ Firebase hiện tại. ZIP chứa mã nguồn và kho dự phòng có sẵn, **không phải bản sao lưu toàn bộ database đang chạy**. Không dùng kho dự phòng để ghi đè Firebase hiện tại.

Đăng nhập Google được duy trì bằng Firebase Authentication. Chính chủ mở được Xưởng của Thỏ; tài khoản khác không có quyền vào xưởng. Người xem được dùng web khi chưa đăng nhập; gửi request, gửi lời và truy cập nội dung khóa yêu cầu tài khoản theo cơ chế hiện có.

Giữ tim, bình luận, trả lời, chỉnh sửa/xóa theo quyền; danh tính page cho chính chủ; thông báo chung và thư riêng; request công khai; giấy nhắn có màu và biểu tượng; bảng xếp hạng trực tiếp. Quyền cuối cùng vẫn do Firebase Rules hiện tại quyết định.

## Thiết kế, nhạc và media

- Giữ nền ngày/đêm, cánh hoa và sao băng, phông tiếng Việt và tùy chọn giảm chuyển động. Đổi nền, logo và liên kết page trong xưởng.
- Nhạc dùng một audio xuyên suốt điều hướng nội bộ, nhớ bài, âm lượng và vị trí. Lần truy cập mới chọn bài ngẫu nhiên; trình duyệt có thể yêu cầu thao tác chạm để cho phép phát tiếng.
- Hoạt ảnh trang chủ dùng MP4 nhẹ chuyển từ GIF gốc. Nhà của Usagi có video riêng, kệ ảnh và tim. Video dừng khi khuất và gỡ nguồn khi rời trang.
- Ảnh, font, video, nền và giấy phép đi kèm nằm trong `public/assets/` và `licenses/`. Media trực tuyến do chủ web nhập vẫn dùng nguồn bên ngoài tương ứng.

## Sửa chữa cho điện thoại

- “Mở thêm” chèn thẻ mới xuống dưới, giữ nguyên thẻ cũ và vị trí đang đọc.
- Thẻ hiện cùng ảnh khi ảnh sẵn sàng; hiệu ứng xuất hiện lại khi cuộn trở lên. Giữ tải ảnh theo vùng nhìn.
- Dữ liệu cập nhật chỉ làm mới phần liên quan, tránh dựng lại toàn bộ trang chủ, thanh công cụ hoặc hồ sơ theo từng lượt tải về.
- Hồ sơ trên điện thoại hiện nội dung đã có trước; phần dài tải tiếp, lưu đệm theo phiên bản. Khóa tài khoản/18 tuổi được kiểm tra trước.
- Tạm dừng chuyển động nền và video trong lúc cuộn điện thoại; nhạc vẫn tiếp tục.

Nhánh PC giữ riêng. Không giảm độ phân giải đầu ra của ảnh đã chuẩn bị, rút ngắn hồ sơ hoặc bỏ chức năng để lấy tốc độ.

Đã kiểm tra mã, build, hồi quy và thao tác trình duyệt ở khung điện thoại bằng dữ liệu giả lập, gồm vị trí khi mở thêm và vòng đời media. Kiểm tra không ghi lên Firebase thật và không phải phép đo trên điện thoại vật lý. Tốc độ ảnh Drive vẫn phụ thuộc nguồn và mạng.

## Tệp quan trọng

| Tệp / thư mục | Vai trò |
| --- | --- |
| `server.mjs` | Máy chủ, định tuyến, proxy media Drive |
| `public/assets/app.js` | Giao diện, thẻ, hồ sơ, điều hướng |
| `public/assets/legacy-sync.js` | Đồng bộ CMS cũ/mới |
| `public/assets/image-bank.js` | Ảnh chuẩn bị sẵn và cache |
| `public/assets/community.js` | Tương tác và bảng xếp hạng |
| `public/assets/studio.js` | Xưởng tải khi cần |
| `public/assets/home-film.js`, `usagi.js` | Media trang chủ và Nhà của Usagi |
| `PROMPT-CHO-GOOGLE-AI-STUDIO.txt` | Chỉ dẫn ngắn khi nhập dự án |

Giữ ZIP này làm mốc nguồn đầy đủ. Về sau sửa trực tiếp phần triển khai liên quan thay vì chèn thêm mã vá trùng lặp.
