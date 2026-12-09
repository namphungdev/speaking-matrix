# Hướng dẫn sử dụng Quy trình SOP & Hệ thống Agent Skills (`np-*`)

Tài liệu này hướng dẫn cách vận hành quy trình **Contract-First Software Delivery** trong [docs/sop.md](docs/sop.md) và cách gọi đúng từng **Agent Skill** trong `.agents/skills/` cho mỗi giai đoạn: từ khởi tạo sản phẩm, thiết kế, đóng băng API/DB, lập kế hoạch (`Plan Tasks`), thực thi code (`Execute`), cho đến kiểm thử E2E và bảo trì sau deploy (**Post-Deploy Delta Mode**).

---

## 1. Tư duy cốt lõi & Nguyên tắc vận hành

1. **Human-Orchestrated (Con người điều phối từng trạm):**
   - Quy trình 6 bước là bản đồ vận hành cấp dự án, **không phải** một workflow tự động chạy một mạch từ đầu đến cuối.
   - **Human** là Owner/Orchestrator: chủ động gọi từng skill ở từng Step, review tại các **Human Gate**, và quyết định chuyển bước.
   - Agent **tuyệt đối không** tự động `git commit`, `git push`, `git merge` hay tự ý deploy.
2. **Không bao giờ làm việc trên trunk branch (`main`/`master`):**
   - Luôn tạo nhánh riêng trước khi gọi skill: `docs/*` (PRD/tài liệu), `design/*` (Spec/UI Design), `feat/*` (Feature Track B), `fix/*` (Bug-fix Fast-Track).
3. **Phân tách rõ giữa Plan và Execute (Thực thi):**
   - **Các bước Discovery / Design / Contract / ADR** (`np-prd`, `np-spec`, `np-ui-design`, `np-contract-freeze`, `np-adr`): **KHÔNG cần tạo file `Plan Tasks`**. Thay vào đó, skill chạy cơ chế **`Structured Clarification (Before Drafting)`** (hỏi 2–4 câu trắc nghiệm có gợi ý `(Recommended)` nếu yêu cầu còn mơ hồ) -> **`Draft -> Review -> Feedback -> Lock/Freeze`**.
   - **Các bước Coding thực thi (Step 4 FE & Step 5 BE+DB):** Được tách cứng thành **2 skill độc lập** theo trạng thái YAML frontmatter (`status: draft -> approved -> completed`) để đạt 0% hiểu lầm khi chuyển phiên chat:
     - **`np-plan` (Chỉ lập Plan — Hard Stop):** Lập bản vẽ kỹ thuật chi tiết vào `docs/plans/YYYYMMDD-HHMM-<feature>-<fe|be>.md` (`task_type: frontend | backend`, PlantUML, Unit Contracts, Duplication Check, File Budget) rồi **dừng hẳn** chờ Human duyệt (`status: approved`). **Cấm sửa production code.**
     - **`np-execute` (Chỉ thực thi Plan đã duyệt):** Mở session mới, đọc file plan có `status: approved`, tự nạp bộ guardrails của `frontend` hoặc `backend`, thực thi tuần tự từng Task ID, chạy Independent Verification + Granularity Gate + Adversarial Self-Audit và xuất bằng chứng `[BS-4]`.
   - **Bước Integration & E2E** (`np-e2e-verify`): Dùng **Lightweight Checklist Plan -> Quick Approval -> Execute, Audit & Sync**.

---

## 2. Bản đồ tổng thể 2-Tier Delivery & 12 Agent Skills

