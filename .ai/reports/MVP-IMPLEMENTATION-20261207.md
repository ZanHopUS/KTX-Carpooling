# Triển khai MVP — 07/12/2026

## Kết quả đã kiểm chứng

- User yêu cầu triển khai toàn bộ kế hoạch MVP, giữ Supabase cũ và project Vercel `ktxcarpooling`.
- GitHub `ZanHopUS/KTX-Carpooling` main còn ở `9d30b5a7a105e62785466dd3e22949171f24473d`; có quyền cập nhật thông qua kết nối GitHub.
- Commit status của main xác nhận hai project Vercel cùng repository: `ktxcarpooling` và `ktx-carpooling`, team `zan-hop`. Target người dùng chỉ định là project thứ nhất.
- Đã sửa cấu hình request/upload: file thẻ tối đa 3 MiB, Server Action 3500 KiB; xác minh chữ ký file và MIME trước upload.
- Đã bổ sung kiểm chứng nhãn trường/khu theo route ở DB; chặn giờ đón null; chặn ngày không có thật và query parameter lặp gây lỗi bộ lọc.
- Đã sửa callback để không chuyển browser về địa chỉ bind `0.0.0.0`; giữ giới hạn redirect nội bộ.
- Có `/api/health` nhận diện tiến trình và Git SHA, không giả định database readiness.
- Có `supabase/preflight.sql` chỉ đọc và `docs/operations/mvp-release.md` cho nâng cấp CSDL cũ, backup, cấu hình và rollback.

## Kiểm thử

| Lệnh | Kết quả |
|---|---|
| `npm test` | 28/28 đạt, gồm PostgreSQL trong bộ nhớ, RLS/workflows, mapping và validation |
| `npm run test:e2e` | 30/30 đạt trên Edge headless, desktop 1280px và mobile 390px |
| `npm run build` | Next.js 16.4.6 thành công, 34 trang/route |
| `npm run typecheck` / TypeScript trong build | Đạt |
| `npm run lint` | Đạt, không warning/error |
| `npm audit fix --ignore-scripts` | Báo 0 vulnerabilities sau cập nhật dependency phụ |

E2E chỉ kiểm các trang công khai, layout/overflow, form từ chối email ngoài trường và luồng chưa đăng nhập. Chưa có tài khoản Supabase được ủy quyền để kiểm thử toàn hành trình ghi dữ liệu, email, Realtime và các giao dịch thật qua nhiều kết nối.

## Trạng thái bên ngoài

- Supabase cũ đã resume, lần probe REST trước trả 200 cho 8 bảng/các cột được chọn. Đây không phải bằng chứng các RPC `ktx_*` đã tồn tại hoặc migration đã áp dụng.
- Chưa có kết nối quản trị Supabase/Vercel trong phiên; đã đề nghị người dùng cài và kết nối hai ứng dụng. Chưa có quyền SQL hoặc CLI credentials trong môi trường hiện tại.
- Không chạy migration, seed hoặc ghi dữ liệu trên Supabase thật. Không promote lên production khi backend contract chưa xác minh.
- Gói nguồn được chuẩn bị trên nhánh release/PR để CI và Vercel integration có thể tạo Preview; build status bên ngoài phải theo dõi riêng.

## Công việc tiếp tục ngay khi có kết nối

1. Đọc schema/routine/grants/trigger và storage bằng preflight; đối chiếu các trigger cũ để tránh tính hai lần.
2. Xác minh backup và thử phần migration chênh lệch trên bản sao, giữ dữ liệu và ảnh cũ.
3. Cấu hình Preview đúng project, URL/site callback và môi trường dữ liệu thử nghiệm.
4. UAT tài xế/hành khách/admin bằng tài khoản được chỉ định; kiểm tra email và Realtime hai session.
5. Chuyển production bằng đúng commit đã nghiệm thu, theo runbook; ghi lại deployment ID và rollback.

Không đánh dấu MVP hoàn thành trước các bước trên.
