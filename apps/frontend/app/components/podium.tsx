import mascot from "~/assets/live-quiz.svg?no-inline";

export function Podium() {
  return (
    <svg
      className="home-podium"
      viewBox="0 0 640 488"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <path id="glint" d="M0-18Q2-3 14 0Q2 3 0 18Q-2 3-14 0Q-2-3 0-18Z" />
        <g id="cheer">
          <path
            fill="white"
            d="M-14 12Q-28 1-24-9Q-22-14-16-12Q-24-27-17-30Q-12-33-6-21L-6-31C-6-40 6-40 6-30L6-21Q12-32 18-28Q23-25 16-10C29-14 30-3 20 5L12 14Z"
          />
          <path d="M-16-12-11-6M16-10Q4-8 4 2" />
          <rect x="-15" y="10" width="30" height="10" rx="5" fill="#fff" />
        </g>
        <path
          id="shoe"
          d="M0 0C-17-6-32 1-35 10Q-37 17-29 17H6C12 17 13 5 8 1Z"
          fill="#1d1927"
        />
        <g id="fist" fill="white">
          <path d="M-12 9Q-20 3-16-10Q-14-15-9-12Q-5-19 0-14Q7-17 10-10Q18-10 16-1Q16 6 10 10Z" />
          <path
            d="M-9-12V-6M0-14V-8M10-10Q0-6 5 2"
            fill="none"
            strokeWidth="3"
          />
          <rect x="-12" y="8" width="24" height="9" rx="4.5" />
        </g>
        <g id="eye">
          <ellipse fill="white" rx="13" ry="18" />
          <ellipse
            cx="4"
            cy="-2"
            fill="#1d1927"
            rx="6.5"
            ry="10"
            stroke="none"
          />
        </g>
      </defs>

      <g
        stroke="#1d1927"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="4"
      >
        {/* Confetti */}
        <g strokeWidth="3.5" fill="#ffda54">
          <use
            href="#glint"
            transform="translate(67 109) rotate(-9) scale(1.2)"
          />
          <use
            href="#glint"
            transform="translate(536 86) rotate(12) scale(1.25)"
          />
          <use
            href="#glint"
            transform="translate(608 354) rotate(10) scale(.9)"
          />
          <use href="#glint" transform="translate(28 332) scale(.75)" />
        </g>
        <g strokeWidth="7">
          <path stroke="#ff769f" d="M69 39l10 10M499 184l8-12M388 41l9-14" />
          <path stroke="#6a3ee8" d="M28 152l7-7M557 177l10 6M592 407l10 12" />
          <path stroke="#25bc95" d="M246 41l7-14M618 192l9-10M54 289l-8 8" />
        </g>
        <g stroke="none">
          <circle cx="92" cy="165" r="6" fill="#ffbd27" />
          <circle cx="206" cy="71" r="5.5" fill="#fe8ab7" />
          <circle cx="313" cy="28" r="5.5" fill="#ffbd27" />
          <circle cx="488" cy="41" r="6" fill="#25bc95" />
          <circle cx="591" cy="132" r="6" fill="#ff689f" />
          <circle cx="49" cy="396" r="5" fill="#9065f3" />
        </g>
        <path
          d="M562 48q10 6 17-3t18-1t16-2M34 74l-9-11m19-3-4-13M107 121l-11 7m20 4-8 11m357-77 3-13m10 21 11-9"
          strokeWidth="3.6"
        />
        <path
          d="M523 137q-25-8-17-18c9-11 22 6 1 20q-14 10-29 8"
          stroke="#925afa"
          strokeWidth="4.5"
        />
        <path d="m166 156 8 8 7-10 9 8" stroke="#17ad88" />

        {/* The three podiums share one baseline. */}
        <ellipse
          cx="322"
          cy="457"
          rx="298"
          ry="20"
          fill="#e7dff5"
          stroke="none"
        />
        <path d="M28 459h581" />
        <path d="M65 459v-89q0-16 16-16h167v105Z" fill="#ffa7c6" />
        <path d="M392 459v-82h166q16 0 16 16v66Z" fill="#78e6cb" />
        <path
          d="M75 377q0-13 13-13h35m293 23h123"
          stroke="white"
          strokeOpacity=".65"
          strokeWidth="5"
        />
        <path
          d="M205 356h27v101h-27zM409 379h22v78h-22z"
          fill="#372447"
          opacity=".14"
          stroke="none"
        />
        <path d="M228 459V307q0-17 17-17h150q17 0 17 17v152Z" fill="#ffdb55" />
        <path
          d="M239 315q0-14 14-14h40m11 0h12"
          stroke="#fff4b9"
          strokeWidth="6"
        />
        <path d="M231 445h178v12H231Z" stroke="none" fill="#ffbb36" />
        <g fill="#fff">
          <path d="M127 399c1-12 10-21 24-21 14 0 23 8 23 20 0 10-10 18-22 25h21v13h-46v-11c14-11 30-19 30-27 0-8-13-9-14 2Z" />
          <path d="M287 347l28-19h19v70h18v18h-65v-18h22v-43l-14 9Z" />
          <path
            d="M471 405q4-14 22-14c22 0 26 20 13 26 16 6 10 28-13 28-12 0-21-5-23-16l14-3c2 10 17 8 17 2q0-6-15-5v-10c9 0 13-1 13-5 0-6-11-7-14 1Z"
            strokeWidth="3.6"
          />
        </g>
        <path
          d="m267 351-10-9m12 30-14 1m108-15 12-9m-9 23 11 2"
          strokeWidth="4.5"
        />

        {/* Winner, with a raised cup */}
        <g strokeWidth="9">
          <path d="M284 235q-15 21-5 45m76-43q25 20 11 42M250 180Q184 198 163 128M394 167Q438 166 441 106" />
        </g>
        <use href="#shoe" transform="translate(278 272)" />
        <use href="#shoe" transform="translate(366 272) scale(-1 1)" />
        <use href="#cheer" transform="translate(444 99) rotate(17)" />
        <g transform="translate(140 31) rotate(-15)">
          <path
            d="M-32 9H-52Q-53 45-20 45M32 9H52Q53 45 20 45"
            strokeWidth="13"
          />
          <path
            d="M-32 9H-52Q-53 45-20 45M32 9H52Q53 45 20 45"
            strokeWidth="5.5"
            stroke="#ffca32"
          />
          <path fill="#ffbf23" d="M-5 46Q-4 76-18 77H18Q4 76 5 46Z" />
          <path fill="#ffda41" d="M-36 0H36C36 37 23 58 0 58S-36 37-36 0Z" />
          <path d="M28 9Q24 49-5 55Q31 58 34 9" fill="#ffb421" stroke="none" />
          <path d="M-26 12q1 15 7 23" stroke="#fff3b5" strokeWidth="6" />
          <rect x="-40" width="80" y="-5" height="11" rx="5.5" fill="#ffdf51" />
          <path
            d="M0 14l5 10 11 1-8 8 2 11L0 39l-10 5 2-11-8-8 11-1Z"
            fill="white"
            strokeWidth="3.2"
          />
          <rect x="-22" y="75" width="44" height="13" rx="4" fill="#ffb92f" />
          <path
            fill="white"
            d="M-14 94Q-22 84-17 81Q-14 78-9 83Q-9 73-1 78Q3 72 10 79Q18 76 18 88C24 95 20 105 14 108L-4 112Q-10 108-14 94Z"
          />
          <path
            d="M-9 83q2 13 9 6m-1-11q2 12 7 10m12 0q-12-1-12 8"
            strokeWidth="3"
          />
          <rect x="-8" y="105" width="28" height="9" rx="4" fill="#fff" />
        </g>
        <image href={mascot} x="215" y="53" width="211" height="211" />

        {/* Runner-up */}
        <path
          d="M121 295q-14 24-2 51m44-52q24 21 14 51M96 268Q33 274 27 229M182 265Q225 278 230 237"
          strokeWidth="8"
        />
        <use
          href="#cheer"
          transform="translate(27 219) rotate(-24) scale(.86)"
        />
        <use
          href="#fist"
          transform="translate(231 226) rotate(12) scale(.84)"
        />
        <use href="#shoe" transform="translate(118 338) scale(.88)" />
        <use href="#shoe" transform="translate(179 338) scale(-.88 .88)" />
        <g transform="rotate(-10 142 253)">
          <rect
            x="79"
            y="192"
            width="125"
            height="124"
            rx="32"
            fill="#ff96bd"
          />
          <path d="M90 226q0-22 23-23" stroke="#ffcde4" strokeWidth="6" />
          <g strokeWidth="3.4">
            <use href="#eye" x="139" y="243" />
            <use href="#eye" x="166" y="243" />
            <path d="M132 271q20 22 42-2" />
            <path d="M117 260h4m62 0h4" stroke="#f06294" strokeWidth="7" />
          </g>
        </g>

        {/* Third place */}
        <path
          d="M469 331q-21 16-9 36m52-35q15 18 10 35m13-60q64 7 63-48M442 291Q411 281 414 252"
          strokeWidth="8"
        />
        <use
          href="#cheer"
          transform="translate(598 245) rotate(21) scale(.89)"
        />
        <use
          href="#fist"
          transform="translate(414 241) rotate(-8) scale(-.84 .84)"
        />
        <use href="#shoe" transform="translate(461 361) scale(.88)" />
        <use href="#shoe" transform="translate(523 361) scale(-.88 .88)" />
        <g transform="rotate(8 490 275)">
          <path
            d="M420 301c0-50 25-91 69-91s70 41 70 91q0 39-36 39h-67q-36 0-36-39Z"
            fill="#63debd"
          />
          <path d="M521 231q12 8 18 23" stroke="#a9ffe0" strokeWidth="6" />
          <path d="M443 264q11-22 23-2m17 0q12-21 24 2" strokeWidth="6" />
          <path d="M452 279q22 5 45 0c-4 36-41 35-45 0Z" fill="#1d1927" />
          <path
            d="M462 297q11-12 24 0-11 11-24 0Z"
            stroke="none"
            fill="#ff91ba"
          />
          <path d="M436 278h5m68 0h6" stroke="#ffa3a9" strokeWidth="8" />
        </g>
      </g>
    </svg>
  );
}
