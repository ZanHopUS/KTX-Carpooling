# Trạng thái và kế hoạch triển khai tiếp theo — 08/12/2026

## Kết quả kiểm tra hiện tại

- Website công khai: health HTTP 200, commit `ab03a6b000e4b8149ea42174da4c36624f54e588`; login/forgot-password HTTP 200; khách vào tạo chuyến được chuyển login.
- CSDL live: 4 profiles, 62 locations, 120 routes, 0 trips, 0 hồ sơ chờ duyệt. Admin `noreply.ktxcarpooling@gmail.com` có role admin/account active; chưa có xác nhận chủ tài khoản đã đặt mật khẩu và đăng nhập được.
- Storage `verification_docs` private, giới hạn 3145728 byte. Publication Realtime có `public.messages`.
- Cron gần nhất quan sát: succeeded lúc 18:05 ngày 08/12/2026 giờ Việt Nam (11:05 UTC).
- Repo sạch tại đầu lượt; HEAD `7384b3b` chỉ bổ sung báo cáo sau code release `ab03a6b`. PR #3 draft, chưa merge; main vẫn `9d30b5a`. CI PR trên HEAD `48017434225` success.
- Kết quả test đã xác minh trong đợt phát hành trước: 53 unit/DB, 7 integration dịch vụ local, 2 browser UAT local (recovery/admin và chat hai context), 30 public E2E; lint/typecheck/build đạt. Lượt rà soát này không chạy lại các test không có thay đổi code.
- Không có bằng chứng mới về Custom SMTP, nhận email production, backup/restore hoặc Preview dùng DB riêng. Không đánh dấu các mục này hoàn thành.

## Đánh giá tiến độ

Mã MVP đã phát hành và có môi trường test dịch vụ thật độc lập. Chưa đóng TASK-009: cần chứng minh admin vận hành được production, luồng người dùng thật đạt, khôi phục được dữ liệu và main được đồng bộ. Không dùng số trang hoặc số test để suy ra phần trăm hoàn thiện sản phẩm.

## Kế hoạch phần còn lại

| Thứ tự | Ưu tiên | Hành động cụ thể | Điều kiện hoàn tất | Ước lượng công kỹ thuật |
|---|---|---|---|---|
| 1 | P0 | Lấy mã lỗi recovery từ bản mới hoặc logs Vercel đã lọc; xác minh Custom SMTP trong dashboard. Phân biệt địa chỉ chưa được phép, quota, sai thông tin SMTP hoặc lỗi provider theo bằng chứng | Chủ tài khoản nhận thư, tự đặt mật khẩu, đăng nhập lại và mở được `/admin/verifications` trên domain thật | 0,5–1 ngày sau khi đủ thông tin/quyền cấu hình |
| 2 | P0 | Chốt phương án backup Postgres/Auth/Storage, phạm vi và nơi lưu; tạo bản backup theo công cụ hỗ trợ, diễn tập restore trên môi trường tách biệt; đối chiếu hai migration tổng hợp hosted với chuỗi local | Có bằng chứng restore và bảng đối chiếu contract/version; không chạy lại baseline trên DB cũ | 0,5–1 ngày, tùy khả năng dịch vụ |
| 3 | P0 | Bổ sung UAT trình duyệt cho upload/duyệt thẻ, tạo/tìm chuyến, xử lý yêu cầu và lifecycle. Kiểm thử quyền bị khóa, mất session/mạng và retry. Chuẩn bị Preview riêng nếu cần chia sẻ cho người thử; local hiện có chưa phải Preview hosted | Các ca quan trọng có session thật, bước tái hiện, kết quả và bằng chứng; xác minh mọi URL test trỏ DB test | 1–2 ngày |
| 4 | P0 | Sau khi 1–3 đạt, chạy smoke test production có kiểm soát bằng tài khoản được chỉ định; review PR #3, đồng bộ main, kiểm tra tác động auto-deploy và SHA domain sau phát hành | Không lỗi P0/P1; nguồn–DB–deployment truy vết được; có cách rollback tương thích DB | 0,5–1 ngày + thời gian sửa lỗi |
| 5 | P1 | Thử nghiệm đề xuất 5–10 sinh viên, phân công người duyệt thẻ/báo cáo, ghi nhận số yêu cầu/chuyến hoàn thành và lỗi; chốt quyết định mở rộng | Có phản hồi sử dụng thật và quyết định tiếp tục/sửa/mở rộng | 5–7 ngày quan sát, chưa tạo lịch tự động |

Ước lượng còn lại **3–5 ngày công kỹ thuật**, chưa tính chờ nhà cung cấp, người thử, review và lỗi mới. Có thể chuẩn bị 2–3 trong lúc chờ email, nhưng không bỏ qua điều kiện admin truy cập được trước khi mở nhóm thử.

## Quyết định và phạm vi giữ nguyên

- Giữ auto-confirm email cho giai đoạn thử nghiệm theo lựa chọn đã có. Trước mở rộng cần quyết định lại xác nhận quyền sở hữu email sinh viên.
- Chưa cần bật Observability Plus để hoàn tất UAT. Audit tối ưu riêng vẫn chờ lựa chọn; không tự nâng gói hoặc suy đoán số liệu chi phí/độ trễ.
- OCR, Messenger/Zalo, thanh toán trực tuyến và GPS matching tiếp tục ở backlog sau MVP.
- Nếu backup, SMTP hoặc Preview cần dịch vụ trả phí, chuẩn bị phương án và chi phí được xác minh trước khi xin quyết định; không tự mua/nâng gói.
- Không yêu cầu gửi mật khẩu, SMTP password, API key hoặc liên kết recovery trong chat.

## Bước bắt đầu ngay

Hoàn tất chẩn đoán recovery production. Dùng thông báo mới trên `/forgot-password` hoặc mã `password_recovery_failed` trong Vercel runtime logs; đối chiếu cấu hình SMTP, rồi sửa đúng nguyên nhân. Chỉ xác nhận thành công khi chủ tài khoản nhận được thư và đăng nhập admin được. Các phiên OAuth logs trước timeout không phải kết nối đã hoàn thành và không tiếp tục lặp lại cách đó.
