
import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ size: string }> }
) {
  const { size: requestedSize } = await params;
  const size = Number(requestedSize);

  if (size !== 192 && size !== 512) {
    return new Response("Invalid icon size", { status: 404 });
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          borderRadius: 70,
          background: "linear-gradient(135deg,#A855F7,#7C3AED,#4C1D95)",
          color: "white",
          fontSize: size === 192 ? 35 : 79,
          fontWeight: 900,
          fontFamily: "Arial",
        }}
      >
        <div>GigNest</div>
        <div
          style={{
            width: "48%",
            height: 5,
            marginTop: 24,
            borderRadius: 20,
            background: "#E9D5FF",
          }}
        />
      </div>
    ),
    { width: size, height: size }
  );
}
