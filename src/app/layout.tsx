import type { Metadata } from "next";
import { themeScript } from "@/components/theme-toggle";
import { Tooltips } from "@/components/tooltips";
import "./globals.css";

export const metadata: Metadata = {
  title: "Xigua",
  description: "Learn languages by listening to sentence sets",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      // The theme script adds the `dark` class before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Tooltips />
      </body>
    </html>
  );
}
