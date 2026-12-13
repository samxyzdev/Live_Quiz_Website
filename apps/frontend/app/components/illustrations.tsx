import type { Diagram } from "~/quiz/model";

const colors = [
  ["#d3acf9", "#925ef4"],
  ["#ffec95", "#ffca30"],
  ["#ffb1cb", "#fa6b9b"],
  ["#a4efad", "#38d462"],
  ["#a0dcff", "#5297ff"],
];

function Paint() {
  return (
    <defs>
      {colors.map(([a, b], index) => (
        <linearGradient
          key={a}
          id={"shade" + index}
          x1="0.3"
          y1="0"
          x2="0.6"
          y2="1"
        >
          <stop stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      ))}
      <linearGradient id="glass" x2="0" y2="1">
        <stop stopColor="#f8f4ff" />
        <stop offset="1" stopColor="#ece2fc" />
      </linearGradient>
    </defs>
  );
}

function Block({
  x,
  y,
  color,
  size = 62,
}: {
  x: number;
  y: number;
  color: number;
  size?: number;
}) {
  return (
    <rect
      x={x}
      y={y}
      width={size}
      height={size}
      rx={size * 0.235}
      fill={"url(#shade" + color + ")"}
    />
  );
}

function Rays({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M0 0l2-17m14 24 11-13m-2 27 17-4"
      stroke="#12cb51"
      strokeWidth="7"
      strokeLinecap="round"
    />
  );
}

export function QuestionArt({ diagram }: { diagram: Diagram }) {
  return (
    <svg className="question-art" aria-hidden="true" viewBox="0 0 520 128">
      <Paint />
      {diagram === "queue" ? (
        <g transform="translate(6)">
          <path
            d="M25 76h45L58 65m12 11L58 87m320-11h44l-12-11m12 11-12 11"
            fill="none"
            stroke="url(#shade0)"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            className="tray"
            x="86"
            y="31"
            width="276"
            height="91"
            rx="16"
            fill="url(#glass)"
            stroke="#d7c6f5"
            strokeWidth="2.4"
          />
          {[0, 1, 2].map((i) => (
            <Block key={i} x={116 + i * 77.5} y={45.5} color={i} />
          ))}
          <Block x={437} y={48} color={3} size={53} />
          <Rays x={483} y={23} />
        </g>
      ) : diagram === "stack" ? (
        <>
          {[2, 1, 0].map((i) => (
            <rect
              key={i}
              x={187}
              y={10 + 39 * i}
              width="145"
              height="33"
              rx="10"
              fill={`url(#shade${i})`}
            />
          ))}
          <path
            d="M152 26h-38l12 12m-12-12 12-12m238 12h38l-12-12m12 12-12 12"
            fill="none"
            stroke="#a16bf6"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </>
      ) : diagram === "tree" || diagram === "network" ? (
        <>
          <path
            d={
              diagram === "tree"
                ? "M260 24v35H140v44m120-44h120v44M260 59v44"
                : "M162 40 260 96 348 30 162 40 380 105 348 30"
            }
            stroke="#c9b2f8"
            fill="none"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          {(diagram === "tree"
            ? [
                [260, 24],
                [140, 101],
                [260, 101],
                [380, 101],
              ]
            : [
                [162, 40],
                [260, 96],
                [348, 30],
                [380, 105],
              ]
          ).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="23" fill={`url(#shade${i})`} />
          ))}
        </>
      ) : diagram === "custom" ? (
        <>
          <rect
            x="198"
            y="18"
            width="124"
            height="98"
            rx="24"
            transform="rotate(-9 260 66)"
            fill="url(#shade0)"
          />
          <text
            x="258"
            y="96"
            fontSize="88"
            textAnchor="middle"
            fill="white"
            fontWeight="800"
          >
            ?
          </text>
          <Rays x={345} y={29} />
          <circle cx="153" cy="90" r="14" fill="url(#shade1)" />
        </>
      ) : (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <Block key={i} x={89 + i * 70} y={34} color={i} />
          ))}
          {diagram === "search" && (
            <g
              fill="none"
              stroke="#573394"
              strokeWidth="9"
              strokeLinecap="round"
            >
              <circle cx="259" cy="62" r="48" fill="#ffffff42" />
              <path d="m293 96 27 25" />
            </g>
          )}
        </>
      )}
    </svg>
  );
}

