"use client";
// M-LG-04 화면 조각(ApplicantForm에서 옮김): 입력 글자 클래스, 단계 질문, 밑줄 입력 칸, 화면 틀, 아래 버튼 줄, 결과 화면 본문
import Image from "next/image";
import type { ReactNode, RefObject } from "react";
import { pageShell } from "@/components/user/pageShell";

// 20px 입력(iOS 확대 방지 16px 이상). 시안 Input/Placeholder 20/28 Medium
export const inputClass =
  "w-full min-w-0 bg-transparent text-title-2 font-medium text-text-primary caret-bg-brand outline-none placeholder:text-text-disabled";

/** 단계 질문. 지금 단계만 보이고, 바뀔 때 나가는 쪽이 먼저 흐려지고 들어오는 쪽이 시차를 두고 살짝 떠오른다 */
export function Question({ active, sub, children }: { active: boolean; sub: string; children: ReactNode }) {
  return (
    <div
      aria-hidden={!active}
      className={`col-start-1 row-start-1 flex flex-col gap-2 transition-[opacity,translate] duration-(--motion-fast) ease-enter motion-reduce:translate-y-0 ${active ? "delay-(--motion-stagger)" : "pointer-events-none translate-y-1 opacity-0"}`}
    >
      <h1 className="text-title-1 break-keep text-text-primary">{children}</h1>
      <p className="text-body-2-regular text-text-secondary">{sub}</p>
    </div>
  );
}

/** 밑줄 입력 칸. 고른 칸만 라벨이 초록, 밑줄이 2px 초록 */
export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="group flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label-medium text-text-tertiary group-focus-within:text-text-brand">
        {label}
      </label>
      <div className="border-b border-border-default pb-2.5 group-focus-within:border-b-2 group-focus-within:border-border-brand">{children}</div>
    </div>
  );
}

export function Shell({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <div className={pageShell.default}>
      {header}
      {children}
    </div>
  );
}

export function Bottom({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="flex-1" />
      <div className="rise flex flex-col items-center gap-4 px-gutter pt-6 pb-[max(var(--onboard-bottom),env(safe-area-inset-bottom))] [--i:4]">{children}</div>
    </>
  );
}

/** 결과 화면(못 찾음·이미 연결·설정의 연결됨): 3D 아이콘 · 제목 · 설명 · 정보 카드. M-LG-02와 같은 틀.
 *  아이콘 → 제목 → 설명 → 카드 → 버튼(Bottom) 순서로 .rise 시차 */
export function ResultBody({ titleRef, ...props }: {
  icon: string;
  title: string;
  body: ReactNode;
  cardTitle: string;
  rows: [string, string][];
  titleRef?: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <main className="flex flex-col">
      <div className="flex flex-col items-center gap-3 px-gutter pt-(--onboard-top) text-center">
        <Image src={props.icon} alt="" width={96} height={96} priority className="rise" />
        <h1 ref={titleRef} tabIndex={-1} className="rise text-title-1 break-keep text-text-primary outline-none [--i:1]">
          {props.title}
        </h1>
        <p className="rise text-body-2-regular break-keep text-text-secondary [--i:2]">{props.body}</p>
      </div>
      <section className="rise mx-gutter mt-7 flex flex-col gap-3 rounded-card bg-bg-elevated p-5 [--i:3]">
        <h2 className="text-body-1-bold text-text-primary">{props.cardTitle}</h2>
        <dl className="flex flex-col gap-3">
          {props.rows.map(([label, value]) => (
            <div key={label} className="flex items-start gap-2">
              <dt className="flex-1 text-body-2-regular text-text-tertiary">{label}</dt>
              <dd className="text-right text-body-2-medium break-all text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
