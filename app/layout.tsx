import "./style.css";

export const metadata = {
  title: "SHOWTIME AWARDS",
  description: "Site officiel de la cérémonie SHOWTIME AWARDS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
