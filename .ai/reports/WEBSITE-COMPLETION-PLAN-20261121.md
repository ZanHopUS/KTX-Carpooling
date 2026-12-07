# Kế hoạch triển khai và hoàn thiện website KTX Carpooling

- Ngày lập: 21/11/2026.
- Yêu cầu: lập kế hoạch triển khai và hoàn thiện toàn bộ website.
- Mốc mã nguồn đã kiểm tra: `9d30b5a`; lệnh `git status --short` không có thay đổi trước khi lập tài liệu.
- Trạng thái: kế hoạch đề xuất; chưa thực thi code, migration hoặc triển khai dịch vụ.
- Phạm vi mặc định: V1 vận hành đầy đủ cho sinh viên và admin; V2 chứa các tích hợp mở rộng trong roadmap hiện có.
- Ước lượng dưới đây là ngày công, không phải cam kết ngày phát hành; chưa biết quy mô đội, quyền truy cập hạ tầng và ngân sách dịch vụ.

## 1. Mục tiêu và định nghĩa hoàn thành

V1 phải chạy được xuyên suốt: đăng ký → xác minh email → hoàn thiện hồ sơ/xe → tải thẻ KTX → admin duyệt → đăng/tìm chuyến → gửi/duyệt yêu cầu → chat → bắt đầu/hoàn thành/hủy chuyến → đánh giá → lịch sử/thông báo/báo cáo vi phạm.

Hoàn thành một chức năng bao gồm giao diện, server validation, phân quyền, dữ liệu bền vững, trạng thái lỗi và kiểm chứng thực tế. Có file hoặc build thành công chưa đủ để nghiệm thu nghiệp vụ.

Không đánh dấu toàn bộ website hoàn thành khi V2 vẫn ở dạng placeholder. Có thể phát hành V1 riêng khi toàn bộ tiêu chí V1 đạt, đồng thời công khai phần V2 chưa phát hành trong tài liệu vận hành.

## 2. Cơ sở lập kế hoạch

| Bằng chứng | Kết luận sử dụng trong kế hoạch |
|---|---|
| `.ai/project-state.md`, `.ai/epics/ROADMAP.md`, `.ai/tasks/TASK-001.md` đến `TASK-008.md` | Có lịch sử đánh dấu DONE/COMPLETED nhưng một số phần chỉ được kiểm chứng tĩnh; cần đối chiếu lại theo tính năng |
| `src/lib/mappers/tripMapper.ts`, `toDbTripInsertPayload()` và `ensureDriverDependencies()` | Tạo chuyến ghi `open`; đang tự tạo xe mặc định với biển số `59-KTX1` và gán `verified` |
| `src/app/(main)/trips/[id]/actions.ts`, `createTripRequestAction()` | Đọc trực tiếp DB nhưng kiểm tra `OPEN`/`REQUESTED`; ghi trạng thái chữ hoa và các trường yêu cầu cần đối chiếu schema |
| Cùng file, `acceptTripRequestAction()` | Kiểm tra chủ chuyến nhưng chưa ràng buộc request thuộc chuyến đó; cập nhật nhiều bước chưa có giao dịch nguyên tử |
| `src/app/(main)/trips/[id]/chat/ChatClient.tsx`; tìm `channel`, `subscribe`, `postgres_changes`, `setInterval` trong `src` không có kết quả | Chat cập nhật state cục bộ, chưa có cơ chế nhận tin realtime |
| `src/app/(auth)/actions.ts`, `registerAction()` | Có đường bỏ qua lỗi gửi email và gán `email_verified: true`; cần kiểm chứng lại theo trạng thái Supabase Auth |
| `src/lib/messenger.ts`, `sendMessengerNotification()` | Chưa gửi thông báo thật; hàm có thể trả true sau khi chỉ kiểm tra token |
| `supabase/schema.sql`, `supabase/migrations/20260921_create_messages.sql` | Schema tổng là ghi chú; migration hiện có chưa tái tạo toàn bộ hệ thống |
| `docs/database/live-schema-baseline.md` | Bằng chứng schema lịch sử ngày 22/09/2026; DB hiện tại vẫn UNKNOWN cho đến khi kiểm tra lại |
| Kiểm tra local ở lượt đánh giá trước: `npx tsc --noEmit --incremental false`, `npm run lint`, `npm run build` | TypeScript đạt; lint 0 lỗi/17 cảnh báo; build biên dịch thành công rồi dừng `spawn EPERM`; chưa xác nhận production build hoàn tất |
| `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md` | `src/proxy.ts` phù hợp quy ước Next.js 16; không áp dụng khuyến nghị đổi về middleware trong audit cũ |

