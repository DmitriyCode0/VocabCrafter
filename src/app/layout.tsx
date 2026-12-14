import type { Metadata, Viewport } from "next";
import { Geist, Press_Start_2P, VT323 } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { ThemeProvider } from "@/components/theme-provider";
import { ColorThemeProvider } from "@/components/providers/color-theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const pixelHeader = Press_Start_2P({
  weight: "400",
  variable: "--font-pixel-header",
  subsets: ["latin"],
});

const pixelAccent = VT323({
  weight: "400",
  variable: "--font-pixel-accent",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VocabCrafter 2.0",
  description: "AI-powered vocabulary quiz platform",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#15803d",
};

const COLOR_THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("vocab-crafter:color-theme");if(t&&t!=="forest"){document.documentElement.dataset.colorTheme=t;}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: COLOR_THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${pixelHeader.variable} ${pixelAccent.variable} antialiased`}
      >
        <NextTopLoader
          color="var(--primary)"
          showSpinner={false}
          height={3}
        />
        <ThemeProvider>
          <ColorThemeProvider>{children}</ColorThemeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
