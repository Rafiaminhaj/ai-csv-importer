import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadSync AI - CSV Lead Importer",
  description: "Import lead spreadsheets dynamically into your CRM with AI-powered mapping.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
