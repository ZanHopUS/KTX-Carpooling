# TASK-009 — Hoàn thiện và phát hành MVP trên Vercel hiện có

1. **TASK ID:** TASK-009.
2. **TITLE:** Đồng bộ bản MVP local, Supabase cũ và Vercel `ktxcarpooling`.
3. **OBJECTIVE:** Hoàn tất kế hoạch MVP-RELEASE-PLAN-20261207 theo yêu cầu triển khai toàn bộ của user.
4. **STATUS:** IN_PROGRESS; bản MVP thử nghiệm `c87cba7` đã phát hành; CI PR đạt 53 unit/DB, 30 public E2E, 7 integration, 3 browser UAT và restore local. User hoãn SMTP, giữ auto-confirm; admin của chủ tài khoản, backup production, thử nghiệm người dùng thật và merge main còn mở.
5. **PRIORITY:** P0 release.
6. **AUTHORIZATION:** User yêu cầu triển khai toàn bộ, tiếp tục dùng CSDL cũ, Vercel đã có; cho phép hỏi khi cần quyết định.
7. **SOURCE OF TRUTH:** Hội thoại hiện hành, bao gồm quyết định hoãn SMTP; `.ai/reports/MVP-FINALIZATION-20261208.md`; DB live sau khi lấy evidence mới.
8. **DEPENDENCIES:** Kết nối quản trị Supabase/Vercel, khả năng backup và môi trường/tài khoản thử nghiệm.
9. **SCOPE:** `src/`, `supabase/`, `tests/`, `scripts/`, dependency/config/CI, README/docs vận hành và trạng thái `.ai/` liên quan MVP.
10. **DO NOT TOUCH:** Secret ngoài cơ chế môi trường; dữ liệu/ảnh thật không có kế hoạch chuyển đổi; baseline không được áp dụng đè DB cũ.
11. **IMPLEMENTATION:** Rà và hoàn thiện chức năng, bổ sung validation/kiểm thử, đóng gói branch/Preview rồi chuyển production sau backend/UAT đạt.
12. **ACCEPTANCE CRITERIA:** Lint/typecheck/unit/DB/browser/build đạt; contract backend cũ được xác minh; UAT toàn hành trình và bản production đúng commit đạt. SMTP/recovery production được hoãn khỏi phạm vi thử nghiệm theo quyết định user; không coi các bước vận hành chưa kiểm chứng là đã hoàn tất.
13. **VERIFICATION:** Lệnh và ma trận trong `.ai/reports/MVP-IMPLEMENTATION-20261207.md` và `docs/operations/mvp-release.md`.
14. **EVIDENCE:** GitHub main `9d30b5a...`, commit status Vercel, output test/build trong phiên.
15. **EXPECTED OUTPUT:** Mã nguồn release, CI, migration phần chênh lệch đã kiểm thử, Preview và production đã nghiệm thu, runbook.
16. **RISKS:** Sai lệch trigger/grants cũ; storage path cũ; thiếu callback/env; hai project Vercel cùng repo.
17. **ROLLBACK:** Theo runbook, lưu deployment cũ và DB contract/backup, không rollback app trái phiên bản DB.
18. **REPORT:** `.ai/reports/MVP-LIVE-ROLLOUT-20261207.md`; kế hoạch tiếp nối `.ai/reports/MVP-NEXT-STEPS-20261208.md`. Ngày 08/12 user xác nhận chưa truy cập được admin; ưu tiên xử lý trước UAT. Chỉ đóng DONE sau khi kiểm chứng đầy đủ production.
