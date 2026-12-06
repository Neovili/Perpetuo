import { useId } from "react";

export function TextAnswer({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null | undefined;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <div className="text-answer">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={3} maxLength={5000} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
