import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://nexoraflow.app"),
  title: {
    default: "NexoraFlow — AI Revenue OS for WhatsApp",
    template: "%s · NexoraFlow",
  },
  description:
    "NexoraFlow is a multi-tenant AI customer communication and revenue platform for WhatsApp: shared inbox, Customer 360, autonomous AI agents, workflow automation and consent-aware campaigns.",
  keywords: [
    "WhatsApp CRM",
    "AI customer service",
    "WhatsApp automation",
    "multi-tenant SaaS",
    "revenue operations",
  ],
  authors: [{ name: "Muhammad Hamid" }],
  openGraph: {
    title: "NexoraFlow — AI Revenue OS for WhatsApp",
    description:
      "Turn WhatsApp conversations into revenue with consent-aware AI agents, a shared team inbox and a CRM that tracks every deal.",
    type: "website",
    siteName: "NexoraFlow",
  },
  twitter: {
    card: "summary_large_image",
    title: "NexoraFlow — AI Revenue OS for WhatsApp",
    description: "AI agents, shared inbox and revenue attribution on the official WhatsApp Cloud API.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
  width: "device-width",
  initialScale: 1,
};

/** Apply the stored theme before first paint to avoid a palette flash. */
const themeScript = `
try {
  var stored = localStorage.getItem('nxf-theme');
  var dark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (dark) document.documentElement.classList.add('dark');
} catch (e) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
