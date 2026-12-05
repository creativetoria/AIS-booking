import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIS Booking (prototype)",
  description: "A simpler way for families to book appointments with teachers.",
  robots: { index: false, follow: false }, // keep the prototype out of search engines
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