```text
[TIER 1: PROJECT]  np-prd  ──► docs/PRD.md (Chạy 1 lần khi khởi tạo dự án / mở phase lớn)
                      │
                      ▼ (Human chọn 1 P0 feature để làm)
┌──────────────────────────────────────────────────────────────────────────────┐
│ TRACK A: DESIGN TRACK (Discovery — Lặp nhanh, không tốn overhead Plan Tasks) │
│                                                                              │
│  Step 1: np-spec       ──► docs/specs/###-feature/spec.md      [Gate 1 Lock] │
│             │                                                                │
│             ▼ (Feature Backend-Only bỏ qua Step 2 & Step 4)                  │
│  Step 2: np-ui-design  ──► Stitch Screens + _shared/DESIGN.md    [Gate 2]    │
└─────────────┼────────────────────────────────────────────────────────────────┘
              │  Điểm chuyển giao sạch (có thể mở session mới cho Engineering)
              ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ TRACK B: ENGINEERING TRACK (Feature Branch + 3-Layer Harness)                │
│                                                                              │
│  Step 3: np-contract-freeze ──► contracts/openapi.yaml + db-design.md +      │
│             │                   Generated Types & Mocks        [Gate 3]      │
│             ▼                                                                │
│  Step 4: np-plan (frontend) ──► docs/plans/...-<feature>-fe.md  [Gate 4a]    │
│          np-execute         ──► Code FE + Mock Tests + Audit    [Gate 4b]    │
│             │                        ▲                                       │
│             ▼                        │ (Nếu phát hiện lệch API Contract:     │
│  Step 5: np-plan (backend)  ──► docs/plans/...-<feature>-be.md  [Gate 5a]    │
│          np-execute         ──► BE + Test-DB Migration + Audit  [Gate 5b]    │
│             │                        │  dừng ngay & gọi np-contract-change)  │
│             ▼                        ▼                                       │
│  Step 6: np-e2e-verify      ──► Phase 1: Checklist Plan (Gate 6a)            │
│             │                   Phase 2: Live FE-BE-DB E2E + Audit +         │
│             │                   docs/log/ + Checkpoint Tag     [Gate 6b]     │
│             ▼                                                                │
│  [Human Review PR & Manual Merge vào main ──► CI/CD Deploy]                  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Bảng tra cứu nhanh: Step nào dùng Skill nào để Plan & Thực thi?

| Giai đoạn / Tình huống | Skill cần gọi | Cơ chế Plan vs. Thực thi | Output chính | Human Gate |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1: Khởi tạo dự án / Phase lớn** | `np-prd` | Clarify -> `Draft -> Review -> Lock` *(không cần Plan Tasks)* | `docs/PRD.md` | **PRD Scope Lock** |
| **Track A — Step 1: Feature Spec** | `np-spec` | Clarify -> `Draft -> Review -> Lock` *(không cần Plan Tasks)* | `docs/specs/###-feature/spec.md` | **Gate 1: Scope Lock** |
| **Track A — Step 2: UI Design via Stitch MCP** | `np-ui-design` | Reuse Check (`DESIGN.md`) -> Clarify -> Stitch Iterate -> Sync `DESIGN.md` & `spec.md` *(không cần Plan Tasks)* | Approved Stitch Screens + `docs/specs/_shared/DESIGN.md` + `stitch_project_id` / `stitch_screen_ids` trong `spec.md` | **Gate 2: Visual Approval** |
| **Track B — Step 3: API Contract & DB Freeze** | `np-contract-freeze` | `Draft -> Review -> Validate & Codegen -> Freeze` *(không cần Plan Tasks)* | `contracts/openapi.yaml`, `.work/<###-feature>/db-design.md`, Generated FE Types/Mocks | **Gate 3: Contract & DB Freeze** |
| **Track B — Step 4: Frontend + Mock Data** | `np-plan` (`frontend`) -> `np-execute` | **Plan:** `np-plan` xuất `docs/plans/...-fe.md` (`status: draft -> approved`)<br>**Thực thi:** mở session mới gọi `np-execute` | `docs/plans/YYYYMMDD-HHMM-<feature>-fe.md`, React UI, Component Tests, Self-Audit | **Gate 4a** (Plan)<br>**Gate 4b** (FE Evidence) |
| **Track B — Step 5: Backend + DB Migration** | `np-plan` (`backend`) -> `np-execute` | **Plan:** `np-plan` xuất `docs/plans/...-be.md` (`status: draft -> approved`)<br>**Thực thi:** mở session mới gọi `np-execute` | `docs/plans/YYYYMMDD-HHMM-<feature>-be.md`, Migrations (Test DB), BE Layers, Runtime Serialization Tests | **Gate 5a** (Plan)<br>**Gate 5b** (BE Evidence) |
| **Track B — Step 6: Live Integration & E2E** | `np-e2e-verify` | **Plan:** Phase 1 Lightweight Checklist<br>**Thực thi:** Phase 2–3 Live E2E, Audit & Sync | E2E Proof + Screenshots, Full Harness Pass, `docs/log/...`, Checkpoint Tag | **Gate 6a** (Checklist)<br>**Gate 6b** (Final Merge) |
| **Phát hiện lệch Contract giữa Step 4/5** | `np-contract-change` | 7-Step Protocol (Hard Pause -> Proposal -> Approve -> Update -> Regen -> Validate -> Resync) | `.work/<###-feature>/contract-change-proposal.md`, updated `openapi.yaml` | **Step 3: Contract Change Approval** |
| **Breaking Change / Xung đột ADR / Quyết định kiến trúc** | `np-adr` | Clarify -> Conflict Check -> Draft ADR (`status: draft`) -> Index & Proposed Harness Snippet | `docs/decisions/NNNN-<slug>.md`, `docs/decisions/INDEX.md` | **ADR Acceptance Gate** |
| **Bug-fix cô lập / Pure UI tweak / Refactor nội bộ** | `np-fast-track` | **Chỉ chạy khi Human cấp quyền `[BS-2]`** -> Diagnose -> Fix + Regression Test -> Verify & Log | Scoped fix, Regression test, `docs/log/YYYYMMDD-<feature>-<slug>.md` | **`[BS-2]` Pre-Check & `[BS-4]` Merge Gate** |
| **Audit định kỳ tài liệu / link gãy / budget** | `np-doc-garden` | 0-token Checks -> Audit Report (Bucket A/B) -> Human Approve -> Doc-only Cleanup | Audit Report + Scoped doc cleanup | **Housekeeping Review Gate** |
| **Tạo mới hoặc cập nhật Agent Skill** | `np-skill-creator` | Clarify -> **Propose Blueprint (Hard Stop)** -> Author/Edit -> Validate & Sync Adapters | `.agents/skills/np-*/` + synced `.claude/skills/` | **Blueprint Approval & Validation Sign-Off** |

