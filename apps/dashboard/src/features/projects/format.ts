import { getLocale } from "@/paraglide/runtime"

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(getLocale(), {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  })
