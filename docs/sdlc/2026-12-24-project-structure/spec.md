# Thiết kế cấu trúc project

Trạng thái: chờ duyệt. Ngày: 2026-12-24.

## Mục đích

Một base TanStack Start mới, cấu trúc feature-based, dùng TanStack Query.

Hai nguyên tắc:

1. Tiêu chuẩn lấy từ docs hiện hành của từng công nghệ. Chỗ docs không quy định thì ghi rõ là lựa chọn của project.
2. Tiêu chuẩn nào máy kiểm tra được thì phải có rule hoặc bước build chặn. `pnpm check` chạy ở commit hook và CI, và bản đỏ không lên production.

## Phạm vi

Làm: TanStack Query tích hợp SSR, bộ rule, một feature mẫu `preferences`, tài liệu cấu trúc.

Không làm đợt này: đăng nhập, form, table, API client, database, i18n. Không tạo thư mục rỗng cho chúng.

## Các hướng đã xét

| Hướng                              | Kết luận                                       |
| ---------------------------------- | ---------------------------------------------- |
| A. Feature khép kín, ghép ở route  | **Đã chọn.** Ranh giới rõ, lint ép được        |
| B. Feature gọi nhau qua `index.ts` | Loại. Dễ vòng import, kéo thừa code vào bundle |
| C. Code nằm cạnh route             | Loại. Khó dùng lại giữa các route              |

## Cấu trúc

```text
apps/web/src/
  routes/
    __root.tsx                 context có queryClient
    index.tsx
    preferences.tsx            loader + component
  features/
    preferences/
      schemas.ts               zod và type, dùng được cả hai phía
      __tests__/schemas.test.ts
      server.ts                đọc, ghi cookie
      functions.ts             createServerFn
      queries.ts               queryOptions, mutationOptions
      components/
  components/                  dùng chung trong app
  router.tsx                   QueryClient theo từng request
  env.ts
```

`lib/` chỉ tạo khi có file đầu tiên cần nó. Component dùng cho nhiều app nằm ở `packages/ui`.

```text
routes  ->  features  ->  components, lib  ->  packages/*
```

Trang cần nhiều feature thì ghép ở route. Trong feature dùng đường dẫn tương đối, ra ngoài feature dùng `@/`.

## Tiêu chuẩn và cách kiểm soát

### TanStack Start

| Tiêu chuẩn                                           | Kiểm soát bằng                                 |
| ---------------------------------------------------- | ---------------------------------------------- |
| Code server không lọt xuống client                   | Import protection của Start, build lỗi         |
| `createServerFn` chỉ ở `functions.ts`                | `no-restricted-imports`                        |
| `server.ts` chỉ được import từ functions hoặc server | `no-restricted-imports`                        |
| `@tanstack/react-start/server` chỉ ở `server.ts`     | `no-restricted-imports` (lựa chọn của project) |
| Chống CSRF cho server function                       | Start tự gắn khi không có `src/start.ts`       |
| Kiểm tra quyền trong server function                 | Review, thêm kiểm soát khi làm đăng nhập       |

### TanStack Router

| Tiêu chuẩn                                       | Kiểm soát bằng                                  |
| ------------------------------------------------ | ----------------------------------------------- |
| Bộ rule `react-recommended` chính thức           | 3 rule của `@tanstack/eslint-plugin-router`     |
| Không dùng `.lazy.tsx`, Start tự tách code       | `no-restricted-imports`                         |
| File route chỉ export `Route`                    | `no-restricted-exports`                         |
| Search params: schema zod và `stripSearchParams` | TypeScript kiểm tra schema, phần còn lại review |

### TanStack Query

| Tiêu chuẩn                                           | Kiểm soát bằng                                         |
| ---------------------------------------------------- | ------------------------------------------------------ |
| Bộ rule `recommended-strict` chính thức              | 7 rule của `@tanstack/eslint-plugin-query`             |
| `queryOptions`, `mutationOptions` chỉ ở `queries.ts` | `no-restricted-imports` (lựa chọn của project)         |
| `QueryClient` theo request, loader chờ dữ liệu chính | E2e: không lẫn dữ liệu, HTML có dữ liệu, không gọi lại |
| Mutation trả về promise của `invalidateQueries`      | E2e: giao diện cập nhật sau khi lưu                    |

### React, TypeScript, zod và cấu trúc

| Tiêu chuẩn                                      | Kiểm soát bằng                                 |
| ----------------------------------------------- | ---------------------------------------------- |
| Rules of React và React Compiler                | Rule có sẵn của oxlint, đang bật               |
| Không dùng API lỗi thời của bất kỳ thư viện nào | `typescript/no-deprecated`                     |
| Đọc env qua `env.ts`, không đọc `process.env`   | `node/no-process-env`                          |
| `zod/mini` để giảm JS client                    | `no-restricted-imports` (lựa chọn của project) |
| Chiều import giữa các tầng                      | `no-restricted-imports`                        |
| Không có file gom export (`index.ts`)           | `oxc/no-barrel-file`                           |
| Không vòng import                               | `import/no-cycle`                              |
| Tên file kebab-case, trừ `routes/`              | `unicorn/filename-case`                        |

Không bật:

- `@tanstack/eslint-plugin-start`: cả hai rule dành cho Server Components, base chưa dùng.
- `@tanstack/query/no-void-query-fn` và `@tanstack/router/prefer-structural-sharing`: cần thông tin type mà JS plugin của oxlint chưa hỗ trợ.
- `promise/valid-params`: nhầm `z.catch()` với `Promise.catch()`. TypeScript vẫn kiểm tra Promise thật.

Phần `no-restricted-imports` nằm trong một file riêng ở root vì rule này bị ghi đè chứ không cộng dồn giữa các nhóm file.

## Feature mẫu

`/preferences` cho khách đặt tên hiển thị, lưu trong cookie. Mẫu này theo example chính thức của Start, không cần database và chạy được trên Vercel. Response đặt `Cache-Control: private, no-store`. Cookie này không phải cơ chế đăng nhập.

## Xử lý lỗi

- `defaultErrorComponent` và `defaultNotFoundComponent` khai báo ở router.
- Nút thử lại reset lỗi của Query rồi gọi `router.invalidate()`.
- Server function ném `notFound()` hoặc `redirect()`, không trả `null` để báo lỗi.

## Kiểm chứng

- Unit test cho schema.
- E2e trên bản production:
  - HTML từ server có sẵn tên trong cookie
  - hai cookie khác nhau không lẫn dữ liệu
  - hydrate không gọi lại server
  - lưu xong giao diện cập nhật, tải lại vẫn còn
- Cố ý vi phạm từng rule và import protection để chắc là bị chặn.
- `pnpm check`, `pnpm test`, `pnpm test:e2e`, `pnpm knip`, `pnpm build`.

## Tài liệu

`docs/project-structure.md`: cây thư mục, tiêu chuẩn, các bước thêm feature, cách xoá feature mẫu. README dẫn link tới đó.
