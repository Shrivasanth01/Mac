import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "School Management System — Premium School ERP",
  description: "Comprehensive, production-oriented School ERP with centralized administrative control, role-based access, and academic governance.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased font-sans min-h-screen bg-[#FAF8F5] text-[#29231F]">
        {children}
      </body>
    </html>
  );
}
