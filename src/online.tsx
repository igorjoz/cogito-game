import "./storage";
import { useEffect, useRef, useState } from "react";
import type { Reply, Session } from "./rooms";
import type { GameAction } from "./engine";
const key = "cogito-room";
function lastRoom(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
export function useRoom(onPhase: (reply: Reply, a?: GameAction) => void) {
  const [snapshot, setSnapshot] = useState<Reply>(),
    [error, report] = useState(""),
    [busy, setBusy] = useState(false),
    [resume, remember] = useState(lastRoom);
  const inFlight = useRef<AbortController | null>(null),
    polling = useRef(false);
  function leave() {
    inFlight.current?.abort();
    inFlight.current = null;
    setSnapshot(undefined);
    setBusy(false);
    report("");
  }
  async function request(op: string, data: object = {}, move?: GameAction) {
    if (inFlight.current) {
      // A player's own request must not be lost to a background poll.
      if (op === "poll" || !polling.current) return;
      inFlight.current.abort();
    }
    const abort = new AbortController();
    inFlight.current = abort;
    polling.current = op === "poll";
    const timer = setTimeout(() => abort.abort(), 12000);
    setBusy(true);
    try {
      const result = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op, ...data, move }),
        signal: abort.signal,
      });
      const response = await result.json();
      if (!result.ok) throw Error(response.error || "Serwer odrzucił żądanie.");
      if (inFlight.current !== abort) return;
      const next = response as Reply;
      const id =
        next.phase === "finished"
          ? null
          : { code: next.code, token: next.token };
      remember(id);
      try {
        if (id) localStorage.setItem(key, JSON.stringify(id));
        else localStorage.removeItem(key);
      } catch {}
      report("");
      if (
        op !== "poll" ||
        snapshot?.phase !== next.phase ||
        snapshot.version !== next.version
      ) {
        setSnapshot(next);
        onPhase(next, move);
      }
    } catch (e) {
      if (inFlight.current === abort)
        report(
          e instanceof Error && e.name === "Error"
            ? e.message
            : "Brak połączenia. Spróbuj ponownie.",
        );
    } finally {
      clearTimeout(timer);
      if (inFlight.current === abort) {
        inFlight.current = null;
        setBusy(false);
      }
    }
  }
  const refresh = () => resume && request("poll", resume);
  useEffect(() => {
    if (!snapshot || snapshot.phase === "finished") return;
    // During one's own turn only a resignation can change the room.
    const t = setInterval(
      () => {
        if (!document.hidden) refresh();
      },
      snapshot.phase === "turn" ? 8000 : 3500,
    );
    return () => clearInterval(t);
  }, [snapshot]);
  return {
    snapshot,
    error,
    busy,
    resume,
    refresh,
    leave,
    request,
    play: (a: GameAction) =>
      request("move", { ...resume, version: snapshot?.version }, a),
    resign: () => resume && request("resign", resume),
  };
}
export function Waiting({
  reply,
  leave,
  resign,
}: {
  reply: Reply;
  leave: () => void;
  resign: () => void;
}) {
  const [copied, set] = useState(false);
  if (reply.phase === "wait" && reply.game)
    // The board stays visible behind this bar, from this player's side.
    return (
      <section className="playback waiting">
        <div role="status">
          <small>Pokój {reply.code}</small>
          <strong>Tura rywala</strong>
          <span>Plansza odświeży się po jego ruchach.</span>
        </div>
        <button onClick={resign}>Poddaj się</button>
        <button onClick={leave}>Menu główne</button>
      </section>
    );
  return (
    <section className="veil">
      <div className="panel">
        <small>Gra online</small>
        <h2>{reply.phase === "lobby" ? "Zaproś rywala" : "Tura rywala"}</h2>
        <p>
          {reply.phase === "lobby"
            ? "Przekaż drugiej osobie kod pokoju. Niech wybierze grę online i inny lud."
            : "Kiedy rywal zakończy turę, plansza otworzy się automatycznie."}
        </p>
        <strong className="roomCode">{reply.code}</strong>
        {reply.phase === "lobby" && (
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(reply.code);
                set(true);
              } catch {
                set(false);
              }
            }}
          >
            {copied ? "Skopiowano" : "Kopiuj kod"}
          </button>
        )}
        <p>
          Pokój wygasa po 24 godzinach bez ruchu. Wrócisz do niego w tej
          przeglądarce.
        </p>
        <button onClick={leave}>Menu główne</button>
      </div>
    </section>
  );
}
