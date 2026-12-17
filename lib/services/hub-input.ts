import 'server-only';

import { z } from 'zod';
import { hubWallet } from '@/lib/auth/hub-access';

const threadId = z.string().regex(/^[a-f0-9]{24}$/i);
const page = z.number().int().min(1).max(1000);
const search = z.string().trim().min(1).max(100);
const reply = z.string().trim().min(1).max(2000);
const post = z.string().trim().min(3).max(2000);
const recipient = z.string().trim().min(1).max(160);

export const sectionInput = z.object({
  wallet: hubWallet, request: z.discriminatedUnion('op', [
    z.object({ op: z.literal('messages') }),
    z.object({ op: z.literal('thread'), id: threadId }),
    z.object({ op: z.literal('friends') }),
    z.object({ op: z.literal('groups'), page }),
    z.object({ op: z.literal('search'), page, term: search,
      peopleOnly: z.boolean().optional() }),
    z.object({ op: z.literal('notifications') }),
    z.object({ op: z.literal('start'), recipient }),
    z.object({ op: z.literal('reply'), id: threadId, text: reply }),
    z.object({ op: z.literal('publish'), text: post }),
  ]),
});

export type HubSection = z.infer<typeof sectionInput>['request'];
