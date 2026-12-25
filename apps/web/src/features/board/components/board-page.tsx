import { useHydrated } from "@tanstack/react-router"
import { useState } from "react"

import { m } from "@/paraglide/messages"
import { AccountSettings } from "./account-settings"
import { AssistantRun } from "./assistant-run"
import { BookingCard } from "./booking-card"
import { CheckoutForm } from "./checkout-form"
import { CommandMenu } from "./command-menu"
import { FileLibrary } from "./file-library"
import { HelpCenter } from "./help-center"
import { OverlayActions } from "./overlay-actions"
import { PlaceGallery } from "./place-gallery"
import { PlanUsage } from "./plan-usage"
import { RevenueReport } from "./revenue-report"
import { SignInCode } from "./sign-in-code"
import { SkillLooks, skillLooks } from "./skill-looks"
import { SupportChat } from "./support-chat"
import { TeamAccess } from "./team-access"
import { TeamSurvey } from "./team-survey"
import { UploadQueue } from "./upload-queue"
import { WorkspaceShell } from "./workspace-shell"

export function BoardPage() {
  const hydrated = useHydrated()
  const [looks, setLooks] = useState(skillLooks)

  return (
    <main
      inert={!hydrated}
      data-looks={looks.join(" ")}
      className="mx-auto flex w-full max-w-7xl flex-col gap-8 p-4 sm:p-6"
    >
      <header className="flex max-w-prose flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          {m.board_title()}
        </h1>
        <p className="text-sm text-pretty text-muted-foreground">
          {m.board_intro()}
        </p>
      </header>
      <SkillLooks value={looks} onChange={setLooks} />
      <WorkspaceShell />
      <div className="columns-1 gap-6 *:mb-6 *:break-inside-avoid md:columns-2 xl:columns-3">
        <RevenueReport />
        <TeamAccess />
        <CheckoutForm />
        <SignInCode />
        <OverlayActions />
        <SupportChat />
        <PlanUsage />
        <BookingCard />
        <CommandMenu />
        <UploadQueue />
        <AssistantRun />
        <TeamSurvey />
        <PlaceGallery />
        <AccountSettings />
        <HelpCenter />
      </div>
      <FileLibrary />
    </main>
  )
}
