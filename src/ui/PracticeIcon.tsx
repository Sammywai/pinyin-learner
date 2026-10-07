export type PracticeIconKind = "keyboard" | "headphones" | "timer" | "target";

export default function PracticeIcon({ kind, className }: { kind: PracticeIconKind; className?: string }) {
  return <svg className={className ? `practice-icon ${className}` : "practice-icon"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {kind === "keyboard" && <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
      <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 15h10" />
    </>}
    {kind === "headphones" && <>
      <path d="M4 14v-3a8 8 0 0 1 16 0v3" />
      <rect x="3" y="12" width="4" height="8" rx="1.5" />
      <rect x="17" y="12" width="4" height="8" rx="1.5" />
    </>}
    {kind === "timer" && <>
      <circle cx="12" cy="14" r="7.5" />
      <path d="M9 2h6M12 2v4.5M18 7l2-2M12 10v4l2.5 1.5" />
    </>}
    {kind === "target" && <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>}
  </svg>;
}
