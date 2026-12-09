import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { folio } from "./folio";

export async function folioSocialImage(size: { width: number; height: number }, heading: string, detail: string, chapter: string) {
  const [logo, serif] = await Promise.all([
    readFile(join(process.cwd(), "public/brand/ab-logo-luxury-social.png")),
    readFile(join(process.cwd(), "app/fonts/instrument-serif-og.ttf")),
  ]);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "52px 68px", color: folio.paper, background: folio.ink }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 22, borderBottom: `1px solid ${folio.champagne}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 17 }}>
          <svg width="72" height="57" viewBox="0 0 260 206"><image href={`data:image/png;base64,${logo.toString("base64")}`} width="260" height="206" /></svg>
          <span style={{ fontSize: 20, letterSpacing: 4 }}>AB WEB STUDIO</span>
        </div>
        <span style={{ color: folio.champagne, fontSize: 17, letterSpacing: 3 }}>{chapter}</span>
      </div>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center" }}>
        <div style={{ maxWidth: 975, fontFamily: "Instrument Serif", fontSize: 100, lineHeight: 1 }}>{heading}</div>
        <div style={{ marginTop: 24, color: folio.inkMuted, fontSize: 25 }}>{detail}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px solid ${folio.champagne}`, paddingTop: 19, color: folio.champagne, fontSize: 16, letterSpacing: 3 }}>
        <span>THE SYDNEY FOLIO</span><span>SYDNEY, AUSTRALIA</span>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Instrument Serif", data: serif, style: "normal", weight: 400 }] },
  );
}
