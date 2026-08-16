import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Boutique del Pan — Reparto",
  description: "Control de reparto, entregas y cobros — Boutique del Pan",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Reparto BdP",
  },
};

export const viewport: Viewport = {
  themeColor: "#7d4a1c",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="bg-masa-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
