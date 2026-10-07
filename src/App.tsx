import { useCallback, useEffect, useState } from "react";
import type { LessonId, LessonStage } from "./types";
import { warmUpVoices } from "./audio/speech";
import { LESSONS } from "./data/lessons";
import { ProgressProvider, useProgress } from "./state/ProgressContext";
import LessonMap from "./ui/LessonMap";
import LessonView, { type LessonStats } from "./ui/LessonView";
import LookupScreen from "./ui/screens/LookupScreen";
import PlaygroundScreen from "./ui/screens/PlaygroundScreen";
import DictationScreen from "./ui/screens/DictationScreen";
import SpeedScreen from "./ui/screens/SpeedScreen";
import MasteryScreen from "./ui/screens/MasteryScreen";
import SoundLibraryScreen from "./ui/screens/SoundLibraryScreen";
import PracticeScreen from "./ui/screens/PracticeScreen";
import PracticeSessionScreen from "./ui/screens/PracticeSessionScreen";

type Screen =
  | { kind: "map" }
  | { kind: "lesson"; id: LessonId }
  | { kind: "lookup" }
  | { kind: "library" }
  | { kind: "practice" }
  | { kind: "practice-session"; chapterId: LessonStage; mode: "recall" | "dictation" }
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
        assisted: stats.assisted,
      });
      setScreen({ kind: "map" });
    },
    [dispatch],
  );

  const lesson =
    screen.kind === "lesson" ? LESSONS.find((l) => l.id === screen.id) : undefined;

  return (
    <div className="studio-app min-h-screen">
      <header className="studio-header">
        <div className="header-inner">
          <button onClick={() => setScreen({ kind: "map" })} className="studio-brand" aria-label="拼音打字學習主頁">
            <span className="brand-name">拼音</span><span className="brand-description">打字練習</span>
          </button>
          <nav aria-label="主要導覽">
            <button onClick={() => setScreen({ kind: "map" })} aria-current={screen.kind === "map" || screen.kind === "lesson" ? "page" : undefined}>課程</button>
            <button onClick={() => setScreen({ kind: "library" })} aria-current={screen.kind === "library" ? "page" : undefined}>聲韻庫</button>
            <button onClick={() => setScreen({ kind: "lookup" })} aria-current={screen.kind === "lookup" ? "page" : undefined}>字典</button>
            <button onClick={() => setScreen({ kind: "practice" })} aria-current={["practice", "practice-session", "playground", "dictation", "speed", "mastery"].includes(screen.kind) ? "page" : undefined}>練習</button>
          </nav>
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
        <LookupScreen />
      ) : screen.kind === "library" ? (
        <SoundLibraryScreen />
      ) : screen.kind === "practice" ? (
        <PracticeScreen onOpen={(kind) => setScreen({ kind })} onStartChapter={(chapterId, mode) => setScreen({ kind: "practice-session", chapterId, mode })} />
      ) : screen.kind === "practice-session" ? (
        <PracticeSessionScreen key={`${screen.chapterId}-${screen.mode}`} chapterId={screen.chapterId} mode={screen.mode} onExit={() => setScreen({ kind: "practice" })} />
      ) : screen.kind === "playground" ? (
        <PlaygroundScreen />
      ) : screen.kind === "dictation" ? (
        <DictationScreen onExit={() => setScreen({ kind: "practice" })} />
      ) : screen.kind === "speed" ? (
        <SpeedScreen onExit={() => setScreen({ kind: "practice" })} />
      ) : screen.kind === "mastery" ? (
        <MasteryScreen onExit={() => setScreen({ kind: "practice" })} />
      ) : (
        <LessonMap
          onStartLesson={(id) => setScreen({ kind: "lesson", id })}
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
