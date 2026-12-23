import "./storage";
import { create } from "zustand";
const defaults = {
  music: 32,
  effects: 65,
  ambient: 20,
  sound: true,
  motion: true,
  follow: true,
  cycle: true,
  idle: true,
  numbers: true,
  shake: false,
  quality: 2,
  speed: 1,
};
export type Options = typeof defaults;
const key = "cogito-settings-1";
function load() {
  const values = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    for (const [k, v] of Object.entries(defaults)) {
      const value = saved[k];
      if (
        typeof value === typeof v &&
        (typeof v === "boolean" ||
          (k === "speed"
            ? [0, 1, 2].includes(value)
            : Number.isInteger(value) &&
              value >= 0 &&
              value <= (k === "quality" ? 2 : 100)))
      )
        Object.assign(values, { [k]: value });
    }
  } catch {}
  return values;
}
export const useOptions = create<Options>(() => load());
export function update(values: Partial<Options>) {
  useOptions.setState(values);
  try {
    localStorage.setItem(key, JSON.stringify(useOptions.getState()));
  } catch {}
}
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function Settings() {
  const o = useOptions();
  return (
    <div className="preferences">
      <h2>Ustawienia</h2>
      {(["music", "effects", "ambient"] as const).map((k, i) => (
        <label key={k}>
          {["Muzyka", "Efekty", "Otoczenie"][i]}
          <input
            type="range"
            min="0"
            max="100"
            value={o[k]}
            onChange={(e) => update({ [k]: +e.target.value })}
          />
          <output>{o[k]}%</output>
        </label>
      ))}
      <label>
        Jakość grafiki
        <select
          value={o.quality}
          onChange={(e) => update({ quality: +e.target.value })}
        >
          <option value="0">Niska</option>
          <option value="1">Średnia</option>
          <option value="2">Wysoka</option>
        </select>
      </label>
      <label>
        Tura bota
        <select
          value={o.speed}
          onChange={(e) => update({ speed: +e.target.value })}
        >
          <option value="0">Pomiń</option>
          <option value="1">1×</option>
          <option value="2">2×</option>
        </select>
      </label>
      {(
        [
          "sound",
          "motion",
          "cycle",
          "follow",
          "numbers",
          "idle",
          "shake",
        ] as const
      ).map((k, i) => (
        <label key={k}>
          {
            [
              "Dźwięk",
              "Animacje mapy",
              "Cykl dnia i nocy",
              "Śledzenie rywala",
              "Liczby obrażeń i leczenia",
              "Animacje bezczynności",
              "Wstrząsy kamery",
            ][i]
          }
          <input
            type="checkbox"
            checked={o[k]}
            onChange={(e) => update({ [k]: e.target.checked })}
          />
        </label>
      ))}
      <small>
        {reduced.matches ? "System ogranicza ruch. " : ""}Zmiany obowiązują od
        razu.
      </small>
      <button onClick={() => update(defaults)}>Przywróć domyślne</button>
    </div>
  );
}
