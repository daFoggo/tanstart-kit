import { i18nBuilder } from "keycloakify/login"

import type { ThemeName } from "../kc.gen"

const { useI18n, ofTypeI18n } = i18nBuilder
  .withThemeName<ThemeName>()
  .withExtraLanguages({
    vi: {
      label: "Tiếng Việt",
      getMessages: () =>
        import("./i18n.vi").catch(
          () => import("keycloakify/login/i18n/messages_defaultSet/en")
        ),
    },
  })
  .withCustomTranslations({
    en: {
      doLogIn: "Sign in",
      doForgotPassword: "Forgot password?",
      emailForgotTitle: "Forgot your password?",
      accountTemporarilyDisabledMessage: "Invalid username or password.",
      "organization.select": "Choose an organization",
      backToLogin: "Back to sign-in",
      backToApplication: "Back to the app",
      pageExpiredHelp: "Continue where you were, or start the sign-in again.",
      continueSignIn: "Continue",
      restartSignIn: "Start again",
      sendInstructions: "Send instructions",
      sendEmailAgain: "Send the email again",
      emailVerifiedElsewhere: "Verified the email in another browser?",
      restartLoginTooltip: "Start again",
      logoutConfirmTitle: "Sign out",
      logoutConfirmHeader: "Do you want to sign out?",
      doLogout: "Sign out",
      "frontchannel-logout.title": "Signing out",
      "frontchannel-logout.message": "You are signing out of these apps",
      doX509Login: "You will be signed in as:",
      "idp-username-password-form-help-text": "Sign in to link your account.",
      doTryAnotherWay: "Try another way",
      loginChooseAuthenticator: "Choose how to sign in",
      oauth2DeviceVerificationTitle: "Sign in on a device",
      "webauthn-login-title": "Sign in with a passkey",
      "passkey-login-title": "Sign in with a passkey",
      "auth-recovery-code-header": "Sign in with a recovery code",
      "recovery-code-config-warning-message":
        "Make sure to print, download, or copy them to a password manager and keep them safe. Canceling this setup will remove these recovery codes from your account.",
      removeAuthenticator: "Remove an authenticator app",
      doRemove: "Remove",
      "otp-reset-description": "Which one do you want to remove?",
    },
    vi: {
      doLogIn: "Đăng nhập",
      doForgotPassword: "Quên mật khẩu?",
      emailForgotTitle: "Quên mật khẩu?",
      accountTemporarilyDisabledMessage:
        "Tên người dùng hoặc mật khẩu không hợp lệ.",
      "organization.select": "Chọn tổ chức",
      backToLogin: "Quay lại đăng nhập",
      backToApplication: "Quay lại ứng dụng",
      pageExpiredHelp: "Tiếp tục chỗ đang dở, hoặc đăng nhập lại từ đầu.",
      continueSignIn: "Tiếp tục",
      restartSignIn: "Đăng nhập lại từ đầu",
      sendInstructions: "Gửi hướng dẫn",
      sendEmailAgain: "Gửi lại email",
      emailVerifiedElsewhere: "Bạn đã xác minh email trên trình duyệt khác?",
      restartLoginTooltip: "Đăng nhập lại từ đầu",
      logoutConfirmTitle: "Đăng xuất",
      logoutConfirmHeader: "Bạn có muốn đăng xuất không?",
      doLogout: "Đăng xuất",
      "frontchannel-logout.title": "Đang đăng xuất",
      "frontchannel-logout.message": "Bạn đang đăng xuất khỏi các ứng dụng sau",
      doX509Login: "Bạn sẽ đăng nhập với tên người dùng:",
      "idp-username-password-form-help-text":
        "Đăng nhập để liên kết tài khoản của bạn.",
      doTryAnotherWay: "Thử cách khác",
      loginChooseAuthenticator: "Chọn cách đăng nhập",
      oauth2DeviceVerificationTitle: "Đăng nhập trên thiết bị",
      "webauthn-login-title": "Đăng nhập bằng passkey",
      "passkey-login-title": "Đăng nhập bằng passkey",
      "auth-recovery-code-header": "Đăng nhập bằng mã khôi phục",
      "recovery-code-config-warning-message":
        "Hãy in, tải xuống hoặc sao chép các mã vào trình quản lý mật khẩu và giữ an toàn. Hủy thiết lập này sẽ xóa các mã khôi phục khỏi tài khoản của bạn.",
      removeAuthenticator: "Gỡ ứng dụng xác thực",
      doRemove: "Gỡ",
      "otp-reset-description": "Bạn muốn gỡ ứng dụng nào?",
    },
  })
  .build()

export type I18n = typeof ofTypeI18n
export { useI18n }
