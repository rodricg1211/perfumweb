import type { Metadata } from "next";
import { cormorant, lato, redHatMono } from "./fonts";
import { CartProvider } from "@/components/cart/CartProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MAISON NOIR — Perfumería nicho en Cajamarca",
    template: "%s · MAISON NOIR",
  },
  description:
    "Fragancias originales de nicho, diseñador y árabes. Frascos sellados y decants auténticos, con asesoría por WhatsApp.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE" className={`${cormorant.variable} ${lato.variable} ${redHatMono.variable}`}>
      <body>
  <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
