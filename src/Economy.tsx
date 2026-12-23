import { ui } from "./theme";
import { useState } from "react";
import {
  Gem,
  Leaf,
  Landmark,
  Check,
  Lock,
  FlaskConical,
  Compass,
  Shield,
  Lightbulb,
  Coins,
  ArrowRight,
} from "lucide-react";
import {
  resources,
  resourceAt,
  coords,
  tech,
  branches,
  prerequisites,
  terrain,
} from "./data";
import {
  GameAction,
  GameState,
  Town,
  buildCost,
  tradeValue,
  built,
  price,
  owner,
  cells,
  mineCost,
  pendingGrant,
  revenue,
  townIncome,
  income,
} from "./engine";
type PanelProps = {
  s: GameState;
  actions: GameAction[];
  run: (a: GameAction) => void;
};
export function Resource({ t }: { t: number }) {
  const Icon = t === 0 ? Gem : Leaf;
  return (
    <Icon
      size={18}
      color={t === 0 ? ui.umber : ui.teal}
      fill={resources[t].color}
    />
  );
}
export function Grant({
  a,
  actions,
  run,
}: Pick<PanelProps, "actions" | "run"> & { a: Town }) {
  return (
    <section className="grant">
      <b>
        Premia za poziom {a.grants.length + 2} • {coords(a.i)}
      </b>
      <em>
        Wybierz jedną nagrodę. Stały dochód przechodzi na nowego właściciela
        akademii.
      </em>
      <div>
        {actions
          .filter((x) => x.k === "grant" && x.i === a.i)
          .map((x) => (
            <button key={x.j} onClick={() => run(x)}>
              {x.j === 0 ? "+3 PW teraz" : "+1 PW co turę"}
            </button>
          ))}
      </div>
    </section>
  );
}
export function Economy({ s, actions, run }: PanelProps) {
  const p = s.p,
    v = s.players[p];
  return (
    <>
      <h2>Gospodarka</h2>
      <div className="balance">
        <Lightbulb />
        {v.pw} PW <span>+{income(s, p)} PW na turę</span>
      </div>
      <div className="supplies">
        {resources.map((r, t) => {
          const deal = actions.find((a) => a.k === "trade" && a.i === t);
          return (
            <div key={t}>
              <b>
                <Resource t={t} />
                {t ? "Próbki" : "Kryształy"} × {v.stock[t]}
              </b>
              <em>
                {r.building} •{" "}
                {t === 0 && v.tech.includes(10) ? "+2 PW co turę" : r.effect}
              </em>
              <button disabled={!deal} onClick={() => run(deal!)}>
                Wymień 1 za {tradeValue(s, t)} PW
              </button>
            </div>
          );
        })}
      </div>
      <p>
        Wydobądź dwa złoża, aby podnieść poziom akademii. Budowa na wydobytym
        polu kosztuje {buildCost} PW i 1 surowiec tego samego rodzaju.
      </p>
      {s.towns
        .filter((a) => a.p === p)
        .map((a) => {
          const rev = revenue(s, a);
          return (
            <section key={a.i} className="ledger">
              <div className="ledgerTitle">
                <Landmark />
                {a.capital ? "Stolica" : "Akademia"} {coords(a.i)}{" "}
                <span>+{townIncome(s, a)} PW</span>
              </div>
              <em>
                Poziom {a.level} {a.level < 3 && "• Rozwój " + a.xp + "/2"} •
                Podstawa {rev.base}
                {rev.grants > 0 && " • Premie +" + rev.grants}
                {rev.lab > 0 && " • Laboratorium +" + rev.lab}
                {rev.automation > 0 && " • Automatyzacja +1"}
              </em>
              {pendingGrant(a) && <Grant a={a} actions={actions} run={run} />}
              <div className="sites">
                {cells
                  .filter((i) => s.board[i] === "*" && owner(s, i) === a)
                  .map((i) => {
                    const t = resourceAt(i),
                      r = resources[t],
                      mined = s.mined.includes(i),
                      complete = a.sites.includes(i),
                      blocked = mined && built(a, t);
                    const action = actions.find(
                      (x) => x.k === (mined ? "build" : "mine") && x.i === i,
                    );
                    return (
                      <button
                        key={i}
                        disabled={!action}
                        onClick={() => run(action!)}
                      >
                        <Resource t={t} />
                        <div>
                          {coords(i)} •{" "}
                          {complete
                            ? r.building
                            : mined
                              ? "Po wydobyciu"
                              : r.name}
                          <em>
                            {complete
                              ? "Działa"
                              : blocked
                                ? "Limit budynków"
                                : !mined
                                  ? "Wydobądź za " + mineCost(s) + " PW"
                                  : !v.stock[t]
                                    ? "Brak surowca"
                                    : "Zbuduj " +
                                      r.building.toLowerCase() +
                                      " • " +
                                      buildCost +
                                      " PW"}
                          </em>
                        </div>
                        {complete ? <Check size={16} /> : null}
                      </button>
                    );
                  })}
              </div>
            </section>
          );
        })}
    </>
  );
}
export function Research({ s, actions, run }: PanelProps) {
  const [branch, set] = useState(0),
    v = s.players[s.p],
    b = branches[branch];
  return (
    <>
      <h2>Badania</h2>
      <div className="balance">
        <Lightbulb />
        {v.pw} PW{" "}
        <span>
          Odkrycia {v.tech.length}/{tech.length}
        </span>
      </div>
      <nav className="departments">
        {branches.map((b, n) => {
          const Icon = [Compass, Coins, Shield, FlaskConical][n];
          return (
            <button key={n} aria-pressed={branch === n} onClick={() => set(n)}>
              <Icon />
              {b.name}
              <em>{b.ids.filter((i) => v.tech.includes(i)).length}/4</em>
            </button>
          );
        })}
      </nav>
      <div className="tree">
        {b.ids.map((i, n) => {
          const [name, desc] = tech[i],
            done = v.tech.includes(i),
            a = actions.find((q) => q.k === "study" && q.i === i),
            missing = prerequisites[i].filter((t) => !v.tech.includes(t));
          const Icon = done ? Check : missing.length ? Lock : FlaskConical;
          return (
            <button
              key={i}
              className={done ? "learned" : ""}
              disabled={!a}
              onClick={() => run(a!)}
            >
              <Icon size={21} />
              <div>
                <small>
                  {b.name} {["I", "II", "II", "III"][n]}
                </small>
                <b>{name}</b>
                <em>{desc}</em>
                {!done &&
                  (missing.length ? (
                    <em>
                      Wymaga • {missing.map((t) => tech[t][0]).join(" + ")}
                    </em>
                  ) : !a ? (
                    <em>Brakuje {price(s, i) - v.pw} PW</em>
                  ) : null)}
              </div>
              <span>{done ? "Gotowe" : price(s, i) + " PW"}</span>
            </button>
          );
        })}
      </div>
      <p>
        Po pierwszym odkryciu wybierz dowolną z dwóch ścieżek. Ostatnie badanie
        wymaga obu.
        {v.f === 0 && !s.studied && " Ceny uwzględniają zniżkę Matematyków."}
      </p>
    </>
  );
}