> **Lưu ý cho Feature Backend-Only / Non-UI:** Bỏ qua hoàn toàn **Step 2 (`np-ui-design`)** và **Step 4 (`frontend`)**. Luồng thực thi sẽ là: `np-spec` -> `np-contract-freeze` -> `np-plan` (`backend`) -> `np-execute` -> `np-e2e-verify` (chạy HTTP E2E thay vì Browser E2E).

---

## 3. Hướng dẫn chi tiết từng bước (End-to-End Playbook)

### Tier 1 — Khởi tạo sản phẩm: `np-prd`
- **Khi nào dùng:** Khởi tạo dự án mới hoặc mở một phase/milestone sản phẩm lớn làm thay đổi vision, persona, MVP cutline.
- **Branch gợi ý:** `docs/prd-init`
- **Cách hoạt động:**
  1. Đọc bối cảnh hiện có (`AGENTS.md`, `docs/architecture.md`, ghi chú thô nếu có trong `.work/prd-seed-notes/`).
  2. Chạy **Structured Clarification**: hỏi 2–4 câu hỏi trắc nghiệm có `(Recommended)` về user problem, personas, MVP P0 vs P1/P2, non-goals.
  3. Soạn/cập nhật `docs/PRD.md` ở mức độ **product & capability** (không nhét OpenAPI YAML hay SQL DDL vào PRD).
  4. Kiểm tra link từ `AGENTS.md` và chạy check `doc-garden-links`, `context-budget`.
- **Gate cần chốt:** **PRD Scope Lock** (xác nhận vision, Capability Map, MVP cutline, Out-of-Scope).
- **Ví dụ lệnh gọi:**
  > *"Dùng skill `np-prd` để khởi tạo `docs/PRD.md` cho sản phẩm Speaking Matrix trên nhánh `docs/prd-init`."*

---

