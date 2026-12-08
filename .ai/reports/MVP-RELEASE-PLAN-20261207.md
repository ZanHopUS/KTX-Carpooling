# Kế hoạch hoàn thiện và phát hành MVP — 07/12/2026

## 1. Mục tiêu và phạm vi

- Production hiện có: https://ktxcarpooling.vercel.app/.
- Tiếp tục dùng project và dữ liệu Supabase cũ đã resume. Không tạo lại database.
- Mục tiêu: đồng bộ mã nguồn đang làm với website đã triển khai và nghiệm thu hành trình sinh viên/tài xế/admin trên dữ liệu thử nghiệm có kiểm soát.
- Đây là kế hoạch triển khai, chưa phải xác nhận production đã hoàn thành hoặc cho phép tự động chạy mọi file SQL.
- Kế hoạch này cập nhật mốc phát hành MVP của kế hoạch WEBSITE-COMPLETION-PLAN-20261121.md. V2 tiếp tục là backlog riêng.

## 2. Hiện trạng có bằng chứng

| Hạng mục | Bằng chứng | Kết luận |
|---|---|---|
| Website Vercel | GET bằng Invoke-WebRequest ngày 07/12: `/`, `/login`, `/register` HTTP 200 | Đã có bản triển khai hoạt động |
| Trang bổ sung | `/forgot-password`, `/history`, `/notifications`, `/help`, `/privacy` HTTP 404 | Chưa hiện diện trên bản public tại thời điểm kiểm tra |
| Admin khi chưa đăng nhập | GET `/admin` dẫn tới nội dung trang đăng nhập | Có bảo vệ truy cập ở luồng chưa đăng nhập; chưa kiểm chứng quyền admin khi có session |
| Mã nguồn local | `git status --short`: nhiều file sửa/thêm chưa commit, gồm các route trên | Local có nhiều thay đổi chưa được đưa vào checkpoint; chưa xác minh commit của deployment Vercel |
| Supabase cũ | Lần kiểm tra ngay trước kế hoạch: `node scripts/check-backend.mjs` ngoài sandbox trả HTTP 200 cho 8 bảng/các cột được chọn | Kết nối hoạt động; chưa chứng minh RPC, RLS, Storage, trigger và dữ liệu đều khớp |
| Kiểm tra local gần nhất | `npm test`: 24/24 đạt; `npm run lint`: exit 0; `npm run typecheck`: exit 0 | Nền tảng kiểm tra local đạt |
| Production build gần nhất trong phiên triển khai | Next.js 16.4.6 build thành công, sinh 33 trang/route | Mã local từng build được; phải build lại release commit trước deploy |
| Kiểm thử DB | `tests/database.test.mjs`: PostgreSQL trong bộ nhớ, giả lập auth/storage plumbing | Có kiểm chứng SQL/RLS độc lập, chưa thay thế kiểm thử Supabase thật và nhiều kết nối đồng thời |
| Phụ thuộc backend của app mới | `src/app/**/actions.ts` gọi các RPC `ktx_*`; migration `20261121000000_v1_workflows.sql` | Không đưa app mới lên production trước khi các contract backend tương ứng đạt |

Không lấy 404 làm bằng chứng duy nhất rằng toàn bộ deployment là commit cũ: cần kiểm tra Git SHA, branch và cấu hình project Vercel tại mốc đầu tiên.

## 3. MVP được nghiệm thu gồm những gì

Hành trình chính:

Đăng ký email sinh viên → xác nhận email → tải thẻ KTX → admin duyệt → khai báo xe → đăng/tìm chuyến → gửi và xử lý yêu cầu → chat → bắt đầu/hoàn thành hoặc hủy → đánh giá → xem lịch sử, thông báo và báo cáo sự cố.

| Nhóm | Phạm vi phải có ở MVP |
|---|---|
| Tài khoản | Đăng ký/đăng nhập/đăng xuất, email xác nhận/gửi lại, quên/đặt lại mật khẩu, session hết hạn, tài khoản bị khóa |
| Danh tính | Hồ sơ, MSSV/khu/tòa, upload ảnh riêng tư, trạng thái và lý do từ chối, gửi lại hồ sơ |
| Xe và chuyến | Xe thật thuộc người đăng; điểm đi/đến và campus hợp lệ; ngày giờ Việt Nam; một hành khách mỗi chuyến xe máy; giá tính theo tuyến đã lưu |
| Ghép chuyến | Bộ lọc, phân trang, gửi lời nhắn, chống gửi trùng đang hoạt động, duyệt/từ chối/hủy, bảo toàn ghế khi retry/đồng thời |
| Trong và sau chuyến | Chat realtime/reconnect, bắt đầu/hoàn thành/hủy đúng quyền, đánh giá một lần sau hoàn thành, thống kê nhất quán |
| Quản lý | Lịch sử, thông báo trong ứng dụng, báo cáo sự cố, admin duyệt hồ sơ/xử lý báo cáo/quản lý tài khoản và nhật ký |
| Trải nghiệm | Mobile/desktop, trạng thái tải/trống/lỗi/404, thao tác bàn phím, hướng dẫn và thông tin dữ liệu cá nhân |

