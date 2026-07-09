"use server";

import Conversation from "@/lib/models/conversation.model";
import Message from "@/lib/models/message.model";
import { findSystemAgent } from "./agent.registry";

const buildPrototypeReply = (agent: any, text: string) => {
  const agentConfig = agent.agentKey ? findSystemAgent(agent.agentKey) : null;
  const trimmedText = text.trim().slice(0, 900);

  if (agentConfig?.key === "alpha") {
    return `I am here. This is the first prototype of my portal dialogue, and I heard you: "${trimmedText}". Soon I will answer as a full Allodium guide.`;
  }

  if (agentConfig?.key === "anima") {
    return `I heard you. This is the first prototype of my response, but I can already be a calm point of contact. You wrote: "${trimmedText}". Let us continue gently.`;
  }

  return "I am here and ready to continue the conversation.";
};

export const maybeCreateSystemAgentReply = async ({
  conversation,
  sender,
  recipient,
  text,
}: {
  conversation: any;
  sender: any;
  recipient: any;
  text: string;
}) => {
  if (recipient.accountType !== "system-agent") return null;

  const reply = await Message.create({
    conversation: conversation._id,
    sender: recipient._id,
    recipient: sender._id,
    text: buildPrototypeReply(recipient, text),
    readBy: [recipient._id],
  });

  await Conversation.findByIdAndUpdate(conversation._id, {
    lastMessage: reply._id,
    lastMessageAt: reply.createdAt,
  });

  return reply;
};
