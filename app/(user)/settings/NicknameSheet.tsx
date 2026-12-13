"use client";
// 닉네임 바꾸기 시트(2100:14454): 밑줄 입력 + 글자 수 n/12, 안내 "2~12자로 적어 주세요…", 저장.
// 2~12자(앞뒤 공백 제외)가 아니면 저장을 막고, 서버가 거절하면 안내 자리에 빨간 글씨로 보여 준다.
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { SAVE_FAILED_TEXT } from "@/components/user/uiText";
import { PROFILE_NICKNAME_MAX, PROFILE_NICKNAME_MIN } from "@/lib/domain/constants";
import { chars } from "@/lib/domain/content"; // 코드포인트로 센다. maxLength 속성은 UTF-16 단위라 쓰지 않는다
import { updateNickname } from "@/lib/server/actions/account";

const RANGE = `${PROFILE_NICKNAME_MIN}~${PROFILE_NICKNAME_MAX}자`; // "2~12자"

type Props = { open: boolean; onClose: () => void; current: string; onSaved: (nickname: string) => void };

export function NicknameSheet(props: Props) {
  // 열 때마다 지금 닉네임으로 새로 시작
  return (
    <Sheet open={props.open} onClose={props.onClose} title="닉네임 바꾸기">
      {props.open && <Form {...props} />}
    </Sheet>
  );
}

function Form({ current, onSaved }: Props) {
  const [value, setValue] = useState(current);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = value.trim();
  const count = chars(trimmed).length;
  const valid = count >= PROFILE_NICKNAME_MIN && count <= PROFILE_NICKNAME_MAX;

  const save = async () => {
    if (!valid || pending) return;
    if (trimmed === current) return onSaved(current);
    setPending(true);
    const r = await updateNickname(trimmed).catch(() => null);
    setPending(false);
    if (r?.ok) onSaved(trimmed);
    else setError(r?.code === "INVALID_INPUT" ? `닉네임은 ${RANGE}로 적어 주세요.` : (r?.message ?? SAVE_FAILED_TEXT));
  };

  return (
    <form
      className="flex flex-col gap-2 px-gutter pt-2 pb-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <label className="flex items-center gap-2 border-b-2 border-border-brand pb-2.5">
        <span className="sr-only">닉네임</span>
        <input
          value={value}
          onChange={(e) => {
            setValue(chars(e.target.value).slice(0, PROFILE_NICKNAME_MAX).join(""));
            setError(null);
          }}
          data-autofocus
          enterKeyHint="done"
          aria-invalid={!valid || error !== null}
          aria-describedby="nickname-help"
          className="min-w-0 flex-1 bg-transparent text-title-2 text-text-primary caret-bg-brand outline-none"
        />
        <span className="shrink-0 text-caption-1-regular text-text-tertiary">
          {chars(value).length}/{PROFILE_NICKNAME_MAX}
        </span>
      </label>
      <p id="nickname-help" role={error ? "alert" : undefined} className={`text-caption-1-regular ${error ? "text-text-danger" : "text-text-tertiary"}`}>
        {error ?? `${RANGE}로 적어 주세요. 게시물과 댓글에 이 이름이 보여요.`}
      </p>
      <Button type="submit" className="mt-4 w-full" disabled={!valid || pending} aria-busy={pending}>
        {pending ? "저장하는 중이에요" : "저장"}
      </Button>
    </form>
  );
}
