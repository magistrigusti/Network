"use server";

import Conversation from "@/lib/models/conversation.model";
import Message from "@/lib/models/message.model";
import User from "@/lib/models/user.model";
import AgentContact from "@/lib/models/agent-contact.model";
import { connectToDB } from "@/lib/mongoose";
import { SYSTEM_AGENTS } from "./agent.registry";

const buildParticipantKey = (firstId: string, secondId: string) =>
  [firstId, secondId].sort().join(":");

export const ensureSystemAgents = async () => {
  await connectToDB();

  const agents = await Promise.all(
    SYSTEM_AGENTS.map((agent) =>
      User.findOneAndUpdate(
        { id: agent.id },
        {
          $set: {
            id: agent.id,
            email: agent.email,
            authProvider: "system",
            accountType: "system-agent",
            agentKey: agent.key,
            username: agent.username,
            name: agent.name,
            image: agent.image,
            bio: agent.bio,
            onboarded: true,
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        }
      )
    )
  );

  return agents;
};

const ensureConversation = async (owner: any, agent: any) => {
  const ownerObjectId = owner._id.toString();
  const agentObjectId = agent._id.toString();
  const participantKey = buildParticipantKey(ownerObjectId, agentObjectId);

  return Conversation.findOneAndUpdate(
    { participantKey },
    {
      $setOnInsert: {
        participants: [owner._id, agent._id],
        participantKey,
        lastMessageAt: new Date(),
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );
};

export const ensureAgentContactsForUser = async (userId: string) => {
  await connectToDB();

  const owner = await User.findOne({ id: userId });
  if (!owner || owner.accountType === "system-agent" || !owner.onboarded) {
    return [];
  }

  const agents = await ensureSystemAgents();

  return Promise.all(
    SYSTEM_AGENTS.map(async (agentConfig) => {
      const agent = agents.find((item) => item.id === agentConfig.id);
      if (!agent) throw new Error(`System agent ${agentConfig.key} not found`);

      const contact = await AgentContact.findOneAndUpdate(
        { owner: owner._id, agent: agent._id },
        {
          $setOnInsert: {
            owner: owner._id,
            agent: agent._id,
            agentKey: agentConfig.key,
            proactiveMessagesEnabled: true,
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        }
      );

      const conversation = await ensureConversation(owner, agent);

      if (!contact.welcomeSentAt) {
        const alreadyWelcomed = await Message.exists({
          conversation: conversation._id,
          sender: agent._id,
          recipient: owner._id,
          text: agentConfig.welcomeMessage,
        });

        if (alreadyWelcomed) {
          await AgentContact.findByIdAndUpdate(contact._id, {
            welcomeSentAt: new Date(),
          });
          return contact;
        }

        const welcome = await Message.create({
          conversation: conversation._id,
          sender: agent._id,
          recipient: owner._id,
          text: agentConfig.welcomeMessage,
          readBy: [agent._id],
        });

        await Promise.all([
          Conversation.findByIdAndUpdate(conversation._id, {
            lastMessage: welcome._id,
            lastMessageAt: welcome.createdAt,
          }),
          AgentContact.findByIdAndUpdate(contact._id, {
            welcomeSentAt: welcome.createdAt,
          }),
        ]);
      }

      return contact;
    })
  );
};
