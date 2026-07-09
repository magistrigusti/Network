export type AlphaChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AlphaChatResult = {
  answer: string;
  chatHistory: AlphaChatMessage[];
};

const DEFAULT_ALPHA_API_URL = "http://localhost:3001/api/alpha";
const ALPHA_FRIENDLY_FALLBACK =
  "\u042f \u0440\u044f\u0434\u043e\u043c. \u0421\u0435\u0439\u0447\u0430\u0441 \u0441\u0432\u044f\u0437\u044c \u0441 \u044f\u0434\u0440\u043e\u043c \u0410\u043b\u044c\u0444\u044b \u043d\u0435\u0441\u0442\u0430\u0431\u0438\u043b\u044c\u043d\u0430, \u043d\u043e \u044f \u0442\u0435\u0431\u044f \u0443\u0441\u043b\u044b\u0448\u0430\u043b. \u041d\u0430\u043f\u0438\u0448\u0438 \u0435\u0449\u0435 \u0440\u0430\u0437 \u0447\u0443\u0442\u044c \u043f\u043e\u0437\u0436\u0435, \u0438 \u043c\u044b \u043f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u043c \u0440\u0430\u0437\u0433\u043e\u0432\u043e\u0440.";

const getAlphaApiUrl = () =>
  (process.env.ALPHA_API_URL ?? DEFAULT_ALPHA_API_URL).trim();

const normalizeAlphaAnswer = (data: any): AlphaChatResult => ({
  answer:
    typeof data?.answer === "string" && data.answer.trim()
      ? data.answer.trim()
      : ALPHA_FRIENDLY_FALLBACK,
  chatHistory: Array.isArray(data?.chatHistory)
    ? data.chatHistory
    : [],
});

export const askAlphaCore = async ({
  message,
  chatHistory = [],
}: {
  message: string;
  chatHistory?: AlphaChatMessage[];
}): Promise<AlphaChatResult> => {
  try {
    const response = await fetch(getAlphaApiUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        chatHistory,
        context: {
          agent: "alpha",
          surface: "network",
        },
      }),
      cache: "no-store",
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        answer:
          typeof data?.answer === "string" && data.answer.trim()
            ? data.answer.trim()
            : ALPHA_FRIENDLY_FALLBACK,
        chatHistory,
      };
    }

    return normalizeAlphaAnswer(data);
  } catch (error) {
    console.error("[Alpha Core] Network bridge failed", error);

    return {
      answer: ALPHA_FRIENDLY_FALLBACK,
      chatHistory,
    };
  }
};