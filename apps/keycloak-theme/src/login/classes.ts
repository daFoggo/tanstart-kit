import { buttonVariants } from "@workspace/ui/components/button"
import { inputClass } from "@workspace/ui/components/input"
import { cn } from "cn"
import type { ClassKey } from "keycloakify/login/lib/kcClsx"

const wrapping = "h-auto min-h-8 py-1 whitespace-normal"
const outline = cn(buttonVariants({ variant: "outline" }), wrapping)
const choice =
  "size-4 shrink-0 cursor-pointer accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:ring-offset-2 focus-visible:ring-offset-background"
const row = "flex items-center gap-2"
const help = "text-sm text-pretty text-muted-foreground"
const icon = "kc-icon size-4 shrink-0"

export const classes: Partial<Record<ClassKey, string>> = {
  kcButtonClass:
    "w-full cursor-pointer disabled:pointer-events-none disabled:opacity-50",
  kcButtonPrimaryClass: cn(buttonVariants(), wrapping),
  kcButtonDefaultClass: outline,
  kcButtonSecondaryClass: outline,

  kcFormGroupClass: "flex min-w-0 flex-col gap-2",
  kcFormGroupHeader: "text-base font-medium",
  kcLabelClass: "text-sm leading-snug font-medium",
  kcInputWrapperClass: "flex min-w-0 flex-col gap-2",
  kcInputClass: inputClass,
  kcTextareaClass: inputClass,
  kcInputErrorMessageClass: "text-sm text-destructive",
  kcInputHelperTextBeforeClass: help,
  kcInputHelperTextAfterClass: help,
  kcInputGroup: "relative [&>input]:pr-9",
  kcFormPasswordVisibilityButtonClass:
    "absolute inset-y-0 right-0 grid w-8 place-content-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
  kcFormPasswordVisibilityIconShow: `${icon} kc-eye`,
  kcFormPasswordVisibilityIconHide: `${icon} kc-eye-off`,
  kcFormSettingClass: "flex-row flex-wrap items-center justify-between",
  kcFormOptionsWrapperClass: "text-sm",
  kcFormButtonsClass: "flex flex-col gap-2",

  kcCheckClass: row,
  kcCheckInputClass: choice,
  kcCheckboxInputClass: choice,
  kcCheckLabelClass: "text-sm",
  kcInputClassRadio: row,
  kcInputClassRadioInput: choice,
  kcInputClassRadioLabel: "text-sm",
  kcInputClassCheckbox: row,
  kcInputClassCheckboxInput: choice,
  kcInputClassCheckboxLabel: "text-sm",
  kcInputClassRadioCheckboxLabelDisabled: "opacity-50",

  kcFormSocialAccountSectionClass: "flex flex-col gap-3",
  kcFormSocialAccountListClass: "flex flex-col gap-2",
  kcFormSocialAccountListButtonClass: cn(outline, "w-full"),

  kcSelectAuthListClass: "flex flex-col gap-2",
  kcSelectAuthListItemClass:
    "flex w-full cursor-pointer items-center gap-3 rounded-lg border bg-background p-3 text-left outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
  kcSelectAuthListItemBodyClass: "flex min-w-0 flex-1 flex-col gap-0.5",
  kcSelectAuthListItemHeadingClass: "text-sm font-medium",
  kcSelectAuthListItemDescriptionClass: help,
  kcSelectAuthListItemFillClass: "hidden",
  kcSelectAuthListItemIconClass: "hidden",

  kcLoginOTPListClass:
    "flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm",
  kcLoginOTPListInputClass: "sr-only",

  kcRecoveryCodesList:
    "grid grid-cols-1 gap-1 rounded-lg border bg-muted/50 p-3 font-mono text-sm tabular-nums sm:grid-cols-2",
  kcRecoveryCodesActions: "flex flex-wrap gap-2",
  kcFormOptionsClass: "flex items-start gap-2 text-sm",

  kcSrOnlyClass: "sr-only",
}

export const removing = {
  ...classes,
  kcButtonPrimaryClass: cn(
    buttonVariants({ variant: "destructive" }),
    wrapping
  ),
}
