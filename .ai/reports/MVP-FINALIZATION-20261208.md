# Hoàn thiện MVP thử nghiệm — 08/12/2026

## Phạm vi hiện hành

### Kết quả phát hành mới nhất

- Code `c87cba763ce481cbf2f4bd88f678ae3bb2ac2faf` đã promote deployment `dpl_ECURsRLZg9gbzay3Vx1ieifjDANX` lên `https://ktxcarpooling.vercel.app`.
- Health domain thật trả 200/đúng SHA; login/help 200. Candidate health/help đã kiểm tra; HTML login có method POST, fieldset disabled trước hydration và nhãn mật khẩu.
- CI PR `48088273354`: cả `verify` và `service-uat` success, gồm 53 unit/DB, 30 public E2E, 7 integration qua dịch vụ thật, 3 browser UAT và restore rehearsal trên stack mới.
- Integration local sau restart Realtime cũng đạt 7/7. Bộ 3 browser UAT production riêng local đạt trước bản PostgreSQL-ready; CI sau đó xác minh lại tất cả trên đúng code phát hành, bao gồm login mới.
- CI push `48088257462` đang chạy tại lúc ghi báo cáo; không lấy trạng thái đang chạy làm success. Những commit chỉ cập nhật báo cáo sau code trên không được coi là code production đã thay đổi.
- Rà deployment input không có khóa local, `.env`, `.backups`, `.next-local` hoặc fixture test. PR #3 tiếp tục draft, main chưa merge.
- Lần đọc SQL hậu phát hành không thực hiện được do OAuth refresh lỗi; không xin lại quyền hoặc ghi DB production. Số liệu DB gần nhất nằm trong báo cáo trạng thái trước đợt này. Lỗi DNS tạm thời của Node được kiểm tra lại bằng HTTP client hệ thống và domain đạt.

Các câu “chưa promote” bên dưới mô tả các mốc trước khi chốt phát hành, không thay thế kết quả mới nhất này.

Người dùng yêu cầu tiếp tục triển khai và hoàn thiện MVP. Trong lượt này người dùng quyết định **bỏ SMTP khỏi phạm vi** do giới hạn giai đoạn dùng thử. Giữ auto-confirm như quyết định trước. Không tiếp tục xin OAuth, cấu hình SMTP hoặc lặp yêu cầu gửi thư. Recovery vẫn có mã nguồn và test local, nhưng không được tuyên bố gửi thư production hoạt động.

Mốc nguồn trước thay đổi: `7384b3b`; các diff tài liệu trạng thái đầu lượt là do lượt lập kế hoạch trước của cùng chat, được giữ lại. Không có mã nghiệp vụ chưa commit của tài khoản khác trong workspace tại thời điểm kiểm tra.

## Thay đổi

- Đồng bộ danh sách trường/cơ sở của tìm chuyến với danh mục route trong DB, giống form tạo chuyến. Trước đó search dùng constants tĩnh nên không chọn được trường/campus mới hoặc campus đã chuẩn hóa theo dữ liệu cũ.
- Dropdown tìm kiếm có tên truy cập rõ ràng. Đổi khu sẽ xóa campus cũ để tránh giữ điều kiện của khu khác.
- Production UAT phát hiện ngày đã nhập bị mất khi form chưa hydrate: URL gửi 08/12 thay vì ngày chuyến 15/12. Bộ lọc chờ hydrate trước khi nhận nhập liệu và dùng cập nhật state theo giá trị trước; ca UAT production riêng sau sửa đạt cả ngày, trường và campus.
- Form đăng nhập cũng chờ hydrate, dùng method POST, có autocomplete/nhãn input và xử lý lỗi kết nối; không để thao tác sớm chuyển thông tin đăng nhập thành query string của form GET mặc định.
- Form tạo chuyến và gửi yêu cầu thoát trạng thái chờ khi Server Action lỗi kết nối; giữ nội dung để người dùng thử lại. Form yêu cầu có nhãn input, role alert/status và giới hạn tin nhắn.
- Hướng dẫn sử dụng phản ánh auto-confirm và giới hạn khôi phục mật khẩu của bản thử nghiệm, không cam kết dịch vụ email chưa có.
- Thêm browser UAT toàn hành trình: upload thẻ → admin duyệt → thêm xe → tạo chuyến → lọc đúng trường/cơ sở → yêu cầu → nhận khách → bắt đầu/hoàn thành → đánh giá. Trường/campus test được tạo riêng, không có trong constants, để kiểm chứng luồng theo cấu hình DB.
- UAT local chuyển sang build/start production riêng trong `.next-local`, trỏ localhost từ build-time; tránh hot reload trong quá trình nghiệm thu. Không tái sử dụng bundle đã build với Supabase production.
- Thêm job CI `service-uat`: Supabase CLI 3.5.0, dịch vụ local, integration tests, browser UAT và diễn tập restore. Không upload khóa, Mailpit hoặc browser state.
- Bổ sung ignore ESLint cho `test-results`/`playwright-report`; linter không quét thư mục sinh ra/đang bị test runner dọn.

