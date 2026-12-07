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
