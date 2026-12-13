// M-C-08 모임 정보 (Figma 2482:23192): 커버, 이름·식물 칩, 소개, 모임장(프로필 보기), 숫자 세 칸, 상세 줄, 모임 신고하기.
import Link from "next/link";
import { IconCalendar, IconChevronRight, IconEdit, IconImage, IconLock } from "@/components/icons";
import { Avatar } from "@/components/user/Avatar";
import { ChipPlant } from "@/components/user/ChipPlant";
import { dotDate, josa } from "@/components/user/format";
import { NavBar } from "@/components/user/NavBar";
import { profileHref } from "@/components/user/postText";
import { pageShell } from "@/components/user/pageShell";
import { getGroupInfo } from "@/lib/server/queries/groups";
import { ReportGroupButton } from "./ReportGroupButton";

export default async function GroupInfoPage({ params }: PageProps<"/groups/[id]/info">) {
  const { id } = await params;
  const { group, leader, postCount, daysTogether, createdOn } = await getGroupInfo(id);
  const rows = [
    { icon: IconCalendar, label: "만든 날", value: dotDate(createdOn) },
    { icon: IconEdit, label: "게시판", value: ["전체", ...group.boards.map((b) => b.name)].join(" · ") },
    { icon: IconCalendar, label: "환경활동", value: group.activity?.title ?? "고르지 않음" },
    { icon: IconLock, label: "가입 조건", value: `내 식물에 ${josa(group.species.name, "이", "가")} 있어야 해요` },
  ];
  const stats = [
    { label: "멤버", value: `${group.memberCount}/${group.capacity}` },
    { label: "게시물", value: `${postCount}개` },
    { label: "함께한 날", value: `D+${daysTogether}` },
  ];
  return (
    <div className={`${pageShell.default} pb-[max(24px,env(safe-area-inset-bottom))]`}>
      <NavBar title="모임 정보" backHref={`/groups/${id}`} />
      <main className="flex flex-col gap-5 px-gutter pt-2">
        <div className="flex h-40 items-center justify-center overflow-hidden rounded-card bg-bg-subtle">
          {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
          {group.coverUrl ? <img src={group.coverUrl} alt="" className="size-full object-cover" /> : <IconImage className="size-7 text-icon-subtle" />}
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-title-1 text-text-primary">{group.name}</h1>
            <ChipPlant name={group.species.name} />
          </div>
          <p className="text-body-2-regular break-keep text-text-tertiary">{group.intro}</p>
        </div>
        <Link href={profileHref(leader.id, group.me.role === "leader")}className="flex items-center gap-3 rounded-card bg-bg-elevated p-3.5">
          <Avatar src={leader.avatarUrl} className="size-10" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-caption-2-medium text-text-tertiary">모임장</span>
            <span className="truncate text-body-1-bold text-text-primary">{leader.nickname}</span>
          </span>
          <span className="text-caption-1-medium text-text-secondary">프로필 보기</span>
          <IconChevronRight className="size-4 text-icon-default" />
        </Link>
        <div className="grid grid-cols-3 gap-2">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col gap-1 rounded-card bg-bg-elevated p-3.5">
              <span className="text-caption-2-medium text-text-tertiary">{s.label}</span>
              <span className="text-title-2 text-text-brand">{s.value}</span>
            </div>
          ))}
        </div>
        <dl className="flex flex-col">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-2.5 py-3">
              <Icon className="size-5 shrink-0 text-icon-subtle" />
              <dt className="shrink-0 text-label-regular text-text-tertiary">{label}</dt>
              <dd className="min-w-0 flex-1 text-right text-label-medium break-keep text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
        {group.me.role !== "leader" && <ReportGroupButton groupId={id} />}
      </main>
    </div>
  );
}
