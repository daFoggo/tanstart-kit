# Review: large text and Vietnamese sign-in texts

Base: `883f449`. Budget: R1 with the verifier, at most two scoped reviews.

## Texts that changed

Compared: all 586 lines of `i18n.vi.ts` with the English of Keycloakify and of `i18n.ts`, which is also what the server gets for its messages.

| Key                                 | English on our pages                                                          | Vietnamese before                                                                    | Vietnamese now                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `doX509Login`                       | You will be logged in as:                                                     | Bạn sẽ được đăng nhập với vai trò: ("with the role")                                 | Bạn sẽ đăng nhập với tên người dùng:                                          |
| `cookieNotFoundMessage`             | Cookie not found. Please make sure cookies are enabled in your browser.       | five sentences that end with a link "Quay lại Ứng dụng", which the page may not have | Không tìm thấy cookie. Hãy kiểm tra xem trình duyệt có đang bật cookie không. |
| `codeErrorTitle`                    | Error code: {0}                                                               | Lỗi mã: {0} ("fault of the code")                                                    | Mã lỗi: {0}                                                                   |
| `termsText`                         | (empty)                                                                       | "The terms and conditions will be defined"                                           | (empty)                                                                       |
| `unknownLoginRequesterMessage`      | Unknown login requester                                                       | Người yêu cầu đăng nhập không xác định ("the person who …")                          | Ứng dụng yêu cầu đăng nhập không xác định                                     |
| `loginRequesterNotEnabledMessage`   | Login requester not enabled                                                   | Người yêu cầu đăng nhập chưa được kích hoạt (reads as: your account is not active)   | Ứng dụng yêu cầu đăng nhập chưa được kích hoạt                                |
| `invalidRequesterMessage`           | Invalid requester                                                             | Người yêu cầu không hợp lệ                                                           | Ứng dụng gửi yêu cầu không hợp lệ                                             |
| `accountTemporarilyDisabledMessage` | before: Account is temporarily disabled; … now: Invalid username or password. | Tên người dùng hoặc mật khẩu không hợp lệ.                                           | the same                                                                      |

The requester is the app: Keycloak shows these three when it does not know the client or the client is switched off. Left as they are, a matter of taste: the spelling "hủy, xóa" beside "huỷ, xoá" in the apps, capitals inside titles, and words such as "Reset Credential" that the English page shows too.

## The blemish that stays

When the two language names do not fit side by side, the second has no left border and a square corner: [picture](language-switch-wrapped.png), 390 px, text at 200%. The buttons share one border, so another plain class only moves the gap to the other button, and two borders on top of each other are darker at normal size.

## R1, full

Snapshot: `713fb7b`. Counts: must=0 should=0 minor=1.

1. Minor: the test of the phone menu measured the page, and a fixed box does not count there. Fixed: `layout.spec.ts` asks whether the menu and each of its theme buttons are in the window.

The verifier, beside it: no failure. Requirement 6 is NOT RUN on a real Keycloak. It saw one thing the requirements did not name: the text of "Mở bảng điều khiển" was cut off inside its card at 320 px, before this change too. Ruling: fixed here, because the outcome of the spec is that everything can be read; the same fault cut "Open dashboard" and "Continue with Keycloak". The test failed first on "Open dashboard". Cost if wrong: one more size of the button.

By eye, before R1: the three theme icons broke into two rows on web's first page. Only the switch with names wraps now.

## R2, scoped

Snapshot: `93b6c12`. Counts: must=0 should=0 minor=0. The loop is closed after two of three rounds. The verifier was not run again: it had no failure.

## Not in this change

- `password-form.tsx`: with two password providers the button says "Continue with …" on one line, and a long name would be cut. There is one such provider today.
- `wrapping` in `apps/keycloak-theme/src/login/classes.ts` is nearly the new size `wrap`.
- At 200% on 320 px the three theme icons on web's first page and sign-in reach 36 px into the padding of the frame, inside the window, as before.

## Proof

| Requirement | Result                                                                | Evidence                                                                                                                                                                                                                                                                                                                              |
| ----------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS                                                                  | `playwright test layout`, text of the browser at 32 px: on the old build the four tests fail at 768, 1024, 1280 and 1440 px, now they pass. The verifier used the menu, the account menu and sign-out at five widths                                                                                                                  |
| 2           | PASS for web and the dashboard; Keycloak in the development view only | `playwright test layout`: the four tests fail on the old build and pass now; without the fix of the account menu 4 fail, without the wrap of the languages 2. The 38 pages of the theme: 152 loads, none too wide. NOT RUN: `keycloak-pages.spec.ts`, needs Docker                                                                    |
| 3           | PASS                                                                  | [Picture](language-switch-wrapped.png): the theme switch is inside its card; the border of the second language stays open, as the spec allows                                                                                                                                                                                         |
| 4           | PASS                                                                  | Pictures of the old and the new build at 320, 390, 768 and 1280 px, both languages and themes, menus and dialog open: web and the dashboard 224 of 224 equal to the byte. Keycloak: the same 38 pages, 304 pictures, only the 8 with a changed text differ. Layout shift while loading: the same numbers at 320, 767, 768 and 1280 px |
| 5           | PASS                                                                  | The list above; the verifier compared all 470 entries again. `pnpm --filter keycloak-theme test`: 51 passed                                                                                                                                                                                                                           |
| 6           | PASS in the theme, NOT RUN on a server                                | `i18n.test.ts`: the English one failed first, both languages pass. The answer of a real Keycloak to a locked account needs Docker                                                                                                                                                                                                     |

On the final code: `pnpm check`, `pnpm knip` and `pnpm test` exit 0; `CI=1 playwright test --retries=0` passed 296 of 296 in 1.5 minutes. A real phone and another browser than Chromium were not tried.
