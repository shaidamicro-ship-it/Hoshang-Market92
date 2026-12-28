
export const metadata = {
  title: "هۆشەنگ مارکێت",
  description: "بەڕێوەبردنی هۆشەنگ مارکێت",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/file_00000000103c91f4b25bf5ea22d4d1bc.png",
    apple: "/file_00000000103c91f4b25bf5ea22d4d1bc.png",
    shortcut: "/file_00000000103c91f4b25bf5ea22d4d1bc.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ku" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