## 3. Phạm vi từng khu vực website V1

Các URL mới dưới đây là đề xuất tổ chức trang, chưa phải route đã tồn tại.

| Khu vực | Nội dung phải hoàn thiện | Điều kiện nghiệm thu |
|---|---|---|
| Trang chủ `/` | Nội dung đúng năng lực thật; tìm nhanh truyền bộ lọc; điều hướng, FAQ và liên kết hỗ trợ | Không có nút chết hoặc cam kết tính năng chưa hoạt động |
| Auth `/login`, `/register`, callback; trang quên/đặt lại mật khẩu mới | Đăng ký, xác minh email, gửi lại email, khôi phục mật khẩu, đăng xuất, hết hạn session | Dùng được bằng email thử nghiệm; xử lý link sai/hết hạn; không tự giả lập đã xác minh |
| Dashboard `/dashboard` | Chuyến sắp tới, yêu cầu cần xử lý, trạng thái hồ sơ, thống kê đúng | Số liệu khớp DB và quyền của người xem |
| Hồ sơ `/profile`, `/profile/verify` | Sửa thông tin, tải thẻ, lý do từ chối, gửi lại, bảo vệ ảnh giấy tờ | Người dùng không sửa được role/trạng thái duyệt; ảnh private dùng URL có hạn |
| Quản lý xe `/profile/vehicles` mới | Khai báo/sửa/chọn xe, biển số, trạng thái xe; bổ sung duyệt giấy tờ nếu chính sách yêu cầu | Không tạo xe giả hoặc tự xác minh xe; chỉ dùng xe đáp ứng quy tắc đã chốt |
| Tìm chuyến `/trips` | Lọc khu, trường/campus, ngày, giờ; xếp hạng; phân trang; dữ liệu trống/lỗi | Không trả chuyến hết chỗ, hết hạn hoặc không đúng bộ lọc; giữ bộ lọc trong URL |
| Tạo/chi tiết chuyến `/trips/create`, `/trips/[id]` | Validation thời gian, xe, điểm đón/đến, ghế, giá; xem và hủy theo quyền | Người chưa được xác minh không tạo/gửi yêu cầu; dữ liệu ghi đúng schema |
| Yêu cầu `/requests` | Tab tài xế/hành khách, gửi, duyệt, từ chối, hủy, trạng thái rõ ràng | Không duyệt nhầm chuyến; không vượt ghế; bấm lặp/đồng thời không tạo dữ liệu sai |
| Chat `/trips/[id]/chat` | Realtime hai chiều, reconnect, lỗi gửi, chống trùng, quick replies | Hai trình duyệt nhận tin không reload; người ngoài không đọc/gửi được |
| Lịch sử `/history` mới; đánh giá tại chuyến | Lịch sử hai vai trò; hoàn thành/hủy; đánh giá và số chuyến | Thống kê cập nhật đúng một lần; chỉ người tham gia chuyến đủ điều kiện được đánh giá |
| Thông báo `/notifications` mới | Yêu cầu mới, kết quả duyệt, hủy chuyến, tin nhắn; đã đọc/chưa đọc | Đúng người nhận, không trùng khi retry, liên kết đúng đối tượng |
| Báo cáo vi phạm và hỗ trợ | Gửi báo cáo gắn với chuyến/người dùng, theo dõi xử lý; trang hướng dẫn/liên hệ | Không lộ dữ liệu người báo; có luồng admin tiếp nhận và xử lý |
| Admin `/admin`, `/admin/verifications`; trang users/trips/reports mới | Tổng quan; duyệt hồ sơ; tra cứu user/chuyến; xử lý báo cáo; nhật ký quản trị | Mọi action kiểm quyền server và RLS; thao tác nhạy cảm có lý do và audit log |
| Toàn site | Responsive, bàn phím, nhãn form, focus, loading/error/empty/404, metadata | Không tràn ngang trên mobile; dùng được bằng bàn phím; lỗi không bị che bằng thông báo thành công |

