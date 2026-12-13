import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "./icons";

type Preferences = { sound: boolean; vibrate: boolean };
type Feedback = {
  preferences: Preferences;
  toggle: (key: keyof Preferences) => void;
  play: () => void;
};

const Context = createContext<Feedback | null>(null);
const defaults = { sound: true, vibrate: true };

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(defaults);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("live-quiz:feedback");
    if (saved) setPreferences(JSON.parse(saved));
    return () => {
      void audio.current?.close();
      audio.current = null;
    };
  }, []);

  function play({ sound, vibrate } = preferences) {
    if (vibrate) navigator.vibrate?.(25);
    if (!sound || !window.AudioContext) return;
    const context = (audio.current ??= new AudioContext());
    if (context.state === "suspended") void context.resume();
    const note = context.createOscillator();
    const volume = context.createGain();
    const start = context.currentTime;
    note.frequency.setValueAtTime(560, start);
    note.frequency.exponentialRampToValueAtTime(840, start + 0.065);
    volume.gain.setValueAtTime(0.075, start);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    note.connect(volume).connect(context.destination);
    note.start();
    note.stop(start + 0.17);
  }

  function toggle(key: keyof Preferences) {
    const next = { ...preferences, [key]: !preferences[key] };
    setPreferences(next);
    localStorage.setItem("live-quiz:feedback", JSON.stringify(next));
    if (next[key]) play({ sound: key === "sound", vibrate: key === "vibrate" });
  }
  return <Context value={{ preferences, toggle, play }}>{children}</Context>;
}

export function useFeedback() {
  return useContext(Context)!;
}

export function FeedbackControls({ expanded = false }: { expanded?: boolean }) {
  const { preferences, toggle } = useFeedback();
  return (
    <div className={expanded ? "preference-row" : "controls"}>
      {(["sound", "vibrate"] as const).map((key) => {
        const label = key === "sound" ? "Answer sound" : "Vibration";
        const enabled = preferences[key];
        return (
          <button
            key={key}
            type="button"
            className={expanded ? "preference" : "icon-button"}
            title={label + (enabled ? " on" : " off")}
            aria-label={label}
            aria-pressed={enabled}
            onClick={() => toggle(key)}
          >
            <Icon name={enabled ? key : key === "sound" ? "mute" : "still"} />
            {expanded && (
              <>
                {label}
                <span className="switch" />
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
