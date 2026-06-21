import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ClientLayout from "@/components/client-layout";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Parallax — Твоят AI съветник",
  description: "Ежедневен помощник за студенти",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bg" className={`${inter.variable} h-full antialiased`}>
      <body className="h-full flex flex-col bg-[#F6F4FB]">
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
