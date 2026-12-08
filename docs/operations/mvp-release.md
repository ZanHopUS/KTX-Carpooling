# Phát hành MVP trên Vercel hiện có

## Quyết định phạm vi thử nghiệm ngày 08/12/2026

Người dùng chọn hoãn SMTP và giữ auto-confirm email trong đợt MVP thử nghiệm. Không dùng gửi email hoặc khôi phục mật khẩu production làm tiêu chí đã đạt; cần ghi rõ giới hạn cho người dùng. Luồng ghép chuyến vẫn yêu cầu duyệt thẻ KTX. Các yêu cầu email trước khi mở rộng bên dưới là công việc tiếp theo, không được tự bật dịch vụ trong đợt này.

Diễn tập local: `node scripts/rehearse-local-restore.mjs` sau khi dọn fixtures; script chỉ chạy với container/URL local, dump vào `.backups` và so sánh count/hash trong DB scratch. Bản local hiện chỉ có dữ liệu tham chiếu; kết quả không xác nhận backup production hay phục hồi binary ảnh.

## Đích triển khai

- Website: https://ktxcarpooling.vercel.app/.
- Project đúng: `ktxcarpooling`, team `zan-hop` (theo commit status GitHub của bản main hiện tại).
- Repository: `ZanHopUS/KTX-Carpooling`, production branch cần xác nhận trên Vercel; repository default là `main`.
- Cùng repository còn project `ktx-carpooling`; không nhầm project có dấu gạch nối với website người dùng chỉ định.
- Tiếp tục dùng Supabase cũ, không tạo database production mới.

## 1. Kiểm tra chỉ đọc trước khi ghi

Chạy `supabase/preflight.sql` bằng quyền SQL của chủ project. Truy vấn chỉ trả schema, quyền, trigger, metadata và tổng số theo trạng thái; không cần chia sẻ email, tên hoặc đường dẫn ảnh.

Đối chiếu các RPC `ktx_request_trip`, `ktx_respond_request`, `ktx_cancel_request`, `ktx_change_trip_status`, `ktx_rate_trip`, `ktx_submit_document`, `ktx_review_document`, `ktx_admin_account`, `ktx_report_trip`, `ktx_review_report` với app.

Kiểm tra đặc biệt:

- Trigger cũ tạo profile, đếm chuyến, điểm uy tín và notification: tránh double count và profile creation collision.
- Grant ở cả cấp table/column và EXECUTE của RPC cũ: chặn đường ghi bỏ qua workflow mới.
- Cột/enum đúng baseline hiện hành; địa điểm có mã khu/trường và campus khớp cách chọn tuyến.
- Hồ sơ cũ thiếu account state/email confirmation; ảnh trong bucket cũ. Không tự duyệt lại tài khoản hoặc xóa ảnh.
- Không lấy khả năng gọi REST bằng anon làm bằng chứng đã kiểm thử quyền người dùng.

## 2. Chuẩn bị thay đổi database cũ

1. Lưu backup database, bản xuất schema/grants/trigger và manifest object Storage bằng công cụ/tính năng project đang có. Diễn tập restore trên môi trường tách biệt trước cập nhật production.
2. Tạo migration **phần chênh lệch** dựa trên preflight. Không chạy lại baseline `20260920000000_baseline.sql` hoặc file tạo `messages` trên bảng đã tồn tại.
3. Đối chiếu `20261121000000_v1_workflows.sql`. File này chưa được coi là bản nâng cấp tương thích mọi schema cũ chỉ vì chạy được trên DB trống.
4. Nếu trigger cũ đã cập nhật rating/counts, chọn một đường cập nhật authoritative trong bản migration được review. Giữ lại definition cũ để có thể khôi phục.
5. Kiểm thử migration trên bản sao, chạy lại hành trình và các kiểm tra sau thay đổi. Không chạy seed lên production trừ các tuyến thiếu được xác định rõ.
6. Thứ tự ghi backend và phát hành app phải được lên lịch cùng nhau: việc thu hẹp grants có thể làm app cũ ngừng ghi. Trong cửa sổ chuyển đổi, thông báo bảo trì và không nhận ghi mới; kiểm tra backend rồi mới promote app mới. Không gọi đây là zero downtime nếu chưa thiết kế tương thích hai phiên bản.

Ảnh V1 tối đa 3 MiB, Next Server Action cho request tối đa 3500 KiB để có dư multipart. Mức này nằm dưới giới hạn payload mặc định Vercel; không cần bật tính năng body lớn trả phí/beta. Bucket là `verification_docs`, private. Kiểm tra ảnh cũ trước khi đổi quyền bucket hiện hữu.

