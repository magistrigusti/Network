import 'server-only';

import { fetchFriendsDashboard } from '@/lib/actions/friend.actions';
import { fetchGroups } from '@/lib/actions/group.actions';
import { fetchConversation, fetchConversations, getOrCreateConversation,
  sendMessage } from '@/lib/actions/message.actions';
import { createTweet } from '@/lib/actions/tweet.actions';
import { fetchUsers, getActivity } from '@/lib/actions/user.actions';
import { findHubUser } from './hub-link';
import type { HubSection } from './hub-input';

const pageSize = 20;
type HubUser = NonNullable<Awaited<ReturnType<typeof findHubUser>>>;
type CardSource = { id: string; name?: string; username?: string };

function person({ id, name, username }: CardSource) {
  return { id, name: name ?? '', username: username ?? '', detail: '' };
}

function group({ id, name, username, bio }: CardSource & { bio?: string }) {
  return { id, name: name ?? '', username: username ?? '', detail: bio ?? '' };
}

function plainSearch(term: string) {
  return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listGroups(page: number, searchString: string) {
  const { groups, isNext } = await fetchGroups({
    searchString, pageNumber: page, pageSize,
  });
  return { items: groups.map(group), more: isNext };
}

async function searchSection(userId: string, request: Extract<HubSection,
  { op: 'search' }>) {
  const { page, term, peopleOnly } = request;
  const searchString = plainSearch(term);
  const [people, groups] = await Promise.all([
    fetchUsers({ userId, searchString, pageNumber: page, pageSize }),
    peopleOnly ? { items: [], more: false } : listGroups(page, searchString),
  ]);
  const users = peopleOnly
    ? people.users.filter((account) => account.onboarded) : people.users;
  return { people: users.map(person), groups: groups.items,
    more: people.isNext || groups.more };
}

async function messages(userId: string) {
  const conversations = await fetchConversations(userId);
  return conversations.map(({ id, otherUser, lastMessage, lastMessageAt }) => ({
    id, name: otherUser.name ?? otherUser.username ?? '',
    text: lastMessage?.text ?? '', createdAt: lastMessageAt,
  }));
}

async function thread(id: string, userId: string) {
  const conversation = await fetchConversation(id, userId);
  return { id: conversation.id,
    name: conversation.otherUser.name ?? conversation.otherUser.username ?? '',
    items: conversation.messages.map(({ id, sender, text, createdAt }) => ({
      id, name: sender.name ?? sender.username ?? '', text, createdAt,
      mine: sender.id === userId,
    })),
  };
}

async function friends(userId: string) {
  const result = await fetchFriendsDashboard({ currentUserId: userId });
  return { friends: result.friends.map(person),
    incoming: result.incoming.map(person),
    outgoing: result.outgoing.map(person),
  };
}

async function notifications(user: HubUser) {
  const replies = await getActivity(user._id.toString());
  return replies.filter((reply) => reply.parentId && reply.createdAt)
    .map((reply) => ({ id: reply._id.toString(),
      name: reply.author?.name ?? '', text: reply.text ?? '',
      createdAt: new Date(reply.createdAt).toISOString(),
      postId: String(reply.parentId),
    })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function runSection(user: HubUser, request: HubSection) {
  const { id: userId } = user;
  const { op } = request;
  switch (op) {
    case 'messages': return { op, items: await messages(userId) };
    case 'thread': return { op, ...await thread(request.id, userId) };
    case 'friends': return { op, ...await friends(userId) };
    case 'groups': return { op, ...await listGroups(request.page, '') };
    case 'search': return { op, ...await searchSection(userId, request) };
    case 'notifications': return { op, items: await notifications(user) };
    case 'start': {
      const { recipient } = request;
      if (recipient === userId || !await findHubUser(recipient)) {
        throw new Error('Conversation not found');
      }
      return { op, id: await getOrCreateConversation(userId, recipient) };
    }
    case 'reply':
      await sendMessage({ conversationId: request.id, currentUserId: userId,
        text: request.text, path: `/messages/${request.id}` });
      return { op };
    case 'publish':
      await createTweet({ author: user._id.toString(), text: request.text,
        path: '/', groupId: null });
      return { op };
  }
}
