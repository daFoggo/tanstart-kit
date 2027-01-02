import { createFileRoute, notFound } from "@tanstack/react-router"
import { files } from "virtual:guides"

import { GuidePage } from "@/features/guides/components/guide-page"
import { guidePath } from "@/features/guides/guide-path"
import { publicPage } from "@/lib/seo"
import { siteName } from "@/lib/site"

export const Route = createFileRoute("/docs/{-$name}")({
  loader: async ({ params: { name = "README" }, location }) => {
    const open = Object.hasOwn(files, name) ? files[name] : undefined
    if (!open || location.pathname.endsWith("/README")) throw notFound()
    const { guide } = await open()
    return guide
  },
  head: ({ loaderData }) =>
    loaderData
      ? publicPage({
          path: guidePath(loaderData.name),
          title: `${loaderData.title} · ${siteName}`,
          description: loaderData.description,
          isTranslated: false,
        })
      : {},
  component: GuideRoute,
})

function GuideRoute() {
  const guide = Route.useLoaderData()
  return <GuidePage key={guide.name} guide={guide} />
}
