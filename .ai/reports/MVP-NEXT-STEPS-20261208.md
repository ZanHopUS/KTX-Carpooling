# Kế hoạch tiếp nối triển khai MVP — 08/12/2026

## 1. Mục tiêu

Chuyển bản MVP đã triển khai thành bản được nghiệm thu trên dịch vụ thật, sau đó thử nghiệm với nhóm sinh viên nhỏ. Tiếp tục dùng website Vercel và Supabase cũ. Giữ auto-confirm email trong giai đoạn thử nghiệm theo quyết định của người dùng; việc mở rộng cần chốt lại chính sách xác nhận email.

Đây là kế hoạch tiếp nối TASK-009, không mở lại các việc xây dựng đã hoàn thành. Chỉ đề xuất thay đổi tiếp theo; lượt lập kế hoạch này không đổi code nghiệp vụ, cấu hình production hoặc dữ liệu người dùng.

## 2. Hiện trạng kiểm tra ngày 08/12

| Hạng mục | Bằng chứng | Trạng thái |
|---|---|---|
| Website | `/api/health` HTTP 200, commit `84cb75fe7de379b1e0177a330d4af9cabe80a1c7`; login/forgot-password HTTP 200 | ACTUAL: bản thử nghiệm đang chạy |
| Dữ liệu | Query live: 62 địa điểm, 120 tuyến, 0 chuyến, 0 hồ sơ đang chờ duyệt | ACTUAL: chưa có bằng chứng nghiệm thu toàn hành trình |
| Admin | Query live: role admin, account active; người dùng xác nhận chưa đặt mật khẩu hoặc chưa đăng nhập được | ACTUAL: tài khoản đã tạo, quyền truy cập của chủ tài khoản chưa nghiệm thu |
| Auth session | `last_sign_in_at` có giá trị | Không dùng làm bằng chứng chủ tài khoản đã đăng nhập: thao tác tạo user trước đây cũng có thể sinh session |
| Scheduler | Job active, lịch `*/5 * * * *`; lần gần nhất quan sát được thành công lúc 10:10 giờ Việt Nam ngày 08/12 | ACTUAL: cron đang hoạt động |
| GitHub | PR #3 vẫn open/draft, chưa merge; head `ed52449`, base main `9d30b5a` | ACTUAL: production đang đi trước main |
| Kiểm thử | Báo cáo phát hành 07/12: 52 unit/DB + 30 E2E công khai, lint/typecheck/build và CI đạt | Đã kiểm bản phát hành; chưa thay thế UAT dịch vụ thật |
| Backup, môi trường test | Có fixture schema và reference data; chưa có bằng chứng backup đầy đủ/restore, chưa nghiệm thu môi trường test tách biệt | UNKNOWN/CHƯA ĐẠT |

Nguồn: kiểm tra HTTP/SQL/GitHub chỉ đọc trong lượt này, `.ai/reports/MVP-LIVE-ROLLOUT-20261207.md` và phản hồi người dùng. Cây làm việc sạch trước lập kế hoạch. Có Docker CLI trên máy; chưa kiểm tra Docker Engine hay khả năng chạy local Supabase.

## 3. Thứ tự thực hiện

Ước lượng công việc kỹ thuật: **3–5 ngày làm việc**, sau đó thử nghiệm nhóm nhỏ khoảng **5–7 ngày**. Đây là ước lượng kế hoạch, không phải cam kết lịch: thời gian chờ email/provider, tài khoản người thử và lỗi phát hiện trong UAT có thể làm thay đổi tiến độ.

