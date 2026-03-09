import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import "./style.css";
import { Inter } from "next/font/google";
import { Pacifico } from "next/font/google";
import { Plus_Jakarta_Sans } from "next/font/google";
import { DM_Sans } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Join Orbit",
  description: "Try on any outfit",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased bg-transparent`}>
        {children}
      </body>
    </html>
  );
}
