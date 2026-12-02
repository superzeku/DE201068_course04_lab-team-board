# Ghi chú Lab 01: So sánh Vague Prompt và Structured Prompt

## Phần A – Vague Prompt (`make me a team task board app`)

- **Tech stack được chọn**:
  - React `^19.1.0`, React DOM `^19.1.0`
  - TypeScript `~5.8.3`
  - Vite `^6.3.5` (`@vitejs/plugin-react` `^4.4.1`)
  - Tailwind CSS v4 (`tailwindcss` `^4.1.7`, `@tailwindcss/vite` `^4.1.7`)
  - Icon: `lucide-react` `^0.511.0`
- **Số lượng file chính xác** (loại trừ `node_modules` và `.git`):
  - **16 file** tổng cộng (bao gồm 3 file build trong `dist/` và `tsconfig.tsbuildinfo`, tức 12 file mã nguồn/cấu hình gốc).
  - Trong `src/` có **7 file**: `App.tsx`, `index.css`, `main.tsx`, `types.ts`, `components/TaskCard.tsx`, `components/TaskModal.tsx`, `data/initialData.ts`.
- **Trạng thái chạy & các lệnh đã kiểm tra (`npm install`, `npm run build`)**:
  - Dự án đã có sẵn `node_modules` (từ `npm install`) và chạy được.
  - `npm run build` (`tsc -b && vite build`) chạy thành công với exit code `0` (transform 1632 modules, xuất ra `dist/`).
- **Các tính năng ngoài yêu cầu (unrequested features) được AI tự thêm**:
  - Tự đặt tên ứng dụng là **TeamFlow** (`TeamFlow — Team Task Board` trong `index.html`, header hiển thị `TeamFlow` / `Sprint Board`).
  - Tạo 4 cột thay vì 3 cột cơ bản: `To Do`, `In Progress`, `In Review`, `Done`.
  - Thêm dữ liệu mẫu (`INITIAL_TASKS` với 5 task mẫu và `TEAM_MEMBERS` với 4 thành viên: Alex Rivera, Maya Chen, Samir Patel, Jordan Kim) kèm nút **Reset** để khôi phục dữ liệu mẫu.
  - Thêm thanh tìm kiếm (`Search tasks or tags...`), bộ lọc theo mức độ ưu tiên (`All Priorities`: `urgent`, `high`, `medium`, `low`) và bộ lọc theo thành viên (`Team Member Filter Pills` + `Unassigned`).
  - Thêm chế độ **Dark Mode** (lưu vào `localStorage` với key `teamflow_theme_v1`).
  - Thêm kéo-thả (HTML5 Drag & Drop) giữa các cột, modal thêm/chỉnh sửa task (`TaskModal.tsx`), các trường mở rộng (`description`, `priority`, `dueDate`, `tags`), và lưu trạng thái vào `localStorage` (`teamflow_tasks_v1`).

---

## Phần B – Structured Prompt

- **Số lượng file chính xác trong `src/`**:
  - **8 file** trong `src/`: gồm **5 file mã nguồn** (`App.css`, `App.tsx`, `main.tsx`, `storage.ts`, `types.ts`) và **3 file asset tĩnh** mặc định từ Vite template trong `src/assets/` (`hero.png`, `react.svg`, `vite.svg`).
  - Tổng số file toàn dự án (loại trừ `node_modules` và `.git`) là **25 file** (hoặc **20 file** nếu không tính 5 file build trong `dist/`).
- **Các yêu cầu đã đáp ứng**:
  - Tech stack gọn nhẹ đúng chuẩn template Vite: React `^19.3.1`, React DOM `^19.3.1`, TypeScript `~7.0.2`, Vite `^8.4.0`, `oxlint` `^1.94.0`, CSS thuần (`App.css`, không cài thêm thư viện UI/CSS framework).
  - Bảng Kanban gồm đúng 3 cột: `To do`, `Doing`, `Done` (`COLUMNS` trong `src/types.ts`).
  - Form tạo task mới có validation tiêu đề: không được rỗng sau `trim()`, tối đa 80 ký tự (`MAX_TITLE_LENGTH = 80`), hiển thị thông báo lỗi (`role="alert"`) và bộ đếm ký tự (`{trimmedLength}/80`).
  - Task mới tạo mặc định được đưa vào cột `To do` (`column: 'todo'`).
  - Hỗ trợ di chuyển task sang trái/phải (`← Left`, `Right →`, tự động `disabled` ở cột đầu/cuối) và xoá task (`Delete`).
  - Lưu trữ bền vững qua `localStorage` với key `team-board-tasks` (`src/storage.ts`), có hàm type guard `isTask` kiểm tra tính hợp lệ khi đọc dữ liệu.
  - `npm run build` (`tsc -b && vite build`) và `npm run lint` (`oxlint`, 0 warnings, 0 errors) đều chạy thành công.
