// M-FD-05 다른 사람 피드 (Figma 2116:3060). 그 사람의 공개 글 최신순 2열. 내 id면 getUserFeed가 /my로 보낸다.
import { Avatar } from "@/components/user/Avatar";
import { FeedGrid } from "@/components/user/FeedGrid";
import { NavBar } from "@/components/user/NavBar";
import { seasonName } from "@/components/user/postText";
import { getUserFeed } from "@/lib/server/actions/feed";
import { UserBookmark } from "./UserBookmark";

export default async function UserFeedPage({ params }: PageProps<"/users/[userId]">) {
  const { userId } = await params;
  const { profile, posts, isBookmarked } = await getUserFeed(userId);
  return (
    <main className="flex-1 bg-bg-default">
      <NavBar title={profile.nickname} />
      <section className="flex items-center gap-3.5 px-gutter pt-2 pb-6">
        <Avatar src={profile.avatarUrl} className="size-[60px]" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate text-title-2 text-text-primary">{profile.nickname}</p>
          {profile.participatingSeason && (
            <p className="text-caption-1-medium text-text-brand">{seasonName(profile.participatingSeason)} 참여 중</p>
          )}
        </div>
        <UserBookmark userId={userId} nickname={profile.nickname} initial={isBookmarked} />
      </section>
      <h2 className="px-gutter pb-2.5 text-title-3 text-text-primary">기록</h2>
      <div className="px-gutter-card pb-24">
        <FeedGrid
          source={{ kind: "user", userId }}
          cacheKey={`user:${userId}`}
          initial={posts}
          showAuthor={false}
          emptyText="아직 공개한 기록이 없어요"
        />
      </div>
    </main>
  );
}