### Track A — Step 1: Đặc tả tính năng (`np-spec`)
- **Khi nào dùng:** Bắt đầu 1 tính năng mới từ `docs/PRD.md` (**New Feature Mode**) hoặc thay đổi hành vi/API/DB của tính năng đã lên Production (**Post-Deploy Delta Mode**).
- **Branch gợi ý:** `design/001-<feature-slug>` hoặc `feat/001-<feature-slug>`
- **Cách hoạt động:**
  1. Chạy **Structured Clarification** nếu thiếu business rule, phân quyền hoặc edge case.
  2. Kiểm tra code/spec hiện có để tái sử dụng, tránh trùng lặp; kiểm tra xung đột với các ADR `status: accepted` trong `docs/decisions/INDEX.md`.
  3. Tạo/cập nhật in-place `docs/specs/###-<feature>/spec.md` (giữ nguyên 1 folder cố định, không tạo `spec-v2.md`) gồm: YAML frontmatter (kèm 2 trường tùy chọn `stitch_project_id`, `stitch_screen_ids` được điền ở Step 2 cho tính năng có UI), Scope (UI hay Backend-Only), User Flows + `Given/When/Then` ACs, System Impact Map, Required UI States, Edge Cases, Core E2E Scenarios.
  4. **Cấm** paste raw JSON payload hoặc SQL DDL vào `spec.md`.
- **Gate cần chốt:** **Gate 1 (Scope Lock)**.
- **Ví dụ lệnh gọi:**
  > *"Dùng skill `np-spec` để viết spec cho tính năng `001-auth` từ `docs/PRD.md`."*

---

### Track A — Step 2: UI Design via Stitch MCP — Visual Contract (`np-ui-design`)
- **Khi nào dùng:** Ngay sau khi **Gate 1** đã lock `spec.md` (chỉ áp dụng cho tính năng có UI; bỏ qua nếu Backend-Only).
- **Cách hoạt động:**
  1. In **Mandatory Reuse Check (3–5 dòng)** liệt kê design tokens, typography và layout dùng lại từ `docs/specs/_shared/DESIGN.md` và các màn hình Stitch hiện có.
  2. Chạy **Structured Clarification** nếu có điểm UX/layout chưa rõ.
  3. Sinh và tinh chỉnh màn hình UI trên **Google Stitch** thông qua Stitch MCP (không sửa production code). Phân tách trách nhiệm UI states (không dùng JS State Switcher):
     - **Google Stitch** lo layout chính, dữ liệu domain thực tế và các trạng thái **Modal / Empty** đặc thù của tính năng.
     - Các **micro-states** (**Loading** skeletons, **Error** banner/retry, **Validation** feedback) được chuẩn hóa trong `docs/specs/_shared/DESIGN.md` + `spec.md` và verify thật ở Step 4.
  4. Sau khi Human duyệt tại **Gate 2 (trực tiếp trên Google Stitch)**: đồng bộ design tokens/components mới (nếu có) vào `docs/specs/_shared/DESIGN.md` và ghi `stitch_project_id` + `stitch_screen_ids` vào YAML frontmatter của `docs/specs/###-<feature>/spec.md`.
- **Gate cần chốt:** **Gate 2 (Visual Approval)** — Human kiểm tra và duyệt trực tiếp trên Google Stitch. Các màn hình đã chốt cùng `docs/specs/_shared/DESIGN.md` trở thành **Visual Contract** làm đầu vào Consumer-First cho Step 3.
- **Ví dụ lệnh gọi:**
  > *"Dùng skill `np-ui-design` để thiết kế màn hình trên Google Stitch cho `docs/specs/001-auth/spec.md` và đồng bộ `DESIGN.md`."*

> **Mẹo tối ưu context:** Sau khi chốt xong Gate 2 (Track A), đây là điểm dừng tự nhiên. Bạn có thể mở một session chat mới tinh cho **Track B (Engineering)** để tiết kiệm context window.

---

