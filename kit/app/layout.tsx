import type { Metadata } from "next";
import { Cormorant_Garamond, Onest } from "next/font/google";
import { getSettings } from "@/lib/settings";
import "./globals.css";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-cormorant" });
const sans = Onest({ subsets: ["latin"], variable: "--font-onest" });

// Every page reads the database or the visitor's session, so nothing is pre-rendered at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: s ? { default: s.site_name, template: `%s · ${s.site_name}` } : "Setup",
    description: s?.tagline || undefined,
    // Adult sites shouldn't be indexed with their content; only the public home page is allowed.
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const s = await getSettings();
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body style={{ "--accent": s?.accent } as React.CSSProperties} className="min-h-dvh">
        {children}
      </body>
    </html>
  );
}
