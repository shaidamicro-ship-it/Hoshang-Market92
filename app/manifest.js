

import { NextResponse } from "next/server";

export default function manifest() {
  return {
    name: "هۆشەنگ مارکێت",
    short_name: "هۆشەنگ",
    description: "ئەپڵیکەیشنی هۆشەنگ مارکێت",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#145a3a",
    icons: [
      {
        src: "/file_000000001d9c821098303e92194f0c27.png",
        sizes: "1024x1024",
        type: "image/png"
      }
    ]
  };
}
