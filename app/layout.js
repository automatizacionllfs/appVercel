import "./globals.css";
import Cabecera from "./Cabecera";
import InstalarApp from "./InstalarApp";
import AvisoBaseDatos from "./AvisoBaseDatos";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
// ...metadata, viewport, VERSION, FECHA_ACTUALIZACION sin cambios...


export const metadata = {
  title: "LLFS Puerto Real",
  description: "Goleadores y actas de la liga",
  icons: {
    icon: [
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: "/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "LLFS Puerto Real",
    statusBarStyle: "default",
  },
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };
const VERSION = "6.2.27";
const FECHA_ACTUALIZACION = "30/11/2026";

export default async function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <Cabecera />
        <AvisoBaseDatos />
        <InstalarApp />
        {children}
        <footer className="pie">Versión {VERSION} · Actualizado el {FECHA_ACTUALIZACION}</footer>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