### Track B — Step 3: Đóng băng API Contract & DB Schema (`np-contract-freeze`)
- **Khi nào dùng:** Sau khi Track A đã chốt `spec.md` (có `stitch_project_id` / `stitch_screen_ids`), Approved Stitch Screens và `docs/specs/_shared/DESIGN.md` (hoặc sau Gate 1 đối với Backend-Only).
- **Branch gợi ý:** `feat/001-<feature-slug>`
- **Cách hoạt động:**
  1. **Consumer-First OpenAPI:** Cập nhật `contracts/openapi.yaml` dựa đúng theo nhu cầu dữ liệu trong các màn hình Stitch đã duyệt (đọc qua Stitch MCP) và `spec.md` (required/optional, nullability, enum, pagination, error envelope, `security` AuthN/AuthZ). Tuân thủ `$ref` allowlist.
  2. **DB Design:** Viết thiết kế DB vào `.work/<###-feature>/db-design.md` (bảng, cột, index, constraint, backfill default, và **Two-Step Migration** nếu có xóa cột/bảng).
  3. **Kiểm tra `[BS-2]` & ADR:** Nếu có **Breaking Change** hoặc xung đột accepted ADR -> **DỪNG** và yêu cầu Human chạy `np-adr` trước.
  4. **Lint & Pinned Codegen:** Chạy schema linter, `openapi-ref-allowlist`, và codegen để sinh **FE Types, API Client, Mock Fixtures**; xóa sạch các hand-written API DTO bị trùng lặp.
- **Gate cần chốt:** **Gate 3 (Contract & DB Freeze)**.
- **Ví dụ lệnh gọi:**
  > *"Dùng skill `np-contract-freeze` cho `001-auth` dựa trên `spec.md` và các màn hình Stitch đã duyệt."*

---

### Track B — Step 4: Frontend Implementation với Mock Data (`np-plan` -> `np-execute`)
- **Khi nào dùng:** Sau khi **Gate 3** đã freeze contract và sinh FE types/mocks (bỏ qua nếu Backend-Only).
- **Cơ chế Plan & Thực thi (2 skill tách biệt — khuyến nghị mở session mới cho `np-execute`):**
  - **1. Lập Plan (`np-plan`, `task_type: frontend` — Hard Stop Gate 4a, khuyến nghị model Neon):**
    - Xuất file append-only `docs/plans/YYYYMMDD-HHMM-<feature>-fe.md` (`status: draft`) gồm PlantUML diagram, Unit Contracts (`FE-1..FE-n`), Duplication Check, Performance Notes, và File Budget.
    - **Dừng cứng** chờ Human phản biện (tối đa 3 vòng revision) và duyệt (`status: approved`). **Cấm sửa bất kỳ file source FE nào.**
  - **2. Thực thi (`np-execute` — Gate 4b, khuyến nghị model Hydrogen):**
    - Mở session mới, truyền đường dẫn file plan đã `status: approved`. Skill kiểm tra Working-Tree Guard, khóa phạm vi ghi vào `apps/web/`, nạp Tier 3 rules của FE và thi công tuần tự từng `FE-1..FE-n` (tick `[x]`).
    - Dịch layout từ Stitch MCP thành production React components sạch theo [apps/web/AGENTS.md](apps/web/AGENTS.md), áp đúng `docs/specs/_shared/DESIGN.md`, triển khai đủ mọi UI states trong `spec.md`, và import trực tiếp Generated Types & MSW Mock Fixtures (cấm raw copy-paste HTML/inline style từ Stitch và cấm hand-write DTO).
    - Nếu phát hiện thiếu field/lệch schema -> **HARD PAUSE** và gọi `np-contract-change`.
    - Chạy Independent Verification (`yarn check-types`, `yarn lint`, `yarn test --run`, `yarn build`, `node harness/checks/run-all.mjs`), Granularity Gate, Adversarial Self-Audit, ghi `.work/<###-feature>/verification-status.json`, chuyển `status: completed` và nộp bằng chứng `[BS-4]`.
- **Ví dụ lệnh gọi:**
  > *Bước Plan:* *"Dùng skill `np-plan` lập plan `frontend` (Step 4) cho `001-auth`."*
  > *Bước Execute (session mới):* *"Dùng skill `np-execute` thực thi plan đã duyệt tại `docs/plans/YYYYMMDD-HHMM-001-auth-fe.md`."*

---