## 4. Các giai đoạn và điểm nghiệm thu

| Giai đoạn | Công việc chính | Phụ thuộc | Ước lượng | Đầu ra bắt buộc |
|---|---|---|---|---|
| G0 — Chốt baseline | Kiểm tra lại DB/RLS/storage/auth; lập ma trận route và hợp đồng dữ liệu; tái hiện lỗi | Quyền đọc môi trường DEV | 1–2 ngày công | Baseline hiện hành, danh sách sai lệch, fixture và acceptance matrix |
| G1 — Bảo mật và auth | Quyền theo user/admin, request thuộc trip, tài khoản khóa, xác minh email, recovery, upload private, xử lý lỗi | G0 | 3–5 | Kiểm thử vượt quyền và auth đạt; không có báo thành công giả |
| G2 — Dữ liệu và nghiệp vụ | Mapping mọi đường đọc/ghi, state machine, transaction nhận khách, validation, migration/seed, thống kê | G1 | 4–6 | Luồng tạo/tìm/gửi/duyệt/bắt đầu/kết thúc/hủy chạy đúng cả khi đồng thời |
| G3 — Chức năng V1 còn thiếu | Xe, chat realtime, lịch sử/đánh giá, thông báo, báo cáo và admin tương ứng | G2 | 6–9 | Hai tài khoản tương tác thật; admin xử lý được toàn bộ luồng cần quản trị |
| G4 — Giao diện và khả năng sử dụng | Shared components, responsive, trạng thái form/trang, accessibility, trang hướng dẫn/hỗ trợ, SEO cơ bản | Các chức năng G3 ổn định | 3–5 | Hoàn thành ma trận màn hình; không nút chết, không placeholder trong luồng V1 |
| G5 — Kiểm thử và staging | Kiểm thử hồi quy, phân quyền/RLS, đồng thời, browser/mobile, CI, build, UAT trên staging | G4 | 4–6 | Báo cáo kiểm chứng, build CI đạt, không lỗi nghiêm trọng/cao còn mở |
| G6 — Phát hành và vận hành | Cấu hình production, backup/restore, log/cảnh báo, migration rehearsal, rollback, smoke test | G5 và quyền hạ tầng | 1–2 | Release candidate, runbook, bản production được kiểm tra sau phát hành |

Tổng V1: **22–35 ngày công**, khoảng **5–7 tuần làm việc với một người triển khai toàn thời gian**, giả định quyền truy cập và quyết định nghiệp vụ có sẵn. Thời gian chờ duyệt dịch vụ/email/hạ tầng không nằm trong ngày công. Sau G0 và G2 phải cập nhật ước lượng bằng phạm vi thực tế.

Không đi tiếp qua điểm nghiệm thu nếu còn lỗi chặn của giai đoạn trước. Có thể chuẩn bị thiết kế trang trong lúc xử lý nền tảng, nhưng không nối UI vào hợp đồng dữ liệu chưa chốt.

## 5. Backlog đề xuất, chưa phải task READY

Mã PLAN dùng để tránh nhầm với TASK-001–008 đã có. Trước thực thi, tách thành task theo đủ trường của `.ai/execution-protocol.md`, có scope file, bằng chứng trước/sau và acceptance criteria.

