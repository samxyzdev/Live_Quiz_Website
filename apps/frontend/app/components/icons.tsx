import quizLogo from "~/assets/live-quiz.svg?no-inline";

const icons = {
  back: <path d="m16.5 3-9 9 9 9" />,
  arrow: <path d="M3 12h18m-7-7 7 7-7 7" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  plus: <path d="M5 12h14m-7-7v14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m4 12 5 5L20 6" />,
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="3" />
      <path d="M4 16a2 2 0 0 1-1-2V6a3 3 0 0 1 3-3h8a2 2 0 0 1 2 1" />
    </>
  ),
  refresh: <path d="M21 10a9 9 0 1 0-2 8m2-15v7h-7" />,
  edit: <path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4" />,
  sound: (
    <>
      <path fill="currentColor" strokeWidth="1.3" d="M2 9h5l6-6v18l-6-6H2z" />
      <path d="M16.8 8q2.6 4 0 8M20 4q5 8 0 16" />
    </>
  ),
  mute: (
    <>
      <path fill="currentColor" strokeWidth="1.3" d="M2 9h5l6-6v18l-6-6H2z" />
      <path d="m17 9 5 6m-5 0 5-6" />
    </>
  ),
  vibrate: (
    <>
      <rect x="7.5" y="2" width="9" height="20" rx="2" />
      <path d="M12 18h.01M4 6l-2 6 2 6m16-12 2 6-2 6" />
    </>
  ),
  still: (
    <>
      <rect x="7.5" y="2" width="9" height="20" rx="2" />
      <path d="m3 3 18 18M12 18h.01" />
    </>
  ),
  players: (
    <g fill="currentColor" stroke="none">
      <circle cx="8" cy="7.5" r="4" />
      <path d="M0 18c0-3 4-5 8-5s8 2 8 5v1a1.7 1.7 0 0 1-1.7 1.7H1.7A1.7 1.7 0 0 1 0 19zM13.5 4.1a4 4 0 1 1 0 6.8 6.2 6.2 0 0 0 0-6.8M15 13c4.7-.3 9 1.8 9 5v1a1.7 1.7 0 0 1-1.7 1.7h-4.5c1-3.2-.3-6.1-2.8-7.7" />
    </g>
  ),
  timer: (
    <>
      <circle cx="12" cy="13.5" r="8.7" />
      <path d="M10 1.6h4m-2 0v3m7 2.6 1.4-1.4M12 8v5h4" />
      <path fill="#ac83ef" stroke="none" d="M12 7a6.5 6.5 0 0 1 6.5 6.5H12z" />
    </>
  ),
  trophy: (
    <>
      <path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-4 1h8" />
    </>
  ),
};

export type IconName = keyof typeof icons;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  );
}

export function QuizLogo() {
  return (
    <img className="quiz-logo" width="56" height="56" src={quizLogo} alt="" />
  );
}