| Mốc | Ưu tiên / thời lượng dự kiến | Công việc | Đầu ra và điều kiện hoàn tất |
|---|---|---|---|
| A. Mở được tài khoản quản trị | P0, 0,5 ngày | Dùng forgot-password cho `noreply.ktxcarpooling@gmail.com`; phân biệt lỗi không nhận thư, link sai/hết hạn, lỗi callback hoặc lỗi quyền sau login. Kiểm tra Auth logs, email provider, redirect và PKCE theo lỗi thực tế | Chủ tài khoản tự đặt mật khẩu, đăng nhập được `/admin`, mở được danh sách duyệt hồ sơ; đăng xuất rồi đăng nhập lại thành công |
| B. Chuẩn bị kiểm thử và khôi phục | P0, 0,5–1 ngày | Kiểm tra local Supabase/Docker trước; cấu hình Preview với môi trường test độc lập; chọn phương án backup phù hợp dịch vụ hiện có và diễn tập restore. Đối chiếu lịch sử migration hosted với local trước lần nâng cấp tiếp theo | Có môi trường test đã xác minh; kế hoạch tài khoản/dữ liệu test; bản backup có phạm vi rõ ràng và bằng chứng restore trên môi trường riêng |
| C. Nghiệm thu luồng thực tế | P0, 1–2 ngày | Chạy ma trận ở mục 4 bằng JWT/session thật, nhiều trình duyệt và kết nối đồng thời. Ghi bug có bước tái hiện và mức độ | Mỗi ca có kết quả và bằng chứng; lỗi chặn/cao được phân loại; không dùng SQL giả session để thay cho kiểm thử trình duyệt |
| D. Sửa lỗi và chốt bản phát hành | P0/P1, khoảng 1 ngày + dự phòng theo lỗi | Sửa các lỗi quan sát được; bổ sung regression test cho lỗi có giá trị; kiểm lại đúng phần bị ảnh hưởng. Hoàn thiện mobile, thông báo lỗi và hướng dẫn ở hành trình MVP | Không còn lỗi P0/P1 trong phạm vi đã chốt; CI đạt trên commit chốt, UAT đạt; PR được review và đồng bộ main theo quy trình phát hành |
| E. Thử nghiệm nhóm nhỏ và bàn giao | P1, 5–7 ngày quan sát | Đề xuất nhóm 5–10 sinh viên có người quản trị hỗ trợ. Quy định thời gian duyệt thẻ, kênh báo lỗi và cách xử lý chuyến. Kiểm tra log/cron định kỳ theo phân công | Có ghi nhận sử dụng thật, lỗi và phản hồi; có quyết định tiếp tục thử nghiệm, sửa thêm hoặc mở rộng |

Mốc B có thể chuẩn bị song song với việc chờ người dùng hoàn tất A. Chỉ thực hiện kiểm thử có ghi dữ liệu sau khi xác định môi trường và phạm vi dữ liệu; chỉ mở nhóm thử khi admin vận hành được và các ca quan trọng đạt.

## 4. Ma trận UAT phải bổ sung

Tài khoản test: admin, một tài xế, hai hành khách, user chưa xác minh và user ngoài chuyến; có thể đổi trạng thái một tài khoản test riêng để kiểm tra bị khóa. Chủ tài khoản giữ mật khẩu và mã email; không yêu cầu chia sẻ trong chat.

| Nhóm | Ca nghiệm thu | Kết quả cần thấy |
|---|---|---|
| Email và session | Khôi phục mật khẩu, callback, đăng xuất, session hết hạn; kiểm tra chính sách auto-confirm hiện được chọn | Đăng nhập lại bằng mật khẩu mới; link sai/hết hạn có hướng xử lý; không suy diễn auto-confirm thành bằng chứng sở hữu email |
| Xác minh thẻ | Upload hợp lệ/sai MIME/quá 3 MiB; admin duyệt, từ chối và người dùng gửi lại | Ảnh private; đúng trạng thái và thông báo; lỗi ghi không báo thành công |
| Xe và đăng chuyến | Khai báo xe, chọn KTX/trường/campus và giờ tương lai | Xe thuộc tài xế; tuyến, khoảng cách và giá khớp DB; không sửa được giá hoặc danh tính qua request trực tiếp |
| Tìm và yêu cầu | Lọc đúng khu/campus/ngày; gửi trùng, hủy và gửi lại đúng điều kiện | Không trùng yêu cầu đang hoạt động; hành khách thấy trạng thái nhất quán |
| Duyệt đồng thời | Hai yêu cầu cạnh tranh trên hai session thật | Chỉ một hành khách được nhận; ghế/request/passenger khớp; người khác bị từ chối đúng |
| Hủy và hết hạn | Hủy trước/sau khi nhận, retry, chuyến qua giờ khởi hành | Không cộng thống kê hoặc thông báo lặp; ghế/trạng thái đúng; cron xử lý đúng giờ Việt Nam |
| Chat | Hai thiết bị, reconnect/mất mạng, giả sender, user ngoài chuyến | Nhận tin qua Realtime; không trùng tin khi nối lại; người ngoài không đọc/ghi được |
| Hoàn thành và rating | Bắt đầu → hoàn thành → đánh giá; gửi lại; sai đối tác | Không bỏ bước; chỉ thành viên hợp lệ được đánh giá; số chuyến và điểm cập nhật một lần |
| Báo cáo và admin | Báo cáo sự cố, xử lý có lý do, khóa tài khoản, đọc audit | Đúng quyền; không lộ người báo; tài khoản bị khóa không thao tác nghiệp vụ |
| Giao diện và lỗi | 360/390/768/1280px, bàn phím, mạng chậm, RPC/upload lỗi | Không tràn trang, treo form, nút chết hoặc báo thành công giả ở luồng chính |

