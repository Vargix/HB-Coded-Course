import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import { Preferences } from "@/components/layout/Preferences";
import "./globals.css";

export const metadata: Metadata = {
  description: "Request, approve and track fiber optic links.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Sets the language, direction and theme before the first paint.
const boot = `try{var d=document.documentElement,l=localStorage.getItem("fo-provisioning-lang")==="ar"?"ar":"en",t=localStorage.getItem("fo-provisioning-theme");d.lang=l;d.dir=l==="ar"?"rtl":"ltr";d.dataset.theme=t==="light"||t==="dark"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <Preferences>{children}</Preferences>
      </body>
    </html>
  );
}
