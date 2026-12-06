
import type { Metadata, Viewport } from "next";
import "../globals.css";
import PWARegister from "./components/PWARegister";

export const metadata: Metadata = {
  title: "GigNest | BWK",
  description: "GigNest by BWK Solutions",
  applicationName: "GigNest",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "GigNest",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      {
        url: "/gignest-icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: [
      {
        url: "/gignest-icon.svg",
        type: "image/svg+xml",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#7024D6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="Bidvertiser2109160" content="2109160" />
        <meta
          name="offerwall-verification"
          content="6b02fe0e02e2d8f6a3dd8bf1"
        />
      </head>
      <body>
        <PWARegister />
        {children}
        <div
          dangerouslySetInnerHTML={{
            __html: "<!-- Bidvertiser2109160 -->",
          }}
        />
      </body>
    </html>
  );
}
