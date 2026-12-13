// Figma Checkbox (34:4851). 네이티브 체크박스에 모양만 입힌다. 이름은 <label>이나 aria-label로 준다.
import type { InputHTMLAttributes } from "react";
import { IconCheck } from "@/components/icons";

export function Checkbox({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <span className={`relative inline-flex size-6 shrink-0 ${className}`}>
      <input type="checkbox" className="size-6 appearance-none rounded-sm bg-primitive-grey-200 checked:bg-bg-brand" {...props} />
      <IconCheck className="pointer-events-none absolute inset-0 size-6 text-text-on-brand" strokeWidth={2.4} />
    </span>
  );
}
