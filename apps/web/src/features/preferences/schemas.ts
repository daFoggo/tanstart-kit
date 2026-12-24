import { z } from "zod/mini"

export const DISPLAY_NAME_MAX = 50

export const displayNameSchema = z
  .string()
  .check(z.trim(), z.minLength(1), z.maxLength(DISPLAY_NAME_MAX))
