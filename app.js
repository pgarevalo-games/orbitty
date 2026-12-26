/* ==========================================================================
   ORBITTY — Core Orbital Physics, Realistic Canvas 2D Renderer & App Logic
   Zero dependencies · Offline-first · RK4 Integration · Dual Input (Touch/Mouse/KB)
   ========================================================================== */

(() => {
  'use strict';

  // --------------------------------------------------------------------------
  // Physical Constants & Unit Calibration
  // World coordinates: origin (0,0) at system barycenter / primary center.
  // Mathematically calibrated so real Earth orbital formulas match HUD km & km/s.
  // --------------------------------------------------------------------------
  const BASE_MU = 1100000;
  const EARTH_RADIUS_W = 44;
  const KM_PER_UNIT = 6371 / EARTH_RADIUS_W; // ~144.795 km per world unit
  const KMS_PER_VEL = Math.sqrt((398600 / KM_PER_UNIT) / BASE_MU); // ~0.050026 km/s per world u/s
  const FIXED_DT = 1 / 120;
  const THRUST_ACCEL = 34; // world u/s^2
  const FUEL_BURN_RATE = 22; // fuel units per sim second
  const AIM_VEL_SCALE = 0.92; // world vel units per world drag unit
  const MAX_AIM_SPEED = 240;
  const STORAGE_KEY = 'orbitty_prefs_v1';

  const FONT_SCALES = ['md', 'lg', 'xl'];

  // --------------------------------------------------------------------------
  // Persistent Preferences Helpers
  // --------------------------------------------------------------------------
  function loadPrefs() {
    const defaults = {
      lang: null,
      muted: false,
      fontScale: 'md',
      age: '8-10',
      mode: 'guided',
      bestDrill: { '5-7': 0, '8-10': 0, '11-13': 0, '14+': 0 },
      bestQuiz: { '5-7': 0, '8-10': 0, '11-13': 0, '14+': 0 },
      completedMissions: { '5-7': [], '8-10': [], '11-13': [], '14+': [] },
      sandboxBadges: []
    };
    let parsed = {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) parsed = JSON.parse(raw) || {};
    } catch (_) {
      parsed = {};
    }
    const resolvedLang = detectInitialLang(parsed.lang);
    return {
      ...defaults,
      ...parsed,
      lang: resolvedLang,
      bestDrill: { ...defaults.bestDrill, ...(parsed.bestDrill || {}) },
      bestQuiz: { ...defaults.bestQuiz, ...(parsed.bestQuiz || {}) },
      completedMissions: { ...defaults.completedMissions, ...(parsed.completedMissions || {}) },
      sandboxBadges: Array.isArray(parsed.sandboxBadges) ? parsed.sandboxBadges : []
    };
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      if (prefs && (prefs.lang === 'es' || prefs.lang === 'en')) {
        localStorage.setItem(SHARED_LANG_KEY, prefs.lang);
      }
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Deterministic Procedural Noise & Photorealistic Celestial Sprite Generator
  // --------------------------------------------------------------------------
  function hash2D(ix, iy, seed) {
    let n = ix * 374761393 + iy * 668265263 + seed * 1442695041;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  }

  function valueNoise(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = hash2D(ix, iy, seed);
    const b = hash2D(ix + 1, iy, seed);
    const c = hash2D(ix, iy + 1, seed);
    const d = hash2D(ix + 1, iy + 1, seed);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }

  function fbm(x, y, seed, octaves = 4) {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      val += amp * valueNoise(x * freq, y * freq, seed + i * 31);
      freq *= 2.04;
      amp *= 0.5;
    }
    return val;
  }

  function createPlanetSprites() {
    const sprites = {};
    const light = { x: -0.6, y: -0.52, z: 0.61 };

    function renderSphere(size, kind) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const img = g.createImageData(size, size);
      const data = img.data;
      const half = size / 2;
      const rad = size * 0.43;

      // Pre-generate deterministic lunar craters
      const craters = [];
      if (kind === 'moon') {
        for (let i = 0; i < 24; i++) {
          const ang = hash2D(i, 1, 77) * Math.PI * 2;
          const dist = Math.sqrt(hash2D(i, 2, 77)) * 0.86;
          craters.push({
            x: Math.cos(ang) * dist,
            y: Math.sin(ang) * dist,
            r: 0.06 + hash2D(i, 3, 77) * 0.16
          });
        }
      }

      for (let py = 0; py < size; py++) {
        for (let px = 0; px < size; px++) {
          const nx = (px - half) / rad;
          const ny = (py - half) / rad;
          const r2 = nx * nx + ny * ny;
          const idx = (py * size + px) * 4;

          if (r2 > 1.0) {
            // Subtle outer atmosphere / corona halo
            if (kind === 'terran' && r2 < 1.24) {
              const d = Math.sqrt(r2);
              const t = Math.max(0, 1 - (d - 1) / 0.12);
              const sunSide = Math.max(0.08, nx * light.x + ny * light.y + 0.55);
              const alpha = Math.pow(t, 2.4) * 0.52 * Math.min(1, sunSide);
              data[idx] = 104;
              data[idx + 1] = 186;
              data[idx + 2] = 228;
              data[idx + 3] = Math.round(alpha * 255);
            } else if (kind === 'giant' && r2 < 1.2) {
              const d = Math.sqrt(r2);
              const t = Math.max(0, 1 - (d - 1) / 0.1);
              const alpha = Math.pow(t, 2.6) * 0.34;
              data[idx] = 216;
              data[idx + 1] = 188;
              data[idx + 2] = 148;
              data[idx + 3] = Math.round(alpha * 255);
            } else if ((kind === 'star_gold' || kind === 'star_amber') && r2 < 1.48) {
              const d = Math.sqrt(r2);
              const t = Math.max(0, 1 - (d - 1) / 0.24);
              const alpha = Math.pow(t, 2.5) * 0.72;
              data[idx] = kind === 'star_gold' ? 255 : 244;
              data[idx + 1] = kind === 'star_gold' ? 226 : 168;
              data[idx + 2] = kind === 'star_gold' ? 168 : 108;
              data[idx + 3] = Math.round(alpha * 255);
            }
            continue;
          }

          const nz = Math.sqrt(Math.max(0, 1 - r2));
          // Spherical texture projection coordinates
          const lon = Math.atan2(nx, nz);
          const lat = Math.asin(Math.max(-1, Math.min(1, ny)));

          // Lambertian diffuse + soft ambient earthshine
          const ndotl = nx * light.x + ny * light.y + nz * light.z;
          const diff = Math.max(0, ndotl);
          const edgeAA = Math.min(1, (1 - Math.sqrt(r2)) * rad * 0.9);
          const fresnel = Math.pow(1 - nz, 2.6);

          let r = 120, gr = 120, b = 120;

          if (kind === 'terran') {
            const cont = fbm(lon * 2.1 + 1.8, lat * 2.2 + 2.4, 19, 5);
            const detail = fbm(lon * 5.8 + 1.3, lat * 5.8 + 7.4, 29, 3);
            const clouds = fbm(lon * 3.1 - 1.2, lat * 3.6 + 1.9, 53, 4);
            const polarBlend = Math.max(0, Math.min(1, (Math.abs(ny) + (detail - 0.5) * 0.16 - 0.84) / 0.09));

            if (cont > 0.47) {
              // Grounded continental terrain (muted forest olive, coastal sage, ochre plateau)
              const elev = Math.min(1, (cont - 0.47) / 0.32);
              const arid = Math.max(0, 1 - Math.abs(ny) * 2.1) * detail;
              r = 62 + elev * 84 + arid * 42 + (detail - 0.5) * 20;
              gr = 94 + elev * 52 + arid * 22 + (detail - 0.5) * 18;
              b = 64 + elev * 28 + (detail - 0.5) * 14;
            } else {
              // Deep realistic oceanic navy-blue with shallow coastal shelf glow
              const depth = Math.pow(cont / 0.47, 1.8);
              r = 14 + depth * 28;
              gr = 44 + depth * 58;
              b = 84 + depth * 64;
              // Subtle ocean specular glint
              const hx = light.x;
              const hy = light.y;
              const hz = light.z + 1;
              const hl = Math.hypot(hx, hy, hz);
              const spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 28);
              r += spec * 54;
              gr += spec * 72;
              b += spec * 86;
            }

            // Soft gradual polar ice blend
            if (polarBlend > 0) {
              r = r * (1 - polarBlend) + 210 * polarBlend;
              gr = gr * (1 - polarBlend) + 220 * polarBlend;
              b = b * (1 - polarBlend) + 228 * polarBlend;
            }

            // Swirling atmospheric cloud bands
            const cloudMask = Math.max(0, (clouds - 0.52) * 2.4);
            if (cloudMask > 0) {
              const cm = Math.min(0.72, cloudMask);
              r = r * (1 - cm) + 230 * cm;
              gr = gr * (1 - cm) + 236 * cm;
              b = b * (1 - cm) + 242 * cm;
            }

            // Realistic lighting + twilight scattering band + Fresnel atmosphere
            const lit = 0.055 + Math.pow(diff, 0.86) * 0.98;
            const twilight = Math.exp(-Math.pow((ndotl - 0.01) / 0.11, 2)) * 0.14;
            r = r * lit + twilight * 180 + fresnel * diff * 74;
            gr = gr * lit + twilight * 102 + fresnel * diff * 144;
            b = b * lit + twilight * 72 + fresnel * diff * 206;
          } else if (kind === 'moon') {
            const reg = fbm(lon * 3.4 + 2.1, lat * 3.4 + 5.7, 91, 4);
            const mare = fbm(lon * 1.4 - 0.8, lat * 1.4 + 1.2, 41, 3);
            let shade = 122 + (reg - 0.5) * 44 - (mare > 0.54 ? (mare - 0.54) * 90 : 0);

            // Procedural directional crater shading
            let craterMod = 0;
            for (let i = 0; i < craters.length; i++) {
              const cr = craters[i];
              const dx = nx - cr.x;
              const dy = ny - cr.y;
              const d = Math.hypot(dx, dy);
              if (d < cr.r) {
                const norm = d / cr.r;
                const dir = (dx * light.x + dy * light.y) / (cr.r + 0.001);
                if (norm > 0.78) {
                  craterMod += (1 - (norm - 0.78) / 0.22) * (dir > 0 ? 18 : -16);
                } else {
                  craterMod += -14 + dir * 24;
                }
              }
            }
            shade = Math.max(46, Math.min(200, shade + craterMod));
            const lit = 0.05 + Math.pow(diff, 0.96) * 0.98;
            r = (shade + 4) * lit;
            gr = shade * lit;
            b = (shade - 5) * lit;
          } else if (kind === 'giant') {
            // Sheared horizontal cloud bands + muted ochre storm oval
            const shear = fbm(lon * 1.6 + 2.0, lat * 4.5 + 1.1, 67, 4);
            const bandVal = Math.sin(lat * 11.5 + shear * 2.1) * 0.5 + 0.5;
            const fine = fbm(lon * 3.8, lat * 12.0 + shear * 1.4, 83, 3);

            r = 148 + bandVal * 66 + (fine - 0.5) * 24;
            gr = 122 + bandVal * 54 + (fine - 0.5) * 20;
            b = 96 + bandVal * 34 + (fine - 0.5) * 16;

            // Anticyclonic storm oval
            const sx = (nx - 0.22) / 0.24;
            const sy = (ny - 0.18) / 0.11;
            const sd = sx * sx + sy * sy;
            if (sd < 1) {
              const st = (1 - sd) * 0.65;
              r = r * (1 - st) + 186 * st;
              gr = gr * (1 - st) + 108 * st;
              b = b * (1 - st) + 84 * st;
            }

            const lit = 0.07 + Math.pow(diff, 0.85) * 0.95;
            const limb = 1 - fresnel * 0.28;
            r = r * lit * limb + fresnel * diff * 46;
            gr = gr * lit * limb + fresnel * diff * 38;
            b = b * lit * limb + fresnel * diff * 26;
          } else if (kind === 'star_gold' || kind === 'star_amber') {
            const gran = fbm(lon * 6.0 + 3.0, lat * 6.0 + 3.0, kind === 'star_gold' ? 101 : 131, 4);
            const limb = 0.45 + 0.55 * Math.pow(nz, 0.48);
            if (kind === 'star_gold') {
              r = (248 + (gran - 0.5) * 18) * limb;
              gr = (218 + (gran - 0.5) * 32) * limb;
              b = (162 + (gran - 0.5) * 40) * limb;
            } else {
              r = (238 + (gran - 0.5) * 22) * limb;
              gr = (156 + (gran - 0.5) * 34) * limb;
              b = (94 + (gran - 0.5) * 32) * limb;
            }
          }

          data[idx] = Math.max(0, Math.min(255, Math.round(r)));
          data[idx + 1] = Math.max(0, Math.min(255, Math.round(gr)));
          data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
          data[idx + 3] = Math.round(Math.max(0, Math.min(1, edgeAA)) * 255);
        }
      }

      g.putImageData(img, 0, 0);
      return c;
    }

    sprites.terran = renderSphere(240, 'terran');
    sprites.moon = renderSphere(128, 'moon');
    sprites.giant = renderSphere(256, 'giant');
    sprites.star_gold = renderSphere(160, 'star_gold');
    sprites.star_amber = renderSphere(160, 'star_amber');
    return sprites;
  }

  function createStarfield(count = 320) {
    const palette = ['#dce8ff', '#edf2fa', '#f6f5ef', '#ffedd2', '#ffd8b0'];
    const stars = [];
    for (let i = 0; i < count; i++) {
      const x = hash2D(i, 11, 307);
      const y = hash2D(i, 23, 307);
      const mag = Math.pow(hash2D(i, 37, 307), 3.1); // realistic magnitude distribution
      const color = palette[Math.floor(hash2D(i, 51, 307) * palette.length)];
      stars.push({
        x,
        y,
        r: 0.45 + mag * 1.45,
        alpha: 0.16 + mag * 0.72,
        color,
        twinkleSpeed: 0.4 + hash2D(i, 67, 307) * 1.4,
        twinklePhase: hash2D(i, 79, 307) * Math.PI * 2
      });
    }
    return stars;
  }

  // --------------------------------------------------------------------------
  // Orbital Mechanics Math & RK4 Integrator
  // --------------------------------------------------------------------------
  function getBodyPosAt(body, t) {
    if (!body.orbit) return { x: body.x, y: body.y };
    const ang = body.orbit.phase + body.orbit.omega * t;
    return {
      x: body.orbit.cx + Math.cos(ang) * body.orbit.r,
      y: body.orbit.cy + Math.sin(ang) * body.orbit.r
    };
  }

  function getBodyVelAt(body, t) {
    if (!body.orbit) return { vx: 0, vy: 0 };
    const ang = body.orbit.phase + body.orbit.omega * t;
    const speed = body.orbit.omega * body.orbit.r;
    return {
      vx: -Math.sin(ang) * speed,
      vy: Math.cos(ang) * speed
    };
  }

  function computeGravityAccel(x, y, bodies, t) {
    let ax = 0;
    let ay = 0;
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      const pos = getBodyPosAt(b, t);
      const dx = pos.x - x;
      const dy = pos.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 4) continue;
      const inv = b.mu / (d2 * Math.sqrt(d2));
      ax += dx * inv;
      ay += dy * inv;
    }
    return { ax, ay };
  }

  function rk4Step(x, y, vx, vy, bodies, t, dt, thrustAx = 0, thrustAy = 0) {
    const g1 = computeGravityAccel(x, y, bodies, t);
    const k1vx = g1.ax + thrustAx;
    const k1vy = g1.ay + thrustAy;
    const k1x = vx;
    const k1y = vy;

    const g2 = computeGravityAccel(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y, bodies, t + 0.5 * dt);
    const k2vx = g2.ax + thrustAx;
    const k2vy = g2.ay + thrustAy;
    const k2x = vx + 0.5 * dt * k1vx;
    const k2y = vy + 0.5 * dt * k1vy;

    const g3 = computeGravityAccel(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y, bodies, t + 0.5 * dt);
    const k3vx = g3.ax + thrustAx;
    const k3vy = g3.ay + thrustAy;
    const k3x = vx + 0.5 * dt * k2vx;
    const k3y = vy + 0.5 * dt * k2vy;

    const g4 = computeGravityAccel(x + dt * k3x, y + dt * k3y, bodies, t + dt);
    const k4vx = g4.ax + thrustAx;
    const k4vy = g4.ay + thrustAy;
    const k4x = vx + dt * k3vx;
    const k4y = vy + dt * k3vy;

    return {
      x: x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
      y: y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
      vx: vx + (dt / 6) * (k1vx + 2 * k2vx + 2 * k3vx + k4vx),
      vy: vy + (dt / 6) * (k1vy + 2 * k2vy + 2 * k3vy + k4vy)
    };
  }

  /**
   * Computes exact two-body Keplerian elements relative to primary body (or total central mu).
   */
  function computeKeplerian(x, y, vx, vy, primary, totalMuOverride = null) {
    const rx = x - primary.x;
    const ry = y - primary.y;
    const r = Math.hypot(rx, ry);
    const v2 = vx * vx + vy * vy;
    const v = Math.sqrt(v2);
    const mu = totalMuOverride || primary.mu;

    if (r < 1) {
      return { r: 0, v, e: 0, energy: -Infinity, rp: 0, ra: 0, a: 0, escape: false, suborbital: true, pePos: null, apPos: null };
    }

    const energy = 0.5 * v2 - mu / r;
    const h = rx * vy - ry * vx;
    const rdotv = rx * vx + ry * vy;
    const factor = v2 - mu / r;

    const ex = (factor * rx - rdotv * vx) / mu;
    const ey = (factor * ry - rdotv * vy) / mu;
    const e = Math.hypot(ex, ey);

    const escape = energy >= 0 || e >= 0.995;
    let a = Infinity;
    let rp = (h * h) / (mu * (1 + e));
    let ra = Infinity;

    if (!escape && Math.abs(energy) > 1e-6) {
      a = -mu / (2 * energy);
      rp = a * (1 - e);
      ra = a * (1 + e);
    }

    let pePos = null;
    let apPos = null;
    if (e > 0.015) {
      const ux = ex / e;
      const uy = ey / e;
      pePos = { x: primary.x + ux * rp, y: primary.y + uy * rp };
      if (!escape && isFinite(ra) && ra < 1200) {
        apPos = { x: primary.x - ux * ra, y: primary.y - uy * ra };
      }
    }

    const suborbital = rp < primary.r + 3;
    const vc = Math.sqrt(mu / r);
    const vesc = Math.sqrt((2 * mu) / r);

    return { r, v, e, energy, a, rp, ra, escape, suborbital, pePos, apPos, vc, vesc };
  }

  /**
   * Predicts trajectory path ahead via RK4 using exact future positions of moving moons/stars.
   */
  function predictTrajectory(x, y, vx, vy, bodies, startTime, steps = 180, dt = 0.055) {
    const pts = [{ x, y }];
    let cx = x, cy = y, cvx = vx, cvy = vy;
    let t = startTime;
    let impact = null;
    let escaped = false;
    let minR = Infinity;
    let maxR = 0;
    const primaryPos = getBodyPosAt(bodies[0], startTime);
    let totalSweep = 0;
    let prevAng = Math.atan2(y - primaryPos.y, x - primaryPos.x);

    for (let i = 0; i < steps; i++) {
      const next = rk4Step(cx, cy, cvx, cvy, bodies, t, dt);
      cx = next.x;
      cy = next.y;
      cvx = next.vx;
      cvy = next.vy;
      t += dt;

      // Check collision with any celestial body at time t
      for (let b = 0; b < bodies.length; b++) {
        const bp = getBodyPosAt(bodies[b], t);
        const dist = Math.hypot(cx - bp.x, cy - bp.y);
        if (dist <= bodies[b].r + 2) {
          impact = { x: cx, y: cy, bodyIndex: b };
          pts.push({ x: cx, y: cy });
          return { pts, impact, escaped, minR, maxR };
        }
      }

      const pr = Math.hypot(cx, cy);
      if (pr < minR) minR = pr;
      if (pr > maxR) maxR = pr;

      pts.push({ x: cx, y: cy });

      const ang = Math.atan2(cy, cx);
      let dAng = ang - prevAng;
      if (dAng > Math.PI) dAng -= Math.PI * 2;
      if (dAng < -Math.PI) dAng += Math.PI * 2;
      totalSweep += Math.abs(dAng);
      prevAng = ang;

      if (pr > 560) {
        escaped = true;
        break;
      }
      if (totalSweep > Math.PI * 2.08 && bodies.length === 1) {
        break;
      }
    }

    return { pts, impact, escaped, minR, maxR };
  }

  // --------------------------------------------------------------------------
  // System Preset Builder
  // --------------------------------------------------------------------------
  function buildSystem(kind, gravityMult = 1.0) {
    const muScale = gravityMult;
    if (kind === 'terran_solo') {
      return [
        { id: 'earth', kind: 'terran', x: 0, y: 0, r: EARTH_RADIUS_W, mu: BASE_MU * muScale, orbit: null }
      ];
    }
    if (kind === 'terran_moon') {
      const mainMu = BASE_MU * muScale;
      const moonOrbitR = 232;
      const moonOmega = Math.sqrt(mainMu / Math.pow(moonOrbitR, 3));
      return [
        { id: 'earth', kind: 'terran', x: 0, y: 0, r: EARTH_RADIUS_W, mu: mainMu, orbit: null },
        {
          id: 'moon',
          kind: 'moon',
          x: moonOrbitR,
          y: 0,
          r: 15,
          mu: BASE_MU * 0.068 * muScale,
          orbit: { cx: 0, cy: 0, r: moonOrbitR, omega: moonOmega, phase: -0.52 }
        }
      ];
    }
    if (kind === 'ringed_giant') {
      const giantMu = BASE_MU * 1.48 * muScale;
      return [
        {
          id: 'giant',
          kind: 'giant',
          x: 0,
          y: 0,
          r: 52,
          mu: giantMu,
          rings: { inner: 66, outer: 106, tilt: -0.28 },
          orbit: null
        }
      ];
    }
    if (kind === 'giant_sandbox') {
      const giantMu = BASE_MU * 1.48 * muScale;
      const mR = 215;
      const mOmega = Math.sqrt(giantMu / Math.pow(mR, 3));
      return [
        {
          id: 'giant',
          kind: 'giant',
          x: 0,
          y: 0,
          r: 52,
          mu: giantMu,
          rings: { inner: 66, outer: 106, tilt: -0.28 },
          orbit: null
        },
        {
          id: 'titan',
          kind: 'moon',
          x: mR,
          y: 0,
          r: 13,
          mu: BASE_MU * 0.055 * muScale,
          orbit: { cx: 0, cy: 0, r: mR, omega: mOmega, phase: 0.4 }
        }
      ];
    }
    if (kind === 'binary') {
      const starMu = BASE_MU * 0.62 * muScale;
      const rSep = 70;
      const omega = Math.sqrt((starMu * 2) / Math.pow(rSep * 2, 3));
      return [
        {
          id: 'starA',
          kind: 'star_gold',
          x: -rSep,
          y: 0,
          r: 23,
          mu: starMu,
          orbit: { cx: 0, cy: 0, r: rSep, omega, phase: Math.PI }
        },
        {
          id: 'starB',
          kind: 'star_amber',
          x: rSep,
          y: 0,
          r: 21,
          mu: starMu,
          orbit: { cx: 0, cy: 0, r: rSep, omega, phase: 0 }
        }
      ];
    }
    return buildSystem('terran_moon', gravityMult);
  }

  // --------------------------------------------------------------------------
  // Main Orbitty Application Controller
  // --------------------------------------------------------------------------
  class OrbittyApp {
    constructor() {
      this.prefs = loadPrefs();
      this.audio = new OrbittyAudio();
      this.audio.setMuted(this.prefs.muted);

      this.canvas = document.getElementById('space-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.sprites = createPlanetSprites();
      this.stars = createStarfield(330);

      // Core UI & simulation state
      this.state = {
        started: false,
        menuOpen: true,
        lang: this.prefs.lang,
        age: this.prefs.age,
        mode: this.prefs.mode,
        fontScale: this.prefs.fontScale,
        paused: false,
        timeWarp: 1,
        zoom: 1,
        simTime: 0,
        wallTime: 0,

        // Sandbox options
        sandboxPreset: 'terran',
        sandboxTool: 'launch',
        gravityMult: 1.0,
        showVectors: true,
        showField: true,
        showGuide: true,
        sandboxBadges: new Set(this.prefs.sandboxBadges),

        // Bodies & Probes
        bodies: [],
        probes: [],
        selectedProbeId: null,
        nextProbeId: 1,
        particles: [],

        // Guided Mission state
        missionIndex: 0,
        missions: [],
        missionState: null,
        hintVisible: false,

        // Timed Drill state
        drill: {
          active: false,
          finished: false,
          timeLeft: 75,
          score: 0,
          streak: 1,
          maxStreak: 1,
          hits: 0,
          attempts: 0,
          targetR: 155,
          targetBand: { min: 130, max: 180 },
          targetMaxEcc: 0.16,
          sweepProgress: 0,
          hasMoon: false
        },

        // Quiz Mastery state
        quiz: {
          index: 0,
          score: 0,
          answered: false,
          selectedOpt: null,
          hintShown: false,
          finished: false
        },

        // Active feedback message (stored as key + params for live EN/ES switching!)
        feedback: null,
        feedbackTimer: 0,

        // Active milestone modal descriptor (for live EN/ES re-rendering!)
        modal: null
      };

      // Input tracking
      this.drag = {
        active: false,
        pointerId: null,
        startScreenX: 0,
        startScreenY: 0,
        startWorldX: 0,
        startWorldY: 0,
        curScreenX: 0,
        curScreenY: 0,
        spawnX: 0,
        spawnY: 0,
        vx: 0,
        vy: 0,
        nearIdeal: false
      };

      this.pointers = new Map(); // for pinch-to-zoom
      this.pinchStartDist = 0;
      this.pinchStartZoom = 1;

      this.thrustInput = { pro: false, retro: false, radIn: false, radOut: false };
      this.keysDown = new Set();

      // Cached DOM references
      this.dom = this._cacheDom();

      // Viewport metrics
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this._bindEvents();
      this._initPwaSupport();
      this._applyFontScale(this.state.fontScale, false);
      this._syncAudioIcon();
      this._handleResize();

      // Prepare background demo orbit while start overlay is displayed
      this._initStartScene();
      this.applyLanguage(this.state.lang, false);
      this._syncStartOverlaySelections();

      this.lastFrameTime = performance.now();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    trackEvent(name, params) {
      if (typeof window.pgTrack === 'function') {
        window.pgTrack(name, Object.assign({ game: 'orbitty', lang: this.state.lang }, params));
      }
    }

    _cacheDom() {
      const byId = (id) => document.getElementById(id);
      return {
        btnFontScale: byId('btn-font-scale'),
        btnMute: byId('btn-mute'),
        iconSoundOn: byId('icon-sound-on'),
        iconSoundOff: byId('icon-sound-off'),
        btnLangEn: byId('btn-lang-en'),
        btnLangEs: byId('btn-lang-es'),

        topLeftBar: byId('top-left-bar'),
        btnBackHub: byId('btn-back-hub'),
        btnOpenMenu: byId('btn-open-menu'),
        modeTabsNav: byId('mode-tabs'),
        activeAgePill: byId('active-age-pill'),
        modeTabs: Array.from(document.querySelectorAll('#mode-tabs .mode-tab')),

        installAppWrap: byId('install-app-wrap'),
        btnInstallApp: byId('btn-install-app'),
        installIosModal: byId('install-ios-modal'),
        btnInstallIosClose: byId('btn-install-ios-close'),

        hudLeft: byId('hud-left'),
        hudMission: byId('hud-mission'),
        btnToggleHud: byId('btn-toggle-hud'),
        hudKicker: byId('hud-kicker'),
        hudTitle: byId('hud-title'),
        hudDesc: byId('hud-desc'),
        hudGoalsWrap: byId('hud-goals-wrap'),
        hudGoals: byId('hud-goals'),

        guidedControls: byId('guided-controls'),
        btnPrevMission: byId('btn-prev-mission'),
        btnNextMission: byId('btn-next-mission'),
        missionCounter: byId('mission-counter'),
        btnMissionHint: byId('btn-mission-hint'),
        missionHintBox: byId('mission-hint-box'),

        drillControls: byId('drill-controls'),
        drillTimer: byId('drill-timer'),
        drillScore: byId('drill-score'),
        drillStreak: byId('drill-streak'),
        drillBest: byId('drill-best'),
        btnDrillRestart: byId('btn-drill-restart'),
        drillTargetSpec: byId('drill-target-spec'),

        sandboxControls: byId('sandbox-controls'),
        sandboxPresetBtns: Array.from(document.querySelectorAll('#sandbox-presets .seg-btn')),
        sandboxToolBtns: Array.from(document.querySelectorAll('#sandbox-tools .seg-btn')),
        sandboxMass: byId('sandbox-mass'),
        sandboxMassVal: byId('sandbox-mass-val'),
        btnOptVectors: byId('btn-opt-vectors'),
        btnOptField: byId('btn-opt-field'),
        btnOptGuide: byId('btn-opt-guide'),
        btnSandboxClear: byId('btn-sandbox-clear'),

        hudTelemetry: byId('hud-telemetry'),
        telStatus: byId('tel-status'),
        lblTelSpeed: byId('lbl-tel-speed'),
        telSpeed: byId('tel-speed'),
        lblTelPe: byId('lbl-tel-pe'),
        telPe: byId('tel-pe'),
        lblTelAp: byId('lbl-tel-ap'),
        telAp: byId('tel-ap'),
        lblTelEcc: byId('lbl-tel-ecc'),
        telEcc: byId('tel-ecc'),
        telFuelWrap: byId('tel-fuel-wrap'),
        lblTelFuel: byId('lbl-tel-fuel'),
        telFuelVal: byId('tel-fuel-val'),
        telFuelBar: byId('tel-fuel-bar'),
        formulaStrip: byId('formula-strip'),

        feedbackBanner: byId('feedback-banner'),
        feedbackText: byId('feedback-text'),

        bottomBar: byId('bottom-bar'),
        btnPause: byId('btn-pause'),
        iconPause: byId('icon-pause'),
        iconPlay: byId('icon-play'),
        warpBtns: Array.from(document.querySelectorAll('.warp-btn')),
        btnReset: byId('btn-reset'),
        btnZoomIn: byId('btn-zoom-in'),
        btnZoomOut: byId('btn-zoom-out'),
        thrusterPad: byId('thruster-pad'),
        thrustBtns: Array.from(document.querySelectorAll('.thrust-btn')),
        radialBtns: Array.from(document.querySelectorAll('.radial-btn')),

        quizPanel: byId('quiz-panel'),
        quizProgress: byId('quiz-progress'),
        quizTopic: byId('quiz-topic'),
        quizScore: byId('quiz-score'),
        quizBest: byId('quiz-best'),
        quizProgressFill: byId('quiz-progress-fill'),
        quizQuestion: byId('quiz-question'),
        btnQuizHint: byId('btn-quiz-hint'),
        quizHintText: byId('quiz-hint-text'),
        quizOptions: byId('quiz-options'),
        quizFeedback: byId('quiz-feedback'),
        quizFeedbackTitle: byId('quiz-feedback-title'),
        quizFeedbackBody: byId('quiz-feedback-body'),
        btnQuizRestart: byId('btn-quiz-restart'),
        btnQuizNext: byId('btn-quiz-next'),

        milestoneModal: byId('milestone-modal'),
        milestoneKicker: byId('milestone-kicker'),
        milestoneTitle: byId('milestone-title'),
        milestoneSummary: byId('milestone-summary'),
        milestoneStats: byId('milestone-stats'),
        milestoneQuiz: byId('milestone-quiz'),
        milestoneQuizQ: byId('milestone-quiz-q'),
        milestoneQuizOpts: byId('milestone-quiz-opts'),
        milestoneQuizFb: byId('milestone-quiz-fb'),
        milestoneQuizFbTitle: byId('milestone-quiz-fb-title'),
        milestoneQuizFbBody: byId('milestone-quiz-fb-body'),
        btnMilestoneSecondary: byId('btn-milestone-secondary'),
        btnMilestonePrimary: byId('btn-milestone-primary'),

        startOverlay: byId('start-overlay'),
        btnCloseMenu: byId('btn-close-menu'),
        ageCards: Array.from(document.querySelectorAll('#age-grid .age-card')),
        modeCards: Array.from(document.querySelectorAll('#mode-grid .mode-card')),
        btnStartLaunch: byId('btn-start-launch')
      };
    }

    t(key, params) {
      return translate(this.state.lang, key, params);
    }

    profile() {
      return AGE_PROFILES[this.state.age] || AGE_PROFILES['8-10'];
    }

    // ------------------------------------------------------------------------
    // Camera & Coordinate Projection
    // ------------------------------------------------------------------------
    _getCameraFrame() {
      const w = this.viewW;
      const h = this.viewH;
      let cx = w * 0.5;
      let cy = h * 0.5;
      let availW = w;
      let availH = h;

      if (!this.state.menuOpen && this.state.started) {
        if (this.state.mode === 'quiz') {
          const panelH = this.dom.quizPanel.offsetHeight || Math.min(h * 0.48, 360);
          availH = Math.max(180, h - panelH - 58);
          cy = 52 + availH * 0.5;
        } else if (w > 820) {
          const leftInset = 328;
          availW = Math.max(300, w - leftInset - 20);
          cx = leftInset + availW * 0.5;
          availH = h - 96;
          cy = h * 0.48;
        } else {
          // Mobile portrait: center playfield cleanly in open space below HUD stack
          const hudH = this.dom.hudLeft.offsetHeight || 160;
          const topClear = 104 + Math.min(hudH, h * 0.34);
          const bottomClear = 84;
          availH = Math.max(240, h - topClear - bottomClear);
          cy = topClear + availH * 0.5;
        }
      }

      const baseScale = Math.min(availW, availH) / 740;
      const scale = Math.max(0.32, baseScale) * this.state.zoom;
      return { cx, cy, scale };
    }

    worldToScreen(wx, wy) {
      const cam = this._getCameraFrame();
      return {
        x: cam.cx + wx * cam.scale,
        y: cam.cy + wy * cam.scale
      };
    }

    screenToWorld(sx, sy) {
      const cam = this._getCameraFrame();
      return {
        x: (sx - cam.cx) / cam.scale,
        y: (sy - cam.cy) / cam.scale
      };
    }

    // ------------------------------------------------------------------------
    // Event Listeners (Pointer, Touch, Keyboard, UI)
    // ------------------------------------------------------------------------
    _bindEvents() {
      window.addEventListener('resize', () => this._handleResize());
      window.addEventListener('blur', () => this._stopAllThrust());

      // Unlock Web Audio on first gesture anywhere
      const unlockOnce = () => {
        this.audio.unlock();
        window.removeEventListener('pointerdown', unlockOnce);
        window.removeEventListener('keydown', unlockOnce);
      };
      window.addEventListener('pointerdown', unlockOnce, { passive: true });
      window.addEventListener('keydown', unlockOnce, { passive: true });

      // Top-right global controls
      this.dom.btnLangEn.addEventListener('click', () => {
        this.audio.playClick();
        this.applyLanguage('en', true);
      });
      this.dom.btnLangEs.addEventListener('click', () => {
        this.audio.playClick();
        this.applyLanguage('es', true);
      });

      // Mobile PWA install button & iOS home-screen guide modal
      if (this.dom.btnInstallApp) {
        this.dom.btnInstallApp.addEventListener('click', () => {
          this.audio.playClick();
          this._handleInstallAppClick();
        });
      }
      if (this.dom.btnInstallIosClose) {
        this.dom.btnInstallIosClose.addEventListener('click', () => {
          this.audio.playClick();
          this._closeInstallIosModal();
        });
      }
      if (this.dom.installIosModal) {
        this.dom.installIosModal.addEventListener('click', (e) => {
          if (e.target === this.dom.installIosModal) {
            this._closeInstallIosModal();
          }
        });
      }
      this.dom.btnMute.addEventListener('click', () => {
        const nextMuted = !this.audio.isMuted();
        this.audio.setMuted(nextMuted);
        this.prefs.muted = nextMuted;
        savePrefs(this.prefs);
        this._syncAudioIcon();
        if (!nextMuted) this.audio.playToggle(true);
      });
      this.dom.btnFontScale.addEventListener('click', () => {
        this.audio.playClick();
        const idx = (FONT_SCALES.indexOf(this.state.fontScale) + 1) % FONT_SCALES.length;
        this._applyFontScale(FONT_SCALES[idx], true);
      });

      // Start / Setup overlay controls
      this.dom.ageCards.forEach((card) => {
        card.addEventListener('click', () => {
          this.audio.playClick();
          this.state.age = card.dataset.age;
          this._syncStartOverlaySelections();
        });
      });

      this.dom.modeCards.forEach((card) => {
        card.addEventListener('click', () => {
          this.audio.playClick();
          this.state.mode = card.dataset.mode;
          this._syncStartOverlaySelections();
        });
      });

      this.dom.btnStartLaunch.addEventListener('click', () => {
        this.audio.playToggle(true);
        this.launchFromSetup();
      });

      this.dom.btnCloseMenu.addEventListener('click', () => {
        this.audio.playClick();
        this.closeMenu(false);
      });

      // Top-left nav bar
      this.dom.btnOpenMenu.addEventListener('click', () => {
        this.audio.playClick();
        this.openMenu();
      });

      this.dom.modeTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          const targetMode = tab.dataset.mode;
          if (targetMode === this.state.mode) return;
          this.audio.playClick();
          this.switchMode(targetMode);
        });
      });

      // Left HUD collapse
      this.dom.btnToggleHud.addEventListener('click', () => {
        this.audio.playClick();
        const collapsed = this.dom.hudMission.classList.toggle('collapsed');
        this.dom.btnToggleHud.setAttribute('aria-expanded', String(!collapsed));
      });

      // Guided mission navigation & hint
      this.dom.btnPrevMission.addEventListener('click', () => {
        if (this.state.missionIndex > 0) {
          this.audio.playClick();
          this.loadGuidedMission(this.state.missionIndex - 1);
        }
      });
      this.dom.btnNextMission.addEventListener('click', () => {
        if (this.state.missionIndex < this.state.missions.length - 1) {
          this.audio.playClick();
          this.loadGuidedMission(this.state.missionIndex + 1);
        }
      });
      this.dom.btnMissionHint.addEventListener('click', () => {
        this.audio.playToggle(!this.state.hintVisible);
        this.state.hintVisible = !this.state.hintVisible;
        this._renderMissionHud();
      });

      // Drill restart
      this.dom.btnDrillRestart.addEventListener('click', () => {
        this.audio.playClick();
        this.startDrillRun();
      });

      // Sandbox controls
      this.dom.sandboxPresetBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.state.sandboxPreset = btn.dataset.preset;
          this._setupSandboxSystem(true);
          this._renderSandboxControls();
        });
      });
      this.dom.sandboxToolBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.state.sandboxTool = btn.dataset.tool;
          this._renderSandboxControls();
        });
      });
      this.dom.sandboxMass.addEventListener('input', () => {
        const mult = parseFloat(this.dom.sandboxMass.value);
        this.state.gravityMult = mult;
        this.dom.sandboxMassVal.textContent = `${mult.toFixed(2)}×`;
        this._updateSandboxGravityScale();
      });
      this.dom.btnOptVectors.addEventListener('click', () => {
        this.state.showVectors = !this.state.showVectors;
        this.audio.playToggle(this.state.showVectors);
        this._renderSandboxControls();
      });
      this.dom.btnOptField.addEventListener('click', () => {
        this.state.showField = !this.state.showField;
        this.audio.playToggle(this.state.showField);
        this._renderSandboxControls();
      });
      this.dom.btnOptGuide.addEventListener('click', () => {
        this.state.showGuide = !this.state.showGuide;
        this.audio.playToggle(this.state.showGuide);
        this._renderSandboxControls();
      });
      this.dom.btnSandboxClear.addEventListener('click', () => {
        this.audio.playClick();
        this._setupSandboxSystem(true);
        this.showFeedback('fb.sandboxCleared', null, 'info', 2.4);
      });

      // Bottom time / reset / zoom controls
      this.dom.btnPause.addEventListener('click', () => {
        this.audio.playToggle(this.state.paused);
        this.togglePause();
      });
      this.dom.warpBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.setTimeWarp(parseFloat(btn.dataset.warp));
        });
      });
      this.dom.btnReset.addEventListener('click', () => {
        this.audio.playClick();
        this.resetCurrentActivity();
      });
      this.dom.btnZoomIn.addEventListener('click', () => {
        this.audio.playClick();
        this.setZoom(this.state.zoom * 1.18);
      });
      this.dom.btnZoomOut.addEventListener('click', () => {
        this.audio.playClick();
        this.setZoom(this.state.zoom / 1.18);
      });

      // Tactile on-screen thruster buttons (Pointer Events for touch & mouse hold)
      this.dom.thrustBtns.forEach((btn) => {
        const dir = btn.dataset.thrust;
        const start = (e) => {
          e.preventDefault();
          this.audio.unlock();
          btn.setPointerCapture(e.pointerId);
          this.thrustInput[dir] = true;
          btn.classList.add('firing');
        };
        const stop = (e) => {
          this.thrustInput[dir] = false;
          btn.classList.remove('firing');
          if (e && e.pointerId !== undefined) {
            try { btn.releasePointerCapture(e.pointerId); } catch (_) {}
          }
        };
        btn.addEventListener('pointerdown', start);
        btn.addEventListener('pointerup', stop);
        btn.addEventListener('pointercancel', stop);
        btn.addEventListener('lostpointercapture', stop);
      });

      // Quiz controls
      this.dom.btnQuizHint.addEventListener('click', () => {
        this.state.quiz.hintShown = !this.state.quiz.hintShown;
        this.audio.playToggle(this.state.quiz.hintShown);
        this._renderQuizCard();
      });
      this.dom.btnQuizNext.addEventListener('click', () => {
        this.audio.playClick();
        this._advanceQuiz();
      });
      this.dom.btnQuizRestart.addEventListener('click', () => {
        this.audio.playClick();
        this.startQuizMode();
      });

      // Canvas Pointer Events (Unified Desktop Mouse + Mobile Touch + Pinch Zoom)
      this.canvas.addEventListener('pointerdown', (e) => this._onCanvasPointerDown(e));
      this.canvas.addEventListener('pointermove', (e) => this._onCanvasPointerMove(e));
      this.canvas.addEventListener('pointerup', (e) => this._onCanvasPointerUp(e));
      this.canvas.addEventListener('pointercancel', (e) => this._onCanvasPointerUp(e));
      this.canvas.addEventListener('wheel', (e) => {
        if (this.state.menuOpen || this.state.mode === 'quiz') return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.09 : 0.92;
        this.setZoom(this.state.zoom * factor);
      }, { passive: false });

      // Keyboard shortcuts
      window.addEventListener('keydown', (e) => this._onKeyDown(e));
      window.addEventListener('keyup', (e) => this._onKeyUp(e));
    }

    _handleResize() {
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.viewW * this.dpr);
      this.canvas.height = Math.round(this.viewH * this.dpr);
    }

    _applyFontScale(scale, persist = true) {
      this.state.fontScale = FONT_SCALES.includes(scale) ? scale : 'md';
      document.body.dataset.fontScale = this.state.fontScale;
      const labels = { md: 'A', lg: 'A+', xl: 'A++' };
      this.dom.btnFontScale.querySelector('.font-scale-label').textContent = labels[this.state.fontScale] || 'A';
      if (persist) {
        this.prefs.fontScale = this.state.fontScale;
        savePrefs(this.prefs);
      }
    }

    _syncAudioIcon() {
      const muted = this.audio.isMuted();
      this.dom.btnMute.setAttribute('aria-pressed', String(muted));
      this.dom.iconSoundOn.classList.toggle('hidden', muted);
      this.dom.iconSoundOff.classList.toggle('hidden', !muted);
      this.dom.btnMute.title = this.t(muted ? 'ui.unmute' : 'ui.mute');
      this.dom.btnMute.setAttribute('aria-label', this.t(muted ? 'ui.unmute' : 'ui.mute'));
    }

    // ------------------------------------------------------------------------
    // Instantaneous Zero-Reset Bilingual Update
    // ------------------------------------------------------------------------
    applyLanguage(lang, persist = true) {
      this.state.lang = lang === 'es' ? 'es' : 'en';
      document.documentElement.lang = this.state.lang;
      document.title = this.t('app.title');

      this.dom.btnLangEn.classList.toggle('active', this.state.lang === 'en');
      this.dom.btnLangEn.setAttribute('aria-pressed', String(this.state.lang === 'en'));
      this.dom.btnLangEs.classList.toggle('active', this.state.lang === 'es');
      this.dom.btnLangEs.setAttribute('aria-pressed', String(this.state.lang === 'es'));

      // Update every static data-i18n element
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        el.textContent = this.t(key);
      });

      // Update dynamic tooltips & age-scaled telemetry / thruster labels
      this.dom.btnFontScale.title = this.t('ui.textSize');
      this.dom.btnOpenMenu.title = this.t('ui.menu');
      if (this.dom.btnBackHub) {
        this.dom.btnBackHub.setAttribute('aria-label', this.t('ui.backHubAria'));
      }
      if (this.dom.btnInstallApp) {
        this.dom.btnInstallApp.setAttribute('aria-label', this.t('install.aria'));
      }
      this._syncAudioIcon();
      this._syncAgeScaledLabels();

      // Re-render current active panel without disturbing any physics/timers/progress
      if (this.state.started) {
        if (this.state.mode === 'guided') {
          this.state.missions = getGuidedMissions(this.state.age);
          this._renderMissionHud();
        } else if (this.state.mode === 'drill') {
          this._renderDrillHud();
        } else if (this.state.mode === 'sandbox') {
          this._renderSandboxHud();
        } else if (this.state.mode === 'quiz') {
          this._renderQuizCard();
        }
        this._renderFeedbackBanner();
        if (this.state.modal) {
          this._renderMilestoneModal();
        }
      }

      if (persist) {
        this.prefs.lang = this.state.lang;
        savePrefs(this.prefs);
        this.trackEvent('language_change', { lang: this.state.lang });
      }
    }

    // ------------------------------------------------------------------------
    // Mobile PWA Shortcut & Standalone Browser Detection
    // ------------------------------------------------------------------------
    _isStandaloneMode() {
      const mqStandalone =
        typeof window.matchMedia === 'function' &&
        (window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches ||
          window.matchMedia('(display-mode: minimal-ui)').matches);
      const iosStandalone = typeof window.navigator !== 'undefined' && window.navigator.standalone === true;
      return Boolean(mqStandalone || iosStandalone);
    }

    _isIosMobileBrowser() {
      if (typeof window.navigator === 'undefined') return false;
      const ua = String(window.navigator.userAgent || '');
      const isIosUa = /iphone|ipad|ipod/i.test(ua);
      const isIpadOs = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
      return isIosUa || isIpadOs;
    }

    _updateHubBackLinkVisibility() {
      if (!this.dom.btnBackHub) return;
      this.dom.btnBackHub.classList.toggle('hidden', this._isStandaloneMode());
    }

    _updateInstallButtonVisibility() {
      if (!this.dom.installAppWrap) return;
      if (this._isStandaloneMode()) {
        this.dom.installAppWrap.classList.add('hidden');
        return;
      }
      const canInstall = Boolean(this._deferredInstallPrompt) || this._isIosMobileBrowser();
      this.dom.installAppWrap.classList.toggle('hidden', !canInstall);
    }

    _updateStandaloneUI() {
      this._updateHubBackLinkVisibility();
      this._updateInstallButtonVisibility();
    }

    _openInstallIosModal() {
      if (this.dom.installIosModal) {
        this.dom.installIosModal.classList.remove('hidden');
      }
    }

    _closeInstallIosModal() {
      if (this.dom.installIosModal) {
        this.dom.installIosModal.classList.add('hidden');
      }
    }

    async _handleInstallAppClick() {
      if (this._deferredInstallPrompt) {
        const promptEvent = this._deferredInstallPrompt;
        this._deferredInstallPrompt = null;
        try {
          await promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          this.trackEvent('pwa_install', {
            platform: 'native_prompt',
            outcome: choice && choice.outcome ? choice.outcome : 'unknown'
          });
        } catch (_) {}
        this._updateInstallButtonVisibility();
        return;
      }

      if (this._isIosMobileBrowser()) {
        this.trackEvent('pwa_install', {
          platform: 'ios_guide',
          outcome: 'guide_opened'
        });
        this._openInstallIosModal();
      }
    }

    _initPwaSupport() {
      this._deferredInstallPrompt = null;

      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this._deferredInstallPrompt = e;
        this._updateInstallButtonVisibility();
      });

      window.addEventListener('appinstalled', () => {
        this._deferredInstallPrompt = null;
        this._closeInstallIosModal();
        this._updateStandaloneUI();
        this.trackEvent('pwa_install', {
          platform: 'native_prompt',
          outcome: 'installed'
        });
      });

      if (typeof window.matchMedia === 'function') {
        ['(display-mode: standalone)', '(display-mode: fullscreen)', '(display-mode: minimal-ui)'].forEach((query) => {
          const mq = window.matchMedia(query);
          if (mq && typeof mq.addEventListener === 'function') {
            mq.addEventListener('change', () => this._updateStandaloneUI());
          }
        });
      }

      this._updateStandaloneUI();

      // Register Service Worker over HTTPS or localhost (never over file://)
      const isSecureHost =
        window.location &&
        (window.location.protocol === 'https:' ||
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1');
      if (isSecureHost && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const registerSw = () => {
          navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
        };
        if (document.readyState === 'complete') {
          registerSw();
        } else {
          window.addEventListener('load', registerSw, { once: true });
        }
      }
    }

    _syncAgeScaledLabels() {
      const p = this.profile();
      const tech = p.vocab === 'tech';
      this.dom.lblTelSpeed.textContent = this.t(tech ? 'telemetry.speed.tech' : 'telemetry.speed.simple');
      this.dom.lblTelPe.textContent = this.t(tech ? 'telemetry.pe.tech' : 'telemetry.pe.simple');
      this.dom.lblTelAp.textContent = this.t(tech ? 'telemetry.ap.tech' : 'telemetry.ap.simple');
      this.dom.lblTelEcc.textContent = this.t(tech ? 'telemetry.ecc.tech' : 'telemetry.ecc.simple');
      this.dom.lblTelFuel.textContent = this.t(tech ? 'telemetry.fuel.tech' : 'telemetry.fuel.simple');

      // Thruster button labels adapt to age vocabulary
      const proLbl = document.querySelector('#btn-thrust-pro .thrust-lbl');
      const retroLbl = document.querySelector('#btn-thrust-retro .thrust-lbl');
      if (proLbl) proLbl.textContent = this.t(tech ? 'thrust.pro.tech' : 'thrust.pro');
      if (retroLbl) retroLbl.textContent = this.t(tech ? 'thrust.retro.tech' : 'thrust.retro');

      // Show radial thrusters for 11-13, 14+, or Sandbox mode
      const showRad = p.showRadialThrusters || this.state.mode === 'sandbox';
      this.dom.radialBtns.forEach((btn) => btn.classList.toggle('hidden', !showRad));

      // Show live orbital formulas for 14+
      this.dom.formulaStrip.classList.toggle('hidden', !p.showFormulas);
      this.dom.activeAgePill.textContent = this.state.age;
    }

    // ------------------------------------------------------------------------
    // Start Overlay / Age & Mode Switching
    // ------------------------------------------------------------------------
    _initStartScene() {
      this.state.bodies = buildSystem('terran_moon', 1.0);
      this.state.probes = [];
      // Launch a serene demo satellite orbiting the Terran planet behind the start overlay
      const r = 138;
      const v = Math.sqrt(BASE_MU / r);
      this._createProbe(0, -r, v * 1.04, 0, { staged: false, fuel: Infinity });
    }

    _syncStartOverlaySelections() {
      this.dom.ageCards.forEach((c) => {
        const active = c.dataset.age === this.state.age;
        c.classList.toggle('active', active);
        c.setAttribute('aria-checked', String(active));
      });
      this.dom.modeCards.forEach((c) => {
        const active = c.dataset.mode === this.state.mode;
        c.classList.toggle('active', active);
        c.setAttribute('aria-checked', String(active));
      });
      this.dom.btnCloseMenu.classList.toggle('hidden', !this.state.started);
    }

    openMenu() {
      this._stopAllThrust();
      this.state.menuOpen = true;
      document.body.classList.remove('sim-active');
      this.dom.startOverlay.classList.remove('hidden');
      this._syncStartOverlaySelections();
    }

    closeMenu(applyChanges = false) {
      this.state.menuOpen = false;
      this.dom.startOverlay.classList.add('hidden');
      if (applyChanges) {
        this.launchFromSetup();
      } else if (this.state.started) {
        document.body.classList.add('sim-active');
      }
    }

    launchFromSetup() {
      const prevAge = this.prefs.age;
      this.prefs.age = this.state.age;
      this.prefs.mode = this.state.mode;
      savePrefs(this.prefs);

      this.state.started = true;
      this.state.menuOpen = false;
      this.state.paused = false;
      this.state.zoom = 1;
      document.body.classList.add('sim-active');
      this._syncPauseIcon();
      this.dom.startOverlay.classList.add('hidden');
      this.dom.btnOpenMenu.classList.remove('hidden');
      this.dom.modeTabsNav.classList.remove('hidden');
      this._closeMilestoneModal();

      this._syncAgeScaledLabels();
      this.switchMode(this.state.mode, true);

      if (prevAge !== this.state.age) {
        this.showFeedback('fb.ageSwitched', { age: this.state.age }, 'info', 2.8);
      }
    }

    switchMode(mode, forceInit = false) {
      this._stopAllThrust();
      this._closeMilestoneModal();
      this.state.feedback = null;
      this.state.feedbackTimer = 0;
      this._renderFeedbackBanner();

      this.state.mode = mode;
      this.prefs.mode = mode;
      savePrefs(this.prefs);
      this.state.paused = false;
      this.setTimeWarp(1);
      this._syncPauseIcon();

      // Auto-collapse mission description drawer on narrow portrait mobile so space stays wide open
      if (this.viewW <= 780 && mode !== 'quiz') {
        this.dom.hudMission.classList.add('collapsed');
        this.dom.btnToggleHud.setAttribute('aria-expanded', 'false');
      } else {
        this.dom.hudMission.classList.remove('collapsed');
        this.dom.btnToggleHud.setAttribute('aria-expanded', 'true');
      }

      // Update top mode tabs
      this.dom.modeTabs.forEach((tab) => {
        tab.classList.toggle('active', tab.dataset.mode === mode);
      });

      // Toggle major layout regions
      const isQuiz = mode === 'quiz';
      this.dom.hudLeft.classList.toggle('hidden', isQuiz);
      this.dom.bottomBar.classList.toggle('hidden', isQuiz);
      this.dom.quizPanel.classList.toggle('hidden', !isQuiz);

      this.dom.guidedControls.classList.toggle('hidden', mode !== 'guided');
      this.dom.drillControls.classList.toggle('hidden', mode !== 'drill');
      this.dom.sandboxControls.classList.toggle('hidden', mode !== 'sandbox');
      this._syncAgeScaledLabels();

      // Reset zoom cleanly per mode
      this.state.zoom = 1;

      if (mode === 'sandbox') {
        this.startSandboxMode();
      } else if (mode === 'guided') {
        this.state.missions = getGuidedMissions(this.state.age);
        const startIdx = forceInit ? 0 : Math.min(this.state.missionIndex, this.state.missions.length - 1);
        this.loadGuidedMission(startIdx);
      } else if (mode === 'drill') {
        this.startDrillRun();
      } else if (mode === 'quiz') {
        this.startQuizMode();
      }

      this.trackEvent('game_start', {
        mode,
        age: this.state.age
      });
    }

    // ------------------------------------------------------------------------
    // Probe Helpers & Particle Effects
    // ------------------------------------------------------------------------
    _createProbe(x, y, vx, vy, opts = {}) {
      const id = this.state.nextProbeId++;
      const probe = {
        id,
        x,
        y,
        vx,
        vy,
        staged: Boolean(opts.staged),
        alive: true,
        crashed: false,
        escaped: false,
        fuel: opts.fuel !== undefined ? opts.fuel : Infinity,
        maxFuel: opts.fuel !== undefined ? opts.fuel : Infinity,
        trail: [],
        angle: Math.atan2(vy, vx) || 0,
        sweepRad: 0,
        bandSweepRad: 0,
        lastAng: Math.atan2(y, x),
        flybyLogged: false,
        minMoonDist: Infinity,
        maxReachedR: Math.hypot(x, y),
        ageSec: 0
      };
      this.state.probes.push(probe);
      this.state.selectedProbeId = id;
      return probe;
    }

    getActiveProbe() {
      if (!this.state.probes.length) return null;
      const found = this.state.probes.find((p) => p.id === this.state.selectedProbeId);
      return found || this.state.probes[this.state.probes.length - 1];
    }

    _spawnThrustParticle(probe, dirX, dirY) {
      const spread = (Math.random() - 0.5) * 0.35;
      const cos = Math.cos(spread);
      const sin = Math.sin(spread);
      const px = dirX * cos - dirY * sin;
      const py = dirX * sin + dirY * cos;
      const spd = 48 + Math.random() * 45;
      this.state.particles.push({
        x: probe.x + dirX * 5,
        y: probe.y + dirY * 5,
        vx: probe.vx + px * spd,
        vy: probe.vy + py * spd,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        size: 1.4 + Math.random() * 1.4,
        color: '#9ee8f5'
      });
    }

    _spawnImpactParticles(x, y) {
      for (let i = 0; i < 22; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 18 + Math.random() * 68;
        this.state.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          size: 1.5 + Math.random() * 2.2,
          color: i % 2 === 0 ? '#e39a5c' : '#d46a6a'
        });
      }
    }

    // ------------------------------------------------------------------------
    // MODE 1: Free / Sandbox Mode
    // ------------------------------------------------------------------------
    startSandboxMode() {
      this._setupSandboxSystem(true);
      this._renderSandboxControls();
      this._renderSandboxHud();
      this.showFeedback('fb.welcome.sandbox', null, 'info', 4.5);
    }

    _setupSandboxSystem(clearProbes = true) {
      const map = { terran: 'terran_moon', giant: 'giant_sandbox', binary: 'binary' };
      const sysKey = map[this.state.sandboxPreset] || 'terran_moon';
      this.state.bodies = buildSystem(sysKey, this.state.gravityMult);
      this.state.simTime = 0;
      if (clearProbes) {
        this.state.probes = [];
        this.state.particles = [];
        this.state.selectedProbeId = null;
        // Drop one clean starter probe in orbit so space immediately feels alive
        const r = this.state.sandboxPreset === 'binary' ? 195 : 145;
        const totalMu = this.state.bodies.reduce((s, b) => s + b.mu, 0);
        const v = Math.sqrt(totalMu / r);
        this._createProbe(0, -r, v, 0, { staged: false, fuel: Infinity });
      }
    }

    _updateSandboxGravityScale() {
      const map = { terran: 'terran_moon', giant: 'giant_sandbox', binary: 'binary' };
      const fresh = buildSystem(map[this.state.sandboxPreset] || 'terran_moon', this.state.gravityMult);
      for (let i = 0; i < this.state.bodies.length; i++) {
        if (fresh[i]) {
          this.state.bodies[i].mu = fresh[i].mu;
          if (this.state.bodies[i].orbit && fresh[i].orbit) {
            this.state.bodies[i].orbit.omega = fresh[i].orbit.omega;
          }
        } else if (this.state.bodies[i].orbit) {
          const primaryMu = this.state.bodies[0].mu;
          this.state.bodies[i].orbit.omega = Math.sqrt(primaryMu / Math.pow(this.state.bodies[i].orbit.r, 3));
        }
      }
    }

    _renderSandboxControls() {
      this.dom.sandboxPresetBtns.forEach((b) => b.classList.toggle('active', b.dataset.preset === this.state.sandboxPreset));
      this.dom.sandboxToolBtns.forEach((b) => b.classList.toggle('active', b.dataset.tool === this.state.sandboxTool));
      this.dom.sandboxMass.value = String(this.state.gravityMult);
      this.dom.sandboxMassVal.textContent = `${this.state.gravityMult.toFixed(2)}×`;

      this.dom.btnOptVectors.classList.toggle('active', this.state.showVectors);
      this.dom.btnOptVectors.setAttribute('aria-pressed', String(this.state.showVectors));
      this.dom.btnOptField.classList.toggle('active', this.state.showField);
      this.dom.btnOptField.setAttribute('aria-pressed', String(this.state.showField));
      this.dom.btnOptGuide.classList.toggle('active', this.state.showGuide);
      this.dom.btnOptGuide.setAttribute('aria-pressed', String(this.state.showGuide));
    }

    _renderSandboxHud() {
      this.dom.hudKicker.textContent = this.t('sandbox.kicker');
      this.dom.hudTitle.textContent = this.t('sandbox.title');
      this.dom.hudDesc.textContent = this.t(`sandbox.desc.${this.state.age}`);
      this.dom.hudGoalsWrap.classList.remove('hidden');

      const badges = [
        { id: 'orbit', label: this.t('sandbox.goal.orbit') },
        { id: 'multi', label: this.t('sandbox.goal.multi') },
        { id: 'escape', label: this.t('sandbox.goal.escape') },
        { id: 'flyby', label: this.t('sandbox.goal.flyby') }
      ];

      this._renderGoalList(
        badges.map((b) => ({
          label: b.label,
          done: this.state.sandboxBadges.has(b.id),
          progress: this.state.sandboxBadges.has(b.id) ? 1 : 0
        }))
      );
    }

    _awardSandboxBadge(badgeId) {
      if (this.state.sandboxBadges.has(badgeId)) return;
      this.state.sandboxBadges.add(badgeId);
      this.prefs.sandboxBadges = Array.from(this.state.sandboxBadges);
      savePrefs(this.prefs);
      this.audio.playCheckpoint();
      this._renderSandboxHud();
      this.showFeedback('fb.stepDone', { step: this.t(`sandbox.goal.${badgeId}`) }, 'success', 3.2);
      this.trackEvent('sandbox_badge', { badge: badgeId, age: this.state.age });
    }

    // ------------------------------------------------------------------------
    // MODE 2: Guided Challenge Mode
    // ------------------------------------------------------------------------
    loadGuidedMission(index) {
      this._stopAllThrust();
      this._closeMilestoneModal();
      this.state.missions = getGuidedMissions(this.state.age);
      this.state.missionIndex = Math.max(0, Math.min(index, this.state.missions.length - 1));
      const m = this.state.missions[this.state.missionIndex];

      this.state.bodies = buildSystem(m.system, 1.0);
      this.state.probes = [];
      this.state.particles = [];
      this.state.simTime = 0;
      this.state.hintVisible = false;

      if (m.preOrbit) {
        const r = Math.hypot(m.spawn.x, m.spawn.y);
        const v = Math.sqrt(this.state.bodies[0].mu / r);
        this._createProbe(m.spawn.x, m.spawn.y, v, 0, { staged: false, fuel: m.fuelBudget });
      } else {
        this._createProbe(m.spawn.x, m.spawn.y, 0, 0, { staged: true, fuel: m.fuelBudget });
      }

      this.state.missionState = {
        completed: false,
        stepsDone: {},
        progress: {},
        flybyDone: false,
        flybyCleared: false,
        outerReached: false,
        raisedAp: false,
        fuelEmptyNotified: false
      };

      this._renderMissionHud();
      this.showFeedback('fb.welcome.guided', null, 'info', 4.2);
    }

    _renderMissionHud() {
      const m = this.state.missions[this.state.missionIndex];
      if (!m) return;
      const ms = this.state.missionState || { stepsDone: {}, progress: {} };

      this.dom.hudKicker.textContent = this.t('guided.kicker', {
        n: this.state.missionIndex + 1,
        total: this.state.missions.length
      });
      this.dom.hudTitle.textContent = pickLang(m.title, this.state.lang);
      this.dom.hudDesc.textContent = pickLang(m.desc, this.state.lang);

      this.dom.missionCounter.textContent = `${this.state.missionIndex + 1} / ${this.state.missions.length}`;
      this.dom.btnPrevMission.disabled = this.state.missionIndex === 0;
      this.dom.btnNextMission.disabled = this.state.missionIndex >= this.state.missions.length - 1;

      this.dom.btnMissionHint.textContent = this.t(this.state.hintVisible ? 'ui.hideHint' : 'ui.hint');
      this.dom.missionHintBox.classList.toggle('hidden', !this.state.hintVisible);
      this.dom.missionHintBox.textContent = pickLang(m.hint, this.state.lang);

      this.dom.hudGoalsWrap.classList.remove('hidden');
      this._renderGoalList(
        m.steps.map((s) => ({
          label: pickLang(s.label, this.state.lang),
          done: Boolean(ms.stepsDone[s.id]),
          progress: ms.stepsDone[s.id] ? 1 : (ms.progress[s.id] || 0)
        }))
      );
    }

    _evaluateGuidedMission(probe, kep) {
      const m = this.state.missions[this.state.missionIndex];
      const ms = this.state.missionState;
      if (!m || !ms || ms.completed || !probe || probe.staged || !probe.alive) return;

      const prevDoneCount = Object.values(ms.stepsDone).filter(Boolean).length;

      if (m.type === 'orbit_band') {
        const closed = !kep.escape && !kep.suborbital;
        if (closed && !ms.stepsDone.launch) {
          ms.stepsDone.launch = true;
          ms.progress.launch = 1;
        }
        const inBand = closed && probe.ageSec > 0.3 && kep.r >= m.targetBand.min && kep.r <= m.targetBand.max;
        if (inBand) {
          ms.progress.sweep = Math.min(1, probe.bandSweepRad / m.requiredSweep);
          if (probe.bandSweepRad >= m.requiredSweep) {
            ms.stepsDone.sweep = true;
            ms.progress.sweep = 1;
          }
        } else {
          ms.progress.sweep = Math.min(1, probe.bandSweepRad / m.requiredSweep);
        }
        if (ms.stepsDone.launch && ms.stepsDone.sweep) {
          this._completeGuidedMission(probe, kep);
          return;
        }
      } else if (m.type === 'circular') {
        const closed = !kep.escape && !kep.suborbital;
        const apsidesIn = closed && kep.rp >= m.targetBand.min && kep.ra <= m.targetBand.max;
        const eccOk = closed && kep.e <= m.maxEcc;
        ms.stepsDone.band = apsidesIn;
        ms.progress.band = apsidesIn ? 1 : 0;
        ms.stepsDone.ecc = eccOk;
        ms.progress.ecc = closed ? Math.max(0, Math.min(1, 1 - Math.max(0, kep.e - m.maxEcc) / 0.35)) : 0;

        if (apsidesIn && eccOk) {
          ms.progress.sweep = Math.min(1, probe.bandSweepRad / m.requiredSweep);
          if (probe.bandSweepRad >= m.requiredSweep) {
            ms.stepsDone.sweep = true;
            ms.progress.sweep = 1;
            this._completeGuidedMission(probe, kep);
            return;
          }
        } else {
          probe.bandSweepRad = Math.max(0, probe.bandSweepRad - 0.015);
          ms.progress.sweep = Math.min(1, probe.bandSweepRad / m.requiredSweep);
        }
      } else if (m.type === 'transfer') {
        const closed = !kep.escape && !kep.suborbital;
        const apInOuter = closed && kep.ra >= m.targetBand.min;
        if (apInOuter) {
          ms.raisedAp = true;
          ms.stepsDone.raise_ap = true;
          ms.progress.raise_ap = 1;
        } else if (!ms.raisedAp) {
          ms.progress.raise_ap = Math.max(0, Math.min(1, (kep.ra - 105) / (m.targetBand.min - 105)));
        }

        const craftInOuter = kep.r >= m.targetBand.min && kep.r <= m.targetBand.max;
        if (craftInOuter) {
          ms.outerReached = true;
          ms.stepsDone.arrive = true;
          ms.progress.arrive = 1;
        } else if (!ms.outerReached) {
          ms.progress.arrive = Math.max(0, Math.min(1, (kep.r - 105) / (m.targetBand.min - 105)));
        }

        const bothInOuter = closed && kep.rp >= m.targetBand.min && kep.ra <= m.targetBand.max && kep.e <= m.maxEcc;
        if (bothInOuter) {
          ms.progress.circularize = Math.min(1, probe.bandSweepRad / m.requiredSweep);
          if (probe.bandSweepRad >= m.requiredSweep) {
            ms.stepsDone.circularize = true;
            ms.progress.circularize = 1;
            this._completeGuidedMission(probe, kep);
            return;
          }
        } else {
          probe.bandSweepRad = Math.max(0, probe.bandSweepRad - 0.012);
          ms.progress.circularize = Math.min(1, probe.bandSweepRad / m.requiredSweep);
        }
      } else if (m.type === 'lunar_flyby') {
        if (kep.r > 175) {
          ms.stepsDone.reach_outer = true;
          ms.progress.reach_outer = 1;
        } else {
          ms.progress.reach_outer = Math.max(0, Math.min(1, (kep.r - 110) / 65));
        }

        const moon = this.state.bodies[1];
        if (moon) {
          const mp = getBodyPosAt(moon, this.state.simTime);
          const distM = Math.hypot(probe.x - mp.x, probe.y - mp.y);
          if (distM < probe.minMoonDist) probe.minMoonDist = distM;
          if (distM <= m.flybyRadius) {
            if (!ms.flybyDone) {
              ms.flybyDone = true;
              ms.stepsDone.flyby = true;
              ms.progress.flyby = 1;
              this.audio.playCheckpoint();
            }
          } else if (!ms.flybyDone) {
            ms.progress.flyby = Math.max(0, Math.min(0.95, 1 - (distM - m.flybyRadius) / 170));
          }

          if (ms.flybyDone) {
            if (!m.requireSafeCoast) {
              this._completeGuidedMission(probe, kep);
              return;
            } else if (distM > m.flybyRadius + 16) {
              ms.stepsDone.survive = true;
              ms.progress.survive = 1;
              this._completeGuidedMission(probe, kep);
              return;
            } else {
              ms.progress.survive = Math.max(0, Math.min(0.95, (distM - moon.r) / (m.flybyRadius + 16 - moon.r)));
            }
          }
        }
      } else if (m.type === 'escape') {
        const isEsc = kep.escape || kep.e >= 1.0;
        ms.stepsDone.vel = isEsc;
        ms.progress.vel = Math.max(0, Math.min(1, kep.v / kep.vesc));

        ms.progress.exit = Math.max(0, Math.min(0.98, (kep.r - 135) / (m.escapeRadius - 135)));
        if (isEsc && kep.r >= m.escapeRadius) {
          const ang = Math.atan2(probe.y, probe.x);
          let diff = Math.abs(ang - m.gateAngle);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff <= m.gateArc * 0.52) {
            ms.stepsDone.exit = true;
            ms.progress.exit = 1;
            this._completeGuidedMission(probe, kep);
            return;
          }
        }
      }

      const newDoneCount = Object.values(ms.stepsDone).filter(Boolean).length;
      if (newDoneCount > prevDoneCount) {
        this.audio.playCheckpoint();
      }
      this._renderMissionHud();
    }

    _completeGuidedMission(probe, kep) {
      const m = this.state.missions[this.state.missionIndex];
      this.state.missionState.completed = true;
      this._stopAllThrust();
      this.audio.playSuccess();
      this._renderMissionHud();

      // Persist completion
      const list = this.prefs.completedMissions[this.state.age] || [];
      if (!list.includes(m.id)) {
        list.push(m.id);
        this.prefs.completedMissions[this.state.age] = list;
        savePrefs(this.prefs);
      }

      const isLast = this.state.missionIndex >= this.state.missions.length - 1;
      const stats = [
        { labelKey: 'milestone.stat.ecc', value: isFinite(kep.e) ? kep.e.toFixed(3) : '—' },
        { labelKey: 'milestone.stat.speed', value: `${(kep.v * KMS_PER_VEL).toFixed(2)} km/s` },
        {
          labelKey: 'milestone.stat.fuel',
          value: isFinite(probe.maxFuel) ? `${Math.round((probe.fuel / probe.maxFuel) * 100)}%` : '∞'
        }
      ];

      this.state.modal = {
        kind: 'guided',
        missionId: m.id,
        missionIndex: this.state.missionIndex,
        isLast,
        stats,
        quizAnswered: false,
        quizSelected: null
      };
      this._renderMilestoneModal();

      this.trackEvent('mission_complete', {
        mission_id: m.id,
        mission_index: this.state.missionIndex + 1,
        age: this.state.age
      });
      if (isLast) {
        this.trackEvent('game_complete', {
          mode: 'guided',
          age: this.state.age
        });
      }
    }

    // ------------------------------------------------------------------------
    // MODE 3: Timed Drill / Precision Mode
    // ------------------------------------------------------------------------
    startDrillRun() {
      this._stopAllThrust();
      this._closeMilestoneModal();
      const p = this.profile();

      this.state.drill = {
        active: false, // starts when user makes first launch
        finished: false,
        timeLeft: p.drillTime,
        score: 0,
        streak: 1,
        maxStreak: 1,
        hits: 0,
        attempts: 0,
        targetR: 155,
        targetBand: { min: 155 - p.bandHalfWidth, max: 155 + p.bandHalfWidth },
        targetMaxEcc: p.maxEcc + 0.04,
        sweepProgress: 0,
        hasMoon: false
      };

      this._spawnNextDrillTarget(true);
      this._renderDrillHud();
      this.showFeedback('drill.ready', null, 'info', 4.5);
    }

    _spawnNextDrillTarget(first = false) {
      const p = this.profile();
      const d = this.state.drill;
      const radii = [128, 152, 178, 206, 232];
      let nextR = radii[Math.floor(Math.random() * radii.length)];
      if (!first && Math.abs(nextR - d.targetR) < 18) {
        nextR = radii[(radii.indexOf(d.targetR) + 2) % radii.length];
      }

      d.targetR = nextR;
      d.targetBand = {
        min: Math.max(78, nextR - p.bandHalfWidth),
        max: nextR + p.bandHalfWidth
      };
      d.targetMaxEcc = p.maxEcc + 0.045;
      d.sweepProgress = 0;

      // Older tiers occasionally include a distant moon perturbation after 2+ hits
      d.hasMoon = (this.state.age === '11-13' || this.state.age === '14+') && d.hits >= 2 && d.hits % 2 === 0;
      this.state.bodies = buildSystem(d.hasMoon ? 'terran_moon' : 'terran_solo', 1.0);
      this.state.probes = [];
      this.state.particles = [];

      // Place staged probe directly inside target corridor at varied azimuth
      const spawnAng = first ? -Math.PI * 0.5 : (Math.random() * Math.PI * 2);
      const sx = Math.cos(spawnAng) * nextR;
      const sy = Math.sin(spawnAng) * nextR;
      this._createProbe(sx, sy, 0, 0, { staged: true, fuel: p.fuelBudget });
      this._renderDrillHud();
    }

    _renderDrillHud() {
      const d = this.state.drill;
      const best = this.prefs.bestDrill[this.state.age] || 0;

      this.dom.hudKicker.textContent = this.t('drill.kicker');
      this.dom.hudTitle.textContent = this.t('drill.title');
      this.dom.hudDesc.textContent = this.t(`drill.desc.${this.state.age}`);

      this.dom.drillTimer.textContent = `${Math.max(0, d.timeLeft).toFixed(1)}s`;
      this.dom.drillTimer.classList.toggle('accent-coral', d.timeLeft <= 12);
      this.dom.drillTimer.classList.toggle('accent-cyan', d.timeLeft > 12);
      this.dom.drillScore.textContent = String(d.score);
      this.dom.drillStreak.textContent = `×${d.streak}`;
      this.dom.drillBest.textContent = String(best);
      this.dom.drillTargetSpec.textContent = this.t('drill.spec', { ecc: d.targetMaxEcc.toFixed(2) });

      const minKm = `${Math.round(d.targetBand.min * KM_PER_UNIT / 1000)}k km`;
      const maxKm = `${Math.round(d.targetBand.max * KM_PER_UNIT / 1000)}k km`;
      const pct = Math.round(d.sweepProgress * 100);

      this.dom.hudGoalsWrap.classList.remove('hidden');
      this._renderGoalList([
        {
          label: this.t('drill.goal.inject', { min: minKm, max: maxKm }),
          done: d.sweepProgress > 0.08,
          progress: d.sweepProgress > 0.08 ? 1 : 0
        },
        {
          label: this.t('drill.goal.sweep', { pct }),
          done: d.sweepProgress >= 1,
          progress: d.sweepProgress
        }
      ]);
    }

    _evaluateDrill(probe, kep) {
      const d = this.state.drill;
      const p = this.profile();
      if (d.finished || !probe || probe.staged || !probe.alive) return;

      const closed = !kep.escape && !kep.suborbital;
      const inBand = closed && kep.rp >= d.targetBand.min && kep.ra <= d.targetBand.max && kep.e <= d.targetMaxEcc;

      if (inBand) {
        d.sweepProgress = Math.min(1, probe.bandSweepRad / p.drillSweepRad);
        if (d.sweepProgress >= 1) {
          // Target locked! Score & advance immediately to next target
          const precisionBonus = Math.round(Math.max(0, (1 - kep.e / d.targetMaxEcc)) * 80);
          const pts = (100 + precisionBonus) * d.streak;
          d.score += pts;
          d.hits += 1;
          d.streak = Math.min(6, d.streak + 1);
          if (d.streak > d.maxStreak) d.maxStreak = d.streak;
          d.timeLeft = Math.min(p.drillTime + 20, d.timeLeft + p.drillBonusSec);

          if (d.score > (this.prefs.bestDrill[this.state.age] || 0)) {
            this.prefs.bestDrill[this.state.age] = d.score;
            savePrefs(this.prefs);
          }

          this.audio.playSuccess();
          this.showFeedback('drill.hit', { pts, sec: p.drillBonusSec }, 'success', 2.6);
          this._spawnNextDrillTarget(false);
          return;
        }
      } else {
        probe.bandSweepRad = Math.max(0, probe.bandSweepRad - 0.02);
        d.sweepProgress = Math.min(1, probe.bandSweepRad / p.drillSweepRad);
      }

      this._renderDrillHud();
    }

    _finishDrillRun() {
      const d = this.state.drill;
      if (d.finished) return;
      d.finished = true;
      d.active = false;
      this._stopAllThrust();
      this.audio.playCheckpoint();

      const prevBest = this.prefs.bestDrill[this.state.age] || 0;
      const isRecord = d.score > 0 && d.score >= prevBest;
      if (d.score > prevBest) {
        this.prefs.bestDrill[this.state.age] = d.score;
        savePrefs(this.prefs);
      }

      const acc = d.attempts > 0 ? Math.round((d.hits / d.attempts) * 100) : 0;
      this.state.modal = {
        kind: 'drill',
        score: d.score,
        hits: d.hits,
        maxStreak: d.maxStreak,
        accuracy: acc,
        isRecord
      };
      this._renderMilestoneModal();

      this.trackEvent('game_complete', {
        mode: 'drill',
        age: this.state.age,
        score: d.score,
        hits: d.hits,
        max_streak: d.maxStreak,
        accuracy_pct: acc
      });
    }

    // ------------------------------------------------------------------------
    // MODE 4: Quiz / Mastery Mode
    // ------------------------------------------------------------------------
    startQuizMode() {
      this._stopAllThrust();
      this._closeMilestoneModal();
      this.state.quiz = {
        index: 0,
        score: 0,
        answered: false,
        selectedOpt: null,
        hintShown: false,
        finished: false
      };
      this.state.simTime = 0;
      this._renderQuizCard();
    }

    _getQuizList() {
      return QUIZ_BANK[this.state.age] || QUIZ_BANK['8-10'];
    }

    _renderQuizCard() {
      const list = this._getQuizList();
      const qState = this.state.quiz;
      const item = list[qState.index];
      if (!item) return;

      const best = this.prefs.bestQuiz[this.state.age] || 0;
      this.dom.quizProgress.textContent = `${qState.index + 1} / ${list.length}`;
      this.dom.quizTopic.textContent = pickLang(item.topic, this.state.lang);
      this.dom.quizScore.textContent = String(qState.score);
      this.dom.quizBest.textContent = String(best);
      this.dom.quizProgressFill.style.width = `${((qState.index + (qState.answered ? 1 : 0)) / list.length) * 100}%`;

      this.dom.quizQuestion.textContent = pickLang(item.q, this.state.lang);
      this.dom.btnQuizHint.textContent = this.t(qState.hintShown ? 'ui.hideHint' : 'ui.showHint');
      this.dom.quizHintText.classList.toggle('hidden', !qState.hintShown);
      this.dom.quizHintText.textContent = pickLang(item.hint, this.state.lang);

      // Build option buttons
      const letters = ['A', 'B', 'C', 'D'];
      this.dom.quizOptions.innerHTML = '';
      item.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option-btn';
        btn.disabled = qState.answered;

        if (qState.answered) {
          if (idx === item.answer) btn.classList.add('correct');
          else if (idx === qState.selectedOpt) btn.classList.add('incorrect');
        }

        const keySpan = document.createElement('span');
        keySpan.className = 'quiz-opt-key';
        keySpan.textContent = letters[idx] || String(idx + 1);

        const textSpan = document.createElement('span');
        textSpan.textContent = pickLang(opt, this.state.lang);

        btn.appendChild(keySpan);
        btn.appendChild(textSpan);

        btn.addEventListener('click', () => this._selectQuizOption(idx));
        this.dom.quizOptions.appendChild(btn);
      });

      // Feedback box
      if (qState.answered) {
        const isRight = qState.selectedOpt === item.answer;
        this.dom.quizFeedback.classList.remove('hidden', 'correct', 'incorrect');
        this.dom.quizFeedback.classList.add(isRight ? 'correct' : 'incorrect');
        this.dom.quizFeedbackTitle.textContent = this.t(isRight ? 'quiz.correct' : 'quiz.incorrect');
        this.dom.quizFeedbackBody.textContent = pickLang(item.explain, this.state.lang);

        this.dom.btnQuizNext.classList.remove('hidden');
        this.dom.btnQuizNext.textContent = this.t(
          qState.index >= list.length - 1 ? 'quiz.finish' : 'quiz.next'
        );
      } else {
        this.dom.quizFeedback.classList.add('hidden');
        this.dom.btnQuizNext.classList.add('hidden');
      }
    }

    _selectQuizOption(idx) {
      const qState = this.state.quiz;
      if (qState.answered) return;
      const list = this._getQuizList();
      const item = list[qState.index];
      qState.answered = true;
      qState.selectedOpt = idx;

      if (idx === item.answer) {
        qState.score += 1;
        this.audio.playSuccess();
        if (qState.score > (this.prefs.bestQuiz[this.state.age] || 0)) {
          this.prefs.bestQuiz[this.state.age] = qState.score;
          savePrefs(this.prefs);
        }
      } else {
        this.audio.playMiss(false);
      }

      this._renderQuizCard();
    }

    _advanceQuiz() {
      const list = this._getQuizList();
      const qState = this.state.quiz;
      if (qState.index < list.length - 1) {
        qState.index += 1;
        qState.answered = false;
        qState.selectedOpt = null;
        qState.hintShown = false;
        this._renderQuizCard();
      } else {
        qState.finished = true;
        const pct = Math.round((qState.score / list.length) * 100);
        this.state.modal = {
          kind: 'quiz',
          correct: qState.score,
          total: list.length,
          pct,
          best: this.prefs.bestQuiz[this.state.age] || qState.score
        };
        this._renderMilestoneModal();

        this.trackEvent('game_complete', {
          mode: 'quiz',
          age: this.state.age,
          correct: qState.score,
          total: list.length,
          mastery_pct: pct
        });
      }
    }

    // ------------------------------------------------------------------------
    // Shared Goal List, Feedback Banner & Milestone Modal
    // ------------------------------------------------------------------------
    _renderGoalList(items) {
      this.dom.hudGoals.innerHTML = '';
      items.forEach((item) => {
        const li = document.createElement('li');
        li.className = `goal-item${item.done ? ' done' : ''}`;

        const row = document.createElement('div');
        row.className = 'goal-row';

        const chk = document.createElement('span');
        chk.className = 'goal-check';
        chk.textContent = item.done ? '✓' : '';

        const lbl = document.createElement('span');
        lbl.textContent = item.label;

        row.appendChild(chk);
        row.appendChild(lbl);
        li.appendChild(row);

        if (item.progress > 0 && item.progress < 1) {
          const track = document.createElement('div');
          track.className = 'goal-progress-track';
          const fill = document.createElement('div');
          fill.className = 'goal-progress-fill';
          fill.style.width = `${Math.round(item.progress * 100)}%`;
          track.appendChild(fill);
          li.appendChild(track);
        }

        this.dom.hudGoals.appendChild(li);
      });
    }

    showFeedback(key, params = null, tone = 'info', durationSec = 3.5) {
      this.state.feedback = { key, params, tone };
      this.state.feedbackTimer = durationSec;
      this._renderFeedbackBanner();
    }

    _renderFeedbackBanner() {
      const fb = this.state.feedback;
      if (!fb || this.state.feedbackTimer <= 0 || this.state.menuOpen || this.state.mode === 'quiz') {
        this.dom.feedbackBanner.classList.add('hidden');
        return;
      }
      this.dom.feedbackBanner.classList.remove('hidden', 'tone-info', 'tone-success', 'tone-warn', 'tone-error');
      this.dom.feedbackBanner.classList.add(`tone-${fb.tone}`);
      this.dom.feedbackText.textContent = this.t(fb.key, fb.params);
    }

    _renderMilestoneModal() {
      const mod = this.state.modal;
      if (!mod) {
        this.dom.milestoneModal.classList.add('hidden');
        return;
      }
      this.dom.milestoneModal.classList.remove('hidden');
      this.dom.milestoneStats.innerHTML = '';
      this.dom.milestoneStats.classList.add('hidden');
      this.dom.milestoneQuiz.classList.add('hidden');

      if (mod.kind === 'guided') {
        const missions = getGuidedMissions(this.state.age);
        const m = missions[mod.missionIndex] || missions[0];

        this.dom.milestoneKicker.textContent = this.t('guided.completeKicker');
        this.dom.milestoneTitle.textContent = mod.isLast
          ? this.t('guided.allDoneTitle')
          : pickLang(m.title, this.state.lang);
        this.dom.milestoneSummary.textContent = mod.isLast
          ? this.t('guided.allDoneSummary', { age: this.state.age })
          : pickLang(m.completeSummary, this.state.lang);

        // Stats
        this.dom.milestoneStats.classList.remove('hidden');
        mod.stats.forEach((st) => {
          const card = document.createElement('div');
          card.className = 'm-stat';
          card.innerHTML = `<span class="m-stat-val">${st.value}</span><span class="m-stat-lbl">${this.t(st.labelKey)}</span>`;
          this.dom.milestoneStats.appendChild(card);
        });

        // Contextual 1-question Milestone Quiz
        if (m.milestoneQuiz) {
          const mq = m.milestoneQuiz;
          this.dom.milestoneQuiz.classList.remove('hidden');
          this.dom.milestoneQuizQ.textContent = pickLang(mq.q, this.state.lang);
          this.dom.milestoneQuizOpts.innerHTML = '';
          const letters = ['A', 'B', 'C', 'D'];
          mq.options.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-option-btn';
            btn.disabled = mod.quizAnswered;
            if (mod.quizAnswered) {
              if (idx === mq.answer) btn.classList.add('correct');
              else if (idx === mod.quizSelected) btn.classList.add('incorrect');
            }
            btn.innerHTML = `<span class="quiz-opt-key">${letters[idx]}</span><span>${pickLang(opt, this.state.lang)}</span>`;
            btn.addEventListener('click', () => {
              if (mod.quizAnswered) return;
              mod.quizAnswered = true;
              mod.quizSelected = idx;
              if (idx === mq.answer) this.audio.playSuccess();
              else this.audio.playMiss(false);
              this._renderMilestoneModal();
            });
            this.dom.milestoneQuizOpts.appendChild(btn);
          });

          if (mod.quizAnswered) {
            const right = mod.quizSelected === mq.answer;
            this.dom.milestoneQuizFb.classList.remove('hidden', 'correct', 'incorrect');
            this.dom.milestoneQuizFb.classList.add(right ? 'correct' : 'incorrect');
            this.dom.milestoneQuizFbTitle.textContent = this.t(right ? 'quiz.correct' : 'quiz.incorrect');
            this.dom.milestoneQuizFbBody.textContent = pickLang(mq.explain, this.state.lang);
          } else {
            this.dom.milestoneQuizFb.classList.add('hidden');
          }
        }

        this.dom.btnMilestoneSecondary.textContent = this.t('ui.replay');
        this.dom.btnMilestonePrimary.textContent = this.t(mod.isLast ? 'ui.switchMode' : 'ui.nextMission');

        this.dom.btnMilestoneSecondary.onclick = () => {
          this.audio.playClick();
          this.loadGuidedMission(mod.missionIndex);
        };
        this.dom.btnMilestonePrimary.onclick = () => {
          this.audio.playClick();
          if (mod.isLast) {
            this._closeMilestoneModal();
            this.openMenu();
          } else {
            this.loadGuidedMission(mod.missionIndex + 1);
          }
        };
      } else if (mod.kind === 'drill') {
        this.dom.milestoneKicker.textContent = this.t('drill.overKicker');
        this.dom.milestoneTitle.textContent = this.t('drill.overTitle');
        const extra = mod.isRecord ? ` ${this.t('drill.newRecord', { age: this.state.age })}` : '';
        this.dom.milestoneSummary.textContent =
          this.t('drill.overSummary', { hits: mod.hits, streak: mod.maxStreak }) + extra;

        this.dom.milestoneStats.classList.remove('hidden');
        [
          { v: String(mod.score), l: this.t('drill.stat.score') },
          { v: String(mod.hits), l: this.t('drill.stat.hits') },
          { v: `${mod.accuracy}%`, l: this.t('drill.stat.accuracy') }
        ].forEach((s) => {
          const card = document.createElement('div');
          card.className = 'm-stat';
          card.innerHTML = `<span class="m-stat-val">${s.v}</span><span class="m-stat-lbl">${s.l}</span>`;
          this.dom.milestoneStats.appendChild(card);
        });

        this.dom.btnMilestoneSecondary.textContent = this.t('ui.switchMode');
        this.dom.btnMilestonePrimary.textContent = this.t('drill.newRun');
        this.dom.btnMilestoneSecondary.onclick = () => {
          this.audio.playClick();
          this._closeMilestoneModal();
          this.openMenu();
        };
        this.dom.btnMilestonePrimary.onclick = () => {
          this.audio.playClick();
          this.startDrillRun();
        };
      } else if (mod.kind === 'quiz') {
        this.dom.milestoneKicker.textContent = this.t('quiz.doneKicker');
        this.dom.milestoneTitle.textContent = this.t('quiz.doneTitle');
        this.dom.milestoneSummary.textContent = this.t('quiz.doneSummary', {
          correct: mod.correct,
          total: mod.total,
          age: this.state.age
        });

        this.dom.milestoneStats.classList.remove('hidden');
        [
          { v: `${mod.correct}/${mod.total}`, l: this.t('quiz.stat.correct') },
          { v: `${mod.pct}%`, l: this.t('quiz.stat.mastery') },
          { v: `${mod.best}/${mod.total}`, l: this.t('quiz.stat.best') }
        ].forEach((s) => {
          const card = document.createElement('div');
          card.className = 'm-stat';
          card.innerHTML = `<span class="m-stat-val">${s.v}</span><span class="m-stat-lbl">${s.l}</span>`;
          this.dom.milestoneStats.appendChild(card);
        });

        this.dom.btnMilestoneSecondary.textContent = this.t('ui.switchMode');
        this.dom.btnMilestonePrimary.textContent = this.t('quiz.restart');
        this.dom.btnMilestoneSecondary.onclick = () => {
          this.audio.playClick();
          this._closeMilestoneModal();
          this.openMenu();
        };
        this.dom.btnMilestonePrimary.onclick = () => {
          this.audio.playClick();
          this.startQuizMode();
        };
      }
    }

    _closeMilestoneModal() {
      this.state.modal = null;
      this.dom.milestoneModal.classList.add('hidden');
    }

    // ------------------------------------------------------------------------
    // Time, Zoom & Reset Controls
    // ------------------------------------------------------------------------
    togglePause() {
      this.state.paused = !this.state.paused;
      if (this.state.paused) this._stopAllThrust();
      this._syncPauseIcon();
    }

    _syncPauseIcon() {
      this.dom.iconPause.classList.toggle('hidden', this.state.paused);
      this.dom.iconPlay.classList.toggle('hidden', !this.state.paused);
      this.dom.btnPause.title = this.t(this.state.paused ? 'controls.play' : 'controls.pause');
    }

    setTimeWarp(val) {
      this.state.timeWarp = val;
      this.dom.warpBtns.forEach((b) => b.classList.toggle('active', parseFloat(b.dataset.warp) === val));
    }

    setZoom(val) {
      this.state.zoom = Math.max(0.6, Math.min(2.2, val));
    }

    resetCurrentActivity() {
      this._stopAllThrust();
      if (this.state.mode === 'guided') {
        this.loadGuidedMission(this.state.missionIndex);
      } else if (this.state.mode === 'drill') {
        // Re-stage probe for current target (don't wipe drill timer unless finished)
        if (this.state.drill.finished) {
          this.startDrillRun();
        } else {
          const p = this.profile();
          const d = this.state.drill;
          const prev = this.getActiveProbe();
          const ang = prev ? Math.atan2(prev.y, prev.x) : -Math.PI * 0.5;
          this.state.probes = [];
          this.state.particles = [];
          d.sweepProgress = 0;
          this._createProbe(Math.cos(ang) * d.targetR, Math.sin(ang) * d.targetR, 0, 0, {
            staged: true,
            fuel: p.fuelBudget
          });
          this._renderDrillHud();
        }
      } else if (this.state.mode === 'sandbox') {
        this._setupSandboxSystem(true);
        this.showFeedback('fb.sandboxCleared', null, 'info', 2.4);
      } else if (this.state.mode === 'quiz') {
        this.startQuizMode();
      }
    }

    _stopAllThrust() {
      this.thrustInput.pro = false;
      this.thrustInput.retro = false;
      this.thrustInput.radIn = false;
      this.thrustInput.radOut = false;
      this.dom.thrustBtns.forEach((b) => b.classList.remove('firing'));
      this.audio.stopThruster();
    }

    // ------------------------------------------------------------------------
    // Unified Pointer Events & Keyboard Controls
    // ------------------------------------------------------------------------
    _onCanvasPointerDown(e) {
      if (this.state.menuOpen || this.state.modal || this.state.mode === 'quiz') return;
      this.audio.unlock();
      this.canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Two-finger pinch zoom
      if (this.pointers.size === 2) {
        this.drag.active = false;
        const pts = Array.from(this.pointers.values());
        this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.pinchStartZoom = this.state.zoom;
        return;
      }

      const wPos = this.screenToWorld(e.clientX, e.clientY);

      if (this.state.mode === 'sandbox') {
        if (this.state.sandboxTool === 'planet') {
          this._tryAddSandboxMoon(wPos.x, wPos.y);
          return;
        }
        // Check if tapping an existing probe to select it
        const hitProbe = this._findProbeNear(e.clientX, e.clientY, 26);
        this.drag.active = true;
        this.drag.pointerId = e.pointerId;
        this.drag.startScreenX = e.clientX;
        this.drag.startScreenY = e.clientY;
        this.drag.startWorldX = wPos.x;
        this.drag.startWorldY = wPos.y;
        this.drag.curScreenX = e.clientX;
        this.drag.curScreenY = e.clientY;
        this.drag.spawnX = wPos.x;
        this.drag.spawnY = wPos.y;
        this.drag.vx = 0;
        this.drag.vy = 0;
        this.drag.tappedProbe = hitProbe;
        this.drag.nearIdeal = false;
        return;
      }

      // Guided & Drill modes: allow aiming if active probe is staged
      const probe = this.getActiveProbe();
      if (probe && probe.staged && probe.alive) {
        this.drag.active = true;
        this.drag.pointerId = e.pointerId;
        this.drag.startScreenX = e.clientX;
        this.drag.startScreenY = e.clientY;
        this.drag.startWorldX = wPos.x;
        this.drag.startWorldY = wPos.y;
        this.drag.curScreenX = e.clientX;
        this.drag.curScreenY = e.clientY;
        this.drag.spawnX = probe.x;
        this.drag.spawnY = probe.y;
        this.drag.vx = 0;
        this.drag.vy = 0;
        this.drag.nearIdeal = false;
        // If user starts right on/near probe, measure direct vector from probe; else delta from touch start
        const probeScr = this.worldToScreen(probe.x, probe.y);
        this.drag.directFromProbe = Math.hypot(e.clientX - probeScr.x, e.clientY - probeScr.y) < 58;
      }
    }

    _onCanvasPointerMove(e) {
      if (this.pointers.has(e.pointerId)) {
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.pointers.size === 2 && this.pinchStartDist > 10) {
        const pts = Array.from(this.pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.setZoom(this.pinchStartZoom * (dist / this.pinchStartDist));
        return;
      }

      if (!this.drag.active || e.pointerId !== this.drag.pointerId) return;

      this.drag.curScreenX = e.clientX;
      this.drag.curScreenY = e.clientY;
      const wPos = this.screenToWorld(e.clientX, e.clientY);

      let dx, dy;
      if (this.state.mode !== 'sandbox' && this.drag.directFromProbe) {
        dx = wPos.x - this.drag.spawnX;
        dy = wPos.y - this.drag.spawnY;
      } else {
        dx = wPos.x - this.drag.startWorldX;
        dy = wPos.y - this.drag.startWorldY;
      }

      let vx = dx * AIM_VEL_SCALE;
      let vy = dy * AIM_VEL_SCALE;
      const spd = Math.hypot(vx, vy);
      if (spd > MAX_AIM_SPEED) {
        const s = MAX_AIM_SPEED / spd;
        vx *= s;
        vy *= s;
      }
      this.drag.vx = vx;
      this.drag.vy = vy;

      // Subtle tactile audio tick when speed crosses ideal circular velocity
      if (this.state.bodies.length > 0 && spd > 15) {
        const r = Math.hypot(this.drag.spawnX, this.drag.spawnY);
        const totalMu = this.state.bodies.length === 2 && this.state.bodies[0].orbit
          ? this.state.bodies[0].mu + this.state.bodies[1].mu
          : this.state.bodies[0].mu;
        if (r > 20) {
          const vc = Math.sqrt(totalMu / r);
          const closeToVc = Math.abs(spd - vc) / vc < 0.045;
          if (closeToVc && !this.drag.nearIdeal) {
            this.audio.playAimTick(true);
          }
          this.drag.nearIdeal = closeToVc;
        }
      }
    }

    _onCanvasPointerUp(e) {
      this.pointers.delete(e.pointerId);
      try { this.canvas.releasePointerCapture(e.pointerId); } catch (_) {}

      if (!this.drag.active || e.pointerId !== this.drag.pointerId) return;
      this.drag.active = false;

      const dragPx = Math.hypot(
        this.drag.curScreenX - this.drag.startScreenX,
        this.drag.curScreenY - this.drag.startScreenY
      );

      if (this.state.mode === 'sandbox') {
        if (dragPx < 10) {
          if (this.drag.tappedProbe) {
            this.state.selectedProbeId = this.drag.tappedProbe.id;
            this.audio.playClick();
            this.showFeedback('fb.probeSelected', null, 'info', 2.8);
          }
          return;
        }
        // Prevent spawning inside a celestial body
        for (const b of this.state.bodies) {
          const bp = getBodyPosAt(b, this.state.simTime);
          if (Math.hypot(this.drag.spawnX - bp.x, this.drag.spawnY - bp.y) < b.r + 6) return;
        }
        // Keep sandbox snappy with max 14 probes
        if (this.state.probes.length >= 14) this.state.probes.shift();
        this._createProbe(this.drag.spawnX, this.drag.spawnY, this.drag.vx, this.drag.vy, {
          staged: false,
          fuel: Infinity
        });
        this.audio.playLaunch(Math.hypot(this.drag.vx, this.drag.vy) / 110);
        return;
      }

      // Guided & Drill launch
      if (dragPx < 10) return; // accidental tap, cancel cleanly
      const probe = this.getActiveProbe();
      if (!probe || !probe.staged) return;

      probe.vx = this.drag.vx;
      probe.vy = this.drag.vy;
      probe.staged = false;
      probe.angle = Math.atan2(probe.vy, probe.vx);
      probe.lastAng = Math.atan2(probe.y, probe.x);
      probe.sweepRad = 0;
      probe.bandSweepRad = 0;
      probe.ageSec = 0;

      if (this.state.mode === 'drill') {
        if (!this.state.drill.active && !this.state.drill.finished) {
          this.state.drill.active = true;
        }
        this.state.drill.attempts += 1;
      }

      this.audio.playLaunch(Math.hypot(probe.vx, probe.vy) / 110);
    }

    _tryAddSandboxMoon(wx, wy) {
      const customCount = this.state.bodies.filter((b) => b.custom).length;
      if (customCount >= 4) {
        this.audio.playMiss(false);
        this.showFeedback('fb.moonLimit', null, 'warn', 2.8);
        return;
      }
      const primary = this.state.bodies[0];
      const r = Math.hypot(wx, wy);
      const minR = primary.r + 48;
      if (r < minR || r > 340) return;

      const totalMu = this.state.sandboxPreset === 'binary'
        ? this.state.bodies[0].mu + this.state.bodies[1].mu
        : primary.mu;
      const omega = Math.sqrt(totalMu / Math.pow(r, 3));
      const ang = Math.atan2(wy, wx);
      const phase = ang - omega * this.state.simTime;

      this.state.bodies.push({
        id: `custom_moon_${Date.now()}`,
        kind: 'moon',
        x: wx,
        y: wy,
        r: 12,
        mu: BASE_MU * 0.048 * this.state.gravityMult,
        custom: true,
        orbit: { cx: 0, cy: 0, r, omega, phase }
      });

      this.audio.playCheckpoint();
      this.showFeedback('fb.moonPlaced', null, 'success', 2.5);
    }

    _findProbeNear(sx, sy, radiusPx) {
      let best = null;
      let bestDist = radiusPx;
      for (const p of this.state.probes) {
        if (!p.alive) continue;
        const pos = this.worldToScreen(p.x, p.y);
        const d = Math.hypot(pos.x - sx, pos.y - sy);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      return best;
    }

    _onKeyDown(e) {
      if (e.code === 'Escape' && this.dom.installIosModal && !this.dom.installIosModal.classList.contains('hidden')) {
        this._closeInstallIosModal();
        return;
      }

      if (e.repeat && ['Space', 'KeyR', 'KeyM', 'KeyL', 'KeyH'].includes(e.code)) return;

      if (e.code === 'KeyM') {
        this.dom.btnMute.click();
        return;
      }
      if (e.code === 'KeyL') {
        this.audio.playClick();
        this.applyLanguage(this.state.lang === 'en' ? 'es' : 'en', true);
        return;
      }

      if (this.state.menuOpen || this.state.modal || this.state.mode === 'quiz') return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.audio.playToggle(this.state.paused);
        this.togglePause();
      } else if (e.code === 'KeyR') {
        this.audio.playClick();
        this.resetCurrentActivity();
      } else if (e.code === 'Digit1') {
        this.setTimeWarp(0.5);
      } else if (e.code === 'Digit2') {
        this.setTimeWarp(1);
      } else if (e.code === 'Digit3') {
        this.setTimeWarp(2);
      } else if (e.code === 'Digit4') {
        this.setTimeWarp(4);
      } else if (e.code === 'KeyH' && this.state.mode === 'sandbox') {
        this.state.showVectors = !this.state.showVectors;
        this.state.showField = this.state.showVectors;
        this._renderSandboxControls();
      } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        e.preventDefault();
        this.keysDown.add('pro');
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        e.preventDefault();
        this.keysDown.add('retro');
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        e.preventDefault();
        this.keysDown.add('radIn');
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        e.preventDefault();
        this.keysDown.add('radOut');
      }
    }

    _onKeyUp(e) {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keysDown.delete('pro');
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keysDown.delete('retro');
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keysDown.delete('radIn');
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keysDown.delete('radOut');
    }

    // ------------------------------------------------------------------------
    // Main Simulation Loop
    // ------------------------------------------------------------------------
    _loop(now) {
      const realDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.state.wallTime += realDt;

      // Feedback banner timer
      if (this.state.feedbackTimer > 0) {
        this.state.feedbackTimer -= realDt;
        if (this.state.feedbackTimer <= 0) {
          this.dom.feedbackBanner.classList.add('hidden');
        }
      }

      // Drill countdown clock (runs in real seconds while active)
      if (this.state.started && !this.state.menuOpen && !this.state.modal && this.state.mode === 'drill') {
        if (this.state.drill.active && !this.state.drill.finished && !this.state.paused) {
          this.state.drill.timeLeft -= realDt;
          this.dom.drillTimer.textContent = `${Math.max(0, this.state.drill.timeLeft).toFixed(1)}s`;
          this.dom.drillTimer.classList.toggle('accent-coral', this.state.drill.timeLeft <= 12);
          if (this.state.drill.timeLeft <= 0) {
            this.state.drill.timeLeft = 0;
            this._finishDrillRun();
          }
        }
      }

      // Physics update
      if (this.state.mode !== 'quiz' && !this.state.paused && !this.state.modal) {
        this._stepPhysics(realDt);
      } else if (this.state.mode === 'quiz') {
        this.state.simTime += realDt;
      }

      // Update particles
      for (let i = this.state.particles.length - 1; i >= 0; i--) {
        const pt = this.state.particles[i];
        pt.x += pt.vx * realDt;
        pt.y += pt.vy * realDt;
        pt.life -= realDt;
        if (pt.life <= 0) this.state.particles.splice(i, 1);
      }

      // Render Canvas
      this._render();

      // Update live telemetry HUD
      if (this.state.started && !this.state.menuOpen && this.state.mode !== 'quiz') {
        this._updateTelemetryHud();
      }

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _stepPhysics(realDt) {
      const simAdvance = realDt * (this.state.menuOpen ? 0.7 : this.state.timeWarp);
      const subSteps = Math.max(1, Math.min(12, Math.ceil(simAdvance / FIXED_DT)));
      const dt = simAdvance / subSteps;

      const activeProbe = this.getActiveProbe();
      const canThrust = Boolean(
        this.state.started &&
        !this.state.menuOpen &&
        activeProbe &&
        activeProbe.alive &&
        !activeProbe.staged
      );

      const allowRadial = this.profile().showRadialThrusters || this.state.mode === 'sandbox';
      const thrustPro = canThrust && (this.thrustInput.pro || this.keysDown.has('pro'));
      const thrustRetro = canThrust && (this.thrustInput.retro || this.keysDown.has('retro'));
      const thrustRadIn = canThrust && allowRadial && (this.thrustInput.radIn || this.keysDown.has('radIn'));
      const thrustRadOut = canThrust && allowRadial && (this.thrustInput.radOut || this.keysDown.has('radOut'));

      const wantsThrust = thrustPro || thrustRetro || thrustRadIn || thrustRadOut;
      const hasFuel = activeProbe ? activeProbe.fuel > 0 : false;
      const isBurning = wantsThrust && hasFuel;

      if (isBurning) {
        this.audio.startThruster();
      } else {
        this.audio.stopThruster();
        if (wantsThrust && !hasFuel && activeProbe && this.state.missionState && !this.state.missionState.fuelEmptyNotified) {
          this.state.missionState.fuelEmptyNotified = true;
          this.showFeedback('fb.fuelEmpty', null, 'warn', 2.8);
        }
      }

      for (let s = 0; s < subSteps; s++) {
        this.state.simTime += dt;

        // Sync analytic orbital positions of bodies
        for (const b of this.state.bodies) {
          const bp = getBodyPosAt(b, this.state.simTime);
          b.x = bp.x;
          b.y = bp.y;
        }

        for (const p of this.state.probes) {
          if (!p.alive || p.staged) continue;

          let tax = 0;
          let tay = 0;
          if (isBurning && p === activeProbe) {
            const spd = Math.hypot(p.vx, p.vy) || 1;
            const r = Math.hypot(p.x, p.y) || 1;
            if (thrustPro) {
              tax += (p.vx / spd) * THRUST_ACCEL;
              tay += (p.vy / spd) * THRUST_ACCEL;
            }
            if (thrustRetro) {
              tax -= (p.vx / spd) * THRUST_ACCEL;
              tay -= (p.vy / spd) * THRUST_ACCEL;
            }
            if (thrustRadOut) {
              tax += (p.x / r) * THRUST_ACCEL * 0.85;
              tay += (p.y / r) * THRUST_ACCEL * 0.85;
            }
            if (thrustRadIn) {
              tax -= (p.x / r) * THRUST_ACCEL * 0.85;
              tay -= (p.y / r) * THRUST_ACCEL * 0.85;
            }
            if (isFinite(p.fuel)) {
              p.fuel = Math.max(0, p.fuel - FUEL_BURN_RATE * dt);
            }
            if (s === 0 && (tax !== 0 || tay !== 0)) {
              const tMag = Math.hypot(tax, tay) || 1;
              this._spawnThrustParticle(p, -tax / tMag, -tay / tMag);
            }
          }

          const next = rk4Step(p.x, p.y, p.vx, p.vy, this.state.bodies, this.state.simTime, dt, tax, tay);
          p.x = next.x;
          p.y = next.y;
          p.vx = next.vx;
          p.vy = next.vy;
          p.ageSec += dt;
          p.angle = Math.atan2(p.vy, p.vx);

          // Track orbital angular sweep around origin
          const ang = Math.atan2(p.y, p.x);
          let dAng = ang - p.lastAng;
          if (dAng > Math.PI) dAng -= Math.PI * 2;
          if (dAng < -Math.PI) dAng += Math.PI * 2;
          p.lastAng = ang;
          p.sweepRad += Math.abs(dAng);

          // Track band sweep for Guided / Drill
          const rNow = Math.hypot(p.x, p.y);
          if (rNow > p.maxReachedR) p.maxReachedR = rNow;

          let inTargetBand = false;
          if (this.state.mode === 'guided' && this.state.missions[this.state.missionIndex]) {
            const m = this.state.missions[this.state.missionIndex];
            if (m.targetBand && rNow >= m.targetBand.min && rNow <= m.targetBand.max) {
              inTargetBand = true;
            }
          } else if (this.state.mode === 'drill') {
            const tb = this.state.drill.targetBand;
            if (rNow >= tb.min && rNow <= tb.max) {
              inTargetBand = true;
            }
          }
          if (inTargetBand) {
            p.bandSweepRad += Math.abs(dAng);
          }

          // Check body collisions
          for (const b of this.state.bodies) {
            if (Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 2.5) {
              p.alive = false;
              p.crashed = true;
              this._onProbeCrashed(p);
              break;
            }
          }

          // Check deep-space escape boundary
          if (p.alive && rNow > 620) {
            p.escaped = true;
            if (this.state.mode === 'sandbox') {
              this._awardSandboxBadge('escape');
              p.alive = false;
            } else {
              p.alive = false;
              this._onProbeEscaped(p);
            }
          }
        }
      }

      // Append trail points once per frame for smoothness
      for (const p of this.state.probes) {
        if (!p.alive || p.staged) continue;
        const last = p.trail[p.trail.length - 1];
        if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 3.5) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 260) p.trail.shift();
        }
      }

      // Evaluate mode objectives once per frame
      if (this.state.started && !this.state.menuOpen && activeProbe && activeProbe.alive && !activeProbe.staged) {
        const primary = this.state.bodies[0];
        const totalMu = this.state.sandboxPreset === 'binary' && this.state.mode === 'sandbox'
          ? this.state.bodies[0].mu + this.state.bodies[1].mu
          : primary.mu;
        const kep = computeKeplerian(activeProbe.x, activeProbe.y, activeProbe.vx, activeProbe.vy, primary, totalMu);

        if (this.state.mode === 'guided') {
          this._evaluateGuidedMission(activeProbe, kep);
        } else if (this.state.mode === 'drill') {
          this._evaluateDrill(activeProbe, kep);
        } else if (this.state.mode === 'sandbox') {
          this._evaluateSandboxDiscovery();
        }
      }
    }

    _evaluateSandboxDiscovery() {
      const primary = this.state.bodies[0];
      const totalMu = this.state.sandboxPreset === 'binary'
        ? this.state.bodies[0].mu + this.state.bodies[1].mu
        : primary.mu;
      let orbitingCount = 0;

      for (const p of this.state.probes) {
        if (!p.alive) continue;
        const kep = computeKeplerian(p.x, p.y, p.vx, p.vy, primary, totalMu);
        if (!kep.escape && !kep.suborbital && p.sweepRad > Math.PI * 1.4) {
          orbitingCount++;
          this._awardSandboxBadge('orbit');
        }
        if (kep.escape && kep.r > 290) {
          this._awardSandboxBadge('escape');
        }
        if (this.state.bodies.length > 1) {
          for (let i = 1; i < this.state.bodies.length; i++) {
            const b = this.state.bodies[i];
            if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 42) {
              this._awardSandboxBadge('flyby');
            }
          }
        }
      }

      if (orbitingCount >= 3) {
        this._awardSandboxBadge('multi');
      }
    }

    _onProbeCrashed(probe) {
      this._spawnImpactParticles(probe.x, probe.y);
      this._stopAllThrust();
      this.audio.playMiss(true);

      if (this.state.mode === 'drill') {
        this.state.drill.streak = 1;
        this.showFeedback('drill.missCrash', null, 'error', 2.6);
        setTimeout(() => {
          if (this.state.mode === 'drill' && !this.state.drill.finished) {
            this.resetCurrentActivity();
          }
        }, 650);
      } else if (this.state.mode === 'guided') {
        const key = this.profile().vocab === 'tech' ? 'fb.crashed.tech' : 'fb.crashed.simple';
        this.showFeedback(key, null, 'error', 4.2);
        setTimeout(() => {
          if (this.state.mode === 'guided' && !this.state.missionState?.completed && !probe.alive) {
            this.loadGuidedMission(this.state.missionIndex);
          }
        }, 1250);
      }
    }

    _onProbeEscaped(probe) {
      this._stopAllThrust();
      // In Guided Escape mission, check if they missed the gate
      if (this.state.mode === 'guided') {
        const m = this.state.missions[this.state.missionIndex];
        if (m && m.type === 'escape' && this.state.missionState && !this.state.missionState.completed) {
          this.audio.playMiss(false);
          this.showFeedback('fb.escaped.tech', null, 'warn', 3.4);
          setTimeout(() => {
            if (this.state.mode === 'guided' && !this.state.missionState?.completed) {
              this.loadGuidedMission(this.state.missionIndex);
            }
          }, 900);
          return;
        }
        this.audio.playMiss(false);
        const key = this.profile().vocab === 'tech' ? 'fb.escaped.tech' : 'fb.escaped.simple';
        this.showFeedback(key, null, 'warn', 4.0);
        setTimeout(() => {
          if (this.state.mode === 'guided' && !this.state.missionState?.completed) {
            this.loadGuidedMission(this.state.missionIndex);
          }
        }, 1100);
      } else if (this.state.mode === 'drill') {
        this.audio.playMiss(false);
        this.state.drill.streak = 1;
        this.showFeedback('drill.missEscape', null, 'warn', 2.6);
        setTimeout(() => {
          if (this.state.mode === 'drill' && !this.state.drill.finished) {
            this.resetCurrentActivity();
          }
        }, 650);
      }
    }

    // ------------------------------------------------------------------------
    // Live Telemetry HUD Update
    // ------------------------------------------------------------------------
    _updateTelemetryHud() {
      const probe = this.getActiveProbe();
      const primary = this.state.bodies[0];
      if (!primary) return;

      const totalMu = this.state.sandboxPreset === 'binary' && this.state.mode === 'sandbox'
        ? this.state.bodies[0].mu + this.state.bodies[1].mu
        : primary.mu;

      const isAiming = this.drag.active && Math.hypot(this.drag.vx, this.drag.vy) > 6;
      const p = this.profile();
      const tech = p.vocab === 'tech';

      // Show thruster pad when active probe is flying
      const showThrusters = Boolean(probe && probe.alive && !probe.staged);
      this.dom.thrusterPad.classList.toggle('hidden', !showThrusters);

      // Fuel bar visibility
      const hasFiniteFuel = Boolean(probe && isFinite(probe.maxFuel));
      this.dom.telFuelWrap.classList.toggle('hidden', !hasFiniteFuel);
      if (hasFiniteFuel) {
        const pct = Math.max(0, Math.min(100, (probe.fuel / probe.maxFuel) * 100));
        this.dom.telFuelVal.textContent = `${Math.round(pct)}%`;
        this.dom.telFuelBar.style.width = `${pct}%`;
      }

      let x, y, vx, vy;
      let statusKey = 'status.staged';
      let statusClass = 'status-neutral';

      if (isAiming) {
        x = this.drag.spawnX;
        y = this.drag.spawnY;
        vx = this.drag.vx;
        vy = this.drag.vy;
      } else if (probe && probe.alive && !probe.staged) {
        x = probe.x;
        y = probe.y;
        vx = probe.vx;
        vy = probe.vy;
      } else if (probe && probe.crashed) {
        this._setTelemetryStatus('status.crashed', 'status-danger');
        return;
      } else {
        this.dom.telSpeed.textContent = '0.00 km/s';
        this.dom.telPe.textContent = '—';
        this.dom.telAp.textContent = '—';
        this.dom.telEcc.textContent = '—';
        this._setTelemetryStatus('status.staged', 'status-neutral');
        return;
      }

      const kep = computeKeplerian(x, y, vx, vy, primary, totalMu);
      const speedKms = kep.v * KMS_PER_VEL;
      const peKm = Math.max(0, (kep.rp - primary.r) * KM_PER_UNIT);
      const apKm = isFinite(kep.ra) ? Math.max(0, (kep.ra - primary.r) * KM_PER_UNIT) : Infinity;

      this.dom.telSpeed.textContent = `${speedKms.toFixed(2)} km/s`;
      this.dom.telPe.textContent = kep.suborbital ? '0 km' : this._fmtKm(peKm);
      this.dom.telAp.textContent = isFinite(apKm) ? this._fmtKm(apKm) : '∞';

      if (tech) {
        this.dom.telEcc.textContent = isFinite(kep.e) ? kep.e.toFixed(3) : '—';
      } else {
        if (kep.escape) this.dom.telEcc.textContent = this.t('shape.escape');
        else if (kep.e < 0.14) this.dom.telEcc.textContent = this.t('shape.circle');
        else if (kep.e < 0.38) this.dom.telEcc.textContent = this.t('shape.oval');
        else this.dom.telEcc.textContent = this.t('shape.stretched');
      }

      // Status badge
      if (kep.suborbital) {
        statusKey = 'status.suborbital';
        statusClass = 'status-danger';
      } else if (kep.escape) {
        statusKey = 'status.escape';
        statusClass = 'status-warn';
      } else {
        let inBand = false;
        if (this.state.mode === 'guided' && this.state.missions[this.state.missionIndex]?.targetBand) {
          const tb = this.state.missions[this.state.missionIndex].targetBand;
          inBand = kep.rp >= tb.min && kep.ra <= tb.max;
        } else if (this.state.mode === 'drill') {
          const tb = this.state.drill.targetBand;
          inBand = kep.rp >= tb.min && kep.ra <= tb.max && kep.e <= this.state.drill.targetMaxEcc;
        }
        statusKey = inBand ? 'status.target' : 'status.orbit';
        statusClass = inBand ? 'status-good' : 'status-cyan';
      }
      this._setTelemetryStatus(statusKey, statusClass);
    }

    _setTelemetryStatus(key, cls) {
      this.dom.telStatus.textContent = this.t(key);
      this.dom.telStatus.className = `status-badge ${cls}`;
    }

    _fmtKm(km) {
      if (km >= 10000) return `${(km / 1000).toFixed(1)}k km`;
      return `${Math.round(km).toLocaleString(this.state.lang === 'es' ? 'es-ES' : 'en-US')} km`;
    }

    // ------------------------------------------------------------------------
    // Realistic Canvas 2D Renderer
    // ------------------------------------------------------------------------
    _render() {
      const ctx = this.ctx;
      const w = this.viewW;
      const h = this.viewH;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Deep space backdrop + subtle Milky Way band + realistic pinpoint stars
      this._renderSpaceBackdrop(ctx, w, h);

      // Quiz Mode uses its own dedicated live physics visual stage
      if (this.state.started && !this.state.menuOpen && this.state.mode === 'quiz') {
        this._renderQuizDiagram(ctx);
        ctx.restore();
        return;
      }

      const cam = this._getCameraFrame();
      ctx.save();
      ctx.translate(cam.cx, cam.cy);
      ctx.scale(cam.scale, cam.scale);

      // 2. Gravity field contour rings (subtle atmospheric astrodynamics grid)
      const showField = this.state.mode === 'sandbox' ? this.state.showField : true;
      if (showField && this.state.bodies.length > 0) {
        this._renderGravityContours(ctx, this.state.bodies[0]);
      }

      // 3. Mission / Drill target bands, moon orbital track, escape gate
      this._renderMissionOverlays(ctx);

      // 4. Celestial Bodies (with realistic rings, shadows, and sprites)
      for (const b of this.state.bodies) {
        this._renderCelestialBody(ctx, b);
      }

      // 5. Probe trails, active predicted trajectories, and apsides markers
      const activeProbe = this.getActiveProbe();
      for (const p of this.state.probes) {
        this._renderProbeTrail(ctx, p, p === activeProbe);
      }

      if (activeProbe && activeProbe.alive && !activeProbe.staged && !this.state.menuOpen) {
        this._renderLivePrediction(ctx, activeProbe);
      }

      // 6. Drag-to-Aim Vector & Real-Time RK4 Predicted Orbit
      if (this.drag.active) {
        this._renderAimPreview(ctx);
      }

      // 7. Spacecraft Probes + Staged Launch Reticle + Force Vectors
      for (const p of this.state.probes) {
        if (!p.alive) continue;
        this._renderSpacecraft(ctx, p, p === activeProbe);
      }

      // 8. RCS thruster & impact particles
      for (const pt of this.state.particles) {
        const a = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = a * 0.88;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore(); // end world transform

      // 9. Subtle on-canvas prompt for staged probe or paused state
      if (this.state.started && !this.state.menuOpen && !this.state.modal) {
        this._renderCanvasHintOverlay(ctx, w, h);
      }

      ctx.restore();
    }

    _renderSpaceBackdrop(ctx, w, h) {
      const grad = ctx.createRadialGradient(w * 0.52, h * 0.45, 20, w * 0.52, h * 0.45, Math.max(w, h) * 0.82);
      grad.addColorStop(0, '#0c1526');
      grad.addColorStop(0.55, '#070c17');
      grad.addColorStop(1, '#03050a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle diagonal galactic dust haze (very restrained, realistic night sky)
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(-0.42);
      const haze = ctx.createLinearGradient(0, -h * 0.28, 0, h * 0.28);
      haze.addColorStop(0, 'rgba(65, 92, 132, 0)');
      haze.addColorStop(0.5, 'rgba(65, 92, 132, 0.045)');
      haze.addColorStop(1, 'rgba(65, 92, 132, 0)');
      ctx.fillStyle = haze;
      ctx.fillRect(-w, -h * 0.3, w * 2, h * 0.6);
      ctx.restore();

      // Realistic pinpoint starfield
      const t = this.state.wallTime;
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const flicker = 0.88 + 0.12 * Math.sin(t * s.twinkleSpeed + s.twinklePhase);
        ctx.globalAlpha = s.alpha * flicker;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _renderGravityContours(ctx, primary) {
      ctx.save();
      ctx.strokeStyle = 'rgba(154, 182, 214, 0.075)';
      ctx.lineWidth = 1;
      const radii = [90, 145, 205, 270, 340];
      for (const r of radii) {
        ctx.beginPath();
        ctx.arc(primary.orbit ? 0 : primary.x, primary.orbit ? 0 : primary.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Subtle astronomical reticle crosshairs
      ctx.strokeStyle = 'rgba(154, 182, 214, 0.05)';
      ctx.beginPath();
      ctx.moveTo(-360, 0);
      ctx.lineTo(360, 0);
      ctx.moveTo(0, -360);
      ctx.lineTo(0, 360);
      ctx.stroke();
      ctx.restore();
    }

    _renderMissionOverlays(ctx) {
      // Draw moon / binary orbital paths
      ctx.save();
      for (const b of this.state.bodies) {
        if (b.orbit) {
          ctx.strokeStyle = 'rgba(166, 188, 216, 0.16)';
          ctx.setLineDash([4, 6]);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(b.orbit.cx, b.orbit.cy, b.orbit.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);

      // Guided mission overlays
      if (this.state.mode === 'guided' && this.state.missions[this.state.missionIndex]) {
        const m = this.state.missions[this.state.missionIndex];
        if (m.innerBand) {
          this._drawAnnulus(ctx, m.innerBand.min, m.innerBand.max, 'rgba(94, 196, 212, 0.06)', 'rgba(94, 196, 212, 0.25)', this.t('canvas.innerBand'));
        }
        if (m.targetBand) {
          this._drawAnnulus(
            ctx,
            m.targetBand.min,
            m.targetBand.max,
            'rgba(92, 184, 138, 0.11)',
            'rgba(92, 184, 138, 0.48)',
            m.innerBand ? this.t('canvas.outerBand') : this.t('canvas.targetBand')
          );
        }
        if (m.type === 'lunar_flyby' && this.state.bodies[1]) {
          const moon = this.state.bodies[1];
          const done = this.state.missionState?.flybyDone;
          ctx.save();
          ctx.beginPath();
          ctx.arc(moon.x, moon.y, m.flybyRadius, 0, Math.PI * 2);
          ctx.fillStyle = done ? 'rgba(92, 184, 138, 0.14)' : 'rgba(94, 196, 212, 0.1)';
          ctx.fill();
          ctx.strokeStyle = done ? 'rgba(92, 184, 138, 0.72)' : 'rgba(94, 196, 212, 0.65)';
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '600 9.5px ui-monospace, monospace';
          ctx.fillStyle = done ? '#74d1a0' : '#7dd3e0';
          ctx.textAlign = 'center';
          ctx.fillText(this.t('canvas.flybyZone'), moon.x, moon.y - m.flybyRadius - 7);
          ctx.restore();
        }
        if (m.type === 'escape') {
          ctx.save();
          // Outer boundary circle
          ctx.strokeStyle = 'rgba(217, 165, 89, 0.2)';
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, m.escapeRadius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Glowing Escape Gate arc
          const halfArc = m.gateArc * 0.5;
          ctx.strokeStyle = '#d9a559';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, m.escapeRadius, m.gateAngle - halfArc, m.gateAngle + halfArc);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(217, 165, 89, 0.35)';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(0, 0, m.escapeRadius, m.gateAngle - halfArc, m.gateAngle + halfArc);
          ctx.stroke();

          const lx = Math.cos(m.gateAngle) * (m.escapeRadius + 28);
          const ly = Math.sin(m.gateAngle) * (m.escapeRadius + 28);
          ctx.font = '600 10px ui-monospace, monospace';
          ctx.fillStyle = '#e6ba77';
          ctx.textAlign = 'center';
          ctx.fillText(this.t('canvas.escapeGate'), lx, ly);
          ctx.restore();
        }
      }

      // Timed Drill target band
      if (this.state.mode === 'drill') {
        const tb = this.state.drill.targetBand;
        this._drawAnnulus(ctx, tb.min, tb.max, 'rgba(92, 184, 138, 0.12)', 'rgba(92, 184, 138, 0.56)', this.t('canvas.targetBand'));
        // Draw active sweep arc indicator around target radius
        if (this.state.drill.sweepProgress > 0.01) {
          const p = this.profile();
          const probe = this.getActiveProbe();
          const curAng = probe ? Math.atan2(probe.y, probe.x) : 0;
          const sweep = this.state.drill.sweepProgress * p.drillSweepRad;
          ctx.strokeStyle = '#5cb88a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, this.state.drill.targetR, curAng - sweep, curAng);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _drawAnnulus(ctx, rMin, rMax, fillStyle, strokeStyle, label) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, rMax, 0, Math.PI * 2, false);
      ctx.arc(0, 0, rMin, 0, Math.PI * 2, true);
      ctx.fillStyle = fillStyle;
      ctx.fill();

      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, rMin, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, rMax, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (label) {
        ctx.font = '600 9.5px ui-monospace, monospace';
        ctx.fillStyle = strokeStyle;
        ctx.textAlign = 'center';
        ctx.fillText(label, 0, -(rMax + 7));
      }
      ctx.restore();
    }

    _renderCelestialBody(ctx, body) {
      const sprite = this.sprites[body.kind] || this.sprites.terran;
      // Sphere radius inside sprite is 0.43 * size, so diameter = 0.86 * size => drawSize = (2*r)/0.86 = r / 0.43
      const drawSize = body.r / 0.43;

      // Back half of planetary rings (if ringed gas giant)
      if (body.rings) {
        this._renderPlanetRings(ctx, body, true);
      }

      ctx.drawImage(sprite, body.x - drawSize * 0.5, body.y - drawSize * 0.5, drawSize, drawSize);

      // Front half of planetary rings
      if (body.rings) {
        this._renderPlanetRings(ctx, body, false);
      }
    }

    _renderPlanetRings(ctx, body, backHalf) {
      const { inner, outer, tilt } = body.rings;
      ctx.save();
      ctx.translate(body.x, body.y);
      ctx.rotate(tilt);

      const startAng = backHalf ? Math.PI : 0;
      const endAng = backHalf ? Math.PI * 2 : Math.PI;
      const squash = 0.34;

      const bands = [
        { r: inner + 6, w: 9, col: 'rgba(186, 166, 138, 0.28)' },
        { r: inner + 17, w: 12, col: 'rgba(218, 198, 164, 0.42)' },
        { r: inner + 31, w: 7, col: 'rgba(196, 178, 148, 0.32)' },
        { r: outer - 4, w: 4, col: 'rgba(164, 150, 128, 0.2)' }
      ];

      for (const band of bands) {
        ctx.beginPath();
        ctx.ellipse(0, 0, band.r, band.r * squash, 0, startAng, endAng);
        ctx.strokeStyle = band.col;
        ctx.lineWidth = band.w;
        ctx.stroke();
      }

      // Subtle planet shadow cast across rear right ring segment
      if (backHalf) {
        ctx.beginPath();
        ctx.ellipse(0, 0, (inner + outer) * 0.5, (inner + outer) * 0.5 * squash, 0, Math.PI * 1.62, Math.PI * 1.98);
        ctx.strokeStyle = 'rgba(4, 7, 13, 0.62)';
        ctx.lineWidth = outer - inner + 4;
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderProbeTrail(ctx, probe, isSelected) {
      if (probe.trail.length < 2) return;
      ctx.save();
      for (let i = 1; i < probe.trail.length; i++) {
        const frac = i / probe.trail.length;
        ctx.strokeStyle = isSelected
          ? `rgba(94, 196, 212, ${frac * 0.65})`
          : `rgba(148, 174, 204, ${frac * 0.35})`;
        ctx.lineWidth = isSelected ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.moveTo(probe.trail[i - 1].x, probe.trail[i - 1].y);
        ctx.lineTo(probe.trail[i].x, probe.trail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderLivePrediction(ctx, probe) {
      const p = this.profile();
      const showGuide = this.state.mode === 'sandbox' ? this.state.showGuide : true;
      if (!showGuide) return;

      const pred = predictTrajectory(
        probe.x,
        probe.y,
        probe.vx,
        probe.vy,
        this.state.bodies,
        this.state.simTime,
        Math.round(p.previewSteps * 0.85),
        0.06
      );

      this._drawPredictionCurve(ctx, pred, probe.x, probe.y, probe.vx, probe.vy, 0.52);
    }

    _renderAimPreview(ctx) {
      const d = this.drag;
      const spd = Math.hypot(d.vx, d.vy);
      if (spd < 4) return;

      const p = this.profile();
      const pred = predictTrajectory(
        d.spawnX,
        d.spawnY,
        d.vx,
        d.vy,
        this.state.bodies,
        this.state.simTime,
        p.previewSteps,
        0.055
      );

      this._drawPredictionCurve(ctx, pred, d.spawnX, d.spawnY, d.vx, d.vy, 0.88);

      // Draw circular-orbit velocity reference tick for younger tiers / Sandbox guide
      const showIdeal = p.showIdealGuide || (this.state.mode === 'sandbox' && this.state.showGuide);
      if (showIdeal && this.state.bodies.length > 0) {
        const r = Math.hypot(d.spawnX, d.spawnY);
        if (r > 30) {
          const totalMu = this.state.sandboxPreset === 'binary' && this.state.mode === 'sandbox'
            ? this.state.bodies[0].mu + this.state.bodies[1].mu
            : this.state.bodies[0].mu;
          const vc = Math.sqrt(totalMu / r);
          const idealLen = vc / AIM_VEL_SCALE;
          // Tangent unit vector aligned with player's clockwise/counterclockwise choice
          const tx1 = -d.spawnY / r;
          const ty1 = d.spawnX / r;
          const dot = d.vx * tx1 + d.vy * ty1;
          const sign = dot >= 0 ? 1 : -1;
          const ix = d.spawnX + tx1 * sign * idealLen;
          const iy = d.spawnY + ty1 * sign * idealLen;

          ctx.save();
          ctx.strokeStyle = 'rgba(92, 184, 138, 0.55)';
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(d.spawnX, d.spawnY);
          ctx.lineTo(ix, iy);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#5cb88a';
          ctx.beginPath();
          ctx.arc(ix, iy, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw crisp velocity launch arrow
      const tipX = d.spawnX + d.vx / AIM_VEL_SCALE;
      const tipY = d.spawnY + d.vy / AIM_VEL_SCALE;
      this._drawVectorArrow(ctx, d.spawnX, d.spawnY, tipX, tipY, d.nearIdeal ? '#5cb88a' : '#e8eef5', 2.2);

      // Ghost probe marker when spawning in sandbox
      if (this.state.mode === 'sandbox') {
        ctx.save();
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(d.spawnX, d.spawnY, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawPredictionCurve(ctx, pred, x, y, vx, vy, alpha) {
      if (pred.pts.length < 2) return;
      const primary = this.state.bodies[0];
      const totalMu = this.state.sandboxPreset === 'binary' && this.state.mode === 'sandbox'
        ? this.state.bodies[0].mu + this.state.bodies[1].mu
        : primary.mu;
      const kep = computeKeplerian(x, y, vx, vy, primary, totalMu);

      let strokeColor = `rgba(94, 196, 212, ${alpha})`;
      if (pred.impact || kep.suborbital) {
        strokeColor = `rgba(212, 106, 106, ${alpha})`;
      } else if (kep.escape) {
        strokeColor = `rgba(217, 165, 89, ${alpha})`;
      } else {
        // Highlight green if predicted orbit locks inside target band!
        let band = null;
        let maxEcc = 1;
        if (this.state.mode === 'guided' && this.state.missions[this.state.missionIndex]?.targetBand) {
          const m = this.state.missions[this.state.missionIndex];
          band = m.targetBand;
          maxEcc = m.maxEcc || 1;
        } else if (this.state.mode === 'drill') {
          band = this.state.drill.targetBand;
          maxEcc = this.state.drill.targetMaxEcc;
        }
        if (band && kep.rp >= band.min && kep.ra <= band.max && kep.e <= maxEcc) {
          strokeColor = `rgba(92, 184, 138, ${Math.min(1, alpha + 0.12)})`;
        }
      }

      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4.5, 4.5]);
      ctx.beginPath();
      ctx.moveTo(pred.pts[0].x, pred.pts[0].y);
      for (let i = 1; i < pred.pts.length; i++) {
        ctx.lineTo(pred.pts[i].x, pred.pts[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Impact reticle on surface
      if (pred.impact) {
        const ix = pred.impact.x;
        const iy = pred.impact.y;
        ctx.strokeStyle = '#d46a6a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ix - 4.5, iy - 4.5);
        ctx.lineTo(ix + 4.5, iy + 4.5);
        ctx.moveTo(ix + 4.5, iy - 4.5);
        ctx.lineTo(ix - 4.5, iy + 4.5);
        ctx.stroke();
      }

      // Apsides markers (Pe / Ap) for single-primary closed trajectories
      if (this.state.bodies.length === 1 && !pred.impact && !kep.escape) {
        const tech = this.profile().vocab === 'tech';
        if (kep.pePos) {
          this._drawApsisMarker(ctx, kep.pePos.x, kep.pePos.y, this.t(tech ? 'canvas.peShort' : 'canvas.closeShort'), '#d9a559');
        }
        if (kep.apPos && Math.hypot(kep.apPos.x, kep.apPos.y) < 380) {
          this._drawApsisMarker(ctx, kep.apPos.x, kep.apPos.y, this.t(tech ? 'canvas.apShort' : 'canvas.farShort'), '#5ec4d4');
        }
      }

      ctx.restore();
    }

    _drawApsisMarker(ctx, x, y, label, color) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 9.5px ui-monospace, monospace';
      ctx.fillText(label, x + 6, y - 5);
      ctx.restore();
    }

    _renderSpacecraft(ctx, probe, isSelected) {
      ctx.save();

      // Staged launch reticle & subtle pulsing guide ring
      if (probe.staged) {
        const pulse = 1 + Math.sin(this.state.wallTime * 3.2) * 0.14;
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(probe.x, probe.y, 15 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Subtle tangent hint chevron when not yet dragging
        if (!this.drag.active) {
          const r = Math.hypot(probe.x, probe.y) || 1;
          const tx = -probe.y / r;
          const ty = probe.x / r;
          this._drawVectorArrow(ctx, probe.x + tx * 16, probe.y + ty * 16, probe.x + tx * 42, probe.y + ty * 42, 'rgba(94, 196, 212, 0.45)', 1.5);
        }
      }

      // Optional velocity & gravity force vectors (Sandbox toggle or selected probe)
      const showVecs = this.state.mode === 'sandbox' ? this.state.showVectors : (isSelected && !probe.staged && this.profile().showFormulas);
      if (showVecs && !probe.staged) {
        // Velocity vector (cyan)
        this._drawVectorArrow(ctx, probe.x, probe.y, probe.x + probe.vx * 0.34, probe.y + probe.vy * 0.34, 'rgba(94, 196, 212, 0.78)', 1.5);
        // Gravity force vector (amber)
        const g = computeGravityAccel(probe.x, probe.y, this.state.bodies, this.state.simTime);
        const gMag = Math.hypot(g.ax, g.ay);
        const gLen = Math.min(48, Math.max(14, gMag * 0.58));
        if (gMag > 0.1) {
          this._drawVectorArrow(
            ctx,
            probe.x,
            probe.y,
            probe.x + (g.ax / gMag) * gLen,
            probe.y + (g.ay / gMag) * gLen,
            'rgba(217, 165, 89, 0.78)',
            1.5
          );
        }
      }

      // Draw crisp realistic metallic satellite probe
      ctx.translate(probe.x, probe.y);
      ctx.rotate(probe.staged ? Math.atan2(probe.x, -probe.y) : probe.angle);

      // Selected focus ring
      if (isSelected && !probe.staged && this.state.mode === 'sandbox') {
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Twin solar array wings (realistic dark photovoltaic slate-blue with thin silver grid)
      ctx.fillStyle = '#254b6e';
      ctx.strokeStyle = '#7ba6cb';
      ctx.lineWidth = 0.8;
      ctx.fillRect(-2.4, -10.5, 4.8, 6.2);
      ctx.strokeRect(-2.4, -10.5, 4.8, 6.2);
      ctx.fillRect(-2.4, 4.3, 4.8, 6.2);
      ctx.strokeRect(-2.4, 4.3, 4.8, 6.2);

      // Metallic octagonal bus + forward antenna dish
      ctx.fillStyle = '#d7dfe8';
      ctx.beginPath();
      ctx.moveTo(5.6, 0);
      ctx.lineTo(2.4, 3.6);
      ctx.lineTo(-4.2, 3.2);
      ctx.lineTo(-4.2, -3.2);
      ctx.lineTo(2.4, -3.6);
      ctx.closePath();
      ctx.fill();

      // Gold thermal foil accent band
      ctx.fillStyle = '#c89b52';
      ctx.fillRect(-2.8, -2.5, 3.2, 5.0);

      // Forward specular highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4.8, 0, 1.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawVectorArrow(ctx, x1, y1, x2, y2, color, lineWidth = 1.8) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 3) return;
      const ang = Math.atan2(dy, dx);
      const head = Math.min(9, len * 0.35);

      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
      ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _renderCanvasHintOverlay(ctx, w, h) {
      let text = '';
      if (this.state.paused) {
        text = this.t('canvas.paused');
      } else if (this.state.feedbackTimer > 0) {
        return;
      } else if (this.state.mode === 'sandbox' && this.state.probes.length <= 1 && !this.drag.active) {
        text = this.t(this.state.sandboxTool === 'planet' ? 'canvas.tapMoon' : 'canvas.dragSandbox');
      } else {
        const probe = this.getActiveProbe();
        if (probe && probe.staged && !this.drag.active) {
          text = this.t('canvas.dragLaunch');
        }
      }

      if (!text) return;
      ctx.save();
      ctx.font = '500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const cam = this._getCameraFrame();
      ctx.textAlign = 'center';
      ctx.fillStyle = this.state.paused ? 'rgba(217, 165, 89, 0.92)' : 'rgba(182, 202, 226, 0.72)';
      ctx.fillText(text, cam.cx, Math.min(h - 72, cam.cy + 275 * cam.scale));
      ctx.restore();
    }

    // ------------------------------------------------------------------------
    // Live Animated Orbital Diagrams for Quiz / Mastery Mode
    // ------------------------------------------------------------------------
    _renderQuizDiagram(ctx) {
      const list = this._getQuizList();
      const item = list[this.state.quiz.index];
      if (!item) return;

      const cam = this._getCameraFrame();
      const t = this.state.simTime;
      const kind = item.diagram;

      ctx.save();
      ctx.translate(cam.cx, cam.cy);
      const qScale = cam.scale * (this.viewW > 780 ? 1.35 : 1.18);
      ctx.scale(qScale, qScale);

      const drawBody = (spriteKey, x, y, r, rings = false) => {
        const fake = { kind: spriteKey, x, y, r, rings: rings ? { inner: r * 1.28, outer: r * 2.02, tilt: -0.26 } : null };
        this._renderCelestialBody(ctx, fake);
      };

      const drawProbeAt = (x, y, ang) => {
        this._renderSpacecraft(ctx, { x, y, vx: Math.cos(ang), vy: Math.sin(ang), angle: ang, staged: false, alive: true }, false);
      };

      if (kind === 'circular_balance') {
        const r = 135;
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.38)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        drawBody('terran', 0, 0, 44);
        const a = t * 0.72;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        const tx = -Math.sin(a);
        const ty = Math.cos(a);

        this._drawVectorArrow(ctx, px, py, px + tx * 52, py + ty * 52, '#5ec4d4', 2.2);
        this._drawVectorArrow(ctx, px, py, px - Math.cos(a) * 46, py - Math.sin(a) * 46, '#d9a559', 2.2);
        drawProbeAt(px, py, a + Math.PI * 0.5);

        ctx.font = '600 11px ui-monospace, monospace';
        ctx.fillStyle = '#5ec4d4';
        ctx.fillText('v', px + tx * 60, py + ty * 60);
        ctx.fillStyle = '#d9a559';
        ctx.fillText('Fg', px - Math.cos(a) * 56, py - Math.sin(a) * 56);
      } else if (kind === 'suborbital_drop') {
        const r = 135;
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.22)';
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        drawBody('terran', 0, 0, 44);

        // Animated slow falling arc from top (0, -135) curving into surface
        const frac = (t * 0.42) % 1;
        ctx.strokeStyle = 'rgba(212, 106, 106, 0.75)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          const x = u * 72;
          const y = -135 + u * u * 112;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const px = frac * 72;
        const py = -135 + frac * frac * 112;
        const ang = Math.atan2(2 * frac * 112, 72);
        drawProbeAt(px, py, ang);
      } else if (kind === 'escape_compare') {
        const r = 110;
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        // Hyperbolic escape curve
        ctx.strokeStyle = 'rgba(217, 165, 89, 0.75)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= 50; i++) {
          const u = (i / 50) * 2.2 - 0.3;
          const x = u * 115;
          const y = -110 + 0.22 * x * x / 110 - u * 18;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        drawBody('terran', 0, 0, 42);

        const a = t * 0.85;
        drawProbeAt(Math.cos(a) * r, Math.sin(a) * r, a + Math.PI * 0.5);

        const u = ((t * 0.55) % 1) * 2.1 - 0.25;
        const ex = u * 115;
        const ey = -110 + 0.22 * ex * ex / 110 - u * 18;
        drawProbeAt(ex, ey, Math.atan2(0.44 * ex / 110 - 18 / 115, 1));
      } else if (kind === 'elliptical_speed') {
        // Real Kepler's equation animation with planet at focus
        const a = 155;
        const e = 0.55;
        const b = a * Math.sqrt(1 - e * e);
        const c = a * e;

        ctx.strokeStyle = 'rgba(94, 196, 212, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(c, 0, a, b, 0, 0, Math.PI * 2);
        ctx.stroke();

        drawBody('terran', 0, 0, 38);

        // Solve Kepler's equation M = E - e sin(E) via Newton-Raphson
        const M = (t * 0.85) % (Math.PI * 2);
        let E = M;
        for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
        const px = a * Math.cos(E) + c;
        const py = b * Math.sin(E);
        const vx = -a * Math.sin(E) / (1 - e * Math.cos(E));
        const vy = b * Math.cos(E) / (1 - e * Math.cos(E));
        const spd = Math.hypot(vx, vy);
        const arrowLen = Math.min(72, spd * 0.22);

        this._drawVectorArrow(ctx, px, py, px + (vx / spd) * arrowLen, py + (vy / spd) * arrowLen, '#5ec4d4', 2.2);
        drawProbeAt(px, py, Math.atan2(vy, vx));

        // Mark Pe and Ap clearly
        const tech = this.profile().vocab === 'tech';
        this._drawApsisMarker(ctx, c - a, 0, this.t(tech ? 'canvas.peShort' : 'canvas.closeShort'), '#d9a559');
        this._drawApsisMarker(ctx, c + a, 0, this.t(tech ? 'canvas.apShort' : 'canvas.farShort'), '#5ec4d4');
      } else if (kind === 'prograde_burn' || kind === 'retrograde_burn') {
        const isPro = kind === 'prograde_burn';
        const r = 108;
        ctx.strokeStyle = 'rgba(159, 176, 198, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        // New expanded or shrunk ellipse tangent at bottom (0, r)
        const rOpp = isPro ? 195 : 64;
        const a = (r + rOpp) * 0.5;
        const cy = (r - rOpp) * 0.5;
        const e = Math.abs(rOpp - r) / (r + rOpp);
        const b = a * Math.sqrt(1 - e * e);

        ctx.strokeStyle = isPro ? 'rgba(92, 184, 138, 0.72)' : 'rgba(217, 165, 89, 0.75)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, cy, b, a, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        drawBody('terran', 0, 0, 40);

        // Probe firing at bottom point (0, r) moving rightward (+x)
        const pulse = 34 + Math.sin(t * 5) * 8;
        this._drawVectorArrow(ctx, 0, r, isPro ? pulse : -pulse, r, isPro ? '#5cb88a' : '#d9a559', 2.4);
        drawProbeAt(0, r, 0);
      } else if (kind === 'hohmann_two_burn') {
        const r1 = 88;
        const r2 = 178;
        const a = (r1 + r2) * 0.5;
        const c = (r2 - r1) * 0.5;
        const b = Math.sqrt(r1 * r2);

        ctx.strokeStyle = 'rgba(159, 176, 198, 0.3)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(92, 184, 138, 0.42)';
        ctx.beginPath();
        ctx.arc(0, 0, r2, 0, Math.PI * 2);
        ctx.stroke();

        // Cyan Hohmann transfer half-ellipse
        ctx.strokeStyle = '#5ec4d4';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(c, 0, a, b, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        drawBody('terran', 0, 0, 38);

        // Burn 1 & Burn 2 markers
        this._drawApsisMarker(ctx, -r1, 0, 'Δv₁', '#d9a559');
        this._drawApsisMarker(ctx, r2, 0, 'Δv₂', '#5cb88a');

        const ang = Math.PI + ((t * 0.65) % 1) * Math.PI;
        const px = c + a * Math.cos(ang);
        const py = b * Math.sin(ang);
        drawProbeAt(px, py, Math.atan2(b * Math.cos(ang), -a * Math.sin(ang)));
      } else if (kind === 'lunar_slingshot') {
        const moonR = 158;
        ctx.strokeStyle = 'rgba(166, 188, 216, 0.2)';
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, moonR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        drawBody('terran', 0, 0, 38);
        const mAng = -0.3 + Math.sin(t * 0.5) * 0.25;
        const mx = Math.cos(mAng) * moonR;
        const my = Math.sin(mAng) * moonR;
        drawBody('moon', mx, my, 15);

        // Curved flyby trajectory bending sharply around moon
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-140, 80);
        ctx.quadraticCurveTo(mx + 34, my + 24, mx - 18, my - 115);
        ctx.stroke();

        const u = (t * 0.45) % 1;
        const inv = 1 - u;
        const px = inv * inv * -140 + 2 * inv * u * (mx + 34) + u * u * (mx - 18);
        const py = inv * inv * 80 + 2 * inv * u * (my + 24) + u * u * (my - 115);
        drawProbeAt(px, py, -0.8 - u * 1.1);
      } else if (kind === 'kepler_period') {
        const r1 = 88;
        const r2 = 176;
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.36)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(217, 165, 89, 0.36)';
        ctx.beginPath();
        ctx.arc(0, 0, r2, 0, Math.PI * 2);
        ctx.stroke();

        drawBody('terran', 0, 0, 38);

        // Physically exact Kepler 3rd-law ratio: omega1 / omega2 = (r2/r1)^1.5 = 2.828
        const a1 = t * 1.35;
        const a2 = t * (1.35 / Math.pow(2, 1.5));
        drawProbeAt(Math.cos(a1) * r1, Math.sin(a1) * r1, a1 + Math.PI * 0.5);
        drawProbeAt(Math.cos(a2) * r2, Math.sin(a2) * r2, a2 + Math.PI * 0.5);
      } else if (kind === 'planet_mass') {
        // Side-by-side comparison: Earth (left) vs Massive Ringed Giant (right)
        const r = 88;
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.34)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(-135, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(135, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        drawBody('terran', -135, 0, 32);
        drawBody('giant', 135, 0, 40, true);

        const a1 = t * 0.85;
        const a2 = t * 1.65;
        drawProbeAt(-135 + Math.cos(a1) * r, Math.sin(a1) * r, a1 + Math.PI * 0.5);
        drawProbeAt(135 + Math.cos(a2) * r, Math.sin(a2) * r, a2 + Math.PI * 0.5);
      } else if (kind === 'gravity_distance') {
        drawBody('terran', 0, 0, 34);
        const rings = [
          { r: 68, lbl: '1r · F', len: 36 },
          { r: 136, lbl: '2r · F/4', len: 16 },
          { r: 204, lbl: '3r · F/9', len: 9 }
        ];
        rings.forEach((rg) => {
          ctx.strokeStyle = 'rgba(159, 176, 198, 0.25)';
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          this._drawVectorArrow(ctx, rg.r, 0, rg.r - rg.len, 0, '#d9a559', 2);
          ctx.font = '600 10px ui-monospace, monospace';
          ctx.fillStyle = '#e6ba77';
          ctx.textAlign = 'center';
          ctx.fillText(rg.lbl, rg.r, -12);
        });
      } else if (kind === 'atmosphere_drag') {
        // Glowing upper atmosphere halo + decaying spiral
        ctx.beginPath();
        ctx.arc(0, 0, 62, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(94, 196, 212, 0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(94, 196, 212, 0.4)';
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = 'rgba(217, 165, 89, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const u = i / 180;
          const ang = u * Math.PI * 5;
          const r = 152 - u * 96;
          const x = Math.cos(ang) * r;
          const y = Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        drawBody('terran', 0, 0, 44);
        const u = (t * 0.22) % 1;
        const ang = u * Math.PI * 5;
        const r = 152 - u * 96;
        drawProbeAt(Math.cos(ang) * r, Math.sin(ang) * r, ang + Math.PI * 0.5);
      } else if (kind === 'binary_orbits') {
        const sep = 74;
        ctx.strokeStyle = 'rgba(217, 165, 89, 0.25)';
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, sep, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Barycenter crosshair
        ctx.strokeStyle = '#5ec4d4';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.moveTo(0, -8);
        ctx.lineTo(0, 8);
        ctx.stroke();

        const a = t * 0.85;
        drawBody('star_gold', Math.cos(a) * sep, Math.sin(a) * sep, 22);
        drawBody('star_amber', -Math.cos(a) * sep, -Math.sin(a) * sep, 22);
      }

      ctx.restore();
    }
  }

  // Initialize when DOM is ready (safe even if loaded after DOMContentLoaded)
  function bootOrbitty() {
    if (!window.orbitty) {
      window.orbitty = new OrbittyApp();
    }
  }
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootOrbitty, { once: true });
  } else {
    bootOrbitty();
  }
})();
