# Thực thi tiếp nối MVP — 08/12/2026

## Trạng thái

IN_PROGRESS. User yêu cầu bắt đầu triển khai kế hoạch và tiếp tục sau một lần ngắt. Mốc nguồn trước thay đổi: `ed52449`. Tài liệu kế hoạch chưa commit trước lượt này là thay đổi của cùng phiên làm việc, được giữ lại.

### Bản sửa đã phát hành

- Code commit: `ab03a6b000e4b8149ea42174da4c36624f54e588`.
- Production deployment: `dpl_D8pMHzCQobu3n9id9FWza8pKjkKc`; đã promote đúng project `zan-hop/ktxcarpooling`.
- Domain công khai health trả 200 và đúng SHA trên; candidate health và forgot-password đã kiểm tra trước promote.
- CI push `48016771751` và PR `48016782216` đạt trên code commit này.
- Rà deployment input: không có file `.env`, `.backups`, `.next-local`, khóa hay fixtures test được upload. Fixture local sau kiểm thử: 0 user UAT, 0 chuyến còn lại.
- Không thay đổi schema/dữ liệu hoặc bật tắt email confirmation trên production trong đợt này.
- PR #3 vẫn draft; không đánh dấu toàn bộ MVP DONE khi SMTP/admin production và backup/restore còn mở.

## Kiểm tra admin/email production

- User xác nhận chưa đặt mật khẩu/đăng nhập được admin, và form forgot-password báo không gửi được yêu cầu.
- Không có sự kiện recovery trong truy vấn aggregate `auth.audit_log_entries` 24 giờ tại lúc kiểm tra; không suy diễn điều này thành kết luận về SMTP.
- Công cụ browser lỗi thiếu module runtime `browser-service.mjs`; không sử dụng cookies/session của browser qua đường khác.
- `query_logs` thiếu scope analytics. Yêu cầu OAuth gộp quyền database bị auto-review chặn; đã thu hẹp chỉ còn `analytics:read`. Hai phiên chờ callback hết hạn. Dừng lặp OAuth; chưa đọc được Auth logs production.
- Ảnh user gửi báo `OAuth authorization request already approved`; đây không phải bằng chứng CLI đã nhận callback. Kết quả CLI xác nhận timeout.
- Đang chờ user kiểm tra trạng thái Custom SMTP trong dashboard. Không lấy các giới hạn của default SMTP làm chẩn đoán đã xác minh khi chưa có mã lỗi/config thực tế.
- Bổ sung xử lý lỗi email theo code và log chỉ có event/code/status; không ghi email, raw provider message, token, URL recovery hoặc mật khẩu.

## Môi trường test tách biệt đã thực hiện

- Docker Desktop chạy thành công; Supabase CLI 3.5.0 tạo stack local và áp dụng toàn bộ migration trên DB mới.
- API `127.0.0.1:54321`, DB 54322, Mailpit 54324; app test 3107 dùng `.next-local`. Production `.env.local` không bị ghi đè.
- Tham số gửi email/xác nhận trong `supabase/config.jsonc` chỉ áp dụng local. Production auto-confirm giữ theo quyết định thử nghiệm của user.
- Khóa local lưu `.backups/local-supabase/status.json`, bị loại khỏi Git/deployment. Helper test chặn endpoint remote; fixture được tạo và dọn bằng ID cụ thể.

## Bằng chứng và sửa lỗi

- Integration đầu tiên: 5 ca đạt, Realtime không nhận tin dù báo SUBSCRIBED. Đã xác minh publication, tenant, replication slot và quyền đọc REST; system event báo đã subscribe PostgreSQL.
- Sau khi gọi `realtime.setAuth(session.access_token)` trước subscribe, integration đạt 7/7. Áp dụng việc gắn JWT trước join cho ChatClient, có cleanup khi component unmount.
- Browser test chat dùng hai context đăng nhập riêng, xác minh cả nội dung hiển thị và frame `postgres_changes` qua WebSocket; không lấy polling làm bằng chứng Realtime.
- Browser recovery dùng email trong Mailpit và cùng browser context: callback PKCE đúng, đổi mật khẩu, đăng nhập mới, vào admin và mật khẩu cũ bị từ chối.
- Lần recovery test đầu hết tổng thời gian 30s khi Next dev biên dịch; tăng giới hạn tổng cho bộ local, không bỏ tiêu chí. Bộ 2 browser tests sau đó đạt.
- ESLint ban đầu quét nhầm build `.next-local`; đã bổ sung ignore cho build và `.backups`, giữ kiểm tra source.

## Kiểm chứng hiện tại

| Kiểm tra | Kết quả |
|---|---|
| `npm run test:integration` | 7/7 đạt trên Auth, REST, Storage và Realtime thật local |
| `npm run test:e2e:local` | 2/2 đạt: recovery/admin và chat hai browser |
| `npm test` | 53/53 đạt |
| `npm run lint` | Đạt sau bổ sung ignore build local |
| `npm run typecheck` | Đạt |
| `npm run build` | Đạt, 34 route |
| `npm run test:e2e` | 30/30 desktop/mobile đạt trên production build |

Không coi kết quả local là bằng chứng đã gửi được email production, đã truy cập admin thật hoặc đã hoàn tất backup/restore và Preview riêng. Các mốc này vẫn mở trong TASK-009.

## Tiếp theo

1. Kiểm thử public E2E của production build và rà deployment input.
2. Phát hành bản sửa chat/chẩn đoán email sau các kiểm tra; không thay đổi schema/dữ liệu production cho bản sửa này.
3. Dựa trên Custom SMTP hoặc mã lỗi thực tế để xử lý gửi thư production; chủ tài khoản tự đặt mật khẩu, không chia sẻ credentials trong chat.
4. Tiếp tục backup/restore, Preview và UAT production có kiểm soát sau khi admin truy cập được.
