import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { PlatformProvider } from "@/lib/store";
import { ToastProvider } from "@/components/ui/feedback";
import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "Gatherly — Make something worth gathering for",
    template: "%s · Gatherly",
  },
  description:
    "Create beautiful event pages, collect registrations, and bring people together with Gatherly.",
  robots: { index: false, follow: false },
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='24' fill='%231b1b1b'/%3E%3Ccircle cx='30' cy='30' r='7' fill='%23e3f58a'/%3E%3Ccircle cx='52' cy='30' r='7' fill='%235e9c97'/%3E%3Ccircle cx='74' cy='30' r='7' fill='%23f2f1ee'/%3E%3Ccircle cx='30' cy='52' r='7' fill='%235e9c97'/%3E%3Ccircle cx='52' cy='52' r='7' fill='%23e3f58a'/%3E%3Ccircle cx='74' cy='52' r='7' fill='%23e2a83c'/%3E%3Ccircle cx='30' cy='74' r='7' fill='%23f2f1ee'/%3E%3Ccircle cx='52' cy='74' r='7' fill='%23e2a83c'/%3E%3Ccircle cx='74' cy='74' r='7' fill='%235e9c97'/%3E%3C/svg%3E",
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable}`} suppressHydrationWarning>
      <body>
        <PlatformProvider>
          <ToastProvider>{children}</ToastProvider>
        </PlatformProvider>
      </body>
    </html>
  );
}
