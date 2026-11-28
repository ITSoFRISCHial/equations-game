import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://equationsgame.jeremyfrisch.org"),
  title: "Equations",
  description: "A fun math game for kids",
  openGraph: {
    title: "Equations",
    description: "A fun math game for kids",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Equations",
    description: "A fun math game for kids",
  },
};

export default function AddLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
