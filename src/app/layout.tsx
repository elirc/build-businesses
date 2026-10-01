import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "LocalOps Ledger",
  description: "Daily operating records for small local businesses.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
