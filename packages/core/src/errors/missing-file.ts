import { isModuleNotFoundError } from "@tanstack/router-core"

export const isFileMissing = (error: unknown) =>
  isModuleNotFoundError(error) && navigator.onLine
