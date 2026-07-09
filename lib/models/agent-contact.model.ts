'use server';

import mongoose from "mongoose";

const agentContactSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    agentKey: {
      type: String,
      enum: ["alpha", "anima"],
      required: true,
      index: true,
    },
    proactiveMessagesEnabled: {
      type: Boolean,
      default: true,
    },
    welcomeSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

agentContactSchema.index({ owner: 1, agent: 1 }, { unique: true });
agentContactSchema.index({ owner: 1, agentKey: 1 }, { unique: true });

const AgentContact =
  mongoose.models.AgentContact ||
  mongoose.model("AgentContact", agentContactSchema);

export default AgentContact;
