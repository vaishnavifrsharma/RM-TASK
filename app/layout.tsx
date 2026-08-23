import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Data Pipeline",
  description: "Upload, clean, filter, and export student data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
