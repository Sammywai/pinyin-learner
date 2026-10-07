export type SlotStatus = "pending" | "done" | "wrong";

interface Slot {
  char: string;
  status: SlotStatus;
}

/** Target word slots: grey = pending, yellow = wrong pick, green = done. */
export default function TargetDisplay({ slots }: { slots: Slot[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {slots.map((slot, i) => (
        <div
          key={i}
          className={
            "target-slot flex h-14 w-14 items-center justify-center rounded-lg border-2 text-2xl " +
            (slot.status === "done"
              ? "anim-pop border-green-500 bg-green-50 text-green-800"
              : slot.status === "wrong"
                ? "anim-shake border-yellow-500 bg-yellow-50 text-yellow-800"
                : "border-slate-300 bg-slate-50 text-slate-400")
          }
        >
          {slot.char}
        </div>
      ))}
    </div>
  );
}