## Chẩn đoán email đã thực hiện trước khi hoãn

- Vercel runtime logs đã đọc được bằng CLI hiện có. Khoảng 24h không nằm trong retention hiện có; truy vấn 30 phút hoạt động.
- Lần user tái hiện mới ghi `password_recovery_failed`, code unknown/status 500. Auth settings endpoint trả 200; không đủ bằng chứng kết luận lỗi SMTP cụ thể.
- Không in raw provider message, email, token hoặc liên kết recovery ra log. Không reset mật khẩu admin bằng SQL trực tiếp hoặc thay đổi Auth để vượt lỗi gửi thư.

## Khôi phục local

- Script `scripts/rehearse-local-restore.mjs` hardcode container local và helper chặn remote; tạo tên DB scratch ngẫu nhiên có prefix được kiểm tra trước khi drop.
- Dump schema public/Auth/Storage và restore vào DB scratch riêng. Cần role superuser `supabase_admin` của local để phục hồi default ACL do các role Auth/Storage sở hữu; không sửa quyền production.
- Lượt thành công: trước/sau 18 routes, 11 locations, 15 hàm MVP, 21 policy, hash tuyến `9d2fbd19d8667efd57ab9d31d45c1411`. Không có users/trips/objects khi diễn tập.
- Archive SHA-256 `ea19fd90e3cc751397fa26fd4da28da42236625abeb4e44746ff2ff6616db650`; dump và verification giữ trong `.backups/restore-rehearsal`, không đưa vào Git/deployment.
- Đây là bằng chứng phục hồi **reference DB local**, không phải backup dữ liệu production, Auth users thực hoặc binary ảnh Storage.

## Kiểm thử và trạng thái phát hành

- 53 unit/DB tests đạt; typecheck và production build 34 route đạt. Lint đạt sau khi loại đúng thư mục sinh tự động.
- Bài UAT toàn hành trình mới đã đạt riêng trên local. Kiểm tra bộ UAT cuối cùng trên build production riêng và CI được ghi bổ sung sau khi có kết quả.
- Bộ UAT production riêng đã đạt 3/3 sau sửa giữ ngày: chat qua WebSocket, hành trình đầy đủ và recovery/admin local. Bổ sung form login chờ hydrate sau lượt này; CI kiểm tra lại trên commit phát hành.
- Một lượt chạy browser dev đồng thời với typegen/build gặp reload và không đạt; không dùng lượt này làm bằng chứng nghiệm thu. Chuyển browser UAT sang assets production bất biến và chạy kiểm tra tuần tự.
- CI `48087226042` khởi động stack mới và phát hiện Realtime test gửi tin trước khi CDC sẵn sàng, dù WebSocket đã SUBSCRIBED. Sửa integration để đợi system event `extension=postgres_changes`, `status=ok`; UI cũng chỉ báo kết nối trực tiếp sau tín hiệu này. Không dùng sleep hoặc bỏ tiêu chí nhận tin. Tham chiếu: https://supabase.com/kb/troubleshooting/realtime-postgres-changes-troubleshooting.
- Chưa thay schema hoặc ghi dữ liệu Supabase production trong đợt này. Bản cũ `ab03a6b` vẫn là production cho đến khi candidate mới đạt và được promote.

## Còn lại ngoài kết quả local

- Quyền admin đã có trong DB, nhưng chủ tài khoản chưa xác nhận truy cập được production; không dùng kết quả admin local để đánh dấu xong.
- SMTP/recovery production được hoãn theo quyết định người dùng, không còn là điều kiện chặn phạm vi MVP thử nghiệm hiện tại.
- Chưa có bản backup production/diễn tập phục hồi dữ liệu thực; chưa có Preview hosted tách DB hoặc nghiệm thu nhóm sinh viên thực tế.
- PR #3 còn draft/main chưa merge; chỉ đóng nghiệm thu toàn bộ sau khi các điều kiện vận hành còn lại có bằng chứng hoặc phạm vi được chốt rõ.
