import * as T from "three";
import { gsap } from "gsap";
import { position } from "./models";
import { cue } from "./audio";
import {
  dist,
  GameAction,
  GameState,
  getPlayerView,
  route,
  Unit,
} from "./engine";
import { Options } from "./settings";
import { types } from "./data";

type Timeline = gsap.core.Timeline;
const colors = [0xffd251, 0xe39c62, 0x68f197, 0x89eaff, 0xe889ff, 0xa7a0ff];
export function effects(scene: T.Scene) {
  const geo = [
    new T.OctahedronGeometry(0.5),
    new T.DodecahedronGeometry(0.5),
    new T.TorusGeometry(0.45, 0.04, 5, 20),
  ];
  const pool: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [];
  let used = 0;
  function piece(
    tl: Timeline,
    at: number,
    kind: number,
    color: number,
    origin: T.Vector3,
    size: number,
  ) {
    let m = pool[used++];
    if (!m) {
      m = new T.Mesh(
        geo[kind],
        new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
      );
      scene.add(m);
      pool.push(m);
    }
    m.geometry = geo[kind];
    m.material.color.setHex(color);
    m.material.opacity = 1;
    m.visible = false;
    m.position.copy(origin);
    m.scale.setScalar(size);
    m.rotation.set(0, 0, 0);
    tl.set(m, { visible: true }, at);
    return m;
  }
  function play(
    tl: Timeline,
    before: GameState,
    s: GameState,
    a: GameAction,
    path: number[] | undefined,
    models: Map<number, T.Group>,
    options: Options,
    pan: (i: number) => number,
    shake: () => void,
  ) {
    const prior = getPlayerView(before).units,
      current = getPlayerView(s).units;
    const actor = prior.find((x) => x.i === a.i),
      target = prior.find((x) => x.i === a.j);
    const count = [3, 7, 12][options.quality];
    const at = (i: number) => position(i).setY(0.42);
    const impacts = new Map<number, number>();
    function burst(
      i: number,
      start: number,
      f: number,
      healing = false,
      dust = false,
    ) {
      const color: number = dust ? 0xd4b485 : healing ? 0x58ff96 : colors[f];
      const origin = at(i).setY(dust ? 0.08 : 0.36);
      if (!dust) {
        if (!healing && f === 3) {
          for (let branch = 0; branch < 3; branch++) {
            let p = origin.clone();
            for (let n = 0; n < 4; n++) {
              const q = p
                .clone()
                .add(
                  new T.Vector3(
                    (branch - 1) * 0.11 + 0.08 * (n % 2 ? 1 : -1),
                    0.16,
                    0,
                  ),
                );
              const bolt = piece(
                tl,
                start,
                0,
                0xbfffff,
                p.clone().lerp(q, 0.5),
                0.05,
              );
              bolt.scale.y = q.distanceTo(p) * 1.45;
              bolt.rotation.z = -Math.atan2(q.x - p.x, q.y - p.y);
              tl.to(bolt.material, { opacity: 0, duration: 0.21 }, start);
              p = q;
            }
          }
        }
        const ring = piece(tl, start, 2, color, origin, 0.16);
        ring.rotation.x = Math.PI / 2;
        tl.to(ring.scale, { x: 1.15, y: 1.15, duration: 0.32 }, start).to(
          ring.material,
          { opacity: 0, duration: 0.32 },
          start,
        );
      }
      for (let n = 0; n < (dust ? 3 : count); n++) {
        const theta = n * 2.4,
          r = dust ? 0.16 : 0.23 + (n % 4) * 0.06;
        const m = piece(
          tl,
          start,
          f === 1 || f === 4 || dust ? 1 : 0,
          n % 3 || dust ? color : 0xffffff,
          origin,
          dust ? 0.065 : f === 4 ? 0.18 : 0.105,
        );
        const length = dust ? 0.21 : 0.44;
        const rise = healing || f === 4;
        if (f === 2) m.scale.z *= 0.32;
        if (f === 3 || f === 5) m.scale.y *= 2.6;
        m.rotation.z = theta;
        if (f === 0 && !dust)
          m.rotation.z = (Math.round(theta / (Math.PI / 4)) * Math.PI) / 4;
        tl.to(
          m.position,
          {
            x: origin.x + Math.sin(theta) * r,
            z: origin.z + Math.cos(theta) * r,
            duration: length,
            ease: "power1.out",
          },
          start,
        )
          .to(
            m.position,
            {
              y: origin.y + (dust ? 0.12 : rise ? 0.8 : 0.32 + (n % 3) * 0.09),
              duration: rise ? length : length / 2,
              yoyo: !rise,
              repeat: rise ? 0 : 1,
              ease: "power1.out",
            },
            start,
          )
          .to(
            m.scale,
            { x: 0, y: 0, z: 0, duration: length * 0.8 },
            start + length * 0.2,
          );
      }
    }
    function strike(
      src: Unit | undefined,
      dst: Unit | undefined,
      start: number,
      ret = false,
    ) {
      const f = src ? s.players[src.p].f : 0;
      const ranged = src && types[src.t].r > 1;
      const hit = start + (ret ? 0.23 : ranged ? 0.46 : 0.24);
      const model = src && models.get(src.id);
      if (src && dst) {
        const from = at(src.i),
          to = at(dst.i);
        const dir = to.clone().sub(from).normalize();
        if (model) {
          const avatar = model.children[0];
          tl.to(
            avatar.rotation,
            {
              y: Math.atan2(dir.x, dir.z) - model.rotation.y,
              x: -0.16,
              duration: 0.1,
            },
            start,
          )
            .to(avatar.rotation, { x: 0.36, duration: 0.12 }, start + 0.1)
            .to(avatar.rotation, { x: 0, y: 0, duration: 0.2 }, hit);
          if (!ranged)
            tl.to(
              model.position,
              {
                x: from.x + dir.x * 0.42,
                z: from.z + dir.z * 0.42,
                duration: 0.12,
                repeat: 1,
                yoyo: true,
              },
              start + 0.1,
            );
        }
        tl.call(
          () => cue(ranged ? "shot" : "attack", pan(src.i)),
          [],
          start + 0.09,
        );
        if (ranged) {
          const projectile = piece(tl, start + 0.1, 0, colors[f], from, 0.21);
          const progress = { t: 0 };
          tl.to(
            progress,
            {
              t: 1,
              duration: hit - start - 0.1,
              ease: "none",
              onUpdate: () => {
                const t = progress.t;
                projectile.position.lerpVectors(from, to, t);
                projectile.position.y +=
                  4 * t * (1 - t) * (0.26 + 0.12 * dist(src.i, dst.i));
                projectile.rotation.z = t * 9;
              },
            },
            start + 0.1,
          ).set(projectile, { visible: false }, hit);
        }
      }
      if (!dst) return;
      impacts.set(dst.id, hit);
      tl.call(
        () => {
          cue("hit", pan(dst.i));
          if (options.shake) shake();
        },
        [],
        hit,
      );
      burst(dst.i, hit, f);
      const g = models.get(dst.id);
      if (!g) return;
      const after = current.find((x) => x.id === dst.id);
      if (!after) {
        const dead = !s.units.some((x) => x.id === dst.id);
        if (dead) tl.call(() => cue("death", pan(dst.i)), [], hit);
        tl.to(g.rotation, { x: dead ? 1.35 : 0, duration: 0.32 }, hit).to(
          g.scale,
          { x: 0, y: 0, z: 0, duration: 0.32 },
          hit + 0.1,
        );
      } else {
        tl.to(
          g.rotation,
          { x: -0.26, repeat: 1, yoyo: true, duration: 0.095 },
          hit,
        );
        if (after.i !== dst.i) {
          const t = position(after.i);
          tl.to(
            g.position,
            { x: t.x, z: t.z, duration: 0.26, ease: "power2.out" },
            hit,
          );
        }
      }
    }
    if (a.k === "move") {
      const mover = current.find((x) => x.i === a.j);
      const g = mover && models.get(mover.id);
      const way =
        path ??
        (before.p === actor?.p ? route(before, a.i, a.j)?.path : undefined);
      if (g && way && way.length > 1) {
        const avatar = g.children[0];
        way.slice(1).forEach((i, n) => {
          const t = n * 0.22,
            p = position(i),
            d = p.clone().sub(position(way[n]));
          tl.to(
            avatar.rotation,
            { y: Math.atan2(d.x, d.z) - g.rotation.y, duration: 0.09 },
            t,
          )
            .to(
              g.position,
              {
                x: p.x,
                z: p.z,
                ease: n === way.length - 2 ? "power1.out" : "none",
                duration: 0.22,
              },
              t,
            )
            .to(
              avatar.position,
              { y: 0.065, yoyo: true, repeat: 1, duration: 0.11 },
              t,
            )
            .call(
              () =>
                cue(
                  s.board[i] === "f"
                    ? "wood"
                    : s.board[i] === "m"
                      ? "stone"
                      : "move",
                  pan(i),
                ),
              [],
              t + 0.1,
            );
          for (const foot of avatar.children.filter((x) =>
            ["left", "right"].includes(x.name),
          ))
            tl.to(
              foot.rotation,
              {
                x: foot.name === "left" ? -0.75 : 0.75,
                yoyo: true,
                repeat: 1,
                duration: 0.11,
              },
              t,
            );
          burst(i, t + 0.15, 1, false, true);
        });
        tl.to(
          avatar.rotation,
          { y: 0, duration: 0.13 },
          (way.length - 1) * 0.22,
        );
      } else if (g) tl.from(g.scale, { x: 0, y: 0, z: 0, duration: 0.32 });
    } else if (a.k === "attack") {
      strike(actor, target, 0);
      if (
        target &&
        actor &&
        (current.find((u) => u.id === actor.id)?.h ??
          (s.units.some((u) => u.id === actor.id) ? actor.h : 0)) < actor.h
      )
        strike(target, actor, 0.55, true);
    } else if (a.k === "heal" || a.k === "end") {
      for (const u of current)
        if (prior.some((x) => x.id === u.id && x.h < u.h)) {
          burst(u.i, 0.1, 2, true);
          impacts.set(u.id, 0.1);
          tl.call(() => cue("heal", pan(u.i)), [], 0.1);
        }
    } else if (["take", "mine", "build", "hire"].includes(a.k)) {
      burst(a.i, 0.12, 0);
      tl.call(() => cue(a.k, pan(a.i)), [], 0.08);
    }
    return impacts;
  }
  return {
    play,
    reset() {
      used = 0;
      for (const m of pool) m.visible = false;
    },
    dispose() {
      for (const m of pool) m.material.dispose();
      geo.forEach((g) => g.dispose());
    },
  };
}
