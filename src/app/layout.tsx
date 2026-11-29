import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BPK Gundaling Medan — Self-Order QR Menu & POS Kasir",
  description:
    "Sistem pemesanan mandiri QR Meja Dine-In dan Point of Sale (POS) khusus rumah makan BPK Gundaling Medan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-stone-50 text-stone-900">
        {children}
      </body>
    </html>
  );
}
