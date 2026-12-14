import { readFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import {
  fetchTelegramBotAvatar,
  getAgentAvatarFallback,
  getImageContentType,
  isAgentKey,
} from "@/lib/agents/telegram-bot-avatar";

export const runtime = "nodejs";

const fetchFallbackAvatar = async (fallbackImage: string) => {
  const publicPath = path.join(
    process.cwd(),
    "public",
    fallbackImage.replace(/^\//, "")
  );

  try {
    return {
      body: await readFile(publicPath),
      contentType: getImageContentType(publicPath, null),
    };
  } catch {
    return null;
  }
};

export const GET = async (
  request: NextRequest,
  { params: pendingParams }: { params: Promise<{ agentKey: string }> }
) => {
  const params = await pendingParams;
  if (!isAgentKey(params.agentKey)) {
    return NextResponse.json({ error: "Unknown agent" }, { status: 404 });
  }

  const avatar = await fetchTelegramBotAvatar(params.agentKey);
  const fallback = avatar
    ? null
    : await fetchFallbackAvatar(getAgentAvatarFallback(params.agentKey));
  const responseAvatar = avatar ?? fallback;
  const source = avatar ? "telegram" : "fallback";

  if (!responseAvatar) {
    return NextResponse.json({ error: "Agent avatar not found" }, { status: 404 });
  }

  return new NextResponse(responseAvatar.body, {
    headers: {
      "Content-Type": responseAvatar.contentType,
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "X-Agent-Avatar-Source": source,
    },
  });
};
