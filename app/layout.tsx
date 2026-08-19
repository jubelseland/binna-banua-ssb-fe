import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0284c7",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "SSB Binna Banua - Portal Pemain",
  description: "Aplikasi PWA Resmi Sekolah Sepak Bola Binna Banua",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${jakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans bg-slate-100 text-slate-800 flex justify-center selection:bg-sky-200">
        {/* Container pembungkus maksimal seukuran layar mobile APK agar tetap rapi saat dibuka di desktop maupun hp */}
        <div className="w-full max-w-md min-h-screen bg-white shadow-xl flex flex-col relative overflow-x-hidden">
          {children}
        </div>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
