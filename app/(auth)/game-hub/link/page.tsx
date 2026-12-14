import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getHubOrigin, hubCallback, hubRequestKey, readHubRequest }
  from '@/lib/auth/hub-access';
import { getCurrentPortalUser } from '@/lib/auth/session';
import { issueHubCode, readHubProfile } from '@/lib/services/hub-link';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Portal · GameHub',
  referrer: 'no-referrer', robots: { index: false, follow: false } };

const texts = {
  ru: {
    title: 'Подключить Portal к GameHub',
    confirm: 'Связать аккаунт', cancel: 'Вернуться в GameHub',
    description: 'Подтверди аккаунт Portal, который будет открыт в GameHub.',
    expired: 'Срок привязки истёк. Начни её заново из GameHub.',
    onboarding: 'Сначала заполни профиль Portal.',
    setup: 'Заполнить профиль',
  },
  en: {
    title: 'Connect Portal to GameHub',
    confirm: 'Link account', cancel: 'Return to GameHub',
    description: 'Confirm which Portal account to open in GameHub.',
    expired: 'The link expired. Start again from GameHub.',
    onboarding: 'Set up your Portal profile first.',
    setup: 'Set up profile',
  },
} as const;

type Props = { searchParams: Promise<{ request?: string | string[] }> };

export default async function LinkPage({ searchParams: pendingSearchParams }: Props) {
  const searchParams = await pendingSearchParams;
  const value = typeof searchParams.request === 'string'
    ? searchParams.request : '';
  const hub = getHubOrigin();
  const request = readHubRequest(value);
  if (!hub || !request) return <p role="status" className="text-light-1">
    {texts.ru.expired} {texts.en.expired}
  </p>;

  const text = texts[request.locale];
  const callback = new URL(hubCallback, hub);
  callback.searchParams.set(hubRequestKey, value);
  const user = await getCurrentPortalUser();
  if (!user) {
    const params = new URLSearchParams({ return_to: callback.toString() });
    redirect(`/api/auth/portal-sso/start?${params}`);
  }
  const userId = user.id;
  const profile = await readHubProfile(userId);

  const challenge = request.challenge;
  const cancel = new URL(hubCallback, hub);
  cancel.searchParams.set('state', challenge);
  cancel.searchParams.set('cancel', '1');

  async function confirm() {
    'use server';
    const current = await getCurrentPortalUser();
    const flow = readHubRequest(value);
    const origin = getHubOrigin();
    if (!origin) redirect('/');
    const destination = new URL(hubCallback, origin);
    destination.searchParams.set('state', challenge);

    if (flow && current?.id === userId) {
      try {
        const code = await issueHubCode(userId, flow.challenge, flow.expiresAt);
        if (code) destination.searchParams.set('code', code);
      } catch {
        destination.searchParams.set('unavailable', '1');
      }
    }
    redirect(destination.toString());
  }

  return <section className="w-full max-w-md rounded-xl bg-dark-2 p-6 text-light-1">
    <h1 className="text-heading3-bold">{text.title}</h1>
    <p className="my-4">{profile ? text.description : text.onboarding}</p>
    {profile ? <form action={confirm} className="mb-4">
      <p className="mb-4 font-semibold">{profile.name} (@{profile.username})</p>
      <button type="submit" className="rounded-md bg-primary-500 px-4 py-2">
        {text.confirm}
      </button>
    </form> : <a className="mb-4 block underline" href="/onboarding">
      {text.setup}
    </a>}
    <a className="underline" href={cancel.toString()}>{text.cancel}</a>
  </section>;
}
