import type { Config } from "tailwindcss";

/**
 * MAISON NOIR — Luxury Modern
 * Tokens tomados 1:1 de la guía de estilos (colors, typography, spacing,
 * rounded, motion). Si cambia la guía, se cambia SOLO este archivo.
 *
 * Tipografía responsive: cada nivel > 32px tiene su variante "-mobile".
 * Patrón de uso:  className="text-display-lg-mobile md:text-display-lg"
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    // Contenedor fijo de 1280px (max-w-7xl) con margen de página de 24px
    container: {
      center: true,
      padding: "24px",
      screens: { "2xl": "1280px" },
    },
    extend: {
      colors: {
        // Superficies de marca
        "negro-carbon": "#121110",
        "negro-grafito": "#1C1A18",
        "crema-calido": "#F7F2E7",
        "blanco-crema": "#FCF9F2",
        // Acentos y tinta
        "dorado-champan": "#C99E52",
        "dorado-claro": "#DFBC78",
        "marron-espresso": "#3A322C",
        "gris-piedra": "#B8AFA2",
        // Roles semánticos (usar estos en componentes)
        primary: {
          DEFAULT: "#C99E52",
          hover: "#DFBC78",
          foreground: "#121110", // on-primary
        },
        surface: "#F7F2E7",
        "surface-container": "#FCF9F2",
        "on-surface": "#3A322C",
        "on-surface-variant": "#635D56",
        "surface-dark": "#121110",
        "surface-dark-elevated": "#1C1A18",
        "on-surface-dark": "#F7F2E7",
        "on-surface-dark-muted": "#B8AFA2",
        outline: "#B8AFA2",
        "outline-subtle": "#D2C5B3",
        success: { DEFAULT: "#2E6F40", foreground: "#FCF9F2" },
        error: { DEFAULT: "#BA1A1A", foreground: "#FCF9F2" },
      },

      fontFamily: {
        // Las variables CSS las define next/font en src/app/fonts.ts
        display: ["var(--font-cormorant)", "Georgia", "serif"],
        sans: ["var(--font-lato)", "system-ui", "sans-serif"],
        mono: ["var(--font-red-hat-mono)", "ui-monospace", "monospace"],
      },

      fontSize: {
        "display-lg": ["56px", { lineHeight: "62px", letterSpacing: "-0.5px", fontWeight: "500" }],
        "display-lg-mobile": ["32px", { lineHeight: "38px", letterSpacing: "-0.25px", fontWeight: "500" }],
        "headline-lg": ["40px", { lineHeight: "46px", letterSpacing: "-0.25px", fontWeight: "500" }],
        "headline-lg-mobile": ["28px", { lineHeight: "34px", letterSpacing: "0px", fontWeight: "500" }],
        "headline-md": ["28px", { lineHeight: "34px", letterSpacing: "0px", fontWeight: "600" }],
        "title-lg": ["22px", { lineHeight: "28px", letterSpacing: "0px", fontWeight: "600" }],
        "title-md": ["16px", { lineHeight: "22px", letterSpacing: "0.15px", fontWeight: "700" }],
        "body-lg": ["16px", { lineHeight: "26px", letterSpacing: "0.1px", fontWeight: "400" }],
        "body-md": ["14px", { lineHeight: "22px", letterSpacing: "0.1px", fontWeight: "400" }],
        "label-lg": ["13px", { lineHeight: "18px", letterSpacing: "1.2px", fontWeight: "700" }],
        "label-sm": ["11px", { lineHeight: "16px", letterSpacing: "1.4px", fontWeight: "700" }],
        "mono-md": ["13px", { lineHeight: "18px", letterSpacing: "0.4px", fontWeight: "500" }],
      },

      // Ritmo base de 8px
      spacing: {
        "gutter-xs": "4px",
        "gutter-sm": "8px",
        "gutter-md": "16px",
        "gutter-lg": "24px",
        "gutter-xl": "32px",
        section: "64px",
        "page-margin": "24px",
      },

      borderRadius: {
        none: "0px",
        sm: "6px", // botones, inputs, chips
        DEFAULT: "8px",
        md: "10px", // cards
        lg: "12px", // cards grandes y marcos de imagen
        full: "9999px",
      },

      // Movimiento: lento, táctil y sobrio (solo transform/opacity/color)
      transitionDuration: {
        "state-change": "250ms",
        "surface-enter": "350ms",
        "surface-exit": "200ms",
      },
      transitionTimingFunction: {
        "state-change": "ease-out",
        "surface-enter": "cubic-bezier(0.2, 0, 0, 1)",
        "surface-exit": "cubic-bezier(0.3, 0, 1, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
