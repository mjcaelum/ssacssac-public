import type { ChangeEvent } from "react";
import { LETTER_GREETING_MAX } from "@/lib/domain/constants";
import { AdminField } from "./AdminCard";
import { AdminInput } from "./AdminInput";

/** 싹싹레터 "씨앗 박사 인사" 한 줄 칸. 도움말은 "n / 최대자 · {extra}" (글자 수 색은 바뀌지 않는다) */
export function GreetingField({ id, label, value, onChange, placeholder, extra }: { id: string; label: string; value: string; onChange: (e: ChangeEvent<HTMLInputElement>) => void; placeholder: string; extra: string }) {
  return (
    <AdminField label={label} htmlFor={id} hint={`${value.length} / ${LETTER_GREETING_MAX}자 · ${extra}`}>
      <AdminInput id={id} maxLength={LETTER_GREETING_MAX} value={value} onChange={onChange} placeholder={placeholder} />
    </AdminField>
  );
}
