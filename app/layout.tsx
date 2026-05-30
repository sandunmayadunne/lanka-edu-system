// app/layout.tsx
import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import { ThemeProvider } from "../components/ThemeProvider";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "EduAdmin System",
  description: "Advanced Education Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="overflow-x-hidden" suppressHydrationWarning>
      <body className={`${outfit.variable} font-sans bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100 antialiased transition-colors duration-300 overflow-x-hidden`}>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}