import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "COURSES-X Admissions",
  description: "Student admission and onboarding portal for COURSES-X.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <Link href="/" className="font-bold tracking-tight text-slate-950">
              COURSES-X
            </Link>
            <div className="flex items-center gap-5 text-sm font-medium">
              <Link href="/apply" className="text-slate-700 hover:text-blue-600">
                Apply
              </Link>
              <Link
                href="/admin/login"
                className="text-slate-700 hover:text-blue-600"
              >
                Admin
              </Link>
            </div>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
