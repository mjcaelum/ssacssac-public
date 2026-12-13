"use client";
// M-C-04 소모임 글쓰기 · 수정. 제목 "{모임}에 글쓰기", 게시판 칩(필수), 글(1~500), 사진(선택, 0~4), "올리기"(글이 비면 흐림).
// 올리기: 사진을 하나씩 올린 뒤(이미 올린 사진은 다시 올리지 않음) createGroupPost / updateGroupPost → /groups/{id}?board={boardId}.
// 사진이 하나라도 실패하면 글을 올리지 않고 입력을 그대로 둔다.
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { IconCamera, IconClose } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { NavBar } from "@/components/user/NavBar";
import { useLeaveConfirm } from "@/components/user/useLeaveConfirm";
import { usePhotoPicker } from "@/components/user/usePhotoPicker";
import { pageShell } from "@/components/user/pageShell";
import { GROUP_POST_BODY_MAX, GROUP_POST_PHOTOS_MAX } from "@/lib/domain/constants";
import { createGroupPost, updateGroupPost } from "@/lib/server/actions/group-posts";
import type { GroupComposeInit } from "@/types/contracts";

type Props = GroupComposeInit & { groupId: string; editId: string | null };

// 사진 줄 높이: 사진 추가 칸과 사진 칸(86×86)이 같다
const tileH = "h-[86px]";

export function GroupComposeForm({ groupId, editId, groupName, boards, selectedBoardId, post }: Props) {
  const router = useRouter();
  const [boardId, setBoardId] = useState(selectedBoardId);
  const [body, setBody] = useState(post?.body ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError, clearError] = useToastState<string>();
  const { photos, addFiles, removePhoto, uploadAll } = usePhotoPicker({
    initial: post ? { paths: post.photoPaths, urls: post.photoUrls } : undefined,
    max: GROUP_POST_PHOTOS_MAX,
    kind: "group-post",
    onError: setError,
  });
  // 새 글에 글·사진이 있으면 나갈 때 묻는다(수정은 묻지 않음, 기록하기와 같음)
  const leave = useLeaveConfirm(!editId && (body.trim().length > 0 || photos.length > 0), "작성 중인 글을 지울까요?");
  const fileInput = useRef<HTMLInputElement>(null);

  const submit = async () => {
    if (pending || !body.trim() || !boardId) return;
    setPending(true);
    try {
      const { paths, failed } = await uploadAll();
      if (failed > 0) return setError(`사진 ${failed}장을 올리지 못했어요. 다시 올려 주세요`);
      const input = { boardId, body: body.trim(), photoPaths: paths };
      const r = editId ? await updateGroupPost(editId, input) : await createGroupPost(groupId, input);
      if (!r.ok) return setError(r.message);
      router.replace(editId ? `/groups/${groupId}/posts/${editId}` : `/groups/${groupId}?board=${boardId}`);
    } catch {
      setError(editId ? "수정하지 못했어요. 다시 시도해 주세요" : "글을 올리지 못했어요. 다시 시도해 주세요");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className={pageShell.default}>
      <NavBar title={editId ? "글 수정" : `${groupName}에 글쓰기`} onBack={leave.onBack} />
      <form
        className="flex flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex flex-col gap-2 px-gutter pt-2">
          <p className="text-label-bold text-text-secondary">게시판</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="게시판">
            {boards.map((b) => (
              <Chip key={b.id} selected={b.id === boardId} onClick={() => setBoardId(b.id)} disabled={pending}>
                {b.name}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex flex-1 flex-col px-gutter pt-5">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, GROUP_POST_BODY_MAX))}
            maxLength={GROUP_POST_BODY_MAX}
            placeholder="모임 사람들에게 이야기를 남겨 보세요."
            aria-label="글"
            className="min-h-[280px] flex-1 resize-none bg-transparent text-body-1-regular text-text-primary caret-bg-brand outline-none placeholder:text-text-disabled"
          />
          <p className="pt-2 text-right text-caption-1-regular text-text-tertiary" aria-live="polite">
            {body.length}/{GROUP_POST_BODY_MAX}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 px-gutter pt-5">
          <p className="text-label-bold text-text-secondary">
            사진 <span className="text-caption-1-regular text-text-tertiary">(선택)</span>
          </p>
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={photos.length >= GROUP_POST_PHOTOS_MAX || pending}
              aria-label={`사진 추가, ${photos.length}/${GROUP_POST_PHOTOS_MAX}`}
              className={`flex ${tileH} w-[70px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-default bg-bg-elevated text-icon-default disabled:text-icon-subtle`}
            >
              <IconCamera className="size-5" />
              <span className="text-caption-1-medium text-text-tertiary">
                {photos.length}/{GROUP_POST_PHOTOS_MAX}
              </span>
            </button>
            {photos.map((p, i) => (
              <div key={p.key} className={`relative ${tileH} w-[86px] shrink-0 overflow-hidden rounded-lg bg-bg-placeholder`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- 고른 파일·Storage 사진 미리보기 */}
                <img src={p.url} alt={`사진 ${i + 1}`} className="size-full object-cover" />
                <button
                  type="button"
                  aria-label={`사진 ${i + 1} 빼기`}
                  disabled={pending}
                  onClick={() => removePhoto(p.key)}
                  className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-text-primary text-text-on-brand"
                >
                  <IconClose className="size-3.5" strokeWidth={2.4} />
                </button>
              </div>
            ))}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = ""; // 같은 사진을 다시 고를 수 있게
              }}
            />
          </div>
        </div>

        <div className="px-gutter pt-6 pb-[max(16px,env(safe-area-inset-bottom))]">
          <Button type="submit" className="w-full" disabled={!body.trim() || !boardId || pending} aria-busy={pending}>
            {pending ? "올리는 중" : editId ? "수정 완료" : "올리기"}
          </Button>
        </div>
      </form>
      {leave.dialog}
      {error && <Toast message={error} onClose={clearError} />}
    </div>
  );
}
