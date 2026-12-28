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
    },
    vi: {
      doLogIn: "Đăng nhập",
      doForgotPassword: "Quên mật khẩu?",
      emailForgotTitle: "Quên mật khẩu?",
      accountTemporarilyDisabledMessage:
        "Tên người dùng hoặc mật khẩu không hợp lệ.",
    },
  })
  .build()

export type I18n = typeof ofTypeI18n
export { useI18n }
