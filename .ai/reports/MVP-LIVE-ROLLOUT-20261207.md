# Cập nhật Supabase và Vercel — 07/12/2026

## Phát hành đã xác minh

- Production đã promote deployment `dpl_6cXiTd9b7hEBTncoFHYyvNojMWyx`, commit `84cb75fe7de379b1e0177a330d4af9cabe80a1c7`.
- Domain công khai `https://ktxcarpooling.vercel.app/api/health` trả 200 và đúng SHA trên. Login/forgot-password trả 200; khách chưa đăng nhập được chuyển về login khi truy cập chức năng riêng.
- Candidate dùng Production env, đã kiểm tra qua CLI có xác thực trước promote. CLI tạo Protection Bypass for Automation phục vụ kiểm tra; secret không được hiển thị/lưu trong repository.
- PR CI `47840131549` và CI push `47840119429` đều đạt trên commit code phát hành `84cb75f`.
- Cron đã chạy thành công lúc `2026-12-07 14:15:00 UTC` (21:15 giờ Việt Nam).
- Người dùng chọn **giữ auto-confirm email trong giai đoạn thử nghiệm**. Đây là bản thử nghiệm; chưa nghiệm thu xác nhận quyền sở hữu email sinh viên.
- Admin mở `/forgot-password` trên website, nhập `noreply.ktxcarpooling@gmail.com` rồi mở email trong cùng trình duyệt để đặt mật khẩu. Chưa xác nhận email đã nhận/đã đặt mật khẩu; không gửi recovery từ script thiếu PKCE cookie của trình duyệt.
- PR #3 vẫn là draft, chưa merge main. Production code được deploy trực tiếp từ commit release nêu trên; không coi main đã đồng bộ.

Các dòng “đang chuẩn bị candidate” bên dưới là lịch sử trước promote.

## Supabase đã thực hiện

- Kết nối OAuth đã giới hạn còn `database:read`, `database:write`, `projects:read` trên project cũ `majlmqaaqteprknwxnmc`. Yêu cầu OAuth rộng ban đầu bị auto-review chặn; không dùng yêu cầu đó.
- Đọc schema, grants, functions, policies và trigger thực tế. Lưu bản cấu trúc trong `tests/fixtures/production-{ddl,schema}-20261207.json`, chỉ chứa metadata. Không có bản backup đầy đủ Auth/user data; không được coi đây là snapshot khôi phục toàn bộ dịch vụ.
- Bản tham chiếu 62 địa điểm/120 tuyến công khai được lưu làm fixture. Giữ dữ liệu tham chiếu, không chạy baseline hoặc seed lên production.
- Áp dụng giao dịch `20261207141153_mvp_existing_database_upgrade`: 15 hàm `ktx_*`, RLS/grants mới, một trigger tạo profile, một đường cập nhật thống kê rating, bucket private 3 MiB và Realtime messages.
- Áp dụng `20261207141343_expire_trip_scheduler_and_private_handlers`: thu hồi EXECUTE trực tiếp do default privileges của hosted Supabase, cài pg_cron, lịch `ktx-expire-open-trips` mỗi 5 phút.
- Kiểm tra sau cập nhật: 62 địa điểm, 120 tuyến, 4 profile, 0 chuyến; anon không gọi được workflow; authenticated không gọi được RPC cũ/scheduler/trigger handlers. Admin hiện tại đọc được 120 tuyến qua RLS.
- Tạo Auth user `noreply.ktxcarpooling@gmail.com` bằng Auth API, cấp role admin/account active bằng owner SQL có audit. Không cấp xác minh thẻ KTX. Không đổi tài khoản test cũ. Không ghi hoặc hiển thị mật khẩu dùng chung.
- Auth hiện đang bật auto-confirm email. Người dùng xác nhận đã lưu Site URL và redirect allowlist production. Còn phải kiểm chứng nhận email/đặt mật khẩu thực tế.

## Mã nguồn và kiểm thử

- Danh sách tạo chuyến lấy từ DB: đúng campus/mã trường cũ, khoảng cách/giá theo route, không hiển thị tuyến chưa cấu hình và không dò trường bằng substring.
- Pin chính xác Supabase dependencies; npm báo 0 vulnerabilities.
- 52 unit/DB tests đạt, bao gồm schema cũ + 120 route và mô phỏng default EXECUTE privileges của hosted Supabase.
- 30 E2E trang công khai/khách desktop-mobile đạt; lint, typecheck và production build 34 route đạt.
- Chưa nghiệm thu luồng nhiều tài khoản thật: upload/duyệt thẻ, ghép chuyến cạnh tranh, chat hai thiết bị, hoàn thành/rating và email nhận thực tế. Không đánh dấu TASK-009 DONE.

## Vercel

- CLI đăng nhập và liên kết đúng `zan-hop/ktxcarpooling`, project `prj_rJpqA0TVLGWPAWrONQH9jOiFkK64`.
- Thêm Production `NEXT_PUBLIC_SITE_URL=https://ktxcarpooling.vercel.app`; URL/key Supabase Production/Preview có sẵn.
- Deploy input phải loại root `.backups`, `.env*`, `.mcp.json`, fixtures và báo cáo; giữ `src/utils/supabase`.
- Đang chuẩn bị candidate dùng môi trường Production với `--skip-domain`; chưa coi domain production đã được cập nhật trước khi kiểm tra/promote.

## Kiểm tra tối ưu Vercel riêng

- Collector xác nhận đúng project/team và Next.js 16.4.6, nhưng thiếu route metrics: `no_oplus_probe`.
- Đang chờ user chọn Observability Plus hoặc audit giới hạn. Không tự bật dịch vụ, không chạy source scanner cho audit, không có số liệu độ trễ/chi phí để đưa kết luận tối ưu.

## Vận hành tiếp theo

- Lịch sử hosted ghi hai migration tổng hợp khác chuỗi baseline local. Không chạy `supabase migration up --remote`/push toàn bộ thư mục lên DB cũ; đối soát migration history trước các đợt nâng cấp tiếp theo.
- Advisor còn cảnh báo 13 SECURITY DEFINER RPC callable bởi authenticated: đây là API có kiểm tra chủ thể/quyền trong thân hàm, phải giữ regression tests. Không có quyền anon hoặc scheduler browser còn mở. Cảnh báo leaked-password protection thuộc Auth chưa xử lý.
- Rollback cần theo contract DB mới; app cũ không còn các quyền ghi rộng. Ưu tiên sửa tiến thay vì tự động rollback app độc lập.
