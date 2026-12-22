
export const metadata = {
  title: "هۆشەنگ مارکێت",
  description: "بەڕێوەبردنی هۆشەنگ مارکێت",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/file_000000001d9c821098303e92194f0c27.png",
    apple: "/file_000000001d9c821098303e92194f0c27.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ku" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