| Mã | Ưu tiên | Nội dung | Phụ thuộc | Nghiệm thu chính |
|---|---|---|---|---|
| PLAN-01 | P0 | Xác minh baseline DB, enum, RLS, storage, auth và routes | — | Có bằng chứng đọc môi trường mới; mọi phần chưa biết ghi UNKNOWN |
| PLAN-02 | P0 | Ràng buộc quyền user/admin, request/trip và account state | 01 | User không thao tác tài nguyên người khác; request sai trip bị chặn |
| PLAN-03 | P0 | Chuẩn hóa đăng ký/email/session/recovery và lỗi auth | 01, 02 | Không đánh dấu email verified trước Supabase Auth; link hết hạn có hướng xử lý |
| PLAN-04 | P0 | Upload thẻ, duyệt hồ sơ, storage private | 01, 02 | File sai loại/quá lớn bị chặn; lỗi DB không trả thành công; ảnh không public |
| PLAN-05 | P0 | Chuẩn hóa DTO, enum, profile và query trên mọi màn hình/action | 01–04 | Không còn đường ghi trạng thái/cột trái baseline; query lỗi có thông báo |
| PLAN-06 | P0 | Migration baseline, seed kiểm thử và RLS tái lập | 01, 05 | Khởi tạo DB thử nghiệm sạch được; không chạy đè DB hiện hữu |
| PLAN-07 | P0 | Transaction duyệt/hủy, state machine, hết hạn và chống lặp | 02, 05, 06 | Nhận khách nguyên tử; không vượt ghế; retry không tăng đếm/đổi trạng thái sai |
| PLAN-08 | P1 | Quản lý xe và liên kết xe hợp lệ khi tạo chuyến | 04–06 | Bỏ xe giả; lưu thông tin thật; đúng ownership và chính sách duyệt |
| PLAN-09 | P1 | Tạo/tìm/chi tiết chuyến, matching, khoảng cách và giá | 05, 07, 08 | Validation server; đúng trường/campus/ngày/giờ; timeout có fallback được giải thích |
| PLAN-10 | P1 | Dashboard và quản lý yêu cầu cho hai vai trò | 07, 09 | Bộ đếm/nhãn/CTA khớp DB; không lỗi âm thầm |
| PLAN-11 | P1 | Chat realtime và reconnect | 06, 07 | Kiểm thử hai browser; không mất/trùng tin; chặn người ngoài |
| PLAN-12 | P1 | Lịch sử, đánh giá và thống kê | 07, 10 | Chỉ đánh giá sau hoàn thành; chống trùng; đếm chuyến đúng một lần |
| PLAN-13 | P1 | Notification trong ứng dụng | 07, 11 | Sự kiện đúng người, đúng link; retry không gửi lặp |
| PLAN-14 | P1 | Báo cáo vi phạm, quản trị users/trips/reports và audit log | 02, 06, 10 | Có tiến trình xử lý và ghi lý do; không lộ thông tin ngoài quyền |
| PLAN-15 | P1 | Hồ sơ đầy đủ, trang chủ, hướng dẫn, hỗ trợ và nội dung dữ liệu cá nhân | 03, 04, 08, 14 | Nội dung khớp chức năng thật; đường dẫn và form hoạt động |
| PLAN-16 | P1 | Components, responsive, accessibility và trạng thái giao diện | 09–15 | Ma trận màn hình đạt trên mobile/desktop và thao tác bàn phím |
| PLAN-17 | P1 | Kiểm thử quan trọng, CI và production build | 06, 07; hoàn tất sau 16 | Lint/typecheck/build và bộ kiểm thử nghiệp vụ chạy được trong CI |
| PLAN-18 | P1 | UAT staging, sửa lỗi và nghiệm thu V1 | 01–17 | Toàn bộ hành trình chính/phủ định đạt, có báo cáo bằng chứng |
| PLAN-19 | P1 | Runbook triển khai, backup/restore, monitoring và rollback | 17, 18 | Rehearsal đạt trên staging; release candidate có thể review |
| PLAN-20 | P1 | Phát hành V1 và smoke test | 19, cấu hình/tài khoản triển khai | Luồng tối thiểu đạt sau deploy; có người nhận cảnh báo và phương án khôi phục |

