import "./globals.css";

export const metadata = {
  title: "Operation Inbox — Gestión de Reportes",
  description: "Herramienta de intake estructurado para monitorear listados ilícitos en marketplaces. Reportes estandarizados, dashboard en tiempo real y resúmenes diarios.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Roboto:wght@400;500;700;900&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
