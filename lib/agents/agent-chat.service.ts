"use server";

import Conversation from "@/lib/models/conversation.model";
import Message from "@/lib/models/message.model";
import { findSystemAgent } from "./agent.registry";
import { askAlphaCore } from "./alpha-core.client";

const buildAnimaPrototypeReply = (text: string) => {
  const trimmedText = text.trim().slice(0, 900);

  return `I heard you. This is the first prototype of my response, but I can already be a calm point of contact. You wrote: "${trimmedText}". Let us continue gently.`;
};

const buildDefaultSystemReply = () =>
  "I am here and ready to continue the conversation.";

const buildSystemAgentReply = async (agent: any, text: string) => {
  const agentConfig = agent.agentKey ? findSystemAgent(agent.agentKey) : null;

  if (agentConfig?.key === "alpha") {
    const result = await askAlphaCore({
      message: text,
    });

    return result.answer;
  }

  if (agentConfig?.key === "anima") {
    return buildAnimaPrototypeReply(text);
  }

  return buildDefaultSystemReply();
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

  const replyText = await buildSystemAgentReply(recipient, text);

  const reply = await Message.create({
    conversation: conversation._id,
    sender: recipient._id,
    recipient: sender._id,
    text: replyText,
    readBy: [recipient._id],
  });

  await Conversation.findByIdAndUpdate(conversation._id, {
    lastMessage: reply._id,
    lastMessageAt: reply.createdAt,
  });

  return reply;
};
