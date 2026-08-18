import { useCallback, useEffect, useState } from "react";
import type { LessonId } from "./types";
import { warmUpVoices } from "./audio/speech";
import { LESSONS } from "./data/lessons";
import { UI } from "./data/uiStrings";
import { ProgressProvider, useProgress } from "./state/ProgressContext";
import LessonMap from "./ui/LessonMap";
import LessonView, { type LessonStats } from "./ui/LessonView";
import LookupScreen from "./ui/screens/LookupScreen";
import PlaygroundScreen from "./ui/screens/PlaygroundScreen";
import DictationScreen from "./ui/screens/DictationScreen";
import SpeedScreen from "./ui/screens/SpeedScreen";
import MasteryScreen from "./ui/screens/MasteryScreen";

type Screen =
  | { kind: "map" }
  | { kind: "lesson"; id: LessonId }
  | { kind: "lookup" }
  | { kind: "playground" }
  | { kind: "dictation" }
  | { kind: "speed" }
  | { kind: "mastery" };

function AppInner() {
  const [screen, setScreen] = useState<Screen>({ kind: "map" });
  const { dispatch } = useProgress();

  useEffect(() => {
    warmUpVoices();
  }, []);

  const onFinishLesson = useCallback(
    (lessonId: LessonId, stats: LessonStats) => {
      dispatch({
        type: "completeLesson",
        lessonId,
        errors: stats.errors,
        chars: stats.chars,
        firstPickCorrect: stats.firstPick,
        keystrokes: stats.keystrokes,
      });
      setScreen({ kind: "map" });
    },
    [dispatch],
  );

  const lesson =
    screen.kind === "lesson" ? LESSONS.find((l) => l.id === screen.id) : undefined;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <button
            onClick={() => setScreen({ kind: "map" })}
            className="text-xl font-bold text-blue-800"
          >
            {UI.appTitle}
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:inline">{UI.tagline}</span>
            {screen.kind !== "lookup" && (
              <button
                onClick={() => setScreen({ kind: "lookup" })}
                className="rounded-full border border-blue-300 px-3 py-1 text-sm text-blue-700 hover:bg-blue-50"
              >
                📖 {UI.lookup.title}
              </button>
            )}
          </div>
        </div>
      </header>
      {screen.kind === "lesson" && lesson ? (
        <LessonView
          key={lesson.id}
          lesson={lesson}
          onFinish={(stats) => onFinishLesson(lesson.id, stats)}
          onExit={() => setScreen({ kind: "map" })}
        />
      ) : screen.kind === "lookup" ? (
        <LookupScreen onExit={() => setScreen({ kind: "map" })} />
      ) : screen.kind === "playground" ? (
        <PlaygroundScreen onExit={() => setScreen({ kind: "map" })} />
      ) : screen.kind === "dictation" ? (
        <DictationScreen onExit={() => setScreen({ kind: "map" })} />
      ) : screen.kind === "speed" ? (
        <SpeedScreen onExit={() => setScreen({ kind: "map" })} />
      ) : screen.kind === "mastery" ? (
        <MasteryScreen onExit={() => setScreen({ kind: "map" })} />
      ) : (
        <LessonMap
          onStartLesson={(id) => setScreen({ kind: "lesson", id })}
          onOpenPlayground={() => setScreen({ kind: "playground" })}
          onOpenDictation={() => setScreen({ kind: "dictation" })}
          onOpenSpeed={() => setScreen({ kind: "speed" })}
          onOpenMastery={() => setScreen({ kind: "mastery" })}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <AppInner />
    </ProgressProvider>
  );
}
