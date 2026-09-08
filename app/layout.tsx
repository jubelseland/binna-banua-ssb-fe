import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { PwaInstallSheet } from "@/components/pwa/pwa-install-sheet";
import { QueryProvider } from "@/lib/query-provider";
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
  applicationName: "Binna Banua",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Binna Banua",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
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
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var origSetAttr = Element.prototype.setAttribute;
                  Element.prototype.setAttribute = function(name, value) {
                    if (typeof name === 'string' && (name.startsWith('bis_') || name.startsWith('__processed_'))) {
                      return;
                    }
                    return origSetAttr.apply(this, arguments);
                  };

                  var origError = console.error;
                  console.error = function() {
                    for (var i = 0; i < arguments.length; i++) {
                      var arg = arguments[i];
                      if (typeof arg === 'string' && (arg.indexOf('bis_skin_checked') !== -1 || arg.indexOf('bis_register') !== -1)) {
                        return;
                      }
                    }
                    return origError.apply(console, arguments);
                  };
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className="min-h-full font-sans bg-slate-100 text-slate-800 flex justify-center selection:bg-sky-200"
        suppressHydrationWarning
      >
        {/* Container pembungkus maksimal seukuran layar mobile APK agar tetap rapi saat dibuka di desktop maupun hp */}
        <div
          className="w-full max-w-md min-h-screen bg-white shadow-xl flex flex-col relative overflow-x-hidden"
          suppressHydrationWarning
        >
          <QueryProvider>{children}</QueryProvider>
        </div>
        <PwaInstallSheet />
        <ServiceWorkerRegister />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