## 3. Cấu hình Vercel/Supabase

Vercel Production:

```env
NEXT_PUBLIC_SUPABASE_URL=<URL Supabase cũ>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<public publishable hoặc anon key của project cũ>
NEXT_PUBLIC_SITE_URL=https://ktxcarpooling.vercel.app
```

Preview dùng môi trường thử nghiệm riêng để các bài kiểm thử có ghi dữ liệu không ảnh hưởng production. Chỉ public key có thể là NEXT_PUBLIC; không đưa service-role key ra trình duyệt.

Supabase Auth:

- Site URL là `https://ktxcarpooling.vercel.app`.
- Allowlist callback production và recovery tương ứng: `https://ktxcarpooling.vercel.app/auth/callback` và `https://ktxcarpooling.vercel.app/auth/callback?next=/reset-password`.
- Thêm callback của Preview được chọn và local nếu dùng. Kiểm tra email xác nhận/recovery bằng email thử nghiệm; không bật tắt confirmation để che lỗi.
- Xác minh SMTP, sender, hạn mức và template thực tế trước khi mời dùng rộng.

Realtime: publication phải chứa `public.messages`; hai thành viên nhận tin, user ngoài chuyến không đọc được.

## 4. Scheduler hết hạn chuyến

Hàm `public.ktx_expire_open_trips()` xử lý tối đa 200 chuyến OPEN quá giờ mỗi lần, dùng SKIP LOCKED và không tính lặp khi retry. Hàm chỉ dành cho owner/service-role, không cấp browser quyền chạy scheduler.

Nếu project có pg_cron, chủ project có thể tạo lịch sau khi kiểm chứng hàm; trước khi tạo, kiểm tra `cron.job` để không tạo lịch trùng:

```sql
select cron.schedule('ktx-expire-open-trips', '*/5 * * * *',
  'select public.ktx_expire_open_trips();');
```

Xác minh lần chạy thực tế qua lịch sử job. Nếu project không có pg_cron, chọn scheduler backend khác với credentials chỉ lưu server-side; chưa cấu hình thì ghi rõ chưa nghiệm thu.

## 5. Kiểm thử bản phát hành

```powershell
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

Tài khoản thử nghiệm gồm admin, driver verified, hai passenger verified, user chưa verified, user ngoài chuyến và user bị khóa. Các bài ghi dữ liệu chạy trên môi trường thử nghiệm.

- Đăng ký, email callback, recovery; profile đúng dữ liệu và quyền.
- Upload ảnh hợp lệ/quá lớn/sai MIME, signed URL và admin review.
- Xe thật, tạo chuyến theo route; giá/nhãn khu/trường không bị giả khi gọi REST.
- Gửi trùng, sai trip, hai request cạnh tranh trên hai session thật, retry và hủy; DB giữ đúng ghế/trạng thái.
- Chat hai thiết bị, reconnect, user ngoài chuyến, sender giả.
- Bắt đầu/hoàn thành/rating, chống trùng và đếm đúng một lần.
- Notification/report/admin/audit và tài khoản bị khóa.
- Mobile 360/390/768/1280, keyboard, mất mạng và hết session.

`GET /api/health` cung cấp health tiến trình và Git SHA trên Vercel; không được dùng để tuyên bố DB đã sẵn sàng.

## 6. Promote và rollback

- Xác định deployment ID production cũ, release commit và database backup trước cửa sổ chuyển đổi.
- Chỉ promote Preview sau khi backend tương ứng và UAT đạt.
- Dùng Vercel deployment status/logs để xác nhận build và runtime. Đóng MVP khi kiểm thử domain thật với các vai trò đạt.
- Nếu lỗi nghiêm trọng: ngừng nhận ghi, xác định lỗi app hay DB. Chỉ rollback Vercel nếu app cũ vẫn tương thích grants/RPC mới; nếu không phải phục hồi contract DB tương thích trước khi mở ghi lại.
- Không tự động restore snapshot đè các dữ liệu mới tạo sau release. Phải thống kê chênh lệch và chọn forward fix/khôi phục phù hợp.

## 7. Tình trạng phải ghi trong báo cáo

Tách rõ: code đã kiểm, Preview đã build, migration đã áp dụng, quyền/email/Realtime đã kiểm, production đã promote và UAT đã đạt. Không dùng kết quả PGlite để đánh dấu các mục Supabase thật là hoàn thành.
