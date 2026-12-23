import { world, ui, actions, factions as factionPalette } from "./theme";
import * as T from "three";
import { terrain, factions, resourceAt } from "./data";
import { GameState, getPlayerView, owner, Unit, Town } from "./engine";

export const position = (i: number) =>
  new T.Vector3((i % 11) - 5, 0, Math.floor(i / 11) - 5);
const gold = ui.honey,
  ivory = world.ivory,
  ink = ui.ink,
  brass = world.brass,
  jade = world.jade;
const grassColors = [world.meadow, world.spring, world.sage, world.moss];
const fogColors = [world.mist, world.mistDark, world.mistLight];
const random = (i: number) => Math.abs(Math.sin(i * 12.98 + 3) * 431.45) % 1;
export const factionColor = (f: number) =>
  factionPalette[f]?.model ?? world.wood;

export const academyStage = (town: Town) =>
  Math.min(5, town.level + town.sites.length);
export function modelKit() {
  const geometry = {
    box: new T.BoxGeometry(),
    rock: new T.DodecahedronGeometry(0.5),
    gem: new T.OctahedronGeometry(0.5),
    cone: new T.ConeGeometry(0.5, 1, 7),
    tower: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    ball: new T.SphereGeometry(0.5, 12, 8),
    ring: new T.TorusGeometry(0.45, 0.05, 6, 24),
    roof: new T.ConeGeometry(0.5, 1, 4),
  };
  const materials = new Map<string, T.MeshStandardMaterial>();
  const motion: { o: T.Object3D; kind: string; base: number }[] = [];
  function part(
    parent: T.Object3D,
    k: keyof typeof geometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    let m = materials.get(c);
    if (!m) {
      m = new T.MeshStandardMaterial({
        color: c,
        flatShading: true,
        roughness: 0.82,
      });
      materials.set(c, m);
    }
    const o = new T.Mesh(geometry[k], m);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function shadow(g: T.Object3D, x: number, z: number, w: number) {
    part(
      g,
      "tower",
      world.shadow,
      x + 0.04,
      0.009,
      z - 0.02,
      w,
      0.012,
      w * 0.81,
    );
  }
  function pine(g: T.Object3D, x: number, z: number, size: number) {
    const t = group(g, x, 0, z);
    t.scale.setScalar(size);
    shadow(t, 0, 0, 0.49);
    part(t, "tower", world.wood, 0, 0.15, 0, 0.095, 0.29);
    for (let k = 0; k < 3; k++)
      part(
        t,
        "cone",
        [world.spruce, world.pine, world.leaf][k],
        0,
        0.31 + k * 0.155,
        0,
        0.47 - k * 0.078,
        0.42,
      ).rotation.y = k;
  }
  function flag(g: T.Object3D, c: string) {
    part(g, "tower", ink, 0, 0.3, 0, 0.024, 0.6);
    part(g, "ball", gold, 0, 0.62, 0, 0.058);
    const cloth = group(g, 0, 0.515, 0);
    part(cloth, "box", c, 0.105, 0, 0, 0.21, 0.128, 0.024);
    part(cloth, "box", gold, 0.215, 0, 0, 0.024, 0.126, 0.024);
    motion.push({ o: cloth, kind: "flag", base: 0 });
  }
  function tower(g: T.Object3D, f: number, c: string) {
    part(g, "tower", "#d29354", 0, 0.09, 0, 0.62, 0.18);
    part(g, "tower", ivory, 0, 0.28, 0, 0.54, 0.36);
    for (let j = 0; j < 8; j++) {
      const face = group(g);
      face.rotation.y = (j * Math.PI) / 4;
      part(
        face,
        "box",
        j % 2 ? c : ink,
        0,
        0.286,
        0.265,
        0.074,
        0.193,
        0.018,
      ).name = j % 2 ? "" : "window";
      part(face, "box", gold, 0, 0.384, 0.267, 0.083, 0.026, 0.022);
    }
    part(g, "tower", gold, 0, 0.45, 0, 0.61, 0.056);
    if (f === 0) {
      part(g, "roof", c, 0, 0.6, 0, 0.83, 0.3).rotation.y = Math.PI / 4;
      part(g, "gem", world.crystal, 0, 0.79, 0, 0.158, 0.24);
    } else if (f === 1) {
      part(g, "ball", world.water, 0, 0.635, 0, 0.415);
      part(g, "rock", world.sage, 0.12, 0.659, 0.108, 0.16);
      part(g, "rock", world.spring, -0.13, 0.59, 0.117, 0.117);
      part(g, "ring", gold, 0, 0.64, 0, 0.518).rotation.z = 0.62;
      part(g, "ring", c, 0, 0.64, 0, 0.463).rotation.x = 1.28;
    } else if (f === 2) {
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        part(
          g,
          "rock",
          j % 2 ? world.moss : c,
          0.16 * Math.cos(a),
          0.56,
          0.16 * Math.sin(a),
          0.324,
          0.257,
        );
      }
      part(g, "rock", world.blossom, 0, 0.696, 0, 0.26);
      part(g, "ball", gold, 0, 0.81, 0, 0.084);
    } else if (f === 3) {
      part(g, "cone", ink, 0, 0.545, 0, 0.57, 0.17);
      part(g, "gem", world.crystal, 0, 0.759, 0, 0.24, 0.36);
      for (const j of [-1, 1])
        part(g, "ring", c, 0, 0.75, 0, 0.541).rotation.x = j * 1.08;
    } else if (f === 4) {
      for (const x of [-0.14, 0.14]) {
        part(g, "tower", c, x, 0.57, 0, 0.19, 0.26);
        part(g, "ball", world.foam, x, 0.738, 0, 0.158);
      }
    } else if (f === 5) {
      part(g, "ball", c, 0, 0.52, 0, 0.52);
      part(g, "ring", gold, 0, 0.7, 0, 0.536).rotation.x = 0.65;
      part(g, "gem", "#fff7ab", 0, 0.85, 0, 0.21);
    } else {
      part(g, "cone", c, 0, 0.589, 0, 0.69, 0.27);
      part(g, "ball", gold, 0, 0.73, 0, 0.078);
    }
  }
  function academy(g: T.Group, a: Town, f: number) {
    const c = factionColor(f);
    shadow(g, 0, 0, 0.91);
    part(g, "box", "#dba969", 0, 0.035, 0, 0.73, 0.062, 0.73);
    part(g, "box", ivory, 0, 0.075, 0, 0.69, 0.032, 0.69);
    const main = group(g, -0.065, 0.07, -0.066);
    main.scale.setScalar(a.capital ? 1 : 0.81);
    tower(main, f, c);
    for (let k = 1; k < Math.min(4, academyStage(a)); k++) {
      const wing = group(
        g,
        k === 1 ? 0.291 : k === 2 ? -0.291 : 0.272,
        0.07,
        k === 1 ? -0.243 : k === 2 ? 0.241 : 0.225,
      );
      wing.name = "wing" + k;
      wing.scale.setScalar(k === 2 ? 0.6 : 0.49);
      if (k === 1) tower(wing, f, c);
      if (k === 2) {
        part(wing, "tower", ivory, 0, 0.33, 0, 0.39, 0.66);
        for (let n = 0; n < 6; n++)
          part(
            wing,
            "tower",
            gold,
            Math.sin((n * Math.PI) / 3) * 0.21,
            0.35,
            Math.cos((n * Math.PI) / 3) * 0.21,
            0.055,
            0.62,
          );
        part(wing, "cone", c, 0, 0.82, 0, 0.58, 0.38);
      }
      if (k === 3) {
        part(wing, "tower", ivory, 0, 0.22, 0, 0.58, 0.44);
        part(wing, "ball", c, 0, 0.44, 0, 0.63);
        part(wing, "tower", gold, 0, 0.44, 0, 0.69, 0.07);
      }
    }
    if (academyStage(a) >= 5) {
      const crown = group(main, 0, 0.96, 0);
      crown.name = "wing4";
      part(crown, "gem", gold, 0, 0.05, 0, 0.19, 0.3).name = "window";
      for (const angle of [-0.7, 0.7])
        part(crown, "ring", gold, 0, 0.03, 0, 0.48).rotation.y = angle;
    }
    if (a.level >= 3 && f >= 0) {
      const crest = group(g, -0.28, 0.14, -0.27);
      if (f === 0)
        for (const y of [0.12, 0.24, 0.36])
          part(crest, "box", gold, 0, y, 0, 0.2, 0.04, 0.2).rotation.y = y * 3;
      if (f === 1) part(crest, "rock", world.stone, 0, 0.08, 0, 0.28, 0.46);
      if (f === 2) {
        part(crest, "tower", world.wood, 0, 0.08, 0, 0.05, 0.22);
        part(crest, "rock", world.leaf, 0, 0.24, 0, 0.28);
      }
      if (f === 3)
        for (const x of [-0.08, 0.08]) {
          part(crest, "tower", ink, x, 0.18, 0, 0.06, 0.36);
          part(crest, "gem", world.crystal, x, 0.4, 0, 0.13, 0.18);
        }
      if (f === 4)
        for (const x of [-0.08, 0.08]) {
          part(crest, "tower", c, x, 0.17, 0, 0.09, 0.34);
          part(crest, "tower", gold, x, 0.34, 0, 0.12, 0.07);
        }
      if (f === 5)
        part(crest, "tower", gold, 0, 0.26, 0, 0.14, 0.53).rotation.z = 0.62;
    }
    if (a.p >= 0) flag(group(g, -0.315, 0.12, 0.207), c);
    if (a.capital) {
      for (let i = 0; i < 3; i++)
        part(
          g,
          "box",
          i % 2 ? world.brass : ivory,
          0.27,
          0.11 - i * 0.03,
          0.25 + i * 0.065,
          0.29,
          0.042,
          0.077,
        );
    }
  }
  function observatory(g: T.Group) {
    shadow(g, 0, 0, 0.98);
    part(g, "tower", ink, 0, 0.068, 0, 0.97, 0.136);
    part(g, "tower", gold, 0, 0.146, 0, 0.932, 0.048);
    part(g, "tower", ivory, 0, 0.384, 0, 0.773, 0.46);
    for (let n = 0; n < 12; n++) {
      const face = group(g);
      face.rotation.y = (n * Math.PI) / 6;
      part(face, "box", ink, 0, 0.362, 0.377, 0.084, 0.269, 0.02).name =
        "window";
      part(face, "box", gold, 0.093, 0.379, 0.371, 0.038, 0.411, 0.031);
    }
    part(g, "ball", jade, 0, 0.647, 0, 0.82);
    part(g, "tower", ink, 0, 0.605, 0, 0.88, 0.12);
    part(g, "tower", gold, 0, 0.66, 0, 0.928, 0.049);
    for (let i = 0; i < 4; i++)
      part(g, "ring", gold, 0, 0.65, 0, 0.91, 0.91, 0.38).rotation.y =
        (i * Math.PI) / 4;
    const tube = group(g, 0.026, 0.817, 0);
    tube.rotation.z = -1.03;
    tube.rotation.y = 0.62;
    part(tube, "tower", gold, 0, 0.416, 0, 0.166, 0.79);
    for (const y of [0.35, 0.58, 0.8])
      part(tube, "tower", ink, 0, y, 0, 0.217, 0.063);
    part(tube, "tower", world.crystal, 0, 0.84, 0, 0.158, 0.03);
    flag(group(g, 0, 0.955, 0), gold);
  }
  function plot(s: GameState, v: ReturnType<typeof getPlayerView>, i: number) {
    const g = new T.Group();
    g.position.copy(position(i));
    const known = v.seen.includes(i) || i === 60,
      lit = v.view.includes(i),
      lake = known && s.board[i] === "w";
    const r = random(i),
      a = v.towns.find((a) => a.i === i);
    const grass = grassColors[Math.floor(r * 4)];
    const color = !known
      ? fogColors[i % 3]
      : lake
        ? world.water
        : lit || i === 60
          ? grass
          : world.shade;
    part(g, "box", world.bedrock, 0, -0.274, 0, 0.995, 0.259, 0.995);
    part(
      g,
      "box",
      known ? world.clay : world.mistEdge,
      0,
      -0.155,
      0,
      0.99,
      0.145,
      0.99,
    );
    part(g, "box", color, 0, -0.054, 0, 0.994, 0.108, 0.994);
    if (!known) {
      if (r > 0.72) {
        const cloud = group(g, 0, 0.11, 0);
        cloud.name = "cloud";
        cloud.rotation.y = (r - 0.85) * 4 - 0.66;
        cloud.scale.setScalar(0.68 + random(i * 73) * 0.51);
        for (let j = 0; j < 3; j++)
          part(
            cloud,
            "rock",
            j === 1 ? world.cloud : world.cloudShade,
            (j - 1) * 0.233,
            j === 1 ? 0.067 : 0,
            random(i + j) * 0.11,
            0.446,
            j === 1 ? 0.336 : 0.196,
            0.384,
          );
        motion.push({ o: cloud, kind: "cloud", base: 0.092 });
      } else if (r < 0.21) {
        part(g, "gem", world.cloudShade, 0, 0.041, 0, 0.062, 0.1, 0.25);
        part(g, "gem", world.cloudShade, 0, 0.041, 0, 0.25, 0.1, 0.062);
      }
      return g;
    }
    const land = lit && owner(s, i);
    if (land) {
      const c = factions[s.players[land.p].f][2];
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const other = i + dx + dz * 11;
        if (
          other >= 0 &&
          other < 121 &&
          Math.abs((other % 11) - (i % 11)) <= 1 &&
          owner(s, other)?.p === land.p
        )
          continue;
        part(
          g,
          "box",
          c,
          dx * 0.472,
          0.013,
          dz * 0.472,
          dx ? 0.054 : 1,
          0.03,
          dz ? 0.054 : 1,
        );
      }
    }
    if (a) academy(g, a, a.p < 0 ? -1 : s.players[a.p].f);
    else if (i === 60) observatory(g);
    else if (lake) {
      const water = group(g, 0, 0.012, 0);
      for (let n = 0; n < 5; n++)
        part(
          water,
          "box",
          world.foam,
          random(n + i) * 0.48 - 0.24,
          0.002,
          n * 0.175 - 0.35,
          0.15 + random(n * 4) * 0.143,
          0.01,
          0.024,
        );
      motion.push({ o: water, kind: "wave", base: 0 });
    } else {
      for (let j = 0; j < 6; j++) {
        const x = random(23 * i + j) * 0.78 - 0.39,
          z = random(i + 37 * j) * 0.78 - 0.39;
        part(
          g,
          "rock",
          j % 3 ? world.leaf : "#fff4a8",
          x,
          0.022,
          z,
          0.055,
          0.052,
          0.048,
        );
      }
      if (s.board[i] === "m") {
        for (const [x, z, h] of [
          [-0.17, 0.13, 0.55],
          [0.13, -0.09, 0.86],
        ]) {
          part(g, "cone", world.stone, x, h * 0.5, z, 0.76, h);
          part(g, "cone", "#f4f8ff", x, h * 0.837, z, 0.275, h * 0.344);
        }
      } else if (s.board[i] === "f") {
        pine(g, -0.247, 0.05, 0.84);
        pine(g, 0.044, -0.234, 1.08);
        pine(g, 0.22, 0.21, 0.69);
      } else if (s.board[i] === "*" && (!lit || !s.mined.includes(i))) {
        shadow(g, 0, 0, 0.61);
        if (resourceAt(i) === 1) {
          for (const x of [-0.16, 0, 0.16]) {
            part(g, "tower", world.spruce, x, 0.146, 0, 0.041, 0.292);
            part(g, "rock", "#18af86", x, 0.25, 0.02, 0.23, 0.312);
            part(g, "ball", world.blossom, x, 0.405, 0.02, 0.142);
          }
        } else
          for (const [x, z, h] of [
            [-0.155, 0.022, 0.34],
            [0.035, -0.083, 0.56],
            [0.148, 0.111, 0.296],
          ]) {
            part(g, "gem", gold, x, h * 0.43, z, 0.242, h, 0.236).rotation.z =
              -x * 2;
            part(
              g,
              "gem",
              "#fff797",
              x * 1.24,
              h * 0.765,
              z,
              0.093,
              h * 0.32,
              0.105,
            );
          }
      } else if (s.board[i] === "*") {
        part(g, "tower", world.clay, 0, 0.019, 0, 0.35, 0.038);
        part(g, "box", brass, 0, 0.063, 0, 0.29, 0.065, 0.12);
        if (land && land.sites.includes(i)) {
          if (resourceAt(i) === 0) {
            part(g, "tower", ivory, 0, 0.18, 0, 0.506, 0.29);
            part(g, "ball", jade, 0, 0.335, 0, 0.532, 0.35);
            part(g, "tower", gold, 0, 0.328, 0, 0.55, 0.036);
            part(g, "gem", world.crystal, 0, 0.58, 0, 0.156, 0.25);
          } else {
            part(g, "box", world.wood, 0, 0.095, 0, 0.68, 0.12, 0.64);
            for (const x of [-0.19, 0, 0.19])
              for (const z of [-0.16, 0.16]) {
                part(g, "rock", world.leaf, x, 0.24, z, 0.258);
                part(g, "ball", world.blossom, x, 0.359, z, 0.121);
              }
          }
        }
      }
    }
    if (!lit && i !== 60) g.scale.y = 0.68;
    return g;
  }
  function pawn(u: Unit, f: number) {
    const g = new T.Group(),
      c = factionColor(f),
      skin = ["#ffbe87", "#bd7756", "#ffcd9b", "#ce8866", "#e7a16b", "#af6952"][
        f
      ];
    part(g, "tower", ink, 0, 0.021, 0, 0.46, 0.042);
    part(g, "tower", c, 0, 0.048, 0, 0.435, 0.027);
    for (const x of [-0.077, 0.077]) {
      const foot = part(g, "box", ink, x, 0.115, 0.013, 0.105, 0.114, 0.135);
      foot.name = x > 0 ? "right" : "left";
    }
    part(g, "tower", c, 0, 0.266, 0, 0.288, 0.225);
    part(g, "box", gold, 0, 0.26, 0.139, 0.032, 0.213, 0.019);
    part(g, "tower", ivory, 0, 0.355, 0, 0.314, 0.048);
    part(g, "box", skin, 0, 0.499, 0.009, 0.344, 0.268, 0.298);
    for (const x of [-0.071, 0.071]) {
      part(g, "box", ink, x, 0.492, 0.164, 0.035, 0.063, 0.017);
      part(g, "box", c, x * 2.39, 0.306, 0, 0.082, 0.14, 0.106);
      part(g, "ball", skin, x * 2.46, 0.218, 0.048, 0.095);
    }
    part(g, "tower", c, 0, 0.627, 0, 0.45, 0.097);
    part(g, "tower", gold, 0, 0.599, 0, 0.461, 0.024);
    if (f === 0)
      part(g, "box", ink, 0, 0.69, 0, 0.392, 0.054, 0.392).rotation.y = 0.785;
    if (f === 1) {
      part(g, "tower", actions.selected, 0, 0.632, 0, 0.535, 0.037);
      part(g, "ball", c, 0, 0.679, 0, 0.321, 0.167);
    }
    if (f === 2)
      for (let j = 0; j < 3; j++)
        part(
          g,
          "rock",
          j === 1 ? "#ff8b99" : world.leaf,
          (j - 1) * 0.105,
          0.696,
          0,
          0.148,
          0.166,
        );
    if (f === 4)
      for (const x of [-0.08, 0.08])
        part(g, "ball", world.crystal, x, 0.604, 0.19, 0.153);
    if (f === 5) part(g, "cone", c, 0, 0.74, 0, 0.38, 0.26);
    if (f === 3) part(g, "gem", world.crystal, 0, 0.729, 0, 0.147, 0.207);
    const gear = group(g, 0.21, 0.3, 0.108);
    if (u.t === 2) {
      part(gear, "box", ink, 0, 0, 0, 0.196, 0.275, 0.073);
      part(gear, "gem", gold, 0, 0, 0.056, 0.128);
    } else if (u.t === 0 || u.t === 4) {
      part(gear, "tower", gold, 0, 0, 0, 0.08, 0.297).rotation.x = 1.4;
    } else {
      part(gear, "tower", brass, 0, 0, 0, 0.029, 0.497);
      if (u.t === 5) {
        part(gear, "box", "#fff", 0, 0.26, 0, 0.164, 0.05, 0.048);
        part(gear, "box", "#fff", 0, 0.26, 0, 0.05, 0.164, 0.048);
      } else if (u.t === 3)
        part(gear, "gem", world.crystal, 0, 0.261, 0, 0.144);
      else part(gear, "ring", u.t === 6 ? "#ea476d" : gold, 0, 0.265, 0, 0.154);
    }
    gear.name = "gear";
    const head = group(g, 0, 0.49, 0);
    head.name = "head";
    for (const part of [...g.children]) {
      if (part !== head && part.position.y > 0.4) {
        head.add(part);
        part.position.y -= 0.49;
      } else if (part.position.y === 0.306 || part.position.y === 0.218)
        part.name = "arm";
    }
    return g;
  }
  function animate(t: number) {
    for (const { o, kind, base } of motion) {
      if (kind === "wave") o.position.x = Math.sin(t * 1.65) * 0.065;
      if (kind === "flag") o.rotation.y = 0.65 + 0.26 * Math.sin(t * 4.2);
      if (kind === "cloud")
        o.position.y =
          base +
          Math.sin(t * 0.8 + o.position.z + o.parent!.position.x) * 0.032;
    }
  }
  function dispose() {
    for (const g of Object.values(geometry)) g.dispose();
    for (const m of materials.values()) m.dispose();
  }
  return { plot, pawn, animate, motion, dispose };
}