export function Scene({
  kind,
}: {
  kind: "lobby" | "waiting" | "create" | "join" | "trophy";
}) {
  return (
    <svg viewBox="0 0 320 184" className={"scene " + kind} aria-hidden="true">
      <Paint />
      <ellipse cx="160" cy="170" rx="82" ry="8" fill="#eae1fd" />
      <g fill="url(#shade1)">
        <path d="M49 37q1 14 15 15-14 2-15 16-2-14-16-16 14-1 16-15Zm215 59q2 18 20 20-18 2-20 20-2-18-20-20 18-2 20-20Z" />
      </g>
      <circle cx="68" cy="122" r="7" fill="url(#shade2)" />
      <circle cx="267" cy="66" r="8" fill="url(#shade0)" />
      <g transform="translate(234 25) scale(.58)">
        <Rays x={0} y={0} />
      </g>
      {kind === "lobby" && (
        <g transform="rotate(-8 160 90)">
          <path
            d="m122 137-12 19m88-19 12 19"
            stroke="#613eb6"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M87 52Q80 4 137 14zm146 0Q240 4 183 14Z"
            fill="url(#shade1)"
          />
          <circle cx="160" cy="88" r="68" fill="url(#shade0)" />
          <circle cx="160" cy="88" r="54" fill="white" />
          <path
            d="M160 45v4m43 39h-4m-39 43v-4m-43-39h4"
            stroke="#bea6f6"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M160 60v28l24 13"
            stroke="#332052"
            fill="none"
            strokeLinecap="round"
            strokeWidth="8"
          />
          <circle cx="160" cy="88" r="7" fill="#9755ed" />
        </g>
      )}
      {kind === "waiting" && (
        <g transform="rotate(8 160 87)">
          <path
            d="M108 27q0 37 42 60-42 25-42 62h104q0-37-42-62 42-23 42-60Z"
            fill="url(#glass)"
            stroke="#d8bcff"
            strokeWidth="7"
          />
          <path
            d="M125 50h70q-3 12-35 33-32-21-35-33m5 87 30-18 30 18"
            fill="url(#shade1)"
          />
          <path
            d="M160 84v33"
            stroke="#ffcd41"
            strokeDasharray="3 4"
            strokeWidth="5"
          />
          <path
            d="M104 20h112m-112 135h112"
            stroke="url(#shade0)"
            strokeWidth="20"
            strokeLinecap="round"
          />
        </g>
      )}
      {kind === "create" && (
        <g transform="rotate(-9 159 90)">
          <rect
            x="94"
            y="17"
            width="124"
            height="147"
            rx="20"
            fill="url(#shade0)"
          />
          <rect x="105" y="29" width="102" height="123" rx="13" fill="white" />
          <rect
            x="127"
            y="9"
            width="59"
            height="33"
            rx="10"
            fill="url(#shade1)"
          />
          <path
            d="M122 64l6 7 13-15m-19 42 6 7 13-15m-19 40 6 7 13-15"
            stroke="#32cb65"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M156 64h34m-34 34h34m-34 32h34"
            stroke="#d5c6f7"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="210" cy="136" r="30" fill="url(#shade3)" />
          <path
            d="M197 136h26m-13-13v26"
            stroke="white"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>
      )}
      {kind === "join" && (
        <g transform="rotate(35 160 90)">
          <path d="M140 122q-4 24 20 53 24-29 20-53" fill="url(#shade1)" />
          <path
            d="M125 79q-25 16-24 62l35-11h48l35 11q0-45-24-62Z"
            fill="url(#shade2)"
          />
          <path d="M160 1Q103 57 133 130h54Q217 57 160 1" fill="url(#shade0)" />
          <circle
            cx="160"
            cy="73"
            r="20"
            fill="url(#shade4)"
            stroke="white"
            strokeWidth="8"
          />
        </g>
      )}
      {kind === "trophy" && (
        <>
          <path
            d="M109 42H76q2 50 47 50m88-50h33q-2 50-47 50"
            stroke="#ffb52a"
            strokeWidth="13"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M101 29h118q-4 78-49 84v22h23v15h-66v-15h23v-22q-45-6-49-84"
            fill="url(#shade1)"
          />
          <rect x="96" y="18" width="128" height="18" rx="9" fill="#ffc02d" />
          <path
            d="m160 43 8 16 18 3-13 13 3 18-16-9-16 9 3-18-13-13 18-3z"
            fill="white"
          />
          <rect
            x="119"
            y="140"
            width="82"
            height="23"
            rx="8"
            fill="url(#shade0)"
          />
        </>
      )}
    </svg>
  );
}

export function Avatar({ id }: { id: number }) {
  const hair = ["#36213e", "#29253c", "#513342", "#212032", "#522838"][id % 5];
  const skin = ["#f4b688", "#d58b60", "#ffcf9d", "#ae644b"][(id * 3) % 4];
  const color = colors[id % 5][1];
  return (
    <svg
      className="avatar"
      viewBox="0 0 48 48"
      aria-hidden="true"
      style={{ background: colors[id % 5][0] }}
    >
      {id % 2 === 0 && (
        <rect x="8" y="8" width="32" height="35" rx="15" fill={hair} />
      )}
      <ellipse cx="24" cy="51" rx="19" ry="15" fill={color} />
      <rect x="19" y="30" width="10" height="10" rx="4" fill={skin} />
      <rect x="11" y="9" width="26" height="27" rx="12" fill={skin} />
      <path
        d={
          id % 3 === 0
            ? "M10 24Q2 4 24 5t13 19l-4-10q-11 7-20 5Z"
            : "M10 22Q7 10 12 9q2-6 11-5 19-2 15 19L27 13Q18 21 10 22Z"
        }
        fill={hair}
      />
      <path
        d="M19 23v1m10-1v1"
        stroke="#292039"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M21 29q3 3 6 0"
        fill="none"
        stroke="#7c3b36"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
