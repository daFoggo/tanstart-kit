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

function showCurrent(list: HTMLDivElement | null) {
  const current = list?.querySelector("[aria-current=page]")
  if (!list || !current) return
  const below =
    current.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom
  if (below > 0) list.scrollTop = below + list.clientHeight / 2
}

export const SiteSidebar = () => (
  <div className="sticky top-16 hidden h-[calc(100svh-4rem)] w-60 shrink-0 after:absolute after:inset-y-0 after:end-0 after:w-px after:bg-border after:mask-y-from-90% md:block lg:w-64">
    <div
      ref={showCurrent}
      data-scroll-restoration-id="sidebar"
      className="no-scrollbar h-full scroll-fade overflow-y-auto overscroll-none py-6 pe-2"
    >
      <SiteNav />
    </div>
  </div>
)
