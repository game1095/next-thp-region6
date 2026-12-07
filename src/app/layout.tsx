import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from "@/providers/AuthProvider";
import QueryProvider from "@/providers/QueryProvider";
import AppThemeProvider from "@/providers/AppThemeProvider";
import ClientSecurityGuard from "@/components/shared/ClientSecurityGuard";

export const metadata: Metadata = {
  title: "สำนักงานไปรษณีย์เขต 6",
  description:
    "ศูนย์กลางข้อมูล ระบบงานสารบรรณ และคลังคู่มือปฏิบัติงาน สำนักงานไปรษณีย์เขต 6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var clean = function() {
                    var els = document.querySelectorAll('[bis_skin_checked],[bis_register]');
                    for (var i = 0; i < els.length; i++) {
                      els[i].removeAttribute('bis_skin_checked');
                      els[i].removeAttribute('bis_register');
                    }
                  };
                  clean();
                  if (typeof MutationObserver !== 'undefined') {
                    var obs = new MutationObserver(function(mutations) {
                      for (var i = 0; i < mutations.length; i++) {
                        var m = mutations[i];
                        if (m.type === 'attributes' && m.target && m.target.removeAttribute) {
                          if (m.attributeName === 'bis_skin_checked' || m.attributeName === 'bis_register' || (m.attributeName && m.attributeName.indexOf('processed_') === 0)) {
                            m.target.removeAttribute(m.attributeName);
                          }
                        }
                      }
                    });
                    obs.observe(document.documentElement, {
                      attributes: true,
                      subtree: true,
                      attributeFilter: ['bis_skin_checked', 'bis_register']
                    });
                    window.setTimeout(function() {
                      obs.disconnect();
                    }, 3000);
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <ClientSecurityGuard />
        <div id="thp-app-shell" className="min-h-screen">
          <AuthProvider>
            <QueryProvider>
              <AppThemeProvider>{children}</AppThemeProvider>
            </QueryProvider>
          </AuthProvider>
        </div>
      </body>
    </html>
  );
}
