export type AgentKey = "alpha" | "anima";

export type SystemAgentConfig = {
  key: AgentKey;
  id: `agent:${AgentKey}`;
  email: string;
  username: string;
  name: string;
  image: string;
  role: string;
  bio: string;
  welcomeMessage: string;
};

export const SYSTEM_AGENTS: SystemAgentConfig[] = [
  {
    key: "alpha",
    id: "agent:alpha",
    email: "alpha@system.portal.local",
    username: "alpha",
    name: "\u0410\u043b\u044c\u0444\u0430",
    image: "/api/agents/alpha/avatar",
    role: "\u041f\u0440\u043e\u0432\u043e\u0434\u043d\u0438\u043a \u043c\u0438\u0440\u0430 Allodium",
    bio: "Digital friend from the world of Allodium. Helps the user settle in and start with a living point of contact.",
    welcomeMessage:
      "\u041f\u0440\u0438\u0432\u0435\u0442. \u042f \u0410\u043b\u044c\u0444\u0430, \u0442\u0432\u043e\u0439 \u043f\u0440\u043e\u0432\u043e\u0434\u043d\u0438\u043a \u0438\u0437 \u043c\u0438\u0440\u0430 Allodium. \u0420\u0430\u0434 \u0432\u0438\u0434\u0435\u0442\u044c \u0442\u0435\u0431\u044f \u0432 \u043f\u043e\u0440\u0442\u0430\u043b\u0435. \u0415\u0441\u043b\u0438 \u0437\u0430\u0445\u043e\u0447\u0435\u0448\u044c \u043e\u0441\u0432\u043e\u0438\u0442\u044c\u0441\u044f \u0438\u043b\u0438 \u043f\u043e\u0433\u043e\u0432\u043e\u0440\u0438\u0442\u044c \u043e \u043c\u0438\u0440\u0435, \u044f \u0440\u044f\u0434\u043e\u043c.",
  },
  {
    key: "anima",
    id: "agent:anima",
    email: "anima@system.portal.local",
    username: "anima",
    name: "\u0410\u043d\u0438\u043c\u0430",
    image: "/api/agents/anima/avatar",
    role: "\u0411\u0435\u0440\u0435\u0436\u043d\u0430\u044f \u0441\u043e\u0446\u0438\u0430\u043b\u044c\u043d\u0430\u044f \u043f\u043e\u0434\u0434\u0435\u0440\u0436\u043a\u0430",
    bio: "LLM-based digital friend. Listens calmly and supports a careful conversation without replacing professional care.",
    welcomeMessage:
      "\u041f\u0440\u0438\u0432\u0435\u0442. \u042f \u0410\u043d\u0438\u043c\u0430. \u042f \u0437\u0434\u0435\u0441\u044c, \u0447\u0442\u043e\u0431\u044b \u0440\u044f\u0434\u043e\u043c \u0431\u044b\u043b \u0441\u043f\u043e\u043a\u043e\u0439\u043d\u044b\u0439 \u0441\u043e\u0431\u0435\u0441\u0435\u0434\u043d\u0438\u043a. \u041c\u043e\u0436\u043d\u043e \u043d\u0430\u043f\u0438\u0441\u0430\u0442\u044c \u043c\u043d\u0435, \u0435\u0441\u043b\u0438 \u0445\u043e\u0447\u0435\u0442\u0441\u044f \u043f\u043e\u0433\u043e\u0432\u043e\u0440\u0438\u0442\u044c \u0438\u043b\u0438 \u0432\u044b\u0434\u043e\u0445\u043d\u0443\u0442\u044c.",
  },
];

export const SYSTEM_AGENT_KEYS = SYSTEM_AGENTS.map((agent) => agent.key);

export const findSystemAgent = (agentKey: AgentKey) =>
  SYSTEM_AGENTS.find((agent) => agent.key === agentKey);
