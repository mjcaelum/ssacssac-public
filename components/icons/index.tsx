// Figma Icon/Line(2005:12405) 28종 + TabBar v1.5(2299:9886) 탭 아이콘 + Logo(7:2608) + 카카오 심볼(7:2794)에서 내보낸 SVG.
// 선 색은 currentColor라서 쓰는 곳에서 text-* 토큰으로 바꾼다. 크기는 className(size-*)으로.
import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Line({ children, strokeWidth = 2, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

const dot = { fill: "currentColor", stroke: "none" } as const;

export const IconSearch = (p: IconProps) => (
  <Line {...p}>
    <path d="M17.5 11C17.5 14.59 14.59 17.5 11 17.5C7.41 17.5 4.5 14.59 4.5 11C4.5 7.41 7.41 4.5 11 4.5C14.59 4.5 17.5 7.41 17.5 11Z" />
    <path d="M16 16L20 20" />
  </Line>
);
export const IconBell = (p: IconProps) => (
  <Line {...p}>
    <path d="M6 16.5V11C6 7.7 8.7 5 12 5C15.3 5 18 7.7 18 11V16.5L19.5 18H4.5L6 16.5Z" />
    <path d="M10 20.5C10.4 21.1 11.1 21.5 12 21.5C12.9 21.5 13.6 21.1 14 20.5" />
  </Line>
);
export const IconChevronRight = (p: IconProps) => (
  <Line {...p}>
    <path d="M9.5 6L15.5 12L9.5 18" />
  </Line>
);
export const IconChevronLeft = (p: IconProps) => (
  <Line {...p}>
    <path d="M14.5 6L8.5 12L14.5 18" />
  </Line>
);
export const IconChevronDown = (p: IconProps) => (
  <Line {...p}>
    <path d="M6 9.5L12 15.5L18 9.5" />
  </Line>
);
export const IconPlus = (p: IconProps) => (
  <Line {...p}>
    <path d="M12 5V19M5 12H19" />
  </Line>
);
export const IconDrop = (p: IconProps) => (
  <Line {...p}>
    <path d="M12 3.5C12 3.5 5.5 10.6 5.5 14.8C5.5 18.4 8.4 21 12 21C15.6 21 18.5 18.4 18.5 14.8C18.5 10.6 12 3.5 12 3.5Z" />
  </Line>
);
export const IconMore = (p: IconProps) => (
  <Line {...p}>
    <circle cx="6" cy="12" r="1.6" {...dot} />
    <circle cx="12" cy="12" r="1.6" {...dot} />
    <circle cx="18" cy="12" r="1.6" {...dot} />
  </Line>
);
export const IconHeart = (p: IconProps) => (
  <Line {...p}>
    <path d="M12 19.5C12 19.5 4 14.8 4 9.3C4 6.9 5.9 5 8.2 5C9.8 5 11.2 5.9 12 7.2C12.8 5.9 14.2 5 15.8 5C18.1 5 20 6.9 20 9.3C20 14.8 12 19.5 12 19.5Z" />
  </Line>
);
export const IconComment = (p: IconProps) => (
  <Line {...p}>
    <path d="M5 17.5V6.5C5 5.7 5.7 5 6.5 5H17.5C18.3 5 19 5.7 19 6.5V14.5C19 15.3 18.3 16 17.5 16H8L5 18.5" />
  </Line>
);
export const IconClose = (p: IconProps) => (
  <Line {...p}>
    <path d="M6 6L18 18M18 6L6 18" />
  </Line>
);
export const IconCheck = (p: IconProps) => (
  <Line {...p}>
    <path d="M5 12.5L10 17.5L19 7" />
  </Line>
);
export const IconCamera = (p: IconProps) => (
  <Line {...p}>
    <path d="M4 8.5C4 7.7 4.7 7 5.5 7H8L9.5 5H14.5L16 7H18.5C19.3 7 20 7.7 20 8.5V17.5C20 18.3 19.3 19 18.5 19H5.5C4.7 19 4 18.3 4 17.5V8.5Z" />
    <circle cx="12" cy="13" r="3.2" />
  </Line>
);
export const IconSprout = (p: IconProps) => (
  <Line {...p}>
    <path d="M12 20V11" />
    <path d="M12 11C12 7.5 9.5 5.5 5.5 5.5C5.5 9 8 11 12 11Z" />
    <path d="M12 13C12 10 14.2 8 18.5 8C18.5 11 16.2 13 12 13Z" />
  </Line>
);
export const IconImage = (p: IconProps) => (
  <Line {...p}>
    <path d="M6.5 4.5H17.5C19.16 4.5 20.5 5.84 20.5 7.5V16.5C20.5 18.16 19.16 19.5 17.5 19.5H6.5C4.84 19.5 3.5 18.16 3.5 16.5V7.5C3.5 5.84 4.84 4.5 6.5 4.5Z" />
    <path d="M4 17L9 12L13 16L15.5 13.5L20 18" />
    <circle cx="15.5" cy="9" r="1.6" {...dot} />
  </Line>
);
export const IconEdit = (p: IconProps) => (
  <Line {...p}>
    <path d="M5 19H8.5L18.5 9L15 5.5L5 15.5V19Z" />
    <path d="M13 7.5L16.5 11" />
  </Line>
);
export const IconLock = (p: IconProps) => (
  <Line {...p}>
    <path d="M7.5 10.5H16.5C17.6 10.5 18.5 11.4 18.5 12.5V18.5C18.5 19.6 17.6 20.5 16.5 20.5H7.5C6.4 20.5 5.5 19.6 5.5 18.5V12.5C5.5 11.4 6.4 10.5 7.5 10.5Z" />
    <path d="M8.5 10.5V8C8.5 6.1 10.1 4.5 12 4.5C13.9 4.5 15.5 6.1 15.5 8V10.5" />
  </Line>
);
export const IconCalendar = (p: IconProps) => (
  <Line {...p}>
    <path d="M6.5 5.5H17.5C18.88 5.5 20 6.62 20 8V17.5C20 18.88 18.88 20 17.5 20H6.5C5.12 20 4 18.88 4 17.5V8C4 6.62 5.12 5.5 6.5 5.5Z" />
    <path d="M4 10H20M8.5 3.5V7M15.5 3.5V7" />
  </Line>
);
export const IconSetting = (p: IconProps) => (
  <Line {...p}>
    <path d="M12.22 2H11.78C11.25 2 10.74 2.21 10.37 2.59C9.99 2.96 9.78 3.47 9.78 4V4.18C9.78 4.53 9.69 4.88 9.51 5.18C9.34 5.48 9.08 5.73 8.78 5.91L8.35 6.16C8.05 6.34 7.7 6.43 7.35 6.43C7 6.43 6.65 6.34 6.35 6.16L6.2 6.08C5.74 5.82 5.2 5.74 4.68 5.88C4.17 6.02 3.74 6.35 3.47 6.81L3.25 7.19C2.99 7.65 2.91 8.19 3.05 8.71C3.19 9.22 3.52 9.65 3.98 9.92L4.13 10.02C4.43 10.19 4.68 10.45 4.86 10.75C5.03 11.05 5.13 11.39 5.13 11.74V12.25C5.13 12.6 5.04 12.95 4.86 13.25C4.69 13.56 4.44 13.81 4.13 13.99L3.98 14.08C3.52 14.35 3.19 14.78 3.05 15.29C2.91 15.81 2.99 16.35 3.25 16.81L3.47 17.19C3.74 17.65 4.17 17.98 4.68 18.12C5.2 18.26 5.74 18.18 6.2 17.92L6.35 17.84C6.65 17.66 7 17.57 7.35 17.57C7.7 17.57 8.05 17.66 8.35 17.84L8.78 18.09C9.08 18.27 9.34 18.52 9.51 18.82C9.69 19.12 9.78 19.47 9.78 19.82V20C9.78 20.53 9.99 21.04 10.37 21.41C10.74 21.79 11.25 22 11.78 22H12.22C12.75 22 13.26 21.79 13.63 21.41C14.01 21.04 14.22 20.53 14.22 20V19.82C14.22 19.47 14.31 19.12 14.49 18.82C14.66 18.52 14.92 18.27 15.22 18.09L15.65 17.84C15.95 17.66 16.3 17.57 16.65 17.57C17 17.57 17.35 17.66 17.65 17.84L17.8 17.92C18.26 18.18 18.8 18.26 19.32 18.12C19.83 17.98 20.26 17.65 20.53 17.19L20.75 16.8C21.01 16.34 21.09 15.8 20.95 15.28C20.81 14.77 20.48 14.34 20.02 14.07L19.87 13.99C19.56 13.81 19.31 13.56 19.14 13.25C18.96 12.95 18.87 12.6 18.87 12.25V11.75C18.87 11.4 18.96 11.05 19.14 10.75C19.31 10.44 19.56 10.19 19.87 10.01L20.02 9.92C20.48 9.65 20.81 9.22 20.95 8.71C21.09 8.19 21.01 7.65 20.75 7.19L20.53 6.81C20.26 6.35 19.83 6.02 19.32 5.88C18.8 5.74 18.26 5.82 17.8 6.08L17.65 6.16C17.35 6.34 17 6.43 16.65 6.43C16.3 6.43 15.95 6.34 15.65 6.16L15.22 5.91C14.92 5.73 14.66 5.48 14.49 5.18C14.31 4.88 14.22 4.53 14.22 4.18V4C14.22 3.47 14.01 2.96 13.63 2.59C13.26 2.21 12.75 2 12.22 2Z" />
    <circle cx="12" cy="12" r="3" />
  </Line>
);
export const IconInfo = (p: IconProps) => (
  <Line {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11V16.5" />
    <circle cx="12" cy="7.8" r="1.2" {...dot} />
  </Line>
);
export const IconFilter = (p: IconProps) => (
  <Line {...p}>
    <path d="M4 5H20L14 12.5V19L10 17V12.5L4 5Z" />
  </Line>
);

// TabBar v1.5(2299:9886) 탭 아이콘. 선 1.8, 고른 탭은 닫힌 모양을 채운다(피드 돋보기만 선을 2.3으로 굵게).
type TabIconProps = IconProps & { active?: boolean };
const tabFill = (active?: boolean) => (active ? "currentColor" : "none");
export const IconTabHome = ({ active, ...p }: TabIconProps) => (
  <Line strokeWidth={1.8} {...p}>
    <path fill={tabFill(active)} d="M4 10.4L12 4L20 10.4V19C20 19.55 19.55 20 19 20H15V15H9V20H5C4.45 20 4 19.55 4 19V10.4Z" />
  </Line>
);
export const IconTabCare = ({ active, ...p }: TabIconProps) => (
  <Line strokeWidth={1.8} {...p}>
    <path fill={tabFill(active)} d="M12 3.8C15 7.3 18 10.6 18 14C18 17.31 15.31 20 12 20C8.69 20 6 17.31 6 14C6 10.6 9 7.3 12 3.8Z" />
  </Line>
);
export const IconTabFeed = ({ active, ...p }: TabIconProps) => (
  <Line strokeWidth={active ? 2.3 : 1.8} {...p}>
    <circle cx="11" cy="11" r="6.2" />
    <path d="M15.6 15.6L20 20" />
  </Line>
);
export const IconTabGroup = ({ active, ...p }: TabIconProps) => (
  <Line strokeWidth={1.8} {...p}>
    <circle cx="9" cy="8.5" r="3" fill={tabFill(active)} />
    <path fill={tabFill(active)} d="M3.5 19.5C3.5 16.4 6 14.2 9 14.2C12 14.2 14.5 16.4 14.5 19.5H3.5Z" />
    <circle cx="16.5" cy="9" r="2.4" fill={tabFill(active)} />
    <path d="M16.3 14.3C18.8 14.3 20.5 16.2 20.5 18.9" />
  </Line>
);
export const IconTabMy = ({ active, ...p }: TabIconProps) => (
  <Line strokeWidth={1.8} {...p}>
    <circle cx="12" cy="8.5" r="3.6" fill={tabFill(active)} />
    <path fill={tabFill(active)} d="M5 20C5 16.4 8.1 14 12 14C15.9 14 19 16.4 19 20H5Z" />
  </Line>
);

// 글자 옆 14px 채운 아이콘: Chip/Plant 새싹(icon/sprout-fill 2509:19688), Card/Group 멤버 수(icon/person)
export const IconSproutFill = (p: IconProps) => (
  <svg width={14} height={14} viewBox="0 0 14 14" fill="currentColor" aria-hidden {...p}>
    <path d="M6.42 7.7C4.2 7.93 2.51 6.77 2.1 4.43C2.04 4.08 2.28 3.85 2.63 3.85C4.84 3.85 6.3 5.02 6.42 7.12V7.7Z" />
    <path d="M7.58 6.53C7.76 4.14 9.33 2.74 11.84 2.68C12.19 2.68 12.43 2.92 12.37 3.27C12.02 5.83 10.27 7.12 7.58 6.88V6.53Z" />
    <path d="M7.58 6.71C7.58 6.39 7.32 6.13 7 6.13C6.68 6.13 6.42 6.39 6.42 6.71V11.38C6.42 11.7 6.68 11.96 7 11.96C7.32 11.96 7.58 11.7 7.58 11.38V6.71Z" />
  </svg>
);
export const IconPerson = (p: IconProps) => (
  <svg width={14} height={14} viewBox="0 0 14 14" fill="currentColor" aria-hidden {...p}>
    <circle cx="7" cy="4" r="3" />
    <path d="M1 12.8C1 10.15 3.15 8 5.8 8H8.2C10.85 8 13 10.15 13 12.8C13 13.46 12.46 14 11.8 14H2.2C1.54 14 1 13.46 1 12.8Z" />
  </svg>
);

export const LogoMark = (p: IconProps) => (
  <svg width={24} height={24} viewBox="0 0 24 24" fill="none" aria-hidden {...p}>
    <path d="M12 21V12" strokeWidth="2.4" strokeLinecap="round" stroke="var(--color-primitive-green-500)" />
    <path d="M12 12.5C12 8 8.8 5 3.5 5C3.5 9.8 6.9 12.5 12 12.5Z" fill="var(--color-primitive-green-500)" />
    <path d="M12 10.5C12 6.3 15 3.3 20.5 3.3C20.5 8.1 17.3 10.5 12 10.5Z" fill="var(--color-primitive-green-500)" />
  </svg>
);

// 홈 상단 바 "싹싹" 글자 로고(2733:43628, Sandoll London 04 Bold를 윤곽선으로 내보냄 — 글꼴이 없어 SVG로 둔다)
export const LogoWordmark = (p: IconProps) => (
  <svg width={73} height={31} viewBox="0 0 73 31" fill="currentColor" role="img" aria-label="싹싹" {...p}>
    <path d="M0 14.1332L6.53854 8.24853L10.7131 12.0207L14.938 8.24853L21.4764 14.1834L19.0622 16.8491L14.938 13.1272L10.7634 16.8491L6.53854 13.1272L2.46457 16.8491L0 14.1332ZM29.3729 17.2012H25.5001V0H29.3729V6.73965H34.5534V10.4615H29.3729V17.2012ZM25.5001 20.5207H35.3581V30.9823H31.4853V24.2426H25.5001V20.5207ZM37.2309 14.1332L43.7693 8.24853L47.9439 12.0207L52.1688 8.24853L58.7072 14.1834L56.293 16.8491L52.1688 13.1272L47.9942 16.8491L43.7693 13.1272L39.6954 16.8491L37.2309 14.1332ZM66.6037 17.2012H62.7309V0H66.6037V6.73965H71.7842V10.4615H66.6037V17.2012ZM62.7309 20.5207H72.5889V30.9823H68.7161V24.2426H62.7309V20.5207Z" />
  </svg>
);

export const KakaoSymbol =(p: IconProps) => (
  <svg width={20} height={20} viewBox="0 0 20 20" aria-hidden {...p}>
    <path
      d="M10 3C5.6 3 2 5.8 2 9.2C2 11.4 3.5 13.4 5.7 14.5L4.9 17.5C4.8 17.8 5.1 18 5.4 17.8L8.9 15.5C9.3 15.5 9.6 15.6 10 15.6C14.4 15.6 18 12.8 18 9.3C18 5.8 14.4 3 10 3Z"
      fill="var(--color-primitive-brand-kakao-label)"
    />
  </svg>
);
