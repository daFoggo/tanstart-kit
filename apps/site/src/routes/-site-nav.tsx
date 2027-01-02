import { ExampleGroup } from "@/features/examples/components/example-group"
import { GuideGroup } from "@/features/guides/components/guide-group"
import { groups } from "@/features/guides/groups"
import { m } from "@/paraglide/messages"

export function SiteNav({ onOpen }: { onOpen?: () => void }) {
  const [start, ...others] = groups

  return (
    <nav aria-label={m.site_nav()} className="flex flex-col gap-6 p-2">
      {start && <GuideGroup {...start} onOpen={onOpen} />}
      <ExampleGroup onOpen={onOpen} />
      {others.map((group) => (
        <GuideGroup key={group.names[0]} {...group} onOpen={onOpen} />
      ))}
    </nav>
  )
}

export const SiteSidebar = () => (
  <div className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-60 shrink-0 overflow-y-auto border-e py-6 pe-2 md:block lg:w-64">
    <SiteNav />
  </div>
)