### Track B — Step 5: Backend & DB Migration (`np-plan` -> `np-execute`)
- **Khi nào dùng:** Sau khi **Gate 4b** đã duyệt (hoặc ngay sau **Gate 3** nếu Backend-Only).
- **Cơ chế Plan & Thực thi (2 skill tách biệt):**
  - **1. Lập Plan (`np-plan`, `task_type: backend` — Hard Stop Gate 5a, khuyến nghị model Neon / Carbon cho transaction phức tạp):**
    - Xuất file append-only `docs/plans/YYYYMMDD-HHMM-<feature>-be.md` (`status: draft`), lưu vĩnh viễn tóm tắt `.work/<###-feature>/db-design.md`, PlantUML diagram, Unit Contracts (`BE-1..BE-n`), Duplication Check, Performance/Concurrency Notes, và File Budget.
    - **Dừng cứng** chờ Human duyệt (`status: approved`).
  - **2. Thực thi (`np-execute` — Gate 5b, khuyến nghị model Hydrogen):**
    - Khóa phạm vi ghi vào `services/api/`, tạo EF Core entities, migration scripts và **CHỈ chạy migration trên isolated local SQLite Testing DB (`.env.test`)** (tuyệt đối không đụng DB dev/staging/prod).
    - Cài đặt 6-layer Clean Architecture theo [services/api/AGENTS.md](services/api/AGENTS.md), giữ Domain/Application tách biệt khỏi API DTO, không để Swagger ghi đè `contracts/openapi.yaml`, cài đặt AuthN/AuthZ, chống IDOR, structured logging, và **Runtime Contract Serialization Tests**.
    - Chạy `dotnet build`, `dotnet test`, `node harness/checks/run-all.mjs`, Granularity Gate, Adversarial Self-Audit, cập nhật `.work/<###-feature>/verification-status.json` và chuyển `status: completed`.
- **Ví dụ lệnh gọi:**
  > *Bước Plan:* *"Dùng skill `np-plan` lập plan `backend` (Step 5) cho `001-auth`."*
  > *Bước Execute (session mới):* *"Dùng skill `np-execute` thực thi plan đã duyệt tại `docs/plans/YYYYMMDD-HHMM-001-auth-be.md`."*

---

### Track B — Step 6: Live Integration, E2E Verification, Audit & Sync (`np-e2e-verify`)
- **Khi nào dùng:** Khi cả Step 4 (nếu có UI) và Step 5 đều đã pass test và qua Human Gate.
- **Cơ chế Plan & Thực thi:**
  - **Phase 1 — Lightweight Checklist Plan (Quick Approval — Gate 6a):**
    - Đưa ra checklist ngắn: điểm tắt mock chuyển sang API thật, test seed data & kịch bản E2E, bộ check harness + security diff audit, danh sách file living doc & log sẽ cập nhật.
    - Chờ Human duyệt nhanh.
  - **Phase 2 & 3 — Execute, Audit & Sync (Gate 6b):**
    - Đấu nối FE vào BE thật, chạy local stack bằng cấu hình test cô lập (`.env.test` / Testing DB).
    - Chạy **Browser E2E** (UI feature) hoặc **HTTP E2E** (Backend-Only): bắt buộc chứng minh **Happy Path + Full Page Reload persistence**, **Negative/AuthZ paths**, và chụp screenshot đối chiếu trang chạy thật với màn hình đã chốt trên Stitch.
    - Chạy full bộ check `pre-push` trong `harness/checks.tsv` + Security diff audit.
    - Đồng bộ `spec.md` (kèm Stitch IDs) / `docs/specs/_shared/DESIGN.md` / `INDEX.md`, tạo bản ghi audit 10–15 dòng tại `docs/log/YYYYMMDD-<feature>-<slug>.md`, đóng dấu Commit Hash / Rollback Tag (`checkpoint/<feature>-v1.0`) vào `docs/plans/...`, dọn `.work/<###-feature>/`.
- **Gate cần chốt:** **Gate 6b (Final Acceptance & Manual Merge)** — Human review bằng chứng `[BS-4]`, smoke-test nhanh nếu muốn, rồi tự tay tạo/merge PR vào `main`.
- **Ví dụ lệnh gọi:**
  > *"Dùng skill `np-e2e-verify` cho `001-auth`. Trình bày Phase 1 Checklist trước khi chạy."*

---

## 4. Playbook xử lý tình huống phát sinh & Bảo trì (Event-Driven Skills)

