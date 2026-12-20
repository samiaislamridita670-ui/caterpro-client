import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CaterPro | Premium Catering Services",
  description:
    "Discover premium catering packages for weddings, corporate events and private celebrations with CaterPro.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
