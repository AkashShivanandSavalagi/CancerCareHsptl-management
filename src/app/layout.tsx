import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CancerCare Analytics — Healthcare Big Data Platform",
  description:
    "Enterprise-grade cancer cohort analytics on a synthetic 154-record dataset, with Apache Sqoop and Hadoop pipeline simulation, survival estimation and batch ingestion.",
  keywords: [
    "CancerCare",
    "Healthcare Analytics",
    "Big Data",
    "Apache Sqoop",
    "Hadoop",
    "Survival Analysis",
  ],
  authors: [{ name: "Akash Savalagi" }],
  icons: {
    icon:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230d9488' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M22 12h-4l-3 9L9 3l-3 9H2'/%3E%3C/svg%3E",
  },
  openGraph: {
    title: "CancerCare Analytics",
    description:
      "Enterprise healthcare analytics dashboard with Sqoop and Hadoop pipeline simulation.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}
      >
        {children}
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
