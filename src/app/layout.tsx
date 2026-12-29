import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import { TripWiseProvider } from "@/context/TripWiseContext";
import {
  loadPublicDemoUsernames,
  loadServerDataset,
} from "@/lib/csv-dataset";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-bricolage",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TripWise - Smart Travel Planner & Split Bill",
  description:
    "Rencanakan destinasi wisata, penginapan, transportasi, perbandingan 3 opsi paket, dan patungan split bill dalam satu dashboard modern.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialDataset = loadServerDataset();
  const demoUsers = loadPublicDemoUsernames();

  return (
    <html lang="id" className={`${bricolage.variable} ${jakarta.variable}`}>
      <body className="antialiased text-ink">
        <TripWiseProvider initialDataset={initialDataset} demoUsers={demoUsers}>
          {children}
        </TripWiseProvider>
      </body>
    </html>
  );
}
