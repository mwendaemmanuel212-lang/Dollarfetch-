import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "GigNest Admin",
  applicationName: "GigNest Admin",
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