## 6. Quy tắc nghiệp vụ cần cụ thể hóa tại G0

Đây là các đề xuất kỹ thuật để làm rõ, không phải schema đã thay đổi hoặc quyết định đã được phê duyệt.

- Giữ trạng thái persistence theo DB đã xác minh; chỉ chuyển đổi nhãn hiển thị tại boundary. Không thêm enum `REQUESTED`/`ACCEPTED` vào trips chỉ để khớp code cũ.
- Mô hình lifecycle dự kiến theo baseline lịch sử: `open → full → in_progress → completed`; `cancelled`/`expired` theo điều kiện. Chốt lại quy tắc hủy và hết hạn trước khi viết action.
- Chốt sức chứa chuyến xe máy, số yêu cầu được nhận, khả năng đăng chuyến chồng giờ, hạn hủy và cách phục hồi ghế.
- Phân biệt xác minh email, thẻ KTX, trạng thái tài khoản và xác minh xe. Không dùng một trường thay thế tất cả.
- Chỉ tài xế sở hữu chuyến được bắt đầu/kết thúc/hủy theo chuyển trạng thái hợp lệ; chỉ chủ yêu cầu được hủy yêu cầu của mình.
- Nhận khách và cập nhật request/trip/ghế phải cùng transaction; dùng RPC hiện hữu nếu contract phù hợp, nếu không thiết kế migration có kiểm chứng.
- Thống kê và điểm uy tín phải có một nguồn cập nhật đáng tin cậy, chống tính hai lần; tránh client tự tính/ghi tổng cho hồ sơ người khác.
- Chốt thời hạn truy cập chat và lưu ảnh giấy tờ, quyền xem báo cáo, tiêu chí khóa tài khoản, quyền khiếu nại và thời gian lưu dữ liệu.
- Mốc ngày/giờ nghiệp vụ dùng `Asia/Ho_Chi_Minh`; kiểm tra sát nửa đêm và chuyến đã qua giờ.

## 7. Phạm vi V2 — hoàn thiện các tích hợp mở rộng

| Thứ tự | Hạng mục | Đầu ra cần đạt | Điều kiện/phụ thuộc |
|---|---|---|---|
| V2-01 | Tìm kiếm ngôn ngữ tự nhiên | Nối UI với parser, bộ ví dụ tiếng Việt, sửa lại bộ lọc trước tìm, fallback rõ ràng | Xác minh model/API còn hỗ trợ khi triển khai; key, quota và ngân sách |
| V2-02 | Messenger/Zalo và web push | Liên kết tài khoản đúng người; signature webhook POST; retry/dedup; thông báo thật | Quyền app/dịch vụ và chính sách gửi tin; notification V1 đã ổn định |
| V2-03 | VietQR và thanh toán | Tách rõ QR hỗ trợ chuyển khoản với thanh toán có xác nhận; kiểm chứng webhook nếu có provider | Chủ tài khoản/ngân sách/provider và quy tắc hoàn tiền/tranh chấp |
| V2-04 | OCR thẻ KTX | Trích xuất, đối chiếu, độ tin cậy, hàng đợi duyệt tay và bằng chứng lỗi | Bộ mẫu được phép sử dụng; đánh giá false accept/reject; không tự duyệt chỉ theo ngưỡng chưa kiểm chứng |
| V2-05 | Uy tín/huy hiệu và matching theo tuyến | Quy tắc điểm giải thích được; dữ liệu tuyến chuẩn; đo chất lượng trước/sau | Dữ liệu vận hành đủ và quy tắc được chốt; không dùng số liệu giả |

Ước lượng sơ bộ V2: **15–30+ ngày công**, cần khảo sát lại từng tích hợp. Không đưa thời gian xét duyệt app, nhà cung cấp hoặc thu thập bộ mẫu vào cam kết tiến độ V1.

## 8. Chiến lược kiểm chứng và điều kiện phát hành