### A. Phát hiện thiếu field / lệch API Contract giữa Step 4 hoặc Step 5 -> `np-contract-change`
Agent **tuyệt đối không** được tự chế field, ép kiểu `any`, hay tự viết tay DTO lách luật. Phải gọi `np-contract-change` chạy đủ 7 bước:
1. **HARD PAUSE** việc code FE/BE ngay lập tức.
2. Tạo proposal tại `.work/<###-feature>/contract-change-proposal.md`.
3. **Human Approval Gate (Hard Stop):** Human phân loại `Breaking` hay `Non-breaking` theo `[BS-2]` và duyệt.
4. Cập nhật `contracts/openapi.yaml` (nếu là `Breaking` hoặc đụng accepted ADR -> gọi `np-adr` trước).
5. Chạy pinned codegen để sinh lại toàn bộ Types & Mocks.
6. Chạy linter + `openapi-ref-allowlist` + checks.
7. Resync lại code FE/BE bị ảnh hưởng, verify xanh rồi quay lại tiếp tục Step 4 hoặc Step 5 đang tạm dừng.

### B. Quyết định kiến trúc mới hoặc Breaking Change -> `np-adr`
- Dùng khi thêm quyết định kiến trúc lớn, đổi stack/pattern, có Breaking Change `[BS-2]`, hoặc yêu cầu mới mâu thuẫn với một ADR đã `status: accepted`.
- **Quy tắc bất biến:** Không bao giờ sửa file ADR đã `status: accepted`. Luôn tạo file mới `docs/decisions/NNNN-<slug>.md` ở trạng thái `status: draft` (`supersedes: "NNNN"` nếu thay thế ADR cũ) và thêm dòng `draft` vào `docs/decisions/INDEX.md`.
- Nếu cần rule kiểm tra cơ học mới trong `harness/policy.yaml`, Agent chỉ xuất snippet YAML để **Human tự áp dụng** (vì `harness/**` là Protected Path).

### C. Thay đổi sau khi lên Production (**Post-Deploy Delta Mode**) & Bug-Fix -> `np-fast-track` hoặc Delta Track A/B

| Tình huống Post-Deploy | Luồng bắt buộc | Skill sử dụng |
| :--- | :--- | :--- |
| **Case 1: Pure UI Change** *(đổi CSS/copy/ẩn field hiển thị, KHÔNG ảnh hưởng BE/DB/AuthZ)* hoặc **Bug-fix cô lập / Refactor nội bộ** | **Fast-Track** *(Bắt buộc Human cấp quyền `[BS-2]` rõ ràng; đồng bộ nhẹ `spec.md` + Stitch/`DESIGN.md` nếu đổi hiển thị)* | `np-fast-track` (Diagnose -> Fix + Regression Test -> Verify + ghi `docs/log/`) |
| **Case 2: Breaking / Xóa field ảnh hưởng BE & DB** | Quick Delta Step 1–2 (cập nhật màn hình Stitch & đồng bộ `DESIGN.md`) -> Strict Step 3–6 (**Two-Step Migration**: Wave 1 chuyển `NULLABLE`, Wave 2 PR sau mới `DROP COLUMN`) | `np-spec` (Delta) -> `np-ui-design` (Delta) -> `np-adr` (nếu Breaking) -> `np-contract-freeze` -> `np-plan`/`np-execute` (`frontend`, rồi `backend`) -> `np-e2e-verify` |
| **Case 3: Thêm mới tính năng/field ảnh hưởng FE, BE & DB** | Full 6 Steps ở **Delta Mode** (sửa in-place trong folder `docs/specs/###-feature/` cũ, tăng `version`, cập nhật màn hình Stitch & `DESIGN.md`) | `np-spec` -> `np-ui-design` -> `np-contract-freeze` -> `np-plan`/`np-execute` (`frontend`, rồi `backend`) -> `np-e2e-verify` |

> **Cảnh báo bảo mật:** Nếu ẩn một field trên UI vì lý do **privacy hoặc phân quyền AuthZ**, tuyệt đối KHÔNG dùng Case 1 Fast-Track — bắt buộc cắt field từ Backend API boundary (chuyển sang **Case 2**).

