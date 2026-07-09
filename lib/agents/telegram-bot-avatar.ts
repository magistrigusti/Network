import { AgentKey } from "./agent.registry";

type TelegramApiResponse<T> = {
  ok: boolean;
  result?: T;
  description?: string;
};

type TelegramUser = {
  id: number;
};

type TelegramPhotoSize = {
  file_id: string;
  width: number;
  height: number;
};

type TelegramUserProfilePhotos = {
  total_count: number;
  photos: TelegramPhotoSize[][];
};

type TelegramFile = {
  file_path: string;
};

const AGENT_AVATAR_CONFIG: Record<
  AgentKey,
  { token?: string; fallbackImage: string }
> = {
  alpha: {
    token: process.env.TELEGRAM_BOT_TOKEN_ALPHA,
    fallbackImage: "/images/alpha.png",
  },
  anima: {
    token: process.env.TELEGRAM_BOT_TOKEN_ANIMA,
    fallbackImage: "/images/avatar-1.jpg",
  },
};

export const isAgentKey = (value: string): value is AgentKey =>
  value === "alpha" || value === "anima";

export const getAgentAvatarFallback = (agentKey: AgentKey) =>
  AGENT_AVATAR_CONFIG[agentKey].fallbackImage;

const fetchTelegramJson = async <T>(url: string) => {
  const response = await fetch(url, {
    next: { revalidate: 60 * 60 },
  });

  if (!response.ok) return null;

  const payload = (await response.json()) as TelegramApiResponse<T>;
  return payload.ok ? payload.result ?? null : null;
};

const chooseLargestPhoto = (photos: TelegramPhotoSize[][]) =>
  photos
    .flat()
    .sort(
      (first, second) => second.width * second.height - first.width * first.height
    )[0];

export const getImageContentType = (
  filePath: string,
  headerContentType: string | null
) => {
  if (headerContentType?.startsWith("image/")) return headerContentType;
  if (filePath.endsWith(".png")) return "image/png";
  if (filePath.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
};

export const fetchTelegramBotAvatar = async (agentKey: AgentKey) => {
  const token = AGENT_AVATAR_CONFIG[agentKey].token;
  if (!token) return null;

  const apiBaseUrl = `https://api.telegram.org/bot${token}`;
  const bot = await fetchTelegramJson<TelegramUser>(`${apiBaseUrl}/getMe`);
  if (!bot?.id) return null;

  const profilePhotos = await fetchTelegramJson<TelegramUserProfilePhotos>(
    `${apiBaseUrl}/getUserProfilePhotos?user_id=${bot.id}&limit=1`
  );
  const photo = profilePhotos ? chooseLargestPhoto(profilePhotos.photos) : null;
  if (!photo) return null;

  const file = await fetchTelegramJson<TelegramFile>(
    `${apiBaseUrl}/getFile?file_id=${photo.file_id}`
  );
  if (!file?.file_path) return null;

  const imageResponse = await fetch(
    `https://api.telegram.org/file/bot${token}/${file.file_path}`,
    {
      next: { revalidate: 60 * 60 },
    }
  );
  if (!imageResponse.ok) return null;

  return {
    body: await imageResponse.arrayBuffer(),
    contentType: getImageContentType(
      file.file_path,
      imageResponse.headers.get("content-type")
    ),
  };
};