Không đưa OCR tự động, Messenger/Zalo, ví điện tử/VietQR có xác nhận thanh toán, huy hiệu và matching GPS vào điều kiện phát hành MVP. Tìm bằng form phải hoạt động độc lập với Gemini; parser tiếng Việt chỉ là hỗ trợ nếu đã kiểm chứng, không là dependency chặn luồng cốt lõi.

## 4. Lộ trình triển khai

Ước lượng cho một người triển khai toàn thời gian, dựa trên việc đã có phần lớn code: khoảng **7–12 ngày làm việc**, gồm khoảng dự phòng. Không phải cam kết ngày phát hành; thời gian chờ quyền truy cập, email/provider và xử lý sai lệch DB lớn nằm ngoài ước lượng. Cập nhật lại sau M1.

| Mốc | Ước lượng | Công việc | Đầu ra và điều kiện đi tiếp |
|---|---|---|---|
| M0 — Đối chiếu bản đang chạy | 0,5–1 ngày | Xác định deployment/commit/branch/root directory Vercel; phân loại diff local; đối chiếu route public với route local; rà CI | Có ma trận local–preview–production và danh sách thay đổi dự kiến phát hành |
| M1 — Xác minh CSDL cũ và cấu hình | 1–2 ngày | Xuất schema, RPC/grants, trigger/RLS/index, auth users/profile state; kiểm tra storage, realtime và địa điểm/tuyến; backup; lập migration phần chênh lệch | Có baseline hiện hành, bản sao kiểm thử tách biệt, migration bổ sung được review và kế hoạch rollback phù hợp |
| M2 — Hoàn thiện luồng cốt lõi | 2–3 ngày | Xử lý sai lệch giữa app và DB; kiểm thử email/session/upload/admin; tạo xe/chuyến; duyệt nguyên tử; hủy/hoàn thành/rating; notification và báo cáo | Hành trình end-to-end đạt với tài xế/hành khách/admin trên môi trường thử nghiệm |
| M3 — Hoàn thiện giao diện và Preview | 1–2 ngày | Đưa các route còn thiếu lên Vercel Preview; sửa responsive/form/feedback; kiểm tra điều hướng; hoàn thiện nội dung hỗ trợ | Không 404 ngoài ý muốn, nút chết hoặc thông báo thành công giả trong luồng MVP |
| M4 — Nghiệm thu và chuẩn bị phát hành | 1–2 ngày | Build/CI; kiểm thử quyền âm tính, nhiều phiên và thao tác đồng thời; UAT; cấu hình production; diễn tập release/rollback | Không còn lỗi chặn/cao; có release commit, báo cáo bằng chứng và gói triển khai sẵn sàng |
| M5 — Cập nhật production và theo dõi | 0,5–1 ngày | Áp dụng thay đổi backend đã kiểm chứng theo thứ tự tương thích; deploy đúng commit; smoke test và theo dõi lỗi | Website Vercel và Supabase cũ hoạt động đúng cùng phiên bản; có nhật ký phát hành và người phụ trách vận hành |

## 5. Backlog triển khai đề xuất

Các mã dưới đây là đầu việc của kế hoạch, chưa tự động chuyển thành task READY. Khi mở thực thi, bổ sung scope file, dependency và cách kiểm chứng theo `.ai/execution-protocol.md`.

