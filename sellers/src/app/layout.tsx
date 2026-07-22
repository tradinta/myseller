import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar/Sidebar";
import Topbar from "@/components/Topbar/Topbar";
import StorefrontGuard from "@/components/StorefrontGuard";
import DynamicPortalHeaders from "@/components/DynamicPortalHeaders";

export const metadata: Metadata = {
  title: "MySeller Portal",
  description: "Seller dashboard featuring a dense and dynamic UI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script src="https://unpkg.com/@phosphor-icons/web"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body>
        <StorefrontGuard>
          <DynamicPortalHeaders />
          <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden' }}>
            <Sidebar />
            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <Topbar />
              {children}
            </main>
          </div>
        </StorefrontGuard>
      </body>
    </html>
  );
}
