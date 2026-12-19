'use server'
import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  email: { type: String, required: true, unique: true },
  authProvider: { type: String, default: 'clerk',
    enum: ['clerk', 'telegram', 'system', 'ton'] },
  accountType: {
    type: String,
    enum: ['human', 'system-agent'],
    default: 'human',
    index: true,
  },
  agentKey: {
    type: String,
    enum: ['alpha', 'anima', null],
    default: null,
    index: true,
  },
  telegramId: { type: String, unique: true, sparse: true },
  tonWallets: { type: [String], default: [] },
  solanaWallets: { type: [String], default: [] },
  ethereumWallets: { type: [String], default: [] },
  username: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  image: String,
  bio: String,
  tweets: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'Tweet' }
  ],
  retweets: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'Tweet' }
  ],
  likedTweets: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'Tweet' }
  ],
  replies: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'Tweet' }
  ],
  onboarded: {
    type: Boolean, default: false
  },
  groups: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'Group'}
  ],
  friends: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  ],
  friendRequestsSent: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  ],
  friendRequestsReceived: [
    { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  ]
}, {
  timestamps: true,
});

const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;
