import { Cormorant_Garamond, Lato, Red_Hat_Mono } from "next/font/google";

// next/font descarga y sirve las fuentes desde tu propio dominio
// (sin pedir nada a Google en runtime) y evita el salto de layout.

export const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

export const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
  display: "swap",
});

export const redHatMono = Red_Hat_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-red-hat-mono",
  display: "swap",
});
