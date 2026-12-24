import { IconHeart, IconHeartFilled, IconMountain } from "@tabler/icons-react"
import { AspectRatio } from "@workspace/ui/components/aspect-ratio"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@workspace/ui/components/carousel"
import { Toggle } from "@workspace/ui/components/toggle"

import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

const places = [
  { name: "Sa Pa", price: 48 },
  { name: "Hội An", price: 62 },
  { name: "Đà Lạt", price: 39 },
]

export function PlaceGallery() {
  const money = new Intl.NumberFormat(getLocale(), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_place_title()}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Carousel aria-label={m.board_place_title()} tabIndex={0}>
          <CarouselContent>
            {places.map(({ name, price }) => (
              <CarouselItem key={name} className="basis-4/5">
                <AspectRatio ratio={4 / 3}>
                  <div className="flex size-full items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <IconMountain aria-hidden className="size-10" />
                  </div>
                </AspectRatio>
                <div className="flex items-center justify-between gap-2 pt-3">
                  <div className="min-w-0 text-sm">
                    <h3 className="truncate font-medium">{name}</h3>
                    <p className="text-muted-foreground tabular-nums">
                      {m.board_place_price({ price: money.format(price) })}
                    </p>
                  </div>
                  <Toggle
                    aria-label={m.board_place_save({ name })}
                    className="group"
                  >
                    <IconHeart className="group-aria-pressed:hidden" />
                    <IconHeartFilled className="hidden group-aria-pressed:block" />
                  </Toggle>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="flex justify-end gap-2 pt-3">
            <CarouselPrevious
              className="static"
              aria-label={m.board_place_previous()}
            />
            <CarouselNext
              className="static"
              aria-label={m.board_place_next()}
            />
          </div>
        </Carousel>
      </CardContent>
    </Card>
  )
}
