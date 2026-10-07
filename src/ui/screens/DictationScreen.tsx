import PracticeSessionScreen from "./PracticeSessionScreen";

/** The quick listening entry starts with the taught foundation chapter. */
export default function DictationScreen({ onExit }: { onExit: () => void }) {
  return <PracticeSessionScreen chapterId="start" mode="dictation" onExit={onExit} />;
}
