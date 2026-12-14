import TweetCard from '@/components/cards/TweetCard';
import LandingPage from '@/components/shared/LandingPage'
import Pagination from '@/components/shared/Pagination';
import { fetchTweets, isTweetByUser } from '@/lib/actions/tweet.actions';
import { fetchUser } from '@/lib/actions/user.actions'
import { getCurrentPortalUser } from '@/lib/auth/session';
import { redirect } from 'next/navigation'


export default async function Home({
  searchParams: pendingSearchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await pendingSearchParams;
  const searchParams = {
    page: typeof query.page === 'string' ? query.page : undefined,
    section: typeof query.section === 'string' ? query.section : undefined,
    q: typeof query.q === 'string' ? query.q : undefined,
  };
  const user = await getCurrentPortalUser()
  if (!user) {
    return (
      <>
        <LandingPage />
      </>
    )
  }

  const userInfo = await fetchUser(user.id)
  if (!userInfo?.onboarded) redirect('/onboarding')

  const result = await fetchTweets(
    searchParams.page ? +searchParams.page : 1,
    3
  );

  return (
    <>
      <section className='mt-10 flex flex-col gap-10'>
        {result.posts.length === 0 ? (
          <p className='text-light-1'>No tweets found</p>
        ) : (
          <div>
            {result.posts.map(async (tweet) => {
              const isOwner = await isTweetByUser(userInfo?._id, tweet?._id)
              return (
                <div className="mt-10">
                  <TweetCard
                    key={tweet._id}
                    id={tweet._id}
                    currentUserId={user.id}
                    owner={isOwner}
                    DB_userID={userInfo._id}
                    retweetOf={tweet.retweetOf}
                    parentId={tweet.parentId}
                    content={tweet.text}
                    author={tweet.author}
                    group={tweet.group}
                    createdAt={tweet.createdAt}
                    comments={tweet.children}
                    likes={tweet.likes}
                    liked={userInfo.likedTweets.includes(tweet._id)}
                  />
                </div>
              )
            }
            )}
            <Pagination
              path='/'
              pageNumber={searchParams?.page ? +searchParams.page : 1}
              isNext={result.isNext}
            />
          </div>
        )}
      </section>


    </>
  )
}
