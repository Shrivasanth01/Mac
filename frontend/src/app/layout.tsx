import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MM Education Suite — Everything your school needs. Beautifully connected.",
  description: "MM Education Suite (MMES) is an elegant, minimal school management platform designed for modern academic institutions.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased font-sans min-h-screen bg-[#F7F4EF] text-[#33271F]">
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
