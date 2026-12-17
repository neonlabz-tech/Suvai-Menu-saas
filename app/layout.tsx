import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Suvai Menu - QR menu for restaurants, cafes and tea shops",
  description: "QR digital menu and table ordering for restaurants, cafes, coffee shops and tea shops. Tamil, English and Sinhala.",
  icons: { icon: "/icon.png" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f4f3f1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600..700&family=Inter:wght@300..800&family=Plus+Jakarta+Sans:wght@400..800&family=Noto+Sans+Tamil:wght@400;600;700;800&family=Noto+Sans+Sinhala:wght@400;600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
