import Image from "next/image"

import { cn } from "@/lib/utils"

export function BrandLogo({
  className,
  imageClassName,
  priority = false,
}: {
  className?: string
  imageClassName?: string
  priority?: boolean
}) {
  return (
    <div className={cn("relative flex items-center", className)}>
      <Image
        src="/brand/almeller-logo-full.png"
        alt="ALMELLER"
        width={624}
        height={564}
        priority={priority}
        className={cn("h-auto w-full object-contain", imageClassName)}
      />
    </div>
  )
}
