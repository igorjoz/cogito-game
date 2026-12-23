import { world, ui, actions } from "./theme";
const series = (n: number) => Array.from({ length: n }, (_, i) => i);
export function Leader({ f }: { f: number }) {
  const skin = [
    "#edaa72",
    "#a86744",
    "#ffc790",
    "#c17a56",
    "#e7a16b",
    "#af6952",
  ][f];
  return (
    <svg className="portrait" viewBox="0 0 124 110" aria-hidden="true">
      <circle cx="62" cy="58" r="52" fill="currentColor" opacity=".14" />
      <path fill="currentColor" d="M16 103L28 80L55 70H69L96 80L108 103Z" />
      <path fill={world.ivory} d="M36 76L62 101L88 76L68 69H56Z" />
      <path
        fill={f === 2 ? "#844026" : "#393549"}
        d="M30 78V46Q31 12 62 12Q93 12 94 46V78L82 87L79 66H45L42 87Z"
      />
      <rect x="34" y="29" width="56" height="51" rx="22" fill={skin} />
      {[49, 75].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="55" rx="3" ry="5" fill="#222b3c" />
          <path stroke="#3a2a27" strokeWidth="3" d={`M${x - 6} 46h12`} />
        </g>
      ))}
      <path stroke="#7d392a" fill="none" strokeWidth="2" d="M56 67q6 5 12 0" />
      {f === 0 && (
        <>
          <path fill="#183765" d="M34 22H90V40H34Z" />
          <path fill="currentColor" d="M10 19L62 1L114 19L62 34Z" />
          <path
            stroke="#ebac2b"
            strokeWidth="4"
            fill="none"
            d="M62 15L99 24V52"
          />
          <path fill="white" d="M35 61L51 74L73 74L89 61L82 82L62 95L42 82Z" />
        </>
      )}
      {f === 1 && (
        <>
          <path fill="#efb44c" d="M29 40Q28 4 62 4Q96 4 95 40Z" />
          <path fill={world.wood} d="M30 26H94V38H30Z" />
          <ellipse cx="62" cy="37" rx="50" ry="7" fill="#ffd974" />
          <path
            fill="#372b26"
            d="M43 69L56 61L62 64L68 61L81 69L72 72L62 69L52 72Z"
          />
        </>
      )}
      {f === 2 && (
        <>
          <path fill="#844026" d="M30 51Q24 7 62 9Q98 8 93 47L62 26Z" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              transform={`translate(${33 + i * 11} ${35 - Math.sin(i * 0.62) * 15}) rotate(${i * 25 - 60})`}
              fill={i % 2 ? world.moss : world.pine}
              d="M0 5Q-16 -9 0 -21Q16 -9 0 5Z"
            />
          ))}
          <circle cx="85" cy="26" r="10" fill="#fa8a8b" />
          <circle cx="85" cy="26" r="5" fill="#ffe687" />
        </>
      )}
      {f === 3 && (
        <>
          <path
            fill="#c3b9eb"
            d="M28 52L15 25L33 29L29 6L53 17L70 0L75 14L103 6L95 24H114L94 50L83 32L61 40L55 29L38 38Z"
          />
          <path fill="#ffd966" d="M57 32L74 10L69 25L78 23L61 41L64 30Z" />
        </>
      )}
      {f === 4 && (
        <>
          <path fill="currentColor" d="M27 33Q62 -10 97 33V43H27Z" />
          <rect x="28" y="24" rx="8" width="68" height="22" fill="#263951" />
          {[48, 76].map((x) => (
            <circle key={x} cx={x} cy={35} r={11} fill="#7cf5eb" />
          ))}
        </>
      )}
      {f === 5 && (
        <>
          <path fill="currentColor" d="M25 42L64 0L98 42Z" />
          <path
            fill="#ffd765"
            d="M17 38H107V45H17ZM63 9L67 20L78 23L67 27L63 36L59 27L48 23L59 20Z"
          />
        </>
      )}
      {(f === 0 || f === 3) && (
        <g stroke="#223440" strokeWidth="3" fill="#b9f4ff55">
          <circle cx="49" cy="55" r="10" />
          <circle cx="75" cy="55" r="10" />
          <path d="M59 55h6" />
        </g>
      )}
    </svg>
  );
}
function Pine({ x, y, z = 1 }: { x: number; y: number; z?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${z})`}>
      <path fill="#496145" opacity=".42" d="M-9 0l44 -6 21 5 -51 6Z" />
      <path fill="#784636" d="M-5 0v-40h10V0Z" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${-i * 26}) scale(${1 - i * 0.17})`}>
          <path
            fill={[world.spruce, world.pine, world.leaf][i]}
            d="M0 -88L-33 -23L0 -12L33 -24Z"
          />
          <path fill="#083f42" opacity=".65" d="M0 -88V-12L33 -24Z" />
          <path fill={world.meadow} opacity=".7" d="M0 -88L-33 -23L-18 -26Z" />
        </g>
      ))}
    </g>
  );
}
export function Dome({ c = world.jade }: { c?: string }) {
  return (
    <g>
      <path fill="#34445a" d="M-7 0V-174H2V-1Z" />
      <path
        className="pennant"
        fill={ui.honey}
        d="M-3 -171Q23 -184 45 -167L74 -166L54 -152L66 -140Q26 -159 -3 -139Z"
      />
      <circle cy="-177" r="6" fill="#ffce55" />
      <path
        fill="#253952"
        d="M-113 4L-113 -47Q-107 -138 0 -138Q100 -138 113 -47V4Z"
      />
      <path
        fill={c}
        d="M-111 -44Q-105 -136 0 -136Q100 -136 111 -44Q0 -12 -111 -44Z"
      />
      <path
        fill="#80dfd2"
        opacity=".52"
        d="M-111 -44Q-105 -136 0 -136Q-61 -126 -60 -33Z"
      />
      <path
        fill={ui.ink}
        opacity=".61"
        d="M0 -136Q100 -136 111 -44L62 -33Q58 -119 0 -136Z"
      />
      <path
        d="M-65 -32Q-55 -130 0 -136Q56 -124 66 -32M0 -136V-28M-112 -45Q0 -12 112 -45"
        fill="none"
        stroke={ui.honey}
        strokeWidth="5"
      />
      <path fill={ui.ink} d="M21 -22L15 -119L49 -110L85 -30Z" />
      <path fill="#eb962b" d="M-119 -12Q0 24 119 -12V2Q0 38 -119 2Z" />
      <path fill="#ffd972" d="M-119 -12Q0 24 119 -12V-5Q0 30 -119 -5Z" />
      <g transform="translate(46 -61) rotate(-32)">
        <path fill="#9e5420" d="M0 -20H168V20H0Z" />
        <rect width="175" height="31" y="-19" fill="#f3a629" />
        <path fill="#ffdd70" d="M0 -16H165V-4H0Z" />
        {[9, 63, 128].map((x) => (
          <g key={x}>
            <rect x={x} y="-26" width="17" height="52" rx="4" fill={ui.ink} />
            <rect x={x} y="-25" width="5" height="50" fill="#efb741" />
          </g>
        ))}
        <rect x="142" y="-32" width="31" height="64" fill="#dd8123" />
        <rect x="142" y="-25" width="31" height="20" fill="#ffcf50" />
        <ellipse cx="173" rx="16" ry="33" fill="#ffdc69" />
        <ellipse cx="175" rx="12" ry="26" fill={ui.ink} />
        <ellipse cx="178" cy="-6" rx="7" ry="16" fill={world.deepWater} />
        <ellipse cx="180" cy="-11" rx="3" ry="8" fill="#c6ffff" />
        <path
          className="glint"
          fill="white"
          d="M181 -40L184 -23L196 -20L184 -17L181 -1L178 -17L165 -20L178 -23Z"
        />
      </g>
    </g>
  );
}
function Tower({ x, y, z = 1 }: { x: number; y: number; z?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${z})`}>
      <path fill="#516079" d="M-144 10V-13H144V10Q0 61 -144 10Z" />
      <path fill={ui.sand} d="M-133 -10V-46H133V-10Q0 36 -133 -10Z" />
      <path fill="#fff1c8" d="M-105 -42V-171H105V-42Q0 -7 -105 -42Z" />
      <path fill="#d0aa81" d="M25 -25V-166H105V-42Z" />
      <path fill="#937870" d="M79 -36V-155H105V-42Z" />
      {[-83, -48, 0, 48, 83].map((a) => (
        <g
          key={a}
          transform={`translate(${a} ${-30 - Math.abs(a) * 0.15}) scale(${a ? 0.74 : 1.55} 1)`}
        >
          <path fill="#dc9432" d="M-14 0V-63Q0 -98 14 -63V0Z" />
          <path fill={ui.ink} d="M-10 0V-62Q0 -89 10 -62V0Z" />
          <path fill="#56abac" d="M-8 -25V-62L0 -71V-25Z" />
        </g>
      ))}
      <path
        fill="#98725e"
        d="M-115 -145Q0 -105 115 -145V-130Q0 -90 -115 -130Z"
      />
      <path
        fill="#fff1c8"
        d="M-125 -161Q0 -120 125 -161V-140Q0 -99 -125 -140Z"
      />
      <path
        fill="#d69435"
        d="M-125 -143Q0 -102 125 -143V-136Q0 -95 -125 -136Z"
      />
      <g transform="translate(0 -164)">
        <Dome />
      </g>
      {series(5).map((i) => (
        <path
          key={i}
          fill={i % 2 ? "#a88a78" : "#ffdfaa"}
          d={`M${-35 - i * 4} ${-26 + 13 * i}h${70 + i * 8}l4 13h-${78 + 8 * i}Z`}
        />
      ))}
    </g>
  );
}
export function Island() {
  const edge = [
    [43, 508],
    [101, 517],
    [146, 565],
    [204, 555],
    [252, 596],
    [311, 591],
    [378, 631],
    [463, 618],
    [560, 643],
    [636, 600],
    [692, 594],
    [732, 552],
    [824, 517],
    [900, 495],
  ];
  return (
    <svg className="island" viewBox="0 0 900 820" aria-hidden="true">
      <path
        fill={world.meadow}
        d="M43 508L140 421L315 379L502 354L723 403L900 379V581L548 655L273 618Z"
      />
      <path
        fill={world.leaf}
        d="M122 482L362 421L477 491L588 468L900 420V539L493 602Z"
      />
      <path
        fill={world.spring}
        d="M200 537L440 474L589 532L824 517L622 605L408 626Z"
      />
      <path
        fill="#eac06d"
        d="M529 477L579 485L469 540L523 586L422 640L378 631L463 578L412 541Z"
      />
      {edge.slice(1).map(([x, y], i) => {
        const [a, b] = edge[i],
          h = 750 + 34 * Math.sin(i * 17);
        return (
          <g key={i}>
            <path
              fill={[world.bedrock, "#a48c78", "#575771", "#887772"][i % 4]}
              d={`M${a} ${b - 3}L${x} ${y - 3}V${h}H${a}Z`}
            />
            <path
              fill="#33475b"
              opacity=".67"
              d={`M${a} ${b}L${x} ${y + 76}V${h}H${a}Z`}
            />
            <path
              fill="#38644b"
              d={`M${a} ${b}L${x} ${y}v27l-21 7L${a} ${b + 19}Z`}
            />
            <path
              fill={i % 2 ? world.sage : world.meadow}
              d={`M${a} ${b - 6}L${x} ${y - 6}v14l-32 10L${a} ${b + 10}Z`}
            />
            <path
              fill={world.foam}
              opacity=".7"
              d={`M${a - 30} ${h}h${x - a + 60}l-24 5h-44Z`}
            />
          </g>
        );
      })}
      <path
        fill={world.water}
        d="M358 430L270 492L300 527L183 548L242 597L246 762H308L311 591L255 557L353 531L311 496L386 439Z"
      />
      <path
        fill={world.foam}
        d="M242 592L286 594L276 753H242ZM297 596L311 591L307 759H296Z"
      />
      <path
        fill="#f1ffff"
        className="fall"
        d="M244 588L256 594L253 742H244ZM270 607H275L271 692Z"
      />
      {series(12).map((i) => (
        <circle
          key={i}
          cx={221 + i * 10}
          cy={755 + 7 * Math.cos(i * 2)}
          r={10 + (i % 4) * 3}
          fill="#e2ffff"
        />
      ))}
      {[
        [120, 489, 0.9],
        [166, 464, 1.35],
        [203, 459, 1],
        [336, 427, 1.3],
        [694, 427, 1.7],
        [736, 442, 1],
        [806, 436, 2],
        [859, 424, 1.25],
      ].map(([x, y, z]) => (
        <Pine key={x} {...{ x, y, z }} />
      ))}
      <Tower x={293} y={461} z={0.52} />
      <Tower x={505} y={475} z={1.16} />
      <Tower x={697} y={514} z={0.43} />
      {[
        [99, 496, 0.53],
        [210, 526, 0.76],
        [162, 536, 0.45],
        [375, 579, 0.58],
        [623, 580, 1],
        [688, 561, 0.62],
        [777, 506, 1.45],
        [851, 468, 0.86],
        [575, 608, 0.56],
      ].map(([x, y, z]) => (
        <Pine key={x} {...{ x, y, z }} />
      ))}
      {series(52).map((i) => (
        <path
          key={i}
          transform={`translate(${313 + ((i * 7) % 295)} ${550 + ((i * 23) % 47)})`}
          fill={i % 2 ? "#fffac9" : ui.honey}
          d="M0 0l4 -6 3 6 -4 3Z"
        />
      ))}
    </svg>
  );
}
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="air" x2="0" y2="1">
            <stop stopColor={world.lagoon} />
            <stop offset=".35" stopColor={world.sky} />
            <stop offset=".68" stopColor={world.ivory} />
            <stop offset=".681" stopColor={world.lagoon} />
            <stop offset="1" stopColor={world.deepWater} />
          </linearGradient>
        </defs>
        <path fill="url(#air)" d="M0 0H1440V900H0Z" />
        {[
          [0, 274, 1.1],
          [244, 412, 1.6],
          [580, 393, 0.86],
          [1370, 276, 1.25],
          [873, 320, 0.5],
          [735, 122, 0.35],
          [80, 118, 0.35],
        ].map(([x, y, z]) => (
          <g
            key={x}
            transform={`translate(${x} ${y}) scale(${z})`}
            fill={ui.vanilla}
            opacity=".79"
          >
            <path d="M-252 0Q-239 -23 -190 -24Q-163 -91 -109 -73C-76 -206 78 -176 85 -85Q148 -113 169 -38Q228 -39 248 0Z" />
            <path d="M-149 12H271L217 20H-115Z" />
          </g>
        ))}
        {series(12).map((i) => {
          const x = i * 149 - 80,
            h = 130 + Math.cos(i * 13.8) * 55 + Math.abs(i - 4) * 16;
          return (
            <g key={x} transform={`translate(${x} 615) scale(1 ${h / 200})`}>
              <path fill={world.mistLight} d="M-229 0L0 -200L193 0Z" />
              <path fill={world.mistEdge} d="M0 -200L193 0H28L-16 -84Z" />
              <path
                fill="#f5fffb"
                d="M-103 -110L0 -200L73 -124L31 -141L10 -116L-10 -148L-43 -119L-48 -135Z"
              />
            </g>
          );
        })}
        <path
          fill="#488a96"
          d="M0 500L244 593L329 552L480 609L716 526L1010 610L1440 463V623H0Z"
        />
        <path
          fill={ui.teal}
          d="M0 544L127 575L271 629H0ZM1440 510L510 632H1440Z"
        />
        {series(160).map((i) => (
          <rect
            key={i}
            x={(i * 349) % 1440}
            y={636 + ((i * 71) % 268)}
            rx="3"
            width={9 + ((i * 13) % 76)}
            height={2 + (i % 4)}
            fill={world.foam}
            opacity={0.12 + (i % 5) * 0.08}
          />
        ))}
        <g className="boat" transform="translate(519 830)">
          <path fill={world.wood} d="M-41 -8H41L26 5H-23Z" />
          <path stroke="#63371e" strokeWidth="4" d="M0 -8V-88" />
          <path fill="#fffbda" d="M-5 -81V-14H-38ZM5 -65L35 -15H5Z" />
          <path fill="#e97635" d="M0 -89L22 -83L0 -77Z" />
        </g>
        {[
          [606, 202],
          [660, 157],
          [730, 219],
          [1270, 184],
          [1321, 139],
        ].map(([x, y]) => (
          <path
            className="bird"
            key={x}
            stroke="#2d5768"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
            d={`M${x} ${y}q13 -2 19 9q1 -13 14 -17`}
          />
        ))}
      </svg>
      <svg className="balloon" viewBox="0 0 120 160" aria-hidden="true">
        <g stroke="#654226" strokeWidth="2" fill="none">
          <path d="M42 106L51 139H69L78 106M54 109L58 137M66 109L62 137" />
        </g>
        <path fill={ui.caramel} d="M47 135H73L70 153H50Z" />
        <path fill={ui.honey} d="M46 133H74V139H46Z" />
        <path fill={ui.ink} d="M60 4C-8 4 -8 75 40 112H80C128 75 128 4 60 4" />
        <path fill={actions.selected} d="M60 4C7 8 15 79 46 112H74C105 79 113 8 60 4" />
        <path fill="#da5335" d="M60 4C26 9 32 78 52 112H68C88 78 94 9 60 4" />
        <path fill={world.ivory} d="M60 4Q45 21 58 112H62Q75 21 60 4" />
        <path
          fill={ui.danger}
          opacity=".22"
          d="M60 4C128 4 128 75 80 112H58Q97 45 60 4"
        />
        <path fill={ui.honey} d="M39 106H81L75 115H45Z" />
      </svg>
      <Island />
      <svg className="trees" viewBox="0 0 1440 900" preserveAspectRatio="none">
        {[
          [0, 906, 3.8],
          [73, 913, 2.4],
          [164, 951, 1.9],
          [242, 945, 1.2],
          [1215, 984, 1.8],
          [1305, 932, 1.9],
          [1375, 953, 3.3],
          [1450, 904, 4.2],
        ].map(([x, y, z]) => (
          <Pine key={x} {...{ x, y, z }} />
        ))}
      </svg>
    </div>
  );
}
