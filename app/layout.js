
export const metadata = {
  title: "هۆشەنگ مارکێت",
  description: "بەڕێوەبردنی هۆشەنگ مارکێت",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
    shortcut: "/icon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ku" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
