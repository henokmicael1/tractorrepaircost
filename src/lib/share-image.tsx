import { ImageResponse } from "next/og";

export function priceCardImage(title: string, price: string, note: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#F7F8F6",
          padding: "72px",
          color: "#1C1917",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, color: "#1D5A67", fontWeight: 700 }}>TractorRepairCost</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 52, fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
        <div style={{ display: "flex", marginTop: 20, fontSize: 88, fontWeight: 700 }}>{price}</div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 28, color: "#57534E" }}>{note}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