| Mã | Ưu tiên | Nội dung | Phụ thuộc | Nghiệm thu |
|---|---|---|---|---|
| MVP-01 | P0 | Đối chiếu Git/Vercel và đóng gói release local | — | Xác định đúng commit live; phân loại đủ diff hiện có; không đưa secret vào Git |
| MVP-02 | P0 | Audit chỉ đọc Supabase cũ và backup | 01 | Đối chiếu 10 RPC app gọi, các helper, trigger, RLS/grants, bucket, realtime và dữ liệu chuẩn |
| MVP-03 | P0 | Chuẩn bị migration bổ sung tương thích dữ liệu cũ | 02 | Chạy thử trên bản sao; không mất dữ liệu; thống kê/constraint không xung đột; rollback được diễn tập |
| MVP-04 | P0 | Auth, email và hồ sơ/xác minh | 03 | Link đúng origin; email chưa xác nhận không ghép chuyến; admin duyệt được; ảnh không public |
| MVP-05 | P0 | Xe, tuyến, giá và tạo/tìm chuyến | 03,04 | Xe thật, đúng chủ; giá authoritative; campus khớp tuyến; form nhập sai bị chặn server/DB |
| MVP-06 | P0 | Gửi/duyệt/từ chối/hủy và lifecycle | 05 | Request đúng trip; không vượt ghế; người ngoài bị chặn; retry và hai tài xế/hành khách thao tác đồng thời không làm sai dữ liệu |
| MVP-07 | P1 | Chat, rating, lịch sử và thông báo | 06 | Hai browser nhận tin không reload; reconnect không trùng; đánh giá đủ điều kiện; thống kê và thông báo đúng người |
| MVP-08 | P1 | Báo cáo, admin và nhật ký | 04,06 | Người gửi theo dõi được kết quả; người bị báo không đọc được dữ liệu người gửi; action quản trị có lý do và log |
| MVP-09 | P1 | Responsive, lỗi/empty/loading, hướng dẫn và các route public thiếu | 04–08 | Kiểm thử ma trận trang trên mobile/desktop, bàn phím và session hết hạn |
| MVP-10 | P0 trước release | Preview, regression, CI và UAT | 03–09 | Lint/typecheck/test/build đạt; E2E Supabase thật đạt; không lỗi P0/P1 |
| MVP-11 | P0 trước release | Cấu hình Vercel production, email, scheduler và rollback | 10 | Gói phát hành có thể review; deploy/DB ordering và khôi phục được kiểm chứng |
| MVP-12 | P0 trước đóng MVP | Production smoke test và bàn giao | 11 | Test trên domain thật đạt; báo cáo nghiệm thu, giới hạn còn lại và runbook được bàn giao |

## 6. Các điểm phải xử lý riêng khi dùng CSDL cũ

1. Không chạy baseline `20260920000000_baseline.sql` lên DB cũ như bước cài mới. Baseline dùng cho kiểm thử/tái tạo môi trường trống; chỉ dùng migration phần chênh lệch đã review cho hệ thống đang có dữ liệu.
2. Không chạy nguyên gói SQL mới chỉ vì các bảng đã trả 200. `20261121000000_v1_workflows.sql` có thay đổi grants/policies/triggers/storage; phải kiểm tra tác động lên app cũ, dữ liệu cũ và các routine đã tồn tại.
3. Kiểm tra các trigger cũ đang cập nhật rating, bộ đếm, tạo profile hoặc thông báo để không tính hai lần sau khi thêm workflow mới.
4. Đối chiếu người dùng cũ: trạng thái xác nhận email trong Auth, `account_status`, `verification_status`, vai trò admin, tài khoản thiếu profile. Không hàng loạt đánh dấu verified/active để làm cho luồng chạy được.
5. Đối chiếu đường dẫn ảnh thẻ cũ và bucket cũ. Nếu cần chuyển, có manifest đối chiếu trước/sau, quyền đọc đúng, không xóa nguồn trước khi kiểm chứng xong.
6. Chỉ bổ sung địa điểm/tuyến còn thiếu sau đối chiếu campus/name/area_code. Không tự động nhập seed làm thay đổi khoảng cách/giá hiện hữu.
7. Đảm bảo helper và RPC chỉ có quyền cần thiết; kiểm tra cả các RPC cũ còn callable qua REST, không chỉ các RPC mới trong source.
8. Xác định cách snapshot/back up và phục hồi phù hợp với gói Supabase đang dùng; diễn tập trên môi trường tách biệt. Rollback Vercel không tự rollback database.

## 7. Cấu hình đích của bản phát hành