Mỗi ca ghi môi trường, commit, vai trò, bước thực hiện, kết quả mong đợi/thực tế và bằng chứng đã loại thông tin nhạy cảm. Dữ liệu test được đánh dấu và có cách dọn; không xóa hồ sơ/ảnh thật để làm sạch màn hình.

## 5. Chuẩn bị vận hành trước khi mở rộng

- **Backup:** xác định phạm vi Postgres/Auth/Storage, quyền truy cập, nơi lưu và thời gian lưu; metadata fixture không phải backup đầy đủ. Không đưa dữ liệu cá nhân, token hoặc bản backup vào Git/Vercel deployment.
- **Migration:** lập đối chiếu hai version hosted `20261207141153`, `20261207141343` với các file local; bảo đảm cả dựng DB trống và nâng DB cũ tái hiện đúng contract. Không đánh dấu hàng loạt migration đã áp dụng hoặc chạy lại baseline lên production.
- **Preview:** xác minh DB và biến môi trường tách biệt trước UAT có ghi; không mặc định Preview độc lập chỉ vì có URL khác.
- **Release:** sau review/UAT, đồng bộ PR #3 vào main, xác định tác động auto-deploy và schema tương ứng, kiểm tra domain đúng SHA. Chuẩn bị cách rollback tương thích DB; không chỉ đổi về app cũ với quyền ghi đã bị thu hồi.
- **Hỗ trợ:** chỉ định người duyệt thẻ, tiếp nhận báo cáo và xử lý lỗi đăng nhập/chuyến; công khai hướng dẫn sử dụng và thông tin hỗ trợ phù hợp nhóm thử.
- **Theo dõi:** ghi lỗi Auth/RPC/upload/Realtime, lỗi server và kết quả cron; thống kê hành trình đăng ký → được duyệt → tạo/yêu cầu → hoàn thành. Đây là công việc vận hành đề xuất, chưa tạo automation hay lịch nhắc.

## 6. Phạm vi và quyết định còn lại

- Giữ auto-confirm email cho thử nghiệm theo quyết định đã có; trước khi mở rộng cần chốt lại xác nhận email và khả năng gửi tới email sinh viên. Không tự đổi chính sách trong lượt lập kế hoạch.
- Nếu môi trường test/backup/email cần dịch vụ hoặc gói trả phí, đưa phương án cụ thể và chi phí hiện hành để người dùng quyết định trước khi tạo hoặc nâng gói.
- Audit tối ưu Vercel vẫn chờ lựa chọn trước đó: Observability Plus hoặc audit giới hạn. Không dùng nó làm điều kiện chặn UAT cốt lõi; không đưa ra kết luận tiết kiệm chi phí/độ trễ khi chưa có số liệu. Không tự bật dịch vụ.
- OCR tự động, Messenger/Zalo, thanh toán trực tuyến, GPS matching và mở rộng AI giữ ở backlog sau MVP. Tìm chuyến bằng form phải hoạt động độc lập.
- Bước kế tiếp cụ thể: **xử lý A — truy cập admin**, đồng thời chuẩn bị B. Không coi TASK-009 hoàn thành trước khi có bằng chứng UAT và vận hành.

## 7. Điều kiện đóng MVP

1. Chủ tài khoản admin đăng nhập và thực hiện được công việc quản trị.
2. Các ca UAT trên dịch vụ thật đạt; không còn lỗi P0/P1 trong phạm vi chốt.
3. Bản phát hành và main được đồng bộ, CI đạt, domain chạy đúng commit.
4. Có môi trường test, backup/restore được kiểm chứng và cách khôi phục tương thích.
5. Người dùng nhận được tài liệu sử dụng, đầu mối hỗ trợ và quyết định rõ về thử nghiệm/mở rộng.
