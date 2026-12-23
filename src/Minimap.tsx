import { RefObject } from "react";
import { cells, GameState, getPlayerView } from "./engine";
import { factions } from "./data";

export function Minimap({
  s,
  outline,
  jump,
}: {
  s: GameState;
  outline: RefObject<SVGPolygonElement | null>;
  jump: (i: number) => void;
}) {
  const v = getPlayerView(s);
  const color = (p: number) =>
    p < 0 ? "#fff1c8" : factions[s.players[p].f][2];
  return (
    <svg
      className="mini"
      viewBox="0 0 110 110"
      role="img"
      aria-label="Minimapa. Dotknij pola, aby przesunąć kamerę."
      onClick={(e) => {
        const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
          e.currentTarget.getScreenCTM()!.inverse(),
        );
        if (pt.x >= 0 && pt.y >= 0 && pt.x < 110 && pt.y < 110)
          jump(Math.floor(pt.x / 10) + 11 * Math.floor(pt.y / 10));
      }}
    >
      {cells.map((i) => {
        const known = v.seen.includes(i),
          lit = v.view.includes(i),
          t = v.towns.find((x) => x.i === i),
          u = v.units.find((x) => x.i === i);
        const fill =
          (
            {
              w: "#69adca",
              m: "#998b86",
              f: "#428069",
              "*": "#ffd06e",
            } as Record<string, string>
          )[s.board[i]] ?? "#a5ce8b";
        return (
          <g
            key={i}
            transform={
              "translate(" +
              ((i % 11) * 10 + 5) +
              " " +
              (Math.floor(i / 11) * 10 + 5) +
              ")"
            }
          >
            <rect
              x="-5"
              y="-5"
              width="10"
              height="10"
              fill={known ? fill : "#b2ccca"}
              opacity={lit ? 1 : known ? 0.62 : 0.22}
            />
            {t && (
              <rect
                x="-4"
                y="-4"
                width="8"
                height="8"
                fill={color(t.p)}
                stroke={lit ? "#fff" : "#c3c4b8"}
                strokeDasharray={lit ? undefined : "2 1"}
              />
            )}
            {i === 60 && (
              <path
                d="M0 -5 1 -2 5 -1 2 1 3 5 0 3 -3 5 -2 1 -5 -1 -1 -2Z"
                fill="#ffdb5b"
                stroke="#483428"
              />
            )}
            {u && (
              <circle
                r="3.1"
                stroke={u.p === s.p ? "white" : "#321321"}
                strokeWidth="1.4"
                fill={color(u.p)}
              />
            )}
          </g>
        );
      })}
      <polygon
        ref={outline}
        fill="#ffffff15"
        stroke="#fff9cd"
        strokeWidth="1.4"
      />
    </svg>
  );
}
