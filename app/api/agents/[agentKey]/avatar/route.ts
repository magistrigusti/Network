import { NextRequest, NextResponse } from "next/server";
import {
  fetchTelegramBotAvatar,
  getAgentAvatarFallback,
  isAgentKey,
} from "@/lib/agents/telegram-bot-avatar";

export const runtime = "nodejs";

export const GET = async (
  request: NextRequest,
  { params }: { params: { agentKey: string } }
) => {
  if (!isAgentKey(params.agentKey)) {
    return NextResponse.json({ error: "Unknown agent" }, { status: 404 });
  }

  const avatar = await fetchTelegramBotAvatar(params.agentKey);
  if (!avatar) {
    return NextResponse.redirect(
      new URL(getAgentAvatarFallback(params.agentKey), request.url)
    );
  }

  return new NextResponse(avatar.body, {
    headers: {
      "Content-Type": avatar.contentType,
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
};
