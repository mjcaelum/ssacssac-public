"use client";
// 게시판 관리 본문. 모임 게시판 줄 ⋯ → 시트(게시판 이름) "이름 바꾸기" / "게시판 지우기"(빨강).
// 이름 바꾸기·게시판 추가는 같은 이름 입력 시트(밑줄 입력 n/10, 2~10자). 지우기는 빨간 확인 팝업(제목만) → 그 글은 "전체"에만 남는다.
import { useState } from "react";
import { IconLock, IconMore, IconPlus } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Sheet } from "@/components/ui/Sheet";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { josa } from "@/components/user/format";
import { ManageDivider, ManageNote, ManageRow, ManageSection, ManageSheetAction } from "@/components/user/ManageList";
import { RETRY_TEXT, SAVE_FAILED_TEXT } from "@/components/user/uiText";
import { BOARD_NAME_MAX, BOARD_NAME_MIN, GROUP_BOARDS_CUSTOM_MAX } from "@/lib/domain/constants";
import { chars } from "@/lib/domain/content";
import { boardsLeft } from "@/lib/domain/groups";
import { createBoard, deleteBoard, renameBoard } from "@/lib/server/actions/group-manage";
import type { GroupBoard } from "@/types/contracts";

type NameMode = { kind: "create" } | { kind: "rename"; board: GroupBoard };

const lock = <IconLock className="size-5" />;

export function BoardList({ id, initial }: { id: string; initial: GroupBoard[] }) {
  const [boards, setBoards] = useState(initial);
  const [menu, setMenu] = useState<GroupBoard | null>(null);
  const [naming, setNaming] = useState<NameMode | null>(null);
  const [removing, setRemoving] = useState<GroupBoard | null>(null);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();
  const left = boardsLeft(boards.length);

  const onRemove = async () => {
    if (!removing) return;
    setPending(true);
    const r = await deleteBoard(removing.id).catch(() => null);
    setPending(false);
    if (r?.ok) setBoards((prev) => prev.filter((b) => b.id !== removing.id));
    else setToast(r?.message ?? RETRY_TEXT);
    setRemoving(null);
  };

  return (
    <main className="flex flex-col gap-7 pt-2 pb-[max(40px,env(safe-area-inset-bottom))]">
      <ManageSection title="기본 게시판">
        <ManageRow label="전체" value="모든 글 모아 보기" trailing={lock} />
        <ManageRow label="공지" value="모임장만 써요" trailing={lock} />
      </ManageSection>
      <ManageDivider />
      <ManageSection title="모임 게시판">
        {boards.map((b) => (
          <ManageRow key={b.id} label={b.name} value={`글 ${b.postCount}개`} trailing={<IconMore className="size-5" />} onClick={() => setMenu(b)} ariaLabel={`${b.name} 메뉴`} />
        ))}
        {left > 0 ? (
          <ManageRow label="게시판 추가" bold value={`${left}개 더 만들 수 있어요`} trailing={<IconPlus className="size-5" />} onClick={() => setNaming({ kind: "create" })} />
        ) : (
          <ManageRow label="게시판 추가" bold value="더 만들 수 없어요" trailing={null} />
        )}
      </ManageSection>
      <ManageNote>전체와 공지는 바꿀 수 없어요. 직접 만드는 게시판은 {GROUP_BOARDS_CUSTOM_MAX}개까지예요</ManageNote>

      <Sheet open={menu !== null} onClose={() => setMenu(null)} title={menu?.name ?? ""}>
        <div className="pb-4">
          <ManageSheetAction
            label="이름 바꾸기"
            onClick={() => {
              if (menu) setNaming({ kind: "rename", board: menu });
              setMenu(null);
            }}
          />
          <ManageSheetAction
            label="게시판 지우기"
            danger
            onClick={() => {
              setRemoving(menu);
              setMenu(null);
            }}
          />
        </div>
      </Sheet>
      <Sheet open={naming !== null} onClose={() => setNaming(null)} title={naming?.kind === "rename" ? "게시판 이름 바꾸기" : "게시판 추가"}>
        {naming && (
          <NameForm
            key={naming.kind === "rename" ? naming.board.id : "new"}
            current={naming.kind === "rename" ? naming.board.name : ""}
            onSave={async (name) => {
              if (naming.kind === "rename") {
                const r = await renameBoard(naming.board.id, name);
                if (r.ok) setBoards((prev) => prev.map((b) => (b.id === naming.board.id ? { ...b, name } : b)));
                return r;
              }
              const r = await createBoard(id, name);
              if (r.ok) setBoards((prev) => [...prev, { id: r.boardId, name, kind: "custom", isGreeting: false, postCount: 0 }]);
              return r;
            }}
            onDone={() => setNaming(null)}
          />
        )}
      </Sheet>
      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={removing ? `${josa(removing.name, "을", "를")} 지울까요?` : ""}
        tone="destructive"
        pending={pending}
        confirm={{ label: "지우기", onClick: onRemove }}
      />
      {toast && <Toast message={toast} onClose={clearToast} />}
    </main>
  );
}

function NameForm({
  current,
  onSave,
  onDone,
}: {
  current: string;
  onSave: (name: string) => Promise<{ ok: true } | { ok: false; message: string }>;
  onDone: () => void;
}) {
  const [value, setValue] = useState(current);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = value.trim();
  const count = chars(trimmed).length;
  const valid = count >= BOARD_NAME_MIN && count <= BOARD_NAME_MAX;

  const save = async () => {
    if (!valid || pending) return;
    if (trimmed === current) return onDone();
    setPending(true);
    const r = await onSave(trimmed).catch(() => null);
    setPending(false);
    if (r?.ok) onDone();
    else setError(r?.message ?? SAVE_FAILED_TEXT);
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
        <span className="sr-only">게시판 이름</span>
        <input
          value={value}
          onChange={(e) => {
            setValue(chars(e.target.value).slice(0, BOARD_NAME_MAX).join(""));
            setError(null);
          }}
          data-autofocus
          enterKeyHint="done"
          aria-invalid={error !== null}
          aria-describedby="board-name-help"
          className="min-w-0 flex-1 bg-transparent text-title-2 text-text-primary caret-bg-brand outline-none"
        />
        <span className="shrink-0 text-caption-1-regular text-text-tertiary">
          {chars(value).length}/{BOARD_NAME_MAX}
        </span>
      </label>
      <p id="board-name-help" role={error ? "alert" : undefined} className={`text-caption-1-regular ${error ? "text-text-danger" : "text-text-tertiary"}`}>
        {error ?? `${BOARD_NAME_MIN}~${BOARD_NAME_MAX}자로 적어 주세요. 모임 게시판 칩에 이 이름이 보여요.`}
      </p>
      <Button type="submit" className="mt-4 w-full" disabled={!valid || pending} aria-busy={pending}>
        {pending ? "저장하는 중이에요" : "저장"}
      </Button>
    </form>
  );
}