- **Lỗi UI (UI bug) ghi nhận**:
  - **Thiếu trường nhập `assignee` (tùy chọn)**: Form tạo task trong `src/App.tsx` chỉ có ô nhập `Task title`, hoàn toàn bỏ sót ô nhập `assignee` tùy chọn. Kiểu `Task` trong `src/types.ts` cũng chỉ định nghĩa `id`, `title`, `column`, `createdAt` mà không có trường `assignee`.

---

## Phần C – So sánh & Kiểm tra Hallucination

### Bảng so sánh Vague Prompt vs. Structured Prompt

| Tiêu chí | Vague Prompt (`team-board-vague`) | Structured Prompt (`team-board-structured`) |
| :--- | :--- | :--- |
| **Tech stack** | React `19.1.0`, TS `5.8.3`, Vite `6.3.5`, Tailwind CSS v4, `lucide-react` | React `19.3.1`, TS `7.0.2`, Vite `8.4.0`, `oxlint`, CSS thuần (`App.css`) |
| **Tổng số file** (trừ `node_modules`, `.git`) | 16 file (7 file trong `src/`) | 25 file (8 file trong `src/`: 5 file code + 3 asset) |
| **Cấu trúc cột** | 4 cột (`To Do`, `In Progress`, `In Review`, `Done`) | 3 cột (`To do`, `Doing`, `Done`) |
| **Tính năng ngoài yêu cầu** | Nhiều (tên "TeamFlow", 5 task mẫu, 4 thành viên mẫu, search, filter priority/member, dark mode, drag & drop, tags, due date) | Không có (bám sát phạm vi đề bài, không thêm dữ liệu mẫu hay bộ lọc thừa) |
| **Lỗi / Thiếu sót** | Vượt phạm vi (over-engineered) so với yêu cầu tối giản | Thiếu trường nhập `assignee` (tùy chọn) trên UI và trong `Task` type |
| **Build & Lint** | `npm run build` thành công | `npm run build` và `npm run lint` (`oxlint`) thành công |

### Kết quả kiểm tra Hallucination

1. **Phiên bản React `19.3.1` trong `package.json`**:
   - **Không phải hallucination**: Kiểm tra trực tiếp `team-board-structured/node_modules/react/package.json` xác nhận phiên bản thực tế được cài đặt là `"version": "19.3.1"` (đi kèm `@types/react` `^19.3.0`, `vite` `^8.4.0`, `typescript` `~7.0.2`).
2. **Sử dụng `FormEvent` đã bị `@deprecated` trong `@types/react`**:
   - Trong `team-board-structured/src/App.tsx` (dòng 1 và dòng 35), AI import và dùng `FormEvent<HTMLFormElement>` cho `handleSubmit`.
   - Tuy nhiên, kiểm tra `team-board-structured/node_modules/@types/react/index.d.ts` (dòng 2172–2177) cho thấy `FormEvent` đã bị đánh dấu `@deprecated` với nội dung:
     > `@deprecated FormEvent doesn't actually exist. You probably meant to use ChangeEvent, InputEvent, SubmitEvent, or just SyntheticEvent instead depending on the event type.`
   - Dù `tsc -b` và `oxlint` vẫn pass (vì `@deprecated` chỉ là JSDoc annotation, không gây lỗi biên dịch), việc AI vẫn dùng `FormEvent` thay vì `SubmitEvent` cho thấy sự lệ thuộc vào mẫu code React/TypeScript cũ thay vì kiểm tra type definition hiện hành của `@types/react` `19.3.0`.