| Thành phần | Cấu hình / kiểm chứng |
|---|---|
| Vercel Production | Dùng nguyên URL/key public của Supabase cũ; `NEXT_PUBLIC_SITE_URL=https://ktxcarpooling.vercel.app`; xác minh biến ở đúng environment và rebuild khi thay biến public |
| Vercel Preview | Tách biến môi trường và môi trường DB thử nghiệm để UAT có ghi dữ liệu không ảnh hưởng người dùng thật |
| Auth | Site URL và redirect allowlist cho domain thật; xác nhận email và recovery quay lại đúng callback; kiểm chứng việc đổi mật khẩu với một email thử nghiệm |
| Email | Kiểm tra khả năng gửi đến email sinh viên, quota/rate limit và nội dung email; cấu hình SMTP phù hợp trước khi mời thử nghiệm rộng |
| Storage | Bucket private `verification_docs` của workflow mới hoặc mapping được kiểm chứng với bucket cũ; size/type policy và signed URL hoạt động |
| Realtime | Publication và RLS của `messages`; test subscribe bằng JWT hai thành viên và một user ngoài chuyến |
| Hết hạn chuyến | Scheduler tin cậy gọi `ktx_expire_open_trips()` theo nhịp phù hợp; không cấp quyền service-role cho trình duyệt; kiểm chứng job chạy và retry không lặp thông báo |
| Giám sát | Vercel logs + Supabase logs; theo dõi lỗi auth, RPC, upload và realtime; ghi rõ cách nhận và xử lý sự cố |

## 8. Ma trận nghiệm thu tối thiểu

Tài khoản thử nghiệm: admin, tài xế verified, hai hành khách verified, user chưa verified, user không liên quan và user bị khóa. Có thể dùng bản sao môi trường để giữ đúng dữ liệu/quyền mà không tác động production.

| Luồng | Kết quả cần đạt |
|---|---|
| Đăng ký và email | Tạo đúng profile; link đúng domain; không giả lập đã xác minh; gửi lại link hoạt động |
| Quên mật khẩu | Email thử nghiệm nhận được; link đúng callback/recovery; mật khẩu mới đăng nhập được; link sai/hết hạn có hướng xử lý |
| Upload và duyệt thẻ | Đúng file type/size; DB lỗi không báo thành công; user khác không đọc ảnh; admin duyệt/từ chối có ghi nhận |
| Đăng/tìm chuyến | Xe của chủ chuyến; ngày giờ tương lai; đúng KTX/trường/campus; giá không thể sửa qua request trực tiếp |
| Duyệt đồng thời | Hai yêu cầu cạnh tranh chỉ một được nhận; ghế và canonical passenger/request khớp; request sai trip bị chặn |
| Hủy và retry | Quyền đúng; ghế mở lại theo trạng thái/thời gian; retry không tăng thống kê hai lần |
| Chat | Hai thiết bị nhận tin; reconnect đồng bộ; giả sender và user ngoài chuyến bị chặn |
| Hoàn thành và đánh giá | Không bỏ qua trạng thái bắt đầu; chỉ thành viên đánh giá đúng đối tác; không trùng; average/count đúng |
| Admin và báo cáo | Không tự nâng quyền; xử lý có audit log; tài khoản bị khóa không gọi được nghiệp vụ; không lộ báo cáo cho người bị báo |
| Mobile và lỗi dịch vụ | Kiểm tra 360/390/768/1280px; session hết hạn, mất mạng, upload/RPC timeout; không treo form hoặc báo thành công giả |
| Sau deploy | Domain thật mở được route MVP; auth callback đúng domain; smoke test tài xế/hành khách/admin bằng dữ liệu thử nghiệm đã quy định |

P0: lỗi mất/lộ dữ liệu, vượt quyền, hỏng hành trình cốt lõi. P1: lỗi chức năng thuộc phạm vi MVP không có đường xử lý chấp nhận được. Cả P0/P1 phải được xử lý hoặc điều chỉnh phạm vi rõ ràng trước phát hành.

## 9. Điều kiện đóng MVP và trình tự bắt đầu

- Có release commit truy vết được và deployment Vercel đúng commit đó.
- Hợp đồng schema/RPC/RLS/Storage/Realtime trên Supabase cũ đã được kiểm chứng.
- Lint/typecheck/test/build và ma trận UAT đạt; không lấy 24 test local làm thay cho E2E trên Supabase thật.
- Các route đang 404 xuất hiện và hoạt động đúng trên release target.
- Có backup, phương án rollback, runbook hỗ trợ và đầu mối quản trị.
- Những tính năng V2 chưa hỗ trợ không xuất hiện như cam kết đã hoạt động trong giao diện MVP.

Bắt đầu theo thứ tự: MVP-01 → MVP-02 → MVP-03. Sau khi backend đã tương thích, hoàn thiện MVP-04–09, nghiệm thu Preview và đưa đúng release lên Vercel hiện có. Không cần tạo website hoặc CSDL production mới.
