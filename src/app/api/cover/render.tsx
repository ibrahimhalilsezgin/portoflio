import { ImageResponse } from "next/og";
export function renderCover(title: string, category: string) {
  const palette = ["#143e38", "#253653", "#502e36", "#353348", "#3c4228"];
  const seed = [...category].reduce((n, c) => n + c.charCodeAt(0), 0);
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: palette[seed % palette.length],
        width: "100%",
        height: "100%",
        padding: 68,
        color: "#fff",
        overflow: "hidden",
      }}
    >
      {Array.from({ length: 15 }, (_, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            position: "absolute",
            right: -440,
            top: -120 + i * 25,
            width: 780,
            height: 720,
            border: "2px solid rgba(255,255,255,0.36)",
            borderRadius: seed % 2 ? 390 : 170,
            transform: "rotate(" + (i * 3 + (seed % 55)) + "deg)",
          }}
        />
      ))}
      <div style={{ fontSize: 34 }}>{category.slice(0, 38)}</div>
      <div
        style={{
          display: "flex",
          fontSize: title.length > 68 ? 50 : 68,
          lineHeight: 1.13,
          width: 845,
          wordBreak: "break-word",
        }}
      >
        {title.length > 114 ? title.slice(0, 110) + "…" : title}
      </div>
      <div style={{ fontSize: 28 }}>İbrahim Halil Sezgin</div>
    </div>,
    {
      width: 1200,
      height: 675,
      headers: { "Cache-Control": "public, max-age=300, s-maxage=900" },
    },
  );
}
