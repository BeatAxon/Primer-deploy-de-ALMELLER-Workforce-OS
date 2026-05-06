import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ALMELLER Workforce OS",
  description: "Sistema operativo empresarial B2B para gestión de talento y operaciones",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "ALMELLER OS",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/brand/almeller-logo-full.png",
    apple: "/brand/almeller-logo-full.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#071b33",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
