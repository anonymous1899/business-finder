import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "Business Finder — Find your next opportunity",
    template: "%s · Business Finder",
  },
  description:
    "Discover local businesses, verify their websites, and build a better lead pipeline.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
