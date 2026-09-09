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
                  // 1. Trap console.error and console.warn using Object.defineProperty with getter/setter
                  // When Next.js dev overlay reassigns window.console.error = fn, our setter captures fn,
                  // and our getter returns a wrapper that filters out bis_skin_checked.
                  // This prevents Next.js's handleConsoleError from EVER being called for extension-injected attributes.
                  var _capturedConsoleError = console.error;
                  var _filterMessage = function(args) {
                    var combined = "";
                    for (var i = 0; i < args.length; i++) {
                      var a = args[i];
                      if (!a) continue;
                      if (typeof a === 'string') {
                        combined += " " + a;
                      } else if (typeof a === 'object') {
                        try {
                          combined += " " + (a.message || "") + " " + (a.stack || "") + " " + (a.componentStack || "");
                          if (a.digest) combined += " " + a.digest;
                          if (a.cause) combined += " " + (a.cause.message || a.cause);
                          combined += " " + JSON.stringify(a);
                        } catch(e) {}
                      } else {
                        try { combined += " " + String(a); } catch(e) {}
                      }
                    }
                    return /bis_skin_checked|bis_register|bis_frame_id/i.test(combined);
                  };

                  try {
                    Object.defineProperty(window.console, 'error', {
                      configurable: true,
                      enumerable: true,
                      get: function() {
                        return function() {
                          if (_filterMessage(arguments)) return;
                          if (typeof _capturedConsoleError === 'function') {
                            return _capturedConsoleError.apply(console, arguments);
                          }
                        };
                      },
                      set: function(fn) {
                        _capturedConsoleError = fn;
                      }
                    });
                  } catch(e) {
                    var origErr = console.error;
                    console.error = function() {
                      if (_filterMessage(arguments)) return;
                      return origErr.apply(console, arguments);
                    };
                  }

                  var _capturedConsoleWarn = console.warn;
                  try {
                    Object.defineProperty(window.console, 'warn', {
                      configurable: true,
                      enumerable: true,
                      get: function() {
                        return function() {
                          if (_filterMessage(arguments)) return;
                          if (typeof _capturedConsoleWarn === 'function') {
                            return _capturedConsoleWarn.apply(console, arguments);
                          }
                        };
                      },
                      set: function(fn) {
                        _capturedConsoleWarn = fn;
                      }
                    });
                  } catch(e) {}

                  // 2. Intercept window.reportError and global error events
                  if (typeof window.reportError === 'function') {
                    var origReport = window.reportError;
                    window.reportError = function(err) {
                      var msg = (err && (err.message || err.stack || String(err))) || '';
                      if (/bis_skin_checked|bis_register|bis_frame_id/i.test(msg)) return;
                      return origReport.apply(this, arguments);
                    };
                  }

                  window.addEventListener('error', function(e) {
                    var msg = (e && (e.message || (e.error && (e.error.message || e.error.stack)))) || '';
                    if (typeof msg === 'string' && /bis_skin_checked|bis_register|bis_frame_id/i.test(msg)) {
                      e.preventDefault();
                      e.stopImmediatePropagation();
                    }
                  }, true);

                  // 3. Remove bis_ attributes from any DOM nodes immediately and observe future mutations
                  var cleanNode = function(node) {
                    if (!node || node.nodeType !== 1) return;
                    if (node.hasAttribute && node.hasAttribute('bis_skin_checked')) node.removeAttribute('bis_skin_checked');
                    if (node.hasAttribute && node.hasAttribute('bis_register')) node.removeAttribute('bis_register');
                    if (node.querySelectorAll) {
                      try {
                        var list = node.querySelectorAll('[bis_skin_checked],[bis_register]');
                        for (var i = 0; i < list.length; i++) {
                          list[i].removeAttribute('bis_skin_checked');
                          list[i].removeAttribute('bis_register');
                        }
                      } catch(e) {}
                    }
                  };

                  cleanNode(document.documentElement);
                  if (typeof document !== 'undefined') {
                    document.addEventListener('DOMContentLoaded', function() { cleanNode(document.documentElement); });
                  }
                  if (typeof window !== 'undefined') {
                    window.addEventListener('load', function() { cleanNode(document.documentElement); });
                  }

                  if (typeof MutationObserver !== 'undefined') {
                    var obs = new MutationObserver(function(mutations) {
                      for (var i = 0; i < mutations.length; i++) {
                        var m = mutations[i];
                        if (m.type === 'attributes' && m.attributeName && m.attributeName.indexOf('bis_') === 0) {
                          try { m.target.removeAttribute(m.attributeName); } catch(e) {}
                        } else if (m.type === 'childList') {
                          for (var j = 0; j < m.addedNodes.length; j++) {
                            cleanNode(m.addedNodes[j]);
                          }
                        }
                      }
                    });
                    obs.observe(document.documentElement, { attributes: true, subtree: true, childList: true });
                  }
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
