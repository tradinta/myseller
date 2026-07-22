import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import ModeratorGuard from "@/components/ModeratorGuard";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "MySeller Moderator Dashboard",
  description: "Internal operations, user moderation and merchant auditing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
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
      <body className="font-sans antialiased">
        <ModeratorGuard>
          <div className="flex h-screen w-screen overflow-hidden bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans transition-colors duration-300">
            <Sidebar />
            <main className="flex-1 flex flex-col min-w-0 relative">
              <Topbar />
              <div className="flex-1 overflow-y-auto">
                {children}
              </div>
            </main>
          </div>
        </ModeratorGuard>
      </body>
    </html>
  );
}