- Fixture tối thiểu: admin, tài xế đã xác minh, hành khách đã xác minh, user chưa xác minh, user không liên quan và tài khoản bị khóa. Chỉ dùng dữ liệu thử nghiệm.
- Tự động hóa tập trung vào rủi ro: mapping/validation, state machine, quyền truy cập, nhận khách đồng thời, chống lặp, rating constraints, RLS và các hành trình E2E chính. Không viết test chỉ lặp lại giao diện tĩnh.
- Kiểm thử thật trên hai phiên browser độc lập: gửi/nhận tin, duyệt/hủy, reconnect, hết session và bấm lặp.
- Kiểm tra dịch vụ lỗi: upload thành công nhưng DB lỗi, mất mạng khi duyệt, SMTP lỗi, routing/AI timeout. Không được báo thành công nếu thao tác bền vững thất bại.
- Kiểm tra responsive ở 360/390/768/1280px, form bằng bàn phím, focus và thông báo lỗi rõ ràng.
- `npm run lint`, `npx tsc --noEmit` và `npm run build` phải đạt trên môi trường CI hỗ trợ. Điều tra `spawn EPERM` bằng log/quyền môi trường, không sửa logic ứng dụng để che lỗi tiến trình.
- Kiểm tra index/pagination và số query ở dữ liệu mẫu; đặt mục tiêu tải/độ trễ sau khi biết hạ tầng, không tự cam kết SLA.
- Release gate: không còn lỗi P0/P1; mọi trang V1 có nghiệm thu; kiểm thử phân quyền đạt; backup/restore và rollback đã diễn tập; biến môi trường/redirect/storage/realtime được cấu hình đúng.
- Production deploy là bước cuối sau khi có release candidate và kết quả staging để review; xác nhận quyền triển khai theo ủy quyền hiện hành. Không hỏi phê duyệt lặp nếu đã có ủy quyền đủ phạm vi.

## 9. Cách theo dõi tiến độ và triển khai

- Đầu ra kế hoạch này không mở đồng loạt các task ở READY. Chuyển từng nhóm PLAN thành task có phạm vi cụ thể và dependency đã đáp ứng.
- Mỗi task theo chu trình `PROPOSED → READY → IN_PROGRESS → IN_REVIEW → DONE`; không sửa nhãn task cũ nếu chưa có lần kiểm chứng mới.
- Tiến độ báo theo acceptance criteria đã đạt, không đếm số file, số commit hoặc lấy 8/8 task cũ làm 100% website.
- Mỗi mốc có danh sách: đã nghiệm thu, đang làm, lỗi chặn, bằng chứng kiểm tra và việc tiếp theo. Chỉ đánh dấu hoàn thành sau khi có đủ bằng chứng.
- Cập nhật lại `.ai/project-state.md`/roadmap khi có kết quả triển khai được kiểm chứng; giữ các snapshot cũ như lịch sử có ngày tháng.
- Thực thi đầu tiên: PLAN-01, rồi PLAN-02–04 theo ưu tiên bảo mật/auth, tiếp đến PLAN-05–07 để thông luồng nghiệp vụ trước khi mở rộng màn hình.

## 10. Điều kiện đầu vào cần có khi thực thi

- Quyền đọc schema/RLS và môi trường Supabase DEV; môi trường staging tách biệt để chạy migration/test ghi dữ liệu.
- Tài khoản thử nghiệm cho các vai trò; email thử nghiệm và cấu hình redirect/SMTP.
- Đích triển khai, domain nếu có, quyền cấu hình biến môi trường; chi phí và quota nhà cung cấp được xác định trước khi kích hoạt tích hợp.
- Quyết định các quy tắc ở mục 6 tại thời điểm chúng trở thành dependency. Các việc độc lập vẫn có thể tiếp tục trong lúc chờ.

Các điều kiện trên là đầu vào cho thực thi, không chặn việc bàn giao kế hoạch này. Không ghi credentials vào tài liệu, task, log hoặc commit.
