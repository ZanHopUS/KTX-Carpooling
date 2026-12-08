# KTX Carpooling

Website ghép xe máy cho sinh viên KTX ĐHQG-HCM Khu A và Khu B.

Production hiện có: https://ktxcarpooling.vercel.app/ — project Vercel `ktxcarpooling`, team `zan-hop`.

## Chạy local

Yêu cầu Node.js 24 và npm. Cài dependency bằng `npm ci`, sao chép `.env.example` thành `.env.local` rồi điền URL và public API key của **Supabase cũ**.

```powershell
npm run dev -- --port 3001
```

Đặt `NEXT_PUBLIC_SITE_URL=http://localhost:3001` cho local. Production dùng `https://ktxcarpooling.vercel.app`.

## Kiểm tra

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run check:backend
```

`npm test` chạy nghiệp vụ, mapping và PostgreSQL trong bộ nhớ (PGlite). Bộ test này không thay thế việc kiểm thử email, Storage, Realtime và nhiều kết nối đồng thời trên Supabase thật.

`check:backend` chỉ GET schema qua REST với `limit=0`, không đọc bản ghi. HTTP 200 không xác nhận các RPC/trigger/RLS đã khớp.

## Kiểm thử dịch vụ thật trên môi trường riêng

Cần Docker Desktop đang chạy. Cấu hình `supabase/config.jsonc` chỉ dành cho local: API 54321, DB 54322, Mailpit 54324 và app test 3107. Email được giữ trong Mailpit, không gửi ra ngoài. Không cần sửa `.env.local` đang trỏ Supabase cũ.

```powershell
npx --yes supabase@3.5.0 start --exclude studio,postgres-meta,edge-runtime,logflare,vector,imgproxy,supavisor
New-Item -ItemType Directory -Force .backups/local-supabase | Out-Null
npx --yes supabase@3.5.0 status --output-format json > .backups/local-supabase/status.json
npm run test:integration
npm run test:e2e:local
```

File status chứa **khóa local**, phải giữ ngoài Git. Test từ chối mọi API URL khác `localhost`/`127.0.0.1:54321`; app test dùng biến môi trường local và thư mục build `.next-local`. Fixtures được tạo bằng Auth API, kiểm thử bằng session/JWT thật và dọn theo ID cụ thể.

- Integration: upload private, admin duyệt, hai request cạnh tranh, Realtime, hoàn thành/đánh giá và xử lý báo cáo.
- Browser local: nhận email khôi phục → callback PKCE → đổi mật khẩu → đăng nhập admin; hai trình duyệt nhận tin chat qua WebSocket.
- Browser toàn hành trình: upload/duyệt thẻ → thêm xe → tạo/tìm chuyến theo danh mục DB → nhận khách → hoàn thành → đánh giá.

App test dùng build production riêng trỏ localhost. Không chạy typegen/build khác đồng thời với browser UAT trong cùng checkout. Sau khi fixtures được dọn, dùng `node scripts/rehearse-local-restore.mjs` để diễn tập khôi phục reference DB local; script không nhận URL remote.

Kết quả local không xác nhận SMTP, email nhận thực tế hoặc cấu hình Preview của production đã hoàn tất.

Theo quyết định thử nghiệm ngày 08/12/2026, SMTP được hoãn và email đang tự xác nhận. Gửi thư khôi phục production chưa được hỗ trợ; luồng duyệt thẻ KTX vẫn được giữ.

## Phạm vi MVP

- Tài khoản sinh viên, xác nhận email, recovery và xác minh thẻ KTX qua admin.
- Hồ sơ, phương tiện thật, tạo/tìm chuyến, yêu cầu đi cùng, duyệt và hủy nguyên tử.
- Chat, lifecycle chuyến, đánh giá, lịch sử và thông báo.
- Báo cáo sự cố, quản trị tài khoản/hồ sơ/báo cáo và audit log.
- Ảnh thẻ JPEG/PNG/WebP tối đa 3 MiB, lưu bucket riêng tư, không dùng URL public.

## Database và phát hành

**Không tạo lại Supabase production và không chạy migration baseline/seed lên database cũ.** Đọc [hướng dẫn phát hành](docs/operations/mvp-release.md), bắt đầu bằng truy vấn chỉ đọc [preflight.sql](supabase/preflight.sql).

Migration `20261121000000_v1_workflows.sql` là contract backend cho app mới, thay đổi RPC, quyền, trigger và Storage. Phải đối chiếu schema/trigger cũ, backup và kiểm thử bản sao trước khi áp dụng.

Môi trường trống phục vụ test dùng baseline → messages → V1 workflows → seed. Test PostgreSQL trong bộ nhớ đã thực hiện thứ tự này.

Không lưu credentials vào Git. `.env.example` chỉ chứa placeholder. Không dùng service-role key trong biến `NEXT_PUBLIC_*`.

OCR, Messenger/Zalo, ví điện tử và matching theo GPS thuộc V2. Form tìm kiếm không phụ thuộc Gemini; nếu bật Gemini, cần cả key và model do quản trị viên cấu hình.
