import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SHOWTIME AWARDS",
  description: "La cérémonie officielle des SHOWTIME AWARDS",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <div className="stage-bg" aria-hidden="true">
          <div className="beam b1" /><div className="beam b2" /><div className="beam b3" /><div className="beam b4" />
          <div className="curtain left" /><div className="curtain right" />
          <div className="floor-glow" />
          <div className="pedestal l" /><div className="pedestal r" /><div className="podium-base" />
          <div className="sparkles" />
          <div className="vignette" />
        </div>
        {children}
      </body>
    </html>
  );
}
