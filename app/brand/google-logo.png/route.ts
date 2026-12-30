import { ImageResponse } from "next/og";
import { createElement } from "react";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const dynamic = "force-static";
export async function GET() {
  const svg = await readFile(
    join(process.cwd(), "public", "brand", "rosette.svg"),
  );
  return new ImageResponse(
    createElement(
      "div",
      {
        style: {
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#fffefa",
        },
      },
      createElement("img", {
        src: "data:image/svg+xml;base64," + svg.toString("base64"),
        width: 108,
        height: 108,
        alt: "Quran -EXA",
      }),
    ),
    { width: 120, height: 120 },
  );
}
