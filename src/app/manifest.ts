import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ALMELLER Workforce OS",
    short_name: "ALMELLER OS",
    description: "Workforce OS empresarial para RR.HH., operaciones y productividad.",
    start_url: "/overview",
    scope: "/",
    display: "standalone",
    background_color: "#f7f8fb",
    theme_color: "#071b33",
    orientation: "portrait",
    icons: [
      {
        src: "/brand/almeller-logo-full.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  }
}
