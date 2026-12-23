import "./storage";
import { ui, actions as actionColors, themeStyle } from "./theme";
import { createRoot } from "react-dom/client";
import { lazy, Suspense, useState, useEffect } from "react";
import { create } from "zustand";
import {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Play,
  BookOpen,
  Users,
  Clock3,
  ArrowLeft,
  ArrowRight,
  Pi,
  Globe2,
  Leaf,
  Atom,
  X,
  Lightbulb,
  Flag,
  FlaskConical,
  Landmark,
  Menu,
  Check,
  Telescope,
  RotateCcw,
  Swords,
  Lock,
  ChevronRight,
  Shield,
  ScanFace,
  Trophy,
  Orbit,
} from "lucide-react";
import "@fontsource/fraunces/latin-800.css";
import "@fontsource/fraunces/latin-ext-800.css";
import "@fontsource/nunito-sans/latin-800.css";
import "@fontsource/nunito-sans/latin-ext-800.css";
import "@fontsource/nunito-sans/latin-600.css";
import "@fontsource/nunito-sans/latin-ext-600.css";
import { Sky, Leader } from "./Art";
import {
  GameState,
  GameAction,
  applyAction,
  resign,
  createGame,
  getLegalActions,
  getPlayerView,
  unit,
  town,
  owner,
  hp,
  forecast,
  score,
  income,
  round,
  mineCost,
  hireCost,
  restoreGame,
  buildCost,
  speed,
  strength,
  built,
  pendingGrant,
  townIncome,
} from "./engine";
import { Economy, Research, Resource, Grant } from "./Economy";
import {
  types,
  tech,
  terrain,
  names,
  factions,
  resources,
  resourceAt,
} from "./data";
import styles from "./ui.module.css";
const Board = lazy(() => import("./Diorama"));
const key = "cogito-v1";
function read() {
  try {
    const s = JSON.parse(localStorage.getItem(key) || "null");
    if (s?.winner === null && s.players.length === 2) {
      restoreGame(s);
      getLegalActions(s);
      return s as GameState;
    }
  } catch {}
  return null;
}
const useGame = create<{
  game: GameState | null;
  save: (s: GameState) => void;
  error: boolean;
}>((set) => ({
  game: read(),
  error: false,
  save: (game) => {
    try {
      localStorage.setItem(key, JSON.stringify(game));
      set({ game, error: false });
    } catch {
      set({ game, error: true });
    }
  },
}));
import { useRoom, Waiting } from "./online";
import { botSequence, Step } from "./playback";
import { Settings, useOptions, update, reduced } from "./settings";
import { cue, music, unlock } from "./audio";
import { Settings2 } from "lucide-react";
const icons = [Pi, Globe2, Leaf, Atom, FlaskConical, Orbit];
function Badge({ f }: { f: number }) {
  const Icon = icons[f];
  return (
    <span className="badge" style={{ background: factions[f][2] }}>
      <Icon />
    </span>
  );
}
function Compass() {
  return (
    <svg className="compass" viewBox="-145 -50 290 100" aria-hidden="true">
      <path
        stroke={ui.umber}
        strokeWidth="2"
        fill="none"
        d="M-137 0H-42M42 0H137M-112 6H-52M52 6H112"
      />
      {[-138, -48, 48, 138].map((x) => (
        <path key={x} fill={ui.caramel} d={`M${x} -5l5 5 -5 5 -5 -5Z`} />
      ))}
      <circle r="32" fill={ui.vanilla} stroke={ui.ink} strokeWidth="2" />
      <circle r="28" fill="none" stroke="#be8635" strokeWidth="2" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 45}) scale(${i % 2 ? 0.61 : 1})`}>
          <path fill={ui.ink} d="M-10 -10L0 -47L10 -10L0 0Z" />
          <path fill={ui.honey} d="M0 -47L10 -10L0 0Z" />
        </g>
      ))}
      <circle
        r="6"
        fill={actionColors.selected}
        stroke={ui.umber}
        strokeWidth="2"
      />
    </svg>
  );
}
function App() {
  const options = useOptions(),
    sound = options.sound;
  const [queue, queueSteps] = useState<Step[]>([]);
  const [report, setReport] = useState<string[]>([]);
  const step = queue[0];
  const { game, save, error } = useGame();
  const [code, setCode] = useState("");
  const online = useRoom((reply, action) => {
    if (reply.phase === "turn" && action && reply.game)
      afterAction(action, reply.game);
    // The opponent moved: the board updates, open windows stay open.
    else if (reply.phase === "wait" && screen === "wait") return;
    else
      change(
        reply.phase === "turn"
          ? "play"
          : reply.phase === "finished"
            ? "result"
            : "wait",
      );
  });
  const remote = online.snapshot,
    s = step?.s ?? remote?.game ?? game!;
  const preview = (i: number, j: number) =>
    remote?.hits?.[i + "-" + j] ?? forecast(s, i, j);
  const [screen, go] = useState("home"),
    [mode, setMode] = useState("local"),
    [randomMap, setRandomMap] = useState(false),
    [modal, open] = useState(""),
    [picks, pick] = useState<number[]>([]),
    [f, choose] = useState(0),
    [sel, select] = useState(-1),
    [pending, ask] = useState<GameAction>(),
    [last, record] = useState<GameAction>(),
    [focus, pan] = useState<{ i: number }>(),
    [total, countSteps] = useState(0),
    [full, expand] = useState(false);
  const close = () => open("");
  function finishPlayback() {
    queueSteps([]);
    go(game?.winner === null ? "brief" : "result");
  }
  function advance(current: Step) {
    if (current !== step) return;
    if (queue.length === 1) finishPlayback();
    else queueSteps(queue.slice(1));
  }
  function change(page: string) {
    if (page === "home") online.leave();
    pan(undefined);
    record(undefined);
    select(-1);
    close();
    go(page);
  }
  function start() {
    setMode("local");
    setRandomMap(false);
    choose(0);
    pick([]);
    change("pick");
  }
  function launch(a: number, b: number) {
    const replay = screen === "result";
    const bot = replay ? s.bot : mode === "solo",
      seed = replay
        ? s.seed
        : randomMap
          ? Math.floor(Math.random() * 999999) + 1
          : 0;
    save(
      createGame({
        ...(bot || Math.random() < 0.5
          ? { first: a, second: b }
          : { first: b, second: a }),
        seed,
        bot,
      }),
    );
    change(bot ? "play" : "pass");
  }
  function run(a: GameAction) {
    if (remote) {
      online.play(a);
      return;
    }
    const next = applyAction(s, a);
    if (next.bot && next.winner === null && next.p === 1) {
      const { steps, result } = botSequence(next);
      save(result);
      setReport(
        [...new Set(steps.map((t) => t.label))].map((l) => {
          const n = steps.filter((t) => t.label === l).length;
          return l + (n > 1 ? " × " + n : "");
        }),
      );
      if (steps.length && options.motion && options.speed && !reduced.matches) {
        countSteps(steps.length);
        queueSteps(steps);
        change("replay");
      } else change(result.winner === null ? "brief" : "result");
      return;
    }
    save(next);
    afterAction(a, next);
  }
  function afterAction(a: GameAction, next: GameState) {
    record(a);
    if (
      !options.motion ||
      reduced.matches ||
      !["move", "attack", "heal", "hire", "take", "build", "mine"].includes(a.k)
    )
      cue(a.k);
    if (a.k === "end") change(next.winner === null ? "pass" : "result");
    else if (modal === "economy") return;
    else if (a.k === "mine" && pendingGrant(owner(next, a.i)!)) {
      select(a.i);
      open("reward");
    } else if (a.k !== "study") {
      close();
      select(a.k === "move" ? a.j : a.i);
    }
  }
  const p = s?.p,
    v = s?.players[p],
    fac = v?.f,
    actions = screen === "play" ? (remote?.actions ?? getLegalActions(s)) : [];
  function find(k: GameAction["k"], i = sel, j = -1) {
    return actions.find((a) => a.k === k && a.i === i && a.j === j);
  }
  function tap(i: number) {
    const a = actions.find(
      (a) =>
        a.i === sel && a.j === i && ["move", "attack", "heal"].includes(a.k),
    );
    if (a?.k === "attack") {
      ask(a);
      open("attack");
    } else if (a) run(a);
    else select(i === sel ? -1 : i);
  }
  const view = screen === "play" ? getPlayerView(s) : undefined,
    u = view?.units.find((x) => x.i === sel),
    city = view?.towns.find((x) => x.i === sel),
    lit = view?.view.includes(sel),
    known = view?.seen.includes(sel);
  const army = u && types[u.t],
    mine = find("mine"),
    build = find("build"),
    deposit = lit && s.board[sel] === "*" ? owner(s, sel) : undefined,
    rt = resourceAt(sel),
    res = resources[rt],
    take = find("take");
  const home = screen === "home",
    playing = screen === "play";
  const watching = screen === "wait" && !!remote?.game;
  const board = playing || !!step || screen === "brief" || watching;
  const victory = remote
    ? s?.winner === remote.seat
    : s?.winner === 0 || ((s?.winner ?? -1) >= 0 && !s?.bot);
  function giveUp() {
    if (remote) online.resign();
    else {
      save(resign(s, s.bot ? 0 : s.p));
      change("result");
    }
  }
  useEffect(() => {
    const won = victory;
    music(
      screen === "result"
        ? won
          ? "win"
          : "loss"
        : modal === "study" || modal === "economy"
          ? "study"
          : board
            ? round(s) >= 10
              ? "late"
              : "explore"
            : "menu",
    );
  }, [screen, modal, s?.turn]);
  useEffect(() => {
    if (screen === "result") cue(victory ? "win" : "loss");
    if (screen === "brief")
      cue(
        s.hold === 1 &&
          getPlayerView(s).units.some((x) => x.i === 60 && x.p === 1)
          ? "warning"
          : "end",
      );
  }, [screen]);
  function factionName(n: number) {
    return factions[s.players[n].f][0];
  }
  const holder = playing ? view?.units.find((x) => x.i === 60)?.p : undefined;
  const end = find("end", -1);
  const ready = [
    ...new Set(
      actions
        .filter((a) => ["move", "attack", "heal", "take"].includes(a.k))
        .map((a) => a.i),
    ),
  ];
  function cycle() {
    if (!ready.length) return;
    const i = ready[(ready.indexOf(sel) + 1) % ready.length];
    select(i);
    pan({ i });
  }
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (step && e.code === "Space") {
        e.preventDefault();
        finishPlayback();
        return;
      }
      if (e.key === "Escape") {
        if (modal) close();
        else if (playing && sel >= 0) select(-1);
        else if (playing) open("menu");
      }
      if (
        playing &&
        !modal &&
        e.key.toLowerCase() === "n" &&
        !e.ctrlKey &&
        !e.metaKey
      )
        cycle();
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
  return (
    <main
      className={styles.app}
      style={themeStyle}
      onClickCapture={(e) => {
        unlock();
        if (sound && (e.target as Element).closest("button")) cue("click");
      }}
    >
      {!board && <Sky />}
      {online.error && (
        <div className="neterror" role="alert">
          {online.error}
          {remote && <button onClick={() => online.refresh()}>Odśwież</button>}
        </div>
      )}
      {screen === "wait" && remote && !watching && (
        <Waiting
          reply={remote}
          leave={() => change("home")}
          resign={() => open("resign")}
        />
      )}
      {home && (
        <>
          <div className="tools">
            <button title="Ustawienia" onClick={() => open("settings")}>
              <Settings2 />
            </button>
            <button
              title={sound ? "Wyłącz dźwięk" : "Włącz dźwięk"}
              onClick={() => update({ sound: !sound })}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            {document.fullscreenEnabled && (
              <button
                title="Pełny ekran"
                onClick={async () => {
                  if (document.fullscreenElement)
                    await document.exitFullscreen();
                  else await document.documentElement.requestFullscreen();
                  expand(!!document.fullscreenElement);
                }}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
          </div>
          <section className="home">
            <Compass />
            <h1>Cogito</h1>
            <div className="subtitle">Strategia turowa</div>
            <div className="choices">
              {game && s.winner === null && (
                <button
                  className="primary"
                  onClick={() => change(s.bot ? "play" : "pass")}
                >
                  <RotateCcw />
                  Kontynuuj
                </button>
              )}
              <button
                className={game && s.winner === null ? "" : "primary"}
                onClick={() =>
                  game && s.winner === null ? open("replace") : start()
                }
              >
                <Play fill="currentColor" />
                Nowa gra
              </button>
              <button
                onClick={() => {
                  start();
                  setMode("online");
                  setCode("");
                }}
              >
                <Globe2 />
                Gra online
              </button>
              <button onClick={() => open("help")}>
                <BookOpen />
                Jak grać?
              </button>
            </div>
            <div className="meta">
              <Users />
              1–2 graczy <span>◆</span>
              <Clock3 />
              10–15 min
            </div>
          </section>
        </>
      )}
      {screen === "pick" && (
        <section className="veil">
          <div className="panel wide">
            <button
              className="back"
              onClick={() =>
                picks.length ? (choose(picks[0]), pick([])) : change("home")
              }
            >
              Wróć
            </button>
            <small>
              {mode === "online"
                ? "Gra online"
                : picks.length
                  ? mode === "solo"
                    ? "Komputer"
                    : "Gracz 2"
                  : "Gracz 1"}
            </small>
            <h2>
              {picks.length && mode === "solo"
                ? "Wybierz rywala"
                : "Wybierz swój lud"}
            </h2>
            {mode === "online" && (
              <div className="join">
                {online.resume && (
                  <button
                    disabled={online.busy}
                    onClick={() => online.refresh()}
                  >
                    Wznów pokój {online.resume.code}
                  </button>
                )}
                <input
                  value={code}
                  aria-label="Kod pokoju"
                  placeholder="Kod pokoju rywala"
                  maxLength={10}
                  onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
                />
                {!code && (
                  <button
                    aria-pressed={randomMap}
                    onClick={() => setRandomMap(!randomMap)}
                  >
                    Mapa {randomMap ? "losowa" : "klasyczna"}
                  </button>
                )}
                <em>
                  {code
                    ? "Dołączysz do istniejącego pokoju."
                    : "Zostaw pole puste, aby utworzyć pokój."}{" "}
                  {online.resume && "Nowy pokój zastąpi zapis online."}
                </em>
              </div>
            )}
            {mode !== "online" && !picks.length && (
              <div className="settings">
                <div>
                  {[
                    ["local", "Dwie osoby"],
                    ["solo", "Komputer"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      aria-pressed={mode === value}
                      onClick={() => setMode(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  aria-pressed={randomMap}
                  onClick={() => setRandomMap(!randomMap)}
                >
                  Mapa {randomMap ? "losowa" : "klasyczna"}
                </button>
              </div>
            )}
            <div className="cards">
              {factions.map(([name, group, color], i) => (
                <button
                  aria-pressed={f === i}
                  disabled={picks.includes(i)}
                  style={{ borderColor: f === i ? color : undefined, color }}
                  key={name}
                  onClick={() => choose(i)}
                >
                  <Leader f={i} />
                  {name}
                  <em>{picks.includes(i) ? "Gracz 1" : group}</em>
                </button>
              ))}
            </div>
            <h3>{factions[f][3]}</h3>
            <p>{factions[f][4]}</p>
            <p>
              <b>{types[f + 3].name}</b> • {types[f + 3].desc}
            </p>
            <button
              className="primary"
              disabled={online.busy}
              onClick={() =>
                mode === "online"
                  ? online.request(code ? "join" : "create", {
                      code,
                      f,
                      random: randomMap,
                    })
                  : picks.length
                    ? launch(picks[0], f)
                    : (pick([f]), choose(f === 0 ? 1 : 0))
              }
            >
              {mode === "online"
                ? code
                  ? "Dołącz"
                  : "Utwórz pokój"
                : picks.length
                  ? "Rozpocznij mecz"
                  : "Dalej"}
            </button>
          </div>
        </section>
      )}
      {screen === "brief" && (
        <section className="veil">
          <div className="panel">
            <small>Runda {round(s)} z 12</small>
            <h2>Twoja tura</h2>
            {report.length > 0 && (
              <div className="recap">{report.join(" · ")}</div>
            )}
            <p>
              Komputer zakończył ruch. Masz {v.pw} PW i {score(s, p)} punktów.
            </p>
            <button className="primary" onClick={() => change("play")}>
              Graj dalej
            </button>
            <button onClick={() => change("home")}>Menu główne</button>
          </div>
        </section>
      )}
      {screen === "pass" && (
        <section className="veil">
          <div className="panel">
            <small>Runda {round(s)} z 12</small>
            <h2>Przekaż urządzenie</h2>
            <div style={{ color: factions[fac][2] }}>
              <Leader f={fac} />
            </div>
            <h3>{factionName(p)}</h3>
            <p>
              {factions[fac][5]} • {factions[fac][1]}
            </p>
            <button className="primary" onClick={() => change("play")}>
              Rozpocznij turę
            </button>
            <button onClick={() => change("home")}>Menu główne</button>
          </div>
        </section>
      )}
      {screen === "result" && (
        <section className="veil">
          <div className="panel">
            <small>
              {s.resigned !== undefined
                ? factionName(s.resigned) + " poddają mecz"
                : s.hold === 2
                  ? "Zdobycie Obserwatorium"
                  : "Koniec 12. rundy"}
            </small>
            <h2>
              {s.winner === -1
                ? "Remis"
                : "Wygrywają " + factionName(s.winner!) + "!"}
            </h2>
            {s.players.map((a, i) => (
              <div className="row" key={i}>
                <Badge f={a.f} />
                <div>
                  {factionName(i)}
                  <em>
                    Akademie {s.towns.filter((t) => t.p === i).length} • Badania{" "}
                    {a.tech.length} • PŻ{" "}
                    {s.units.reduce((n, x) => n + (x.p === i ? x.h : 0), 0)}
                  </em>
                </div>
                <b>{score(s, i)} pkt</b>
              </div>
            ))}
            <button
              className="primary"
              onClick={() => {
                if (remote) {
                  online.leave();
                  setCode("");
                  setMode("online");
                  pick([]);
                  change("pick");
                } else launch(s.players[0].f, s.players[1].f);
              }}
            >
              {remote ? "Nowy pokój" : "Rewanż"}
            </button>
            <button onClick={() => change("home")}>Menu główne</button>
          </div>
        </section>
      )}
      {board && (
        <>
          <header className="hud" inert={!playing}>
            <button title="Menu" onClick={() => open("menu")}>
              <Menu />
            </button>
            <Badge f={fac} />
            <b>{factionName(p)}</b>
            <button
              className="wallet"
              aria-label="Gospodarka"
              title="Gospodarka i surowce"
              onClick={() => open("economy")}
            >
              <Lightbulb />
              {v.pw} (+{income(s, p)}){" "}
              <span>
                <Resource t={0} />
                {v.stock[0]} <Resource t={1} />
                {v.stock[1]}
              </span>
            </button>
            <span title="Runda">
              <Flag />
              {round(s)}/12
            </span>
            <span className="points" title="Punkty zwycięstwa">
              <Trophy />
              {score(s, p)} pkt
            </span>
          </header>
          <div className="map">
            <Suspense fallback="Ładowanie mapy…">
              <Board
                s={s}
                selected={sel}
                actions={actions}
                tap={playing ? tap : () => {}}
                step={step}
                advance={advance}
                blocked={!!modal || screen === "brief"}
                options={options}
                focus={focus}
                last={step?.action ?? last}
              />
            </Suspense>
            {watching && (
              <Waiting
                reply={remote!}
                leave={() => change("home")}
                resign={() => open("resign")}
              />
            )}
            {step && (
              <section className="playback">
                <div role="status">
                  <small>
                    {factionName(1)} · {total - queue.length + 1}/{total}
                  </small>
                  <strong>{step.label}</strong>
                  <progress value={total - queue.length + 1} max={total} />
                </div>
                <button
                  onClick={() => update({ speed: options.speed === 2 ? 1 : 2 })}
                  title="Zmień tempo"
                >
                  {options.speed}×
                </button>
                <button onClick={finishPlayback}>Pomiń</button>
              </section>
            )}
            {playing && (
              <>
                <button className="status" onClick={() => open("help")}>
                  <Telescope />
                  {holder === undefined
                    ? "Wielkie Obserwatorium"
                    : factionName(holder)}{" "}
                  • {holder === undefined ? 0 : s.hold}/2
                </button>
                {error && (
                  <em className="warning">Zapis lokalny niedostępny</em>
                )}
                <button
                  className="cycle"
                  disabled={!ready.length}
                  onClick={cycle}
                  aria-label="Następna jednostka"
                  title="Następna jednostka (N)"
                >
                  <ScanFace />
                  <span>{ready.length ? "Do ruchu" : "Brak akcji"}</span>{" "}
                  {ready.length}
                </button>
                {sel < 0 && s.turn < 2 && (
                  <div className="hint">
                    Wybierz Badacza lub dotknij żarówki, aby zarządzać
                    gospodarką.
                  </div>
                )}
                {sel >= 0 && (
                  <div className="info" key={sel} role="status">
                    <button
                      className="close"
                      title="Zamknij"
                      onClick={() => select(-1)}
                    >
                      <X />
                    </button>
                    <b>
                      <span className="coord">
                        {String.fromCharCode(65 + (sel % 11))}
                        {Math.floor(sel / 11) + 1}
                      </span>
                      {city
                        ? (city.capital ? "Stolica" : "Akademia") +
                          " • " +
                          (city.p < 0 ? "Neutralna" : factionName(city.p))
                        : sel === 60
                          ? "Obserwatorium"
                          : known
                            ? s.board[sel] === "*" &&
                              lit &&
                              s.mined.includes(sel)
                              ? deposit?.sites.includes(sel)
                                ? res.building
                                : "Po wydobyciu"
                              : s.board[sel] === "*"
                                ? res.name
                                : names[s.board[sel]]
                            : "Nieodkryty teren"}
                    </b>
                    {city && lit && (
                      <em>
                        Poziom {city.level}{" "}
                        {city.level < 3 && "• Rozwój " + city.xp + "/2"}{" "}
                        {city.p === p &&
                          " • +" + townIncome(s, city) + " PW na turę"}
                      </em>
                    )}
                    {army && u && (
                      <>
                        <div>
                          {army.name} • ♥ {u.h}/{hp(s, u)} • Atak{" "}
                          {strength(s, u.p, u.t)} • Obrona {army.d} • Zasięg{" "}
                          {army.r} • Ruch{" "}
                          {u.moved || u.done ? 0 : speed(s, u.p, u.t)}
                        </div>
                        <em>
                          {u.p !== p
                            ? "Jednostka rywala"
                            : u.done
                              ? "Akcje zakończone"
                              : u.moved
                                ? city && city.p !== p
                                  ? "Przejmij na początku kolejnej tury"
                                  : actions.some(
                                        (a) => a.i === sel && a.k === "attack",
                                      )
                                    ? "Po ruchu wybierz cel ataku"
                                    : actions.some(
                                          (a) => a.i === sel && a.k === "heal",
                                        )
                                      ? "Po ruchu możesz uleczyć sojusznika"
                                      : "Po ruchu • Brak celów w zasięgu"
                                : "Wybierz oznaczone pole ruchu lub cel"}
                        </em>
                      </>
                    )}
                    {city?.p === p && pendingGrant(city) && (
                      <button onClick={() => open("economy")}>
                        Wybierz premię
                      </button>
                    )}
                    {mine && (
                      <>
                        <em>+1 do rozwoju i 1 surowiec • {res.building}</em>
                        <button onClick={() => run(mine)}>
                          <Resource t={rt} />
                          Wydobądź • {mineCost(s)} PW
                        </button>
                      </>
                    )}
                    {deposit?.p === p && s.mined.includes(sel) && (
                      <>
                        <em>
                          {deposit.sites.includes(sel)
                            ? rt === 0 && v.tech.includes(10)
                              ? "+2 PW co turę"
                              : res.effect
                            : built(deposit, rt)
                              ? "Ten budynek już działa w akademii."
                              : res.building +
                                " • " +
                                (rt === 0 && v.tech.includes(10)
                                  ? "+2 PW co turę"
                                  : res.effect)}
                        </em>
                        {!built(deposit, rt) && (
                          <button disabled={!build} onClick={() => run(build!)}>
                            Zbuduj • {buildCost} PW + 1 <Resource t={rt} />
                          </button>
                        )}
                      </>
                    )}
                    {known && s.board[sel] === "m" && !v.tech.includes(0) && (
                      <em>Wejście wymaga Geodezji</em>
                    )}
                    {known && s.board[sel] === "f" && (
                      <em>Ruch {v.tech.includes(8) ? 1 : 2} • Obrona +1</em>
                    )}
                    {sel === 60 && (
                      <em>Utrzymaj pole przez dwie pełne rundy.</em>
                    )}
                    {city?.p === p && u && <em>Opuść pole, by rekrutować.</em>}
                    {lit &&
                      known &&
                      s.board[sel] === "*" &&
                      !mine &&
                      !s.mined.includes(sel) && (
                        <em>
                          {owner(s, sel)?.p === p
                            ? "Potrzebujesz " + mineCost(s) + " PW"
                            : "Poza twoim terytorium"}
                        </em>
                      )}
                    {take && (
                      <button onClick={() => run(take)}>
                        Przejmij akademię
                      </button>
                    )}
                    {city?.p === p && !u && (
                      <button onClick={() => open("hire")}>Rekrutuj</button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          <footer inert={!playing} hidden={watching}>
            <button onClick={() => open("study")}>
              <FlaskConical />
              Badania
            </button>
            <button onClick={() => open("towns")}>
              <Landmark />
              Akademie
            </button>
            <button className="primary" onClick={() => open("end")}>
              Zakończ turę
            </button>
          </footer>
        </>
      )}
      {modal && (
        <section
          className="veil"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            className={
              modal === "study" || modal === "economy"
                ? "panel research"
                : "panel"
            }
            role="dialog"
            aria-modal="true"
          >
            <button className="close" title="Zamknij" onClick={close}>
              <X />
            </button>
            {modal === "settings" && <Settings />}
            {modal === "menu" && (
              <>
                <h2>Przerwa</h2>
                <button onClick={() => open("settings")}>Ustawienia</button>
                <small>
                  {remote
                    ? "Pokój " + remote.code
                    : (s.bot ? "Komputer" : "Dwie osoby") +
                      " • " +
                      (s.seed ? "Mapa " + s.seed : "Mapa klasyczna")}
                </small>
                <p>
                  {factions[fac][3]} • {factions[fac][4]}
                </p>
                <button className="primary" onClick={close}>
                  Wróć do gry
                </button>
                <button onClick={() => open("help")}>Jak grać?</button>
                {playing && (
                  <button onClick={() => open("resign")}>Poddaj się</button>
                )}
                <button onClick={() => change("home")}>Menu główne</button>
              </>
            )}
            {modal === "resign" && s?.winner === null && (
              <>
                <h2>Poddać mecz?</h2>
                <p>
                  {remote
                    ? "Rywal wygra, a pokój zostanie zamknięty."
                    : s.bot
                      ? "Komputer wygra ten mecz."
                      : factionName(s.p) +
                        " oddają zwycięstwo. Zapis meczu się zakończy."}
                </p>
                <button className="primary" onClick={giveUp}>
                  Poddaj się
                </button>
                <button onClick={close}>Graj dalej</button>
              </>
            )}
            {modal === "replace" && (
              <>
                <h2>Nowy mecz?</h2>
                <p>Rozpoczęcie meczu zastąpi zapis trwającej gry.</p>
                <button onClick={start}>Wybierz ludy</button>
              </>
            )}
            {modal === "end" && end && (
              <>
                <h2>Zakończyć turę?</h2>
                {!!ready.length && (
                  <p>Jednostki z dostępną akcją • {ready.length}</p>
                )}
                <p>
                  {s.turn === 23
                    ? "Nastąpi podliczenie punktów."
                    : remote
                      ? "Teraz zagra rywal."
                      : s.bot
                        ? "Komputer wykona swoją turę."
                        : "Następny lud przejmie urządzenie."}
                </p>
                <button className="primary" onClick={() => run(end)}>
                  Potwierdź
                  <Check />
                </button>
              </>
            )}
            {modal === "attack" && pending && (
              <>
                <h2>Atak</h2>
                <div className="duel">
                  {[pending.i, pending.j].map((i, n) => {
                    const x = unit(s, i)!,
                      damage = preview(pending.i, pending.j)[1 - n];
                    return (
                      <div key={i}>
                        <Badge f={s.players[x.p].f} />
                        <b>{types[x.t].name}</b>
                        <progress
                          value={Math.max(0, x.h - damage)}
                          max={hp(s, x)}
                        />
                        <span>
                          {x.h} → {Math.max(0, x.h - damage)} PŻ
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p>
                  Obrażenia • {preview(pending.i, pending.j)[0]}
                  <br />
                  Kontratak • {preview(pending.i, pending.j)[1]}
                </p>
                <button className="primary" onClick={() => run(pending)}>
                  <Swords />
                  Atakuj
                </button>
              </>
            )}
            {modal === "towns" && (
              <>
                <h2>Akademie</h2>
                <p>
                  {score(s, p)} pkt • Dochód {income(s, p)} PW
                </p>
                <button onClick={() => open("economy")}>
                  Surowce i inwestycje
                </button>
                {s.towns
                  .filter((a) => a.p === p)
                  .map((a) => (
                    <button
                      key={a.i}
                      className="row"
                      onClick={() => {
                        select(a.i);
                        pan({ i: a.i });
                        open(unit(s, a.i) ? "" : "hire");
                      }}
                    >
                      <Landmark />
                      <div>
                        {a.capital ? "Stolica" : "Akademia"} •{" "}
                        {String.fromCharCode(65 + (a.i % 11))}
                        {Math.floor(a.i / 11) + 1}
                        <em>
                          Poziom {a.level} •{" "}
                          {unit(s, a.i) ? "Pole zajęte" : "Rekrutuj"}
                        </em>
                      </div>
                    </button>
                  ))}
              </>
            )}
            {modal === "hire" && (
              <>
                <h2>Rekrutacja</h2>
                <p>Wiedza • {v.pw} PW</p>
                {[0, 1, 2, 3 + fac].map((t) => {
                  const a = find("hire", sel, t),
                    x = types[t];
                  return (
                    <button
                      className="row"
                      key={t}
                      disabled={!a}
                      onClick={() => run(a!)}
                    >
                      <Shield />
                      <div>
                        {x.name}
                        <em>
                          ♥ {x.h + 3 * Number(t >= 3 && v.tech.includes(7))} •
                          Atak {strength(s, p, t)} • Obrona {x.d} • Ruch{" "}
                          {speed(s, p, t)}
                          <br />
                          {t >= 2 && !v.tech.includes(t === 2 ? 4 : 6)
                            ? "Wymaga • " + tech[t === 2 ? 4 : 6][0]
                            : x.desc}
                        </em>
                      </div>
                      {hireCost(s, t)} PW
                    </button>
                  );
                })}
              </>
            )}
            {modal === "economy" && (
              <Economy s={s} actions={actions} run={run} />
            )}
            {modal === "reward" && deposit && (
              <>
                <h2>Awans akademii</h2>
                <Grant a={deposit} actions={actions} run={run} />
              </>
            )}
            {modal === "study" && (
              <Research s={s} actions={actions} run={run} />
            )}
            {modal === "help" && (
              <>
                <h2>Jak grać?</h2>
                <article>
                  <h3>Mapa i kamera</h3>H pokazuje stolicę, O Obserwatorium, F
                  wybrane pole. Poruszaj kamerą klawiszami WASD, obracaj Q i E.
                  M przełącza minimapę. T pokazuje zasięg ataku widocznych
                  wrogów. Wybierz rywala, aby sprawdzić tylko jego zasięg.
                  Szacunek po ruchu korzysta ze znanego terenu i bazowych
                  statystyk. Spacja pomija turę bota.
                  <h3>Wybór trybu</h3>W „Nowej grze” wybierz dwie osoby przy
                  jednym urządzeniu lub komputer. Kliknij nazwę mapy, aby
                  przełączyć teren. W grze online gospodarz tworzy pokój i
                  przekazuje kod znajomemu, który wybiera inny lud. Gospodarz
                  zaczyna. Gra automatycznie zapisuje miejsce w ostatnim pokoju
                  w tej przeglądarce.
                  <h3>01 • Cel wyprawy</h3>Utrzymaj środkowe Obserwatorium do
                  początku dwóch kolejnych własnych tur. Utrata pola zeruje
                  postęp. Po 12 rundach wygrywa lud z największą liczbą punktów.
                  <h3>02 • Ruch i walka</h3>Dotknij pola pod jednostką, potem
                  świecącej kropki. Przeciągaj mapę i powiększaj ją dwoma
                  palcami lub kółkiem myszy. Zakrzywiona strzałka obraca mapę o
                  90°. Przycisk z liczbą jednostek lub klawisz N przenosi do
                  kolejnej dostępnej jednostki. Escape zamyka okno lub cofa
                  wybór. Las i góra kosztują 2 ruchu. Las daje +1 obrony. Góry
                  wymagają Geodezji. Widoczne pola wyznaczają granicę ruchu.
                  <p>
                    Po ruchu dotknij czerwonego pola, żeby sprawdzić wynik
                    ataku. Obrońca w zasięgu odpowie połową obrażeń, jeśli
                    przeżyje. Symbiont leczy po dotknięciu rannego sojusznika
                    obok.
                  </p>
                  <h3>03 • Rozwój</h3>Zejdź ze stolicy i dotknij jej ponownie,
                  by rekrutować. Nowe jednostki ruszą w kolejnej turze. Stań na
                  akademii do początku swojej tury i wybierz „Przejmij”. Stolic
                  nie można zająć.
                  <p>
                    Dotknij żarówki w górnym pasku. Wydobycie kryształu lub
                    próbki daje 1 punkt rozwoju. Co dwa złoża akademia awansuje
                    i zyskuje 1 PW na turę. Dodatkowo wybierz 3 PW od razu lub
                    jeszcze 1 PW na turę.
                  </p>
                  <p>
                    Wymień surowiec na wiedzę albo wydaj go i 2 PW na budowę na
                    wydobytym polu. Laboratorium daje 1 PW na turę. Ogród leczy
                    własne jednostki na terenie akademii o 2 PŻ na początku
                    tury. Każda akademia może mieć po jednym z tych budynków.
                    Przy przejęciu zachowuje budynki i stałe premie.
                  </p>
                  <p>
                    Każda z czterech gałęzi badań ma dwa niezależne odkrycia
                    pośrednie. Poznaj oba, aby odblokować ostatnie badanie.
                  </p>
                  <h3>04 • Punktacja</h3>Akademia lub stolica daje 10 pkt, każdy
                  kolejny poziom 5, badanie 4, a Obserwatorium 10. Remis
                  rozstrzygają badania, potem suma zdrowia. Przy dalszej
                  równości mecz kończy się remisem.
                </article>
                <button className="primary" onClick={close}>
                  Rozumiem
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
