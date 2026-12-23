import { lighting } from "./theme";
import { useEffect, useRef, useState } from "react";
import { Focus, Minus, Plus, RotateCw, Map as MapIcon } from "lucide-react";
import * as T from "three";
import { gsap } from "gsap";
import { academyStage, modelKit, position, factionColor } from "./models";
import { cells, GameAction, GameState, getPlayerView, unit } from "./engine";
import { types } from "./data";
import { route, round } from "./engine";
import { effects } from "./effects";
import { Options, reduced } from "./settings";
import { Step, threats } from "./playback";
import { Minimap } from "./Minimap";
import { House, MapPinned, ShieldAlert } from "lucide-react";
type Props = {
  s: GameState;
  step?: Step;
  advance: (step: Step) => void;
  options: Options;
  blocked: boolean;
  selected: number;
  actions: GameAction[];
  tap: (i: number) => void;
  focus?: { i: number };
  last?: GameAction;
};
const quarter = Math.PI / 2;
type SceneProps = Props & {
  threat: boolean;
  outline: SVGPolygonElement | null;
  fitMap: (fit: boolean) => void;
};
const point = (i: number) => position(i);
const size = Math.SQRT1_2 * 100;
const flat = new T.Plane(new T.Vector3(0, 1, 0), 0);
function createScene(el: HTMLDivElement, props: () => SceneProps) {
  const canvas = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  canvas.setPixelRatio(Math.min(1.7, devicePixelRatio));
  el.append(canvas.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80),
    sun = new T.DirectionalLight(lighting.sun, lighting.intensity);
  sun.position.set(-5, 9, 4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 0.1,
    far: 30,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0003;
  sun.shadow.radius = 2;
  canvas.shadowMap.enabled = true;
  canvas.shadowMap.type = T.PCFSoftShadowMap;
  const hemi = new T.HemisphereLight(
    lighting.sky,
    lighting.ground,
    lighting.ambient,
  );
  scene.add(sun, hemi);
  const kit = modelKit(),
    world = new T.Group(),
    ray = new T.Raycaster(),
    center = new T.Vector3();
  const surface = new T.MeshStandardMaterial({
    flatShading: true,
    roughness: 0.86,
  });
  const batches = new Map<
    T.BufferGeometry,
    { mesh: T.InstancedMesh; items: T.Mesh[] }
  >();
  const markers: {
    node: HTMLDivElement;
    world: () => T.Vector3;
    i: number;
    kind: string;
  }[] = [];
  const units = new Map<number, T.Group>();
  const tiles = new Map<number, T.Group>();
  const tweens: gsap.core.Tween[] = [];
  const view = { angle: Math.PI / 4, z: 1 };
  let w = 0,
    h = 0,
    fit = 1,
    normal = 1,
    dirty = true,
    lastFrame = 0,
    old: GameState | undefined,
    request = 0,
    angleGoal = view.angle;
  function tween(obj: object, params: gsap.TweenVars) {
    if (!still())
      tweens.push(
        gsap.from(obj, {
          duration: 0.4,
          ease: "power2.out",
          ...params,
          onUpdate: () => {
            dirty = true;
          },
        }),
      );
  }
  // Share draw calls across models, including animated pieces.
  function batch() {
    const all = new Map<T.BufferGeometry, T.Mesh[]>();
    world.traverse((o) => {
      if (o instanceof T.Mesh) {
        if (!all.has(o.geometry)) all.set(o.geometry, []);
        all.get(o.geometry)!.push(o);
      }
    });
    for (const [g, b] of batches)
      if (!all.has(g) || b.mesh.instanceMatrix.count < all.get(g)!.length) {
        scene.remove(b.mesh);
        b.mesh.dispose();
        batches.delete(g);
      }
    for (const [g, items] of all) {
      let b = batches.get(g);
      if (!b) {
        const mesh = new T.InstancedMesh(g, surface, items.length + 50);
        mesh.frustumCulled = false;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        b = { mesh, items };
        batches.set(g, b);
      }
      b.items = items;
      b.mesh.count = items.length;
      items.forEach((item, n) =>
        b.mesh.setColorAt(n, (item.material as T.MeshStandardMaterial).color),
      );
      b.mesh.instanceColor!.needsUpdate = true;
    }
  }
  function marker(
    i: number,
    kind: string,
    text: string,
    world = () => point(i),
  ) {
    const node = document.createElement("div");
    node.className = "pin " + kind;
    node.textContent = text;
    el.append(node);
    markers.push({ node, world, i, kind });
    return node;
  }
  const fx = effects(scene);
  let timeline: gsap.core.Timeline | undefined;
  let previous: Step | undefined,
    manual = false,
    saved: { center: T.Vector3; z: number } | undefined;
  let phase = -1;
  const glow = { amount: 0 };
  const amber = new T.Color(4, 2.4, 0.58),
    windowColor = new T.Color();
  let oldGlow = -1;
  const still = () => reduced.matches || !props().options.motion;
  function light() {
    const { options, s } = props();
    const n = options.cycle
      ? ([0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4][round(s) - 1] ?? 1)
      : 1;
    if (phase === n) return;
    const duration = phase < 0 || still() ? 0 : 1.2;
    phase = n;
    const [x, y, z, tint, sky, power, ambient, night] = (
      [
        [-8, 6, 4, 0xffdbac, 0xfff1de, 2, 1.93, 0.22],
        [
          -5,
          9,
          4,
          lighting.sun,
          lighting.sky,
          lighting.intensity,
          lighting.ambient,
          0,
        ],
        [3, 9, 5, 0xffe1ad, 0xfff0d8, 2, 1.8, 0.05],
        [8, 4, 3, 0xffad74, 0xffd5c6, 2.1, 1.85, 0.52],
        [6, 7, -4, 0xadcaff, 0x9eb7ff, 1.65, 1.36, 1],
      ] as const
    )[n];
    function fade(obj: object, params: gsap.TweenVars) {
      gsap.to(obj, {
        ...params,
        duration,
        overwrite: true,
        onUpdate: () => {
          dirty = true;
        },
      });
    }
    function tintTo(c: T.Color, target: T.ColorRepresentation) {
      const { r, g, b } = new T.Color(target);
      fade(c, { r, g, b });
    }
    fade(sun.position, { x, y, z });
    fade(sun, { intensity: power });
    fade(hemi, { intensity: ambient });
    fade(glow, { amount: night });
    tintTo(sun.color, tint);
    tintTo(hemi.color, sky);
    el.style.backgroundColor = [
      "#ffb35524",
      "transparent",
      "#ffb14d16",
      "#e55d5536",
      "#172957ab",
    ][n];
  }
  function manualCamera() {
    manual = true;
    gsap.killTweensOf(center);
    gsap.killTweensOf(view, "z");
  }
  function follow() {
    const { step, options } = props();
    if (step === previous) return;
    if (step && !previous) {
      manual = false;
      saved = { center: center.clone(), z: view.z };
    }
    if (!manual && options.follow && !still()) {
      if (step) {
        const q = point(step.focus).project(camera);
        const fight = step.action.k === "attack";
        if (fight || Math.abs(q.x) > 0.7 || Math.abs(q.y) > 0.6)
          focus(step.focus);
        if (fight && saved)
          gsap.to(view, {
            z: saved.z * 1.09,
            duration: 0.3,
            overwrite: "auto",
            onUpdate: updateCamera,
          });
      } else if (saved) {
        gsap.to(center, {
          x: saved.center.x,
          z: saved.center.z,
          duration: 0.34,
          overwrite: true,
          onUpdate: updateCamera,
        });
        gsap.to(view, {
          z: saved.z,
          duration: 0.34,
          overwrite: "auto",
          onUpdate: updateCamera,
        });
      }
    }
    previous = step;
    if (!step) saved = undefined;
  }
  function configure() {
    const { quality, speed } = props().options;
    const ratio = Math.min([1, 1.35, 1.7][quality], devicePixelRatio);
    if (canvas.getPixelRatio() !== ratio) canvas.setPixelRatio(ratio);
    canvas.shadowMap.enabled = quality > 0;
    sun.shadow.radius = quality === 2 ? 2 : 1;
    sun.castShadow = quality > 0;
    if (props().step) timeline?.timeScale(speed || 1);
    canvas.shadowMap.type = quality === 2 ? T.PCFSoftShadowMap : T.PCFShadowMap;
    if (still() && timeline && !timeline.paused()) timeline.progress(1);
    light();
    dirty = true;
  }
  let hovered = -1;
  function clearPath() {
    hovered = -1;
    for (let i = markers.length - 1; i >= 0; i--)
      if (markers[i].kind.startsWith("route")) {
        markers[i].node.remove();
        markers.splice(i, 1);
      }
    dirty = true;
  }
  function preview(i: number) {
    if (hovered === i) return;
    clearPath();
    hovered = i;
    const { selected, s, actions } = props();
    if (!actions.some((a) => a.k === "move" && a.i === selected && a.j === i))
      return;
    const way = route(s, selected, i);
    if (!way) return;
    const color = factionColor(s.players[s.p].f);
    way.path.slice(1).forEach((j, n) => {
      const from = point(way.path[n]),
        to = point(j);
      for (const f of [0.28, 0.5, 0.72]) {
        const dot = marker(j, "routeDot", "", () => from.clone().lerp(to, f));
        dot.style.backgroundColor = color;
        dot.style.animationDelay = (n + f) * 0.2 + "s";
      }
    });
    marker(i, "routeTarget", "").style.borderColor = color;
    marker(i, "routeCost", "Ruch · " + way.cost, () =>
      point(i).setY(0.55),
    ).style.borderColor = color;
  }
  function danger() {
    for (let i = markers.length - 1; i >= 0; i--)
      if (markers[i].kind.startsWith("threat")) {
        markers[i].node.remove();
        markers.splice(i, 1);
      }
    const { s, selected } = props();
    if (props().threat)
      threats(s, selected).forEach(({ now, possible }, i) => {
        if (!now && !possible) return;
        const danger = now && unit(s, i)?.p === s.p;
        marker(
          i,
          "threat " +
            (now ? "direct" : "possible") +
            (now + possible > 1 ? " multiple" : "") +
            (danger ? " danger" : ""),
          "",
        );
      });
    dirty = true;
  }
  function build() {
    const { s, selected, actions, last, step, options } = props();
    const visible = getPlayerView(s),
      prior = old && getPlayerView(old);
    hovered = -1;
    const changed = old !== s;
    const animate = changed && old && last && !still() && !(!step && previous);
    follow();
    light();
    if (changed) {
      timeline?.kill();
      fx.reset();
      for (const t of tweens) t.kill();
      gsap.set(canvas.domElement, { x: 0 });
      tweens.length = 0;
      const tl = (timeline = gsap.timeline({
        paused: true,
        onUpdate: () => {
          dirty = true;
        },
        onComplete: () => {
          if (step) props().advance(step);
        },
      }));
      const priorTiles = new Map(tiles);
      world.clear();
      kit.motion.length = 0;
      units.clear();
      tiles.clear();
      for (const i of cells) {
        const g = kit.plot(s, visible, i);
        tiles.set(i, g);
        world.add(g);
        const was = priorTiles.get(i);
        if (!animate || !prior || !was) continue;
        if (visible.seen.includes(i) && !prior.seen.includes(i)) {
          const cloud = was.getObjectByName("cloud");
          if (cloud) {
            g.add(cloud);
            tl.to(
              cloud.position,
              { x: i % 2 ? 0.42 : -0.42, duration: 0.44 },
              0,
            ).to(cloud.scale, { x: 0, y: 0, z: 0, duration: 0.46 }, 0);
          }
          tl.from(g.scale, { y: 0.24, duration: 0.48 }, 0);
        } else if (visible.view.includes(i) !== prior.view.includes(i)) {
          tl.from(g.scale, { y: was.scale.y, duration: 0.42 }, 0);
        }
        const city = visible.towns.find((a) => a.i === i),
          prev = prior.towns.find((a) => a.i === i);
        if (city && prev && visible.view.includes(i)) {
          if (city.p !== prev.p)
            tl.from(
              g.scale,
              { y: 0.35, duration: 0.58, ease: "back.out(1.6)" },
              0,
            );
          else if (academyStage(city) > academyStage(prev)) {
            const wing = g.getObjectByName("wing" + (academyStage(city) - 1));
            if (wing)
              tl.from(
                wing.scale,
                { x: 0, y: 0, z: 0, ease: "back.out(2)", duration: 0.65 },
                0,
              );
          }
        }
      }
      const casualties =
        animate && ["move", "attack"].includes(last.k)
          ? prior!.units.filter(
              (u) =>
                [last.i, last.j].includes(u.i) &&
                !visible.units.some((x) => x.id === u.id),
            )
          : [];
      if (animate && last.k === "move" && casualties.length) {
        for (const u of casualties) {
          const g = new T.Group();
          g.add(kit.pawn(u, s.players[u.p].f));
          g.position.copy(point(u.i));
          g.rotation.y = view.angle;
          world.add(g);
          tl.to(g.scale, { x: 0, y: 0, z: 0, duration: 0.28 }, 0);
        }
        casualties.length = 0;
      }
      for (const u of [...visible.units, ...casualties]) {
        const avatar = kit.pawn(u, s.players[u.p].f),
          g = new T.Group();
        const prev = prior?.units.find((x) => x.id === u.id);
        const start =
          animate &&
          prev &&
          (last.k === "attack" ||
            (last.k === "move" && last.i === prev.i && last.i !== last.j))
            ? prev.i
            : u.i;
        g.add(avatar);
        g.position.copy(point(start));
        g.rotation.y = view.angle;
        g.userData = {
          field: u.i,
          unit: u,
          offset: visible.towns.some((a) => a.i === u.i) || u.i === 60,
        };
        if (g.userData.offset) avatar.position.set(0.26, 0, 0.33);
        world.add(g);
        units.set(u.id, g);
        if (animate && !prev && last.k !== "move")
          tl.from(
            g.scale,
            { x: 0.1, y: 0.1, z: 0.1, duration: 0.43, ease: "back.out(1.5)" },
            0,
          );
      }
      batch();
      oldGlow = -1;
    }
    for (let i = markers.length - 1; i >= 0; i--) {
      const m = markers[i];
      if (!changed && /^(delta|health|level)/.test(m.kind)) continue;
      m.node.remove();
      markers.splice(i, 1);
    }
    if (changed) {
      const tl = timeline!;
      const hits = animate
        ? fx.play(
            tl,
            old!,
            s,
            last,
            step?.path,
            units,
            options,
            (i) => point(i).project(camera).x,
            () => {
              tween(canvas.domElement, {
                x: 3,
                duration: 0.045,
                repeat: 3,
                yoyo: true,
              });
            },
          )
        : new Map<number, number>();
      for (const u of visible.units) {
        const g = units.get(u.id)!;
        const prev = prior?.units.find((x) => x.id === u.id);
        const node = marker(
          u.i,
          "health" + (u.done && u.p === s.p ? " spent" : ""),
          u.h + " ♥",
          () => g.children[0].getWorldPosition(new T.Vector3()).setY(0.95),
        );
        node.style.borderColor = factionColor(s.players[u.p].f);
        if (prev && hits.has(u.id)) {
          node.textContent = prev.h + " ♥";
          tl.call(
            () => {
              node.textContent = u.h + " ♥";
            },
            [],
            hits.get(u.id),
          );
        }
      }
      for (const a of visible.towns)
        if (a.p === s.p && !unit(s, a.i))
          marker(a.i, "level", "◆ " + a.level, () => point(a.i).setY(1.1));
      const stacks = new Map<number, number>();
      function delta(i: number, message: string, kind: string, delay = 0) {
        const lift = stacks.get(i) ?? 0;
        stacks.set(i, lift + 0.46);
        const node = marker(i, "delta " + kind, message, () =>
          point(i).setY(1.18 + lift),
        );
        if (still()) {
          node.style.animation = "none";
          tl.set(node, { opacity: 0 }, 0.8);
        } else {
          node.style.animation = "none";
          tl.fromTo(
            node,
            { opacity: 0, y: 0, scale: 0.72 },
            { opacity: 1, scale: 1.13, duration: 0.11 },
            delay,
          ).to(
            node,
            { scale: 1, y: -38, opacity: 0, duration: 0.69, ease: "power1.in" },
            delay + 0.12,
          );
        }
        return node;
      }
      if (old && prior && last) {
        if (options.numbers)
          for (const u of prior.units) {
            const next = visible.units.find((x) => x.id === u.id);
            if (
              !next &&
              (s.units.some((x) => x.id === u.id) ||
                last.k !== "attack" ||
                ![last.i, last.j].includes(u.i))
            )
              continue;
            const d = (next?.h ?? 0) - u.h;
            if (d)
              delta(
                u.i,
                (d > 0 ? "+" : "") + d,
                d < 0 ? "loss" : "gain",
                hits.get(u.id),
              );
          }
        for (const a of visible.towns)
          if (
            visible.view.includes(a.i) &&
            prior.towns.some(
              (x) =>
                x.i === a.i && x.level < a.level && prior.view.includes(a.i),
            )
          )
            delta(a.i, "Awans!", "upgrade");
        if (last.k === "mine") delta(last.i, "+1 rozwój", "growth");
        if (last.k === "hire") delta(last.i, "Nowa jednostka", "gain");
        if (last.k === "build") delta(last.i, "Zbudowano", "gain");
        if (last.k === "take")
          delta(last.i, "Przejęto!", "capture").style.backgroundColor =
            factionColor(s.players[step ? 1 : s.p].f);
        if (last.k === "grant" || last.k === "trade") {
          const amount = s.players[s.p].pw - old.players[s.p].pw;
          if (amount > 0)
            delta(
              last.k === "grant"
                ? last.i
                : s.towns.find((t) => t.p === s.p && t.capital)!.i,
              "+" + amount + " PW",
              "money",
            );
        }
      }
      if (step) tl.to({}, { duration: 0.52 }, 0).timeScale(options.speed || 1);
      if (!document.hidden) tl.play();
    }
    for (const a of actions) {
      if (a.i !== selected || !["move", "attack", "heal"].includes(a.k))
        continue;
      marker(
        a.j,
        a.k,
        a.k === "attack" ? "⚔" : a.k === "heal" ? "+" : "",
      ).dataset.tile = String(a.j);
    }
    if (selected >= 0) marker(selected, "chosen", "");
    danger();
    if (selected >= 0 && !changed && w < 760) {
      const y = ((1 - point(selected).project(camera).y) * h) / 2;
      if (y > h - 185 || y < 85) focus(selected);
    }
    old = s;
    dirty = true;
  }
  function updateCamera() {
    const { angle, z } = view;
    camera.left = -w / (2 * z * size);
    camera.right = -camera.left;
    camera.top = h / (2 * z * size);
    camera.bottom = -camera.top;
    const dx = Math.sin(angle),
      dz = Math.cos(angle);
    camera.position.set(dx * 17.320508, 10, dz * 17.320508).add(center);
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    props().fitMap(view.z <= fit + 0.001);
    props().outline?.setAttribute(
      "points",
      [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ]
        .map(([x, y]) => {
          ray.setFromCamera(new T.Vector2(x, y), camera);
          const t = ray.ray.intersectPlane(flat, new T.Vector3())!;
          return [(t.x + 5.5) * 10, (t.z + 5.5) * 10].join(",");
        })
        .join(" "),
    );
    dirty = true;
  }
  function moveBy(x: number, y: number) {
    const { angle, z } = view;
    center.x += (x * Math.cos(angle) + 2 * y * Math.sin(angle)) / (z * size);
    center.z += (-x * Math.sin(angle) + 2 * y * Math.cos(angle)) / (z * size);
    center.clampScalar(-5.3, 5.3);
    updateCamera();
  }
  function reset() {
    center.set(0, 0, 0);
    view.z = normal;
    view.angle = angleGoal = Math.PI / 4;
    gsap.killTweensOf(view);
    gsap.killTweensOf(center);
    moveBy(
      0,
      (props().s.p ? 1 : -1) *
        Math.min(200 * normal, Math.max(0, 325 * normal - h / 2)),
    );
  }
  function resize() {
    w = Math.max(1, el.clientWidth);
    h = Math.max(1, el.clientHeight);
    canvas.setSize(w, h);
    fit = Math.min(w / 1140, h / 670);
    normal = Math.max(fit, Math.min(w / 360, h / 460));
    reset();
  }
  function focus(i: number) {
    const t = point(i);
    gsap.to(center, {
      x: t.x,
      z: t.z,
      duration: still() ? 0 : 0.38,
      overwrite: true,
      onUpdate: updateCamera,
    });
  }
  function zoom(n: number, x = w / 2, y = h / 2) {
    const before = view.z;
    view.z = T.MathUtils.clamp(view.z * n, fit, Math.max(normal, 3));
    moveBy(
      (x - w / 2) * (view.z / before - 1),
      (y - h / 2) * (view.z / before - 1),
    );
  }
  function control(i: number) {
    manualCamera();
    if (i === 5)
      focus(props().s.towns.find((a) => a.capital && a.p === props().s.p)!.i);
    if (i === 6) focus(60);
    if (i === 7 && props().selected >= 0) focus(props().selected);
    if (i >= 9) {
      const [x, y] = [
        [0, -46],
        [-46, 0],
        [0, 46],
        [46, 0],
      ][i - 9];
      moveBy(x, y);
    }
    if (i === 0 || i === 2) zoom(i === 0 ? 1.27 : 1 / 1.27);
    if (i === 1) reset();
    if (i === 3 || i === 8) {
      angleGoal += i === 8 ? -quarter : quarter;
      gsap.to(view, {
        angle: angleGoal,
        overwrite: true,
        duration: still() ? 0 : 0.45,
        onUpdate: updateCamera,
      });
    }
    if (i === 4) {
      gsap.killTweensOf(center);
      view.z = fit;
      center.set(0, 0, 0);
      updateCamera();
    }
  }
  function frame(now: number) {
    request = requestAnimationFrame(frame);
    const { options, selected } = props();
    if (
      document.hidden ||
      now - lastFrame < (options.quality ? 15 : 32) ||
      (!dirty && (still() || now - lastFrame < 50))
    )
      return;
    dirty = false;
    lastFrame = now;
    if (!still()) kit.animate(now / 1000);
    for (const [id, g] of units) {
      g.rotation.y = view.angle;
      const avatar = g.children[0],
        u = g.userData.unit;
      const idle = !still() && options.idle && options.quality > 0;
      const phase = now * 0.0026 + id * 2.39;
      const wave = idle ? Math.sin(phase) * (u.done ? 0.45 : 1) : 0;
      avatar.scale.y =
        1 + 0.025 * wave + (idle && selected === u.i ? 0.035 : 0);
      avatar.rotation.z = idle && u.h < types[u.t].h * 0.5 ? 0.11 : 0;
      for (const part of avatar.children) {
        if (part.name === "head")
          part.rotation.y =
            idle && options.quality === 2
              ? Math.sin(phase * 0.5) *
                Math.max(0, Math.sin(phase * 0.23)) *
                0.37
              : 0;
        if (part.name === "gear" || part.name === "arm")
          part.rotation.x = wave * 0.14;
      }
      const offset = g.userData.offset,
        i = g.userData.field;
      const terrainGroup = tiles.get(i)!;
      if (!offset && "fm*".includes(props().s.board[i])) {
        for (const detail of terrainGroup.children.slice(3)) {
          if (!detail.userData.shrunk) {
            detail.position.y *= 0.23;
            detail.scale.y *= 0.23;
            detail.userData.shrunk = true;
          }
        }
      }
    }
    world.updateMatrixWorld();
    for (const { mesh, items } of batches.values()) {
      let windows = false;
      items.forEach((o, j) => {
        mesh.setMatrixAt(j, o.matrixWorld);
        if (oldGlow !== glow.amount && o.name === "window") {
          windows = true;
          mesh.setColorAt(
            j,
            windowColor
              .copy((o.material as T.MeshStandardMaterial).color)
              .lerp(amber, glow.amount),
          );
        }
      });
      if (windows) mesh.instanceColor!.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
    }
    oldGlow = glow.amount;
    for (const m of markers) {
      const v = m.world().project(camera);
      m.node.style.left = ((v.x + 1) * w) / 2 + "px";
      m.node.style.top = ((1 - v.y) * h) / 2 + "px";
      if (
        m.kind === "chosen" ||
        m.kind.startsWith("threat") ||
        m.kind === "routeTarget"
      ) {
        m.node.style.width = m.node.style.height = size * view.z + "px";
        m.node.style.transform =
          "translate(-50%,-50%) scaleY(.5) rotate(" + view.angle + "rad)";
      }
    }
    canvas.render(scene, camera);
  }
  function hit(x: number, y: number) {
    const rect = el.getBoundingClientRect();
    const px = x - rect.left,
      py = y - rect.top;
    const action = markers.find(
      (m) =>
        ["attack", "heal", "move"].includes(m.kind) &&
        Math.hypot(
          parseFloat(m.node.style.left) - px,
          parseFloat(m.node.style.top) - py,
        ) < (m.kind === "move" ? 12 : 19),
    );
    if (action) return action.i;
    ray.setFromCamera(
      new T.Vector2((px / w) * 2 - 1, 1 - (py / h) * 2),
      camera,
    );
    const at = ray.ray.intersectPlane(flat, new T.Vector3());
    if (!at) return -1;
    const c = Math.round(at.x) + 5,
      r = Math.round(at.z) + 5;
    const index = c < 0 || c > 10 || r < 0 || r > 10 ? -1 : r * 11 + c;
    const { selected, actions } = props();
    if (
      actions.some(
        (a) =>
          a.i === selected &&
          a.j === index &&
          ["attack", "heal", "move"].includes(a.k),
      )
    )
      return index;
    for (const g of units.values()) {
      const v = g.children[0]
        .getWorldPosition(new T.Vector3())
        .setY(0.42)
        .project(camera);
      if (
        Math.abs(((v.x + 1) * w) / 2 - px) < view.z * 15 &&
        Math.abs(((1 - v.y) * h) / 2 - py) < view.z * 23
      )
        return g.userData.field;
    }
    return index;
  }
  const touches = new Map<number, T.Vector2>();
  let moved = false;
  function gap() {
    const [a, b] = [...touches.values()];
    return Math.max(1, a.distanceTo(b));
  }
  el.onpointerdown = (e) => {
    manualCamera();
    if (e.pointerType !== "mouse") preview(hit(e.clientX, e.clientY));
    el.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
    moved = touches.size > 1;
    gsap.killTweensOf(center);
  };
  el.onpointermove = (e) => {
    const old = touches.get(e.pointerId);
    if (!old) {
      if (e.pointerType === "mouse") {
        const i = hit(e.clientX, e.clientY);
        preview(i);
        el.style.cursor = i >= 0 ? "pointer" : "grab";
      }
      return;
    }
    clearPath();
    el.style.cursor = "grabbing";
    const next = new T.Vector2(e.clientX, e.clientY);
    if (touches.size >= 2) {
      const d = gap();
      touches.set(e.pointerId, next);
      const [a, b] = [...touches.values()],
        rect = el.getBoundingClientRect();
      zoom(gap() / d, (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top);
    } else if (moved || old.distanceTo(next) > 5) {
      moved = true;
      moveBy(old.x - next.x, old.y - next.y);
      touches.set(e.pointerId, next);
    }
  };
  el.onpointerup = (e) => {
    touches.delete(e.pointerId);
    el.style.cursor = "";
    if (!moved) props().tap(hit(e.clientX, e.clientY));
  };
  el.onpointercancel = (e) => {
    touches.delete(e.pointerId);
    moved = true;
  };
  el.onpointerleave = clearPath;
  el.onwheel = (e) => {
    manualCamera();
    e.preventDefault();
    const r = el.getBoundingClientRect();
    zoom(e.deltaY < 0 ? 1.14 : 1 / 1.14, e.clientX - r.left, e.clientY - r.top);
  };
  function visibility() {
    timeline?.paused(document.hidden);
    dirty = true;
  }
  document.addEventListener("visibilitychange", visibility);
  reduced.addEventListener("change", configure);
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  request = requestAnimationFrame(frame);
  return {
    build,
    configure,
    danger,
    updateCamera,
    jump(i: number) {
      manualCamera();
      focus(i);
    },
    focus,
    control,
    dispose() {
      cancelAnimationFrame(request);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", configure);
      timeline?.kill();
      fx.dispose();
      for (const obj of [hemi, sun, hemi.color, sun.color, sun.position, glow])
        gsap.killTweensOf(obj);
      observer.disconnect();
      for (const t of tweens) t.kill();
      gsap.killTweensOf(view);
      gsap.killTweensOf(center);
      for (const { mesh } of batches.values()) mesh.dispose();
      surface.dispose();
      sun.shadow.dispose();
      kit.dispose();
      canvas.dispose();
      canvas.forceContextLoss();
      el.replaceChildren();
    },
  };
}
const controls = [Plus, Focus, Minus, RotateCw, MapIcon, House];
export default function Diorama(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    api = useRef<ReturnType<typeof createScene> | null>(null),
    current = useRef<SceneProps>(null!);
  const [threat, setThreat] = useState(false),
    [mini, setMini] = useState<boolean>(),
    [fit, setFit] = useState(false);
  const outline = useRef<SVGPolygonElement>(null);
  const show =
    mini ??
    (!fit &&
      props.selected < 0 &&
      window.innerWidth > 760 &&
      window.innerHeight > 520);
  function toggle() {
    setMini(!show);
  }
  const [error, setError] = useState(false);
  current.current = {
    ...props,
    threat,
    get outline() {
      return outline.current;
    },
    fitMap: setFit,
  };
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        props.blocked ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "m") toggle();
      if (k === "t") setThreat((v) => !v);
      const controls: Record<string, number> = {
        e: 3,
        h: 5,
        o: 6,
        f: 7,
        q: 8,
        w: 9,
        a: 10,
        s: 11,
        d: 12,
      };
      const index = controls[k];
      if (index !== undefined) api.current?.control(index);
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  useEffect(() => {
    if (error && props.step) props.advance(props.step);
  }, [error, props.step]);
  useEffect(() => {
    try {
      api.current = createScene(host.current!, () => current.current);
    } catch (e) {
      console.error(e);
      setError(true);
    }
    return () => api.current?.dispose();
  }, []);
  useEffect(() => api.current?.configure(), [props.options]);
  useEffect(() => api.current?.danger(), [threat]);
  useEffect(() => api.current?.updateCamera(), [show]);
  useEffect(() => api.current?.build(), [props.s, props.selected]);
  useEffect(() => {
    if (props.focus) api.current?.jump(props.focus.i);
  }, [props.focus]);
  return (
    <>
      <div
        className={"viewport" + (!props.options.motion ? " still" : "")}
        ref={host}
      >
        {error &&
          "Włącz WebGL 2 w przeglądarce i odśwież stronę, aby wyświetlić mapę."}
      </div>
      <div className="tactics">
        <button aria-pressed={show} onClick={toggle} title="Minimapa (M)">
          <MapPinned />
        </button>
        <button
          aria-pressed={threat}
          title="Pokaż zagrożenia (T)"
          onClick={() => setThreat(!threat)}
        >
          <ShieldAlert />
        </button>
      </div>
      {show && (
        <Minimap
          s={props.s}
          outline={outline}
          jump={(i) => api.current?.jump(i)}
        />
      )}
      {threat && (
        <div className="legend">
          <b>Atak</b> <em>Po ruchu (szacunek)</em> Podwójna linia = kilku
          wrogów
        </div>
      )}
      <div className="zoom">
        {controls.map((Icon, i) => (
          <button
            key={i}
            title={
              [
                "Przybliż",
                "Wycentruj",
                "Oddal",
                "Obróć mapę",
                "Cała mapa",
                "Stolica (H)",
              ][i]
            }
            onClick={() => api.current?.control(i)}
          >
            <Icon />
          </button>
        ))}
      </div>
    </>
  );
}
