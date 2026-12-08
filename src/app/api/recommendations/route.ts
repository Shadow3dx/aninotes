import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPersonalizedRecommendations } from "@/lib/recommendations";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const shuffle = request.nextUrl.searchParams.get("shuffle") === "1";

  try {
    const data = await getPersonalizedRecommendations(session.user.id, {
      shuffle,
    });
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": shuffle ? "private, no-store" : "private, max-age=300",
      },
    });
  } catch (err) {
    console.error("Failed to generate personalized recommendations:", err);
    return NextResponse.json(
      { error: "Failed to load recommendations" },
      { status: 500 }
    );
  }
}
