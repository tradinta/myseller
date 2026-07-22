import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MySeller // Premium Kenyan Commerce",
    template: "%s // MySeller"
  },
  description: "Discover quality electronics, smartphones, fashion, home appliances, and Kenya county deals with instant M-Pesa checkout.",
  keywords: ["MySeller", "Kenya ecommerce", "online shopping Kenya", "M-Pesa marketplace", "electronics Nairobi", "Kenya counties shopping"],
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.svg", type: "image/svg+xml" }
    ],
    shortcut: "/favicon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "MySeller // Premium Kenyan Commerce",
    description: "Discover quality electronics, smartphones, fashion, home appliances, and Kenya county deals with instant M-Pesa checkout.",
    url: "https://myseller.co.ke",
    siteName: "MySeller",
    images: [
      {
        url: "https://myseller.co.ke/icon.svg",
        width: 1200,
        height: 630,
        alt: "MySeller Commerce Platform",
      },
    ],
    locale: "en_KE",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MySeller // Premium Kenyan Commerce",
    description: "Discover quality electronics, smartphones, fashion, home appliances, and Kenya county deals with instant M-Pesa checkout.",
    images: ["https://myseller.co.ke/icon.svg"],
    creator: "@MySellerKE",
  },
};




export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" type="text/css" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/regular/style.css" />
        <link rel="stylesheet" type="text/css" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/fill/style.css" />
        <link rel="stylesheet" type="text/css" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/bold/style.css" />
        <link rel="stylesheet" type="text/css" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/thin/style.css" />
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
      <body className="bg-surface-bg dark:bg-dark-bg text-ink-dark dark:text-gray-100 font-sans text-[13px] antialiased flex flex-col min-h-screen transition-colors duration-300">
        {children}
      </body>
    </html>
  );
}
