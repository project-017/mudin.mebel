import type { Metadata, Viewport } from "next";
import AppProvider from "@/components/app/AppProvider";

export const metadata: Metadata = { title: "Mebel tanlash" };
export const viewport: Viewport = { themeColor: "#f6f2ec", width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: "cover" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppProvider>{children}</AppProvider>;
}