### D. Dọn dẹp & kiểm tra tài liệu định kỳ -> `np-doc-garden`
- Chạy vào cuối milestone hoặc trước khi release trên nhánh `docs/garden-YYYYMMDD`.
- Chạy các check 0-token (`doc-garden-links`, `context-budget`, `skills-validate`, `secrets-and-paths`, `arch-boundaries`), phân loại lỗi thành **Bucket A** (doc thường Agent được phép sửa sau khi Human duyệt) và **Bucket B** (Protected Paths báo cáo để Human tự sửa).

### E. Tạo mới hoặc chỉnh sửa Agent Skill -> `np-skill-creator`
- Luôn chỉnh sửa nguồn chuẩn tại `.agents/skills/np-*/`.
- Sau khi sửa bắt buộc chạy `node harness/scripts/sync-adapters.mjs --sync` để đồng bộ sang `.claude/skills/`, sau đó chạy `node harness/checks/skills-validate.mjs` và `node harness/checks/context-budget.mjs`.

---

## 5. 4 Chính sách bắt buộc (`[BS-1]`–`[BS-4]`) & Lệnh kiểm tra chuẩn

### Chính sách vận hành
- **`[BS-1]` Zero Inline Lint Disables:** Cấm tuyệt đối chèn `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `#pragma warning disable`, `// nolint`, `# noqa` nếu không có Human duyệt.
- **`[BS-2]` Human-Only Fast-Track & Breaking Authority:** Chỉ Human mới có quyền cấp Fast-Track (`np-fast-track`) hoặc phân loại `Breaking` vs. `Non-breaking`. Agent không bao giờ được tự miễn trừ quy trình.
- **`[BS-3]` 3-Attempt Circuit Breaker:** Khi build/lint/test fail, Agent chỉ được thử tối đa **3 lần liên tiếp** với 3 giả thuyết nguyên nhân khác nhau. Nếu lần 3 vẫn fail -> **HARD STOP**, giữ nguyên working tree (không chạy `git checkout` phá code cũ), viết báo cáo vào `.work/<###-feature>/debug-failure.md` và báo Human.
- **`[BS-4]` Evidence-First Human Gates:** Tại mọi Human Gate, Agent phải trình bày bằng chứng thực tế: lệnh CLI đã chạy, mã thoát `exit 0`, kết quả test, `git diff --stat`, và artifact tương ứng của từng step.

### Bộ lệnh kiểm tra chuẩn (0-Token Harness & Stack CLI)

```powershell
# Harness deterministic checks (Node.js ESM, cross-platform)
node harness/checks/run-all.mjs --phase fast
node harness/checks/run-all.mjs --phase pre-commit
node harness/checks/run-all.mjs --phase pre-push

# Đồng bộ & kiểm tra Agent Skills
node harness/scripts/sync-adapters.mjs --sync
node harness/checks/skills-validate.mjs
node harness/checks/context-budget.mjs

# Backend (.NET 10)
dotnet build services/api/SpeakingMatrix/SpeakingMatrix.sln --nologo -v q
dotnet test services/api/SpeakingMatrix/SpeakingMatrix.sln --no-build --nologo -v q

# Frontend (chạy trong apps/web/)
yarn contract:lint
yarn contract:gen
yarn check-types
yarn lint
yarn test --run
yarn build
```

---

## 6. Tài liệu tham chiếu liên quan
- [AGENTS.md](AGENTS.md) — Bản đồ điều hướng gốc và các bất biến bắt buộc.
- [docs/sop.md](docs/sop.md) — Tài liệu Master Operating Process (Macro SOP) gốc bằng tiếng Anh.
- [AGENT_HARNESS_STANDARD.md](AGENT_HARNESS_STANDARD.md) — Chuẩn kiến trúc 3-Layer Harness, Protected Paths và Context Budget.
- [apps/web/AGENTS.md](apps/web/AGENTS.md) — Quy chuẩn Frontend (React 18, TypeScript, Vitest, MSW, Playwright, OpenAPI typegen).
- [services/api/AGENTS.md](services/api/AGENTS.md) — Quy chuẩn Backend (.NET 10 Clean Architecture, EF Core 10, xUnit, Testing DB).
