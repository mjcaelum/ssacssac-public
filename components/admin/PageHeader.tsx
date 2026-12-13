// Figma A-SS-01 Page header (2017:4659): 제목 24 Bold + 설명 + 오른쪽 액션.
import type { ReactNode } from "react";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <header className="flex items-center gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 className="text-title-1 text-text-primary">{title}</h1>
        {description && <p className="text-body-2-regular text-text-tertiary">{description}</p>}
      </div>
      {action}
    </header>
  );
}
