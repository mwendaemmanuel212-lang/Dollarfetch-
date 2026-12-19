import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "GigNest Admin",
  description: "GigNest Administrator Control Centre",
  applicationName: "GigNest Admin",
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "GigNest Admin",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/admin/gignest-admin-icon.svg",
    apple: "/admin/gignest-admin-icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#241044",
  width: "device-width",
  initialScale: 1,
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
