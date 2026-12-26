/* ==========================================================================
   ORBITTY — Age Profiles, Guided Missions, Drill Parameters & Quiz Bank
   All content is strictly bilingual (en / es) and dynamically scaled by age.
   ========================================================================== */

const AGE_PROFILES = {
  '5-7': {
    id: '5-7',
    vocab: 'simple',
    showFormulas: false,
    showRadialThrusters: false,
    showIdealGuide: true,
    previewSteps: 280,
    bandHalfWidth: 34,
    maxEcc: 0.24,
    orbitSweepRad: Math.PI * 1.65,
    drillTime: 90,
    drillSweepRad: Math.PI * 0.9,
    drillBonusSec: 7,
    fuelBudget: Infinity,
    flybyRadius: 68,
    escapeGateArc: Math.PI * 2, // any direction
    optionCount: 3
  },
  '8-10': {
    id: '8-10',
    vocab: 'simple',
    showFormulas: false,
    showRadialThrusters: false,
    showIdealGuide: true,
    previewSteps: 215,
    bandHalfWidth: 24,
    maxEcc: 0.15,
    orbitSweepRad: Math.PI * 1.9,
    drillTime: 75,
    drillSweepRad: Math.PI * 1.15,
    drillBonusSec: 6,
    fuelBudget: 160,
    flybyRadius: 54,
    escapeGateArc: Math.PI * 0.72,
    optionCount: 4
  },
  '11-13': {
    id: '11-13',
    vocab: 'tech',
    showFormulas: false,
    showRadialThrusters: true,
    showIdealGuide: false,
    previewSteps: 155,
    bandHalfWidth: 16,
    maxEcc: 0.09,
    orbitSweepRad: Math.PI * 2.0,
    drillTime: 65,
    drillSweepRad: Math.PI * 1.35,
    drillBonusSec: 5,
    fuelBudget: 115,
    flybyRadius: 44,
    escapeGateArc: Math.PI * 0.44,
    optionCount: 4
  },
  '14+': {
    id: '14+',
    vocab: 'tech',
    showFormulas: true,
    showRadialThrusters: true,
    showIdealGuide: false,
    previewSteps: 115,
    bandHalfWidth: 11,
    maxEcc: 0.055,
    orbitSweepRad: Math.PI * 2.0,
    drillTime: 60,
    drillSweepRad: Math.PI * 1.55,
    drillBonusSec: 4,
    fuelBudget: 92,
    flybyRadius: 36,
    escapeGateArc: Math.PI * 0.28,
    optionCount: 4
  }
};

/**
 * Helper to pick localized text from { en, es } object.
 */
function pickLang(obj, lang) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] !== undefined ? obj[lang] : obj.en;
}

/**
 * Generates the 5 structured Guided Challenge missions adapted to the chosen age.
 */
function getGuidedMissions(ageId) {
  const p = AGE_PROFILES[ageId] || AGE_PROFILES['8-10'];
  const isYoung = ageId === '5-7';
  const isTech = p.vocab === 'tech';

  return [
    // MISSION 1: First Stable Orbit
    {
      id: 'm1_orbit',
      type: 'orbit_band',
      system: 'terran_solo',
      spawn: { x: 0, y: -148 },
      preOrbit: false,
      fuelBudget: isTech ? 100 : Infinity,
      targetBand: { min: 148 - p.bandHalfWidth * 1.45, max: 148 + p.bandHalfWidth * 1.45 },
      maxEcc: Math.min(0.45, p.maxEcc + 0.18),
      requiredSweep: p.orbitSweepRad,
      title: isYoung
        ? { en: 'Around the Planet', es: 'Vuelta al Planeta' }
        : { en: 'First Stable Orbit', es: 'Primera Órbita Estable' },
      desc: isYoung
        ? {
            en: 'Pull the arrow sideways to launch your satellite so it goes all the way around the planet inside the green ring.',
            es: 'Arrastra la flecha hacia un lado para lanzar tu satélite y dar la vuelta al planeta dentro del anillo verde.'
          }
        : isTech
        ? {
            en: 'Inject the probe into a closed Keplerian orbit inside the green corridor without impacting the atmosphere or escaping.',
            es: 'Inserta la sonda en una órbita kepleriana cerrada dentro del corredor verde sin impactar la atmósfera ni escapar.'
          }
        : {
            en: 'Drag sideways from the probe to match orbital speed and loop cleanly around the planet inside the target ring.',
            es: 'Arrastra lateralmente desde la sonda para igualar la velocidad orbital y rodear el planeta dentro del anillo objetivo.'
          },
      hint: isYoung
        ? {
            en: 'Pull sideways until the dotted path makes a smooth loop around the planet, then let go!',
            es: 'Arrastra de lado hasta que la línea punteada forme un círculo suave alrededor del planeta, ¡y suelta!'
          }
        : isTech
        ? {
            en: 'Aim tangent to the planet (90° to the radius). Circular speed at r = 148 is ~4.31 km/s (v_c = √(μ/r)).',
            es: 'Apunta tangente al planeta (90° respecto al radio). La velocidad circular en r = 148 es ~4.31 km/s (v_c = √(μ/r)).'
          }
        : {
            en: 'Aim sideways along the green guide mark until the predicted path forms a complete closed loop.',
            es: 'Apunta de lado siguiendo la marca verde hasta que la trayectoria prevista forme un lazo completo cerrado.'
          },
      completeSummary: {
        en: 'Clean orbital insertion! Gravity bends the spacecraft’s sideways motion continuously around the planet.',
        es: '¡Inserción orbital limpia! La gravedad curva continuamente el movimiento lateral de la nave alrededor del planeta.'
      },
      steps: [
        {
          id: 'launch',
          label: isYoung
            ? { en: 'Launch into a closed loop', es: 'Lanzar en una vuelta cerrada' }
            : { en: 'Achieve a closed orbit (e < 1)', es: 'Lograr una órbita cerrada (e < 1)' }
        },
        {
          id: 'sweep',
          label: isYoung
            ? { en: 'Fly around inside the green ring', es: 'Dar la vuelta dentro del anillo verde' }
            : { en: 'Complete orbital sweep inside corridor', es: 'Completar el barrido orbital en el corredor' }
        }
      ],
      milestoneQuiz: {
        q: isYoung
          ? {
              en: 'Why does a satellite keep going around the planet instead of flying straight away?',
              es: '¿Por qué un satélite sigue dando vueltas al planeta en vez de salir en línea recta?'
            }
          : {
              en: 'What balances a satellite’s sideways speed to keep it in a stable orbit?',
              es: '¿Qué equilibra la velocidad lateral de un satélite para mantenerlo en órbita estable?'
            },
        options: isYoung
          ? [
              { en: 'The planet’s gravity pulls it in a curve', es: 'La gravedad del planeta lo atrae en curva' },
              { en: 'Wind in outer space pushes it around', es: 'El viento del espacio lo empuja en círculo' },
              { en: 'Its engines never turn off', es: 'Sus motores nunca se apagan' }
            ]
          : [
              { en: 'Gravity constantly curves its path inward', es: 'La gravedad curva constantemente su trayectoria hacia adentro' },
              { en: 'Air resistance holds it aloft', es: 'La resistencia del aire lo sostiene arriba' },
              { en: 'Continuous engine thrust pushes it sideways', es: 'El empuje continuo del motor lo mantiene arriba' },
              { en: 'Zero gravity exists in space', es: 'No existe gravedad en el espacio' }
            ],
        answer: 0,
        explain: {
          en: 'Space is a vacuum, so once in orbit no continuous thrust is needed—gravity perpetually curves the craft’s forward inertia around the planet.',
          es: 'El espacio es vacío, así que una vez en órbita no hace falta empuje continuo: la gravedad curva constantemente la inercia hacia adelante alrededor del planeta.'
        }
      }
    },

    // MISSION 2: Circular Calibration
    {
      id: 'm2_circular',
      type: 'circular',
      system: 'terran_solo',
      spawn: { x: 0, y: -172 },
      preOrbit: false,
      fuelBudget: p.fuelBudget,
      targetBand: { min: 172 - p.bandHalfWidth, max: 172 + p.bandHalfWidth },
      maxEcc: p.maxEcc,
      requiredSweep: p.orbitSweepRad,
      title: isYoung
        ? { en: 'Smooth Circle Orbit', es: 'Órbita Redonda y Suave' }
        : { en: 'Circular Calibration', es: 'Calibración Circular' },
      desc: isYoung
        ? {
            en: 'Make a smooth, round orbit inside the glowing ring. Use Boost or Brake if it looks too oval!',
            es: 'Crea una órbita bien redonda dentro del anillo brillante. ¡Usa Acelerar o Frenar si se ve muy ovalada!'
          }
        : isTech
        ? {
            en: `Establish a circularized orbit inside the target corridor with eccentricity e ≤ ${p.maxEcc.toFixed(2)}. Use thrusters for fine trim.`,
            es: `Establece una órbita circularizada dentro del corredor objetivo con excentricidad e ≤ ${p.maxEcc.toFixed(2)}. Usa impulsores para ajustar.`
          }
        : {
            en: 'Keep both the closest and farthest sides of your orbit inside the target ring to create a circular path.',
            es: 'Mantén tanto el punto más cercano como el más lejano dentro del anillo objetivo para lograr una trayectoria circular.'
          },
      hint: isYoung
        ? {
            en: 'If the far side of your loop is too wide, tap Brake. If it is too close to the planet, tap Boost!',
            es: 'Si el lado lejano de tu vuelta es muy ancho, pulsa Frenar. Si queda muy cerca del planeta, ¡pulsa Acelerar!'
          }
        : isTech
        ? {
            en: 'Burn Prograde at apoapsis to raise periapsis, or burn Retrograde at periapsis to lower apoapsis until e drops below target.',
            es: 'Enciende Progrado en el apoapsis para elevar el periapsis, o Retrógrado en el periapsis para bajar el apoapsis hasta reducir e.'
          }
        : {
            en: 'Launch right along the tangent line. If the opposite side bulges out, brake slightly; if it dips in, boost slightly.',
            es: 'Lanza justo en dirección tangente. Si el lado opuesto sobresale, frena un poco; si se acerca demasiado, acelera un poco.'
          },
      completeSummary: {
        en: 'Precision circularization confirmed! Weather and communications satellites rely on nearly circular orbits to maintain steady altitude.',
        es: '¡Circularización de precisión confirmada! Los satélites de comunicaciones y clima usan órbitas casi circulares para mantener altitud constante.'
      },
      steps: [
        {
          id: 'band',
          label: isYoung
            ? { en: 'Stay inside the green orbit ring', es: 'Mantenerse dentro del anillo verde' }
            : { en: 'Keep periapsis & apoapsis inside band', es: 'Mantener periapsis y apoapsis en la banda' }
        },
        {
          id: 'ecc',
          label: isYoung
            ? { en: 'Keep the loop smooth and round', es: 'Mantener la vuelta bien redonda' }
            : { en: `Hold eccentricity e ≤ ${p.maxEcc.toFixed(2)}`, es: `Mantener excentricidad e ≤ ${p.maxEcc.toFixed(2)}` }
        },
        {
          id: 'sweep',
          label: isYoung
            ? { en: 'Complete a full smooth lap', es: 'Completar una vuelta completa suave' }
            : { en: 'Complete full calibration sweep', es: 'Completar el barrido de calibración' }
        }
      ],
      milestoneQuiz: {
        q: isTech
          ? {
              en: 'If your orbit is elliptical and you want to raise periapsis to circularize, where should you fire Prograde?',
              es: 'Si tu órbita es elíptica y quieres elevar el periapsis para circularizar, ¿dónde debes encender en Progrado?'
            }
          : {
              en: 'In a stretched oval orbit, where does the satellite move the fastest?',
              es: 'En una órbita ovalada y alargada, ¿dónde se mueve más rápido el satélite?'
            },
        options: isTech
          ? [
              { en: 'At apoapsis (the farthest point)', es: 'En el apoapsis (el punto más lejano)' },
              { en: 'At periapsis (the closest point)', es: 'En el periapsis (el punto más cercano)' },
              { en: 'Aiming straight toward the planet', es: 'Apuntando directo hacia el planeta' },
              { en: 'Anywhere gives the exact same result', es: 'En cualquier punto da exactamente el mismo resultado' }
            ]
          : isYoung
          ? [
              { en: 'When it is closest to the planet', es: 'Cuando está más cerca del planeta' },
              { en: 'When it is farthest from the planet', es: 'Cuando está más lejos del planeta' },
              { en: 'It always moves the exact same speed', es: 'Siempre se mueve exactamente a la misma velocidad' }
            ]
          : [
              { en: 'At its closest point to the planet', es: 'En su punto más cercano al planeta' },
              { en: 'At its farthest point from the planet', es: 'En su punto más lejano al planeta' },
              { en: 'Halfway between closest and farthest', es: 'A mitad de camino entre ambos puntos' },
              { en: 'Speed never changes in an oval orbit', es: 'La velocidad nunca cambia en una órbita ovalada' }
            ],
        answer: 0,
        explain: isTech
          ? {
              en: 'A prograde burn raises the opposite side of the orbit—so burning at apoapsis raises periapsis until both altitudes match.',
              es: 'Un encendido progrado eleva el lado opuesto de la órbita: así que acelerar en el apoapsis sube el periapsis hasta igualar ambas altitudes.'
            }
          : {
              en: 'As a satellite falls closer to a planet, gravity speeds it up—just like rolling down a hill! At the farthest point it slows down.',
              es: 'Al acercarse al planeta, la gravedad acelera el satélite, ¡como al bajar una colina! En el punto más lejano va más despacio.'
            }
      }
    },

    // MISSION 3: Hohmann Orbital Transfer
    {
      id: 'm3_transfer',
      type: 'transfer',
      system: 'terran_solo',
      spawn: { x: 0, y: -102 },
      preOrbit: true, // Starts cleanly orbiting in inner LEO!
      fuelBudget: isYoung ? Infinity : Math.round(p.fuelBudget * 1.15),
      innerBand: { min: 86, max: 118 },
      targetBand: { min: 215 - p.bandHalfWidth * 1.1, max: 215 + p.bandHalfWidth * 1.1 },
      maxEcc: Math.min(0.28, p.maxEcc + 0.05),
      requiredSweep: Math.PI * (isYoung ? 1.2 : 1.55),
      title: isYoung
        ? { en: 'Climb to High Orbit', es: 'Subir a Órbita Alta' }
        : { en: 'Hohmann Orbital Transfer', es: 'Transferencia de Hohmann' },
      desc: isYoung
        ? {
            en: 'Your satellite starts in low orbit! Hold Boost (+Δv) to climb out to the big green outer ring, then boost once more when you get there.',
            es: '¡Tu satélite empieza en órbita baja! Mantén Acelerar (+Δv) para subir al gran anillo verde exterior y vuelve a acelerar al llegar.'
          }
        : isTech
        ? {
            en: 'Execute a classic two-burn Hohmann transfer from low orbit (r = 102) to the outer corridor (r = 215) and circularize.',
            es: 'Ejecuta una transferencia clásica de Hohmann en dos encendidos desde órbita baja (r = 102) al corredor exterior (r = 215) y circulariza.'
          }
        : {
            en: 'Starting from low orbit, fire Boost (+Δv) to reach the outer ring, coast up to the far side, then Boost again to stay in the outer orbit!',
            es: 'Desde órbita baja, usa Acelerar (+Δv) para alcanzar el anillo exterior, espera a llegar al lado lejano y vuelve a acelerar para quedarte ahí.'
          },
      hint: isYoung
        ? {
            en: 'Step 1: Hold Boost briefly until the dotted path touches the outer green ring. Step 2: Wait until your craft reaches the ring, then hold Boost again!',
            es: 'Paso 1: Mantén Acelerar un momento hasta que la línea toque el anillo verde exterior. Paso 2: Espera a llegar al anillo y ¡vuelve a acelerar!'
          }
        : isTech
        ? {
            en: 'Burn 1 (Prograde): Raise apoapsis to r ≈ 215. Coast to apoapsis. Burn 2 (Prograde): Raise periapsis into the outer corridor to circularize.',
            es: 'Encendido 1 (Progrado): Eleva el apoapsis hasta r ≈ 215. Viaja al apoapsis. Encendido 2 (Progrado): Eleva el periapsis al corredor exterior.'
          }
        : {
            en: 'Two short boosts work much better than one giant burn! Boost first to stretch your path to the outer ring, then boost again once you arrive there.',
            es: '¡Dos impulsos cortos funcionan mucho mejor que uno solo! Acelera primero para estirar tu ruta al anillo exterior y vuelve a acelerar al llegar.'
          },
      completeSummary: {
        en: 'Textbook Hohmann transfer! Real spacecraft use this exact two-burn maneuver to climb from Low Earth Orbit to geostationary altitude or Mars.',
        es: '¡Transferencia de Hohmann impecable! Las naves reales usan esta maniobra de dos encendidos para subir de órbita baja a órbita geoestacionaria o Marte.'
      },
      steps: [
        {
          id: 'raise_ap',
          label: isYoung
            ? { en: 'Boost so your path reaches the outer ring', es: 'Acelerar para que la ruta toque el anillo exterior' }
            : { en: 'Raise apoapsis into the outer corridor', es: 'Elevar el apoapsis hasta el corredor exterior' }
        },
        {
          id: 'arrive',
          label: isYoung
            ? { en: 'Coast out into the green outer ring', es: 'Llegar volando al anillo verde exterior' }
            : { en: 'Coast spacecraft into outer corridor', es: 'Llegar con la nave al corredor exterior' }
        },
        {
          id: 'circularize',
          label: isYoung
            ? { en: 'Boost again to stay inside the outer ring', es: 'Acelerar de nuevo para quedarte en el anillo' }
            : { en: 'Circularize & hold outer orbit sweep', es: 'Circularizar y mantener el barrido exterior' }
        }
      ],
      milestoneQuiz: {
        q: {
          en: 'Why does a Hohmann transfer use TWO separate prograde burns instead of one?',
          es: '¿Por qué una transferencia de Hohmann usa DOS encendidos progrados en vez de uno solo?'
        },
        options: isYoung
          ? [
              { en: 'First burn climbs up; second burn makes the high orbit round', es: 'El primero sube; el segundo vuelve redonda la órbita alta' },
              { en: 'Because engines break after 2 seconds', es: 'Porque los motores se rompen tras 2 segundos' },
              { en: 'To make the satellite stop moving completely', es: 'Para que el satélite deje de moverse por completo' }
            ]
          : [
              { en: 'Burn 1 raises apoapsis; Burn 2 at apoapsis raises periapsis to circularize', es: 'El 1.º sube el apoapsis; el 2.º en el apoapsis sube el periapsis para circularizar' },
              { en: 'Burn 1 turns gravity off; Burn 2 turns gravity back on', es: 'El 1.º apaga la gravedad; el 2.º la vuelve a encender' },
              { en: 'One burn can never change an orbit’s height', es: 'Un solo encendido nunca puede cambiar la altura orbital' },
              { en: 'Two burns make the satellite spin faster', es: 'Dos encendidos hacen girar el satélite sobre sí mismo' }
            ],
        answer: 0,
        explain: {
          en: 'A single burn always returns you to your starting altitude! The second prograde burn at apoapsis lifts the low side of the ellipse into the new high circular orbit.',
          es: '¡Un solo encendido siempre te devuelve a la altitud inicial! El segundo impulso en el apoapsis levanta el lado bajo de la elipse hasta la nueva órbita circular.'
        }
      }
    },

    // MISSION 4: Lunar Flyby & Gravity Assist
    {
      id: 'm4_flyby',
      type: 'lunar_flyby',
      system: 'terran_moon',
      spawn: { x: 0, y: -112 },
      preOrbit: false,
      fuelBudget: p.fuelBudget,
      flybyRadius: p.flybyRadius,
      requireSafeCoast: isTech,
      title: isYoung
        ? { en: 'Visit the Moon', es: 'Visita a la Luna' }
        : { en: 'Lunar Flyby & Gravity Assist', es: 'Sobrevuelo Lunar y Asistencia Gravitatoria' },
      desc: isYoung
        ? {
            en: 'Aim ahead of the moving Moon and launch your probe through its glowing blue capture circle without crashing!',
            es: '¡Apunta por delante de la Luna en movimiento y lanza tu sonda por su círculo azul brillante sin chocar!'
          }
        : isTech
        ? {
            en: 'Intercept the orbiting Moon’s proximity sensor sphere to record a gravity-assist flyby without impacting either body.',
            es: 'Intercepta la esfera de proximidad de la Luna en órbita para registrar un sobrevuelo con asistencia gravitatoria sin impactar.'
          }
        : {
            en: 'The Moon is moving! Lead your shot ahead of the Moon to fly through its sensor ring and feel its gravity bend your path.',
            es: '¡La Luna se mueve! Apunta por delante de ella para atravesar su anillo sensor y sentir cómo su gravedad curva tu ruta.'
          },
      hint: isYoung
        ? {
            en: 'Aim where the Moon WILL be in a few seconds (ahead of it along its circle) and pull strongly!',
            es: '¡Apunta a donde ESTARÁ la Luna en unos segundos (por delante en su círculo) y arrastra con fuerza!'
          }
        : isTech
        ? {
            en: 'Launch prograde at ~5.5–6.1 km/s to place apoapsis near the Moon’s orbital radius (r = 232) at the proper phase angle ahead of the Moon.',
            es: 'Lanza en progrado a ~5.5–6.1 km/s para situar el apoapsis cerca del radio lunar (r = 232) con el ángulo de fase adecuado por delante.'
          }
        : {
            en: 'Stretch your predicted ellipse out to the Moon’s dashed orbit line, aiming ahead of where the Moon currently is.',
            es: 'Estira tu elipse prevista hasta la línea punteada de la órbita lunar, apuntando por delante de donde está la Luna ahora.'
          },
      completeSummary: {
        en: 'Lunar flyby logged! Notice how the Moon’s moving gravity well deflected your trajectory and changed your orbital energy for free.',
        es: '¡Sobrevuelo lunar registrado! Observa cómo el pozo gravitatorio en movimiento de la Luna desvió tu trayectoria y cambió tu energía orbital gratis.'
      },
      steps: [
        {
          id: 'reach_outer',
          label: isYoung
            ? { en: 'Launch toward the Moon’s path', es: 'Lanzar hacia el camino de la Luna' }
            : { en: 'Enter translunar trajectory (r > 175)', es: 'Entrar en trayectoria translunar (r > 175)' }
        },
        {
          id: 'flyby',
          label: isYoung
            ? { en: 'Pass through the Moon’s blue circle', es: 'Pasar por el círculo azul de la Luna' }
            : { en: 'Pass inside lunar proximity sensor zone', es: 'Pasar dentro de la zona de proximidad lunar' }
        },
        ...(isTech
          ? [
              {
                id: 'survive',
                label: { en: 'Clear lunar sphere without impact', es: 'Salir de la esfera lunar sin impacto' }
              }
            ]
          : [])
      ],
      milestoneQuiz: {
        q: {
          en: 'Why did you need to aim AHEAD of the Moon instead of straight at where it started?',
          es: '¿Por qué tuviste que apuntar POR DELANTE de la Luna y no directo a donde estaba al inicio?'
        },
        options: isYoung
          ? [
              { en: 'Because the Moon keeps moving while the probe travels', es: 'Porque la Luna sigue moviéndose mientras viaja la sonda' },
              { en: 'Because the Moon is invisible from Earth', es: 'Porque la Luna es invisible desde la Tierra' },
              { en: 'Because rockets can only fly to the left', es: 'Porque los cohetes solo vuelan hacia la izquierda' }
            ]
          : [
              { en: 'The Moon orbits continuously, so you intercept its future position', es: 'La Luna orbita continuamente, así que interceptas su posición futura' },
              { en: 'Gravity pushes spacecraft away from the Moon', es: 'La gravedad empuja las naves lejos de la Luna' },
              { en: 'Spacecraft cannot travel in straight lines', es: 'Las naves nunca viajan hacia adelante' },
              { en: 'The Moon stops moving when you launch', es: 'La Luna se detiene al lanzar' }
            ],
        answer: 0,
        explain: {
          en: 'Orbital rendezvous and lunar transfers are all about timing (phase angle): your probe and the Moon must arrive at the intersection point together.',
          es: 'El encuentro orbital y las transferencias lunares dependen de la sincronización (ángulo de fase): la sonda y la Luna deben coincidir en el punto de cruce.'
        }
      }
    },

    // MISSION 5: Deep Space Escape
    {
      id: 'm5_escape',
      type: 'escape',
      system: 'ringed_giant',
      spawn: { x: 0, y: -138 },
      preOrbit: false,
      fuelBudget: p.fuelBudget,
      escapeRadius: 325,
      gateAngle: Math.PI * 0.28, // lower-right quadrant exit gate
      gateArc: p.escapeGateArc,
      title: isYoung
        ? { en: 'Break Free to Deep Space!', es: '¡Escapa al Espacio Profundo!' }
        : { en: 'Deep Space Escape Injection', es: 'Inyección de Escape al Espacio Profundo' },
      desc: isYoung
        ? {
            en: 'Pull extra far to reach escape speed and break free from the ringed planet’s gravity into deep space!',
            es: '¡Arrastra con fuerza para alcanzar velocidad de escape y liberarte de la gravedad del planeta anillado!'
          }
        : isTech
        ? {
            en: 'Exceed escape velocity (e ≥ 1, ε ≥ 0) around the ringed gas giant and thread your hyperbolic asymptote through the deep-space navigation gate.',
            es: 'Supera la velocidad de escape (e ≥ 1, ε ≥ 0) alrededor del gigante anillado y cruza la puerta de navegación con tu hipérbola.'
          }
        : {
            en: 'Reach escape velocity around the massive ringed planet and steer your outgoing trajectory through the glowing deep-space gate.',
            es: 'Alcanza la velocidad de escape alrededor del planeta anillado y guía tu trayectoria de salida por la puerta luminosa.'
          },
      hint: isYoung
        ? {
            en: 'Pull long enough until the dotted line stops curving back and shoots straight out toward the edge!',
            es: '¡Arrastra bastante hasta que la línea punteada deje de volver y salga disparada hacia el borde!'
          }
        : isTech
        ? {
            en: 'Remember v_esc = √2 · v_c (about 41% faster than circular speed). Adjust launch angle so the curved hyperbolic exit intersects the amber gate.',
            es: 'Recuerda que v_esc = √2 · v_c (unos 41% más rápido que la velocidad circular). Ajusta el ángulo para que la salida hiperbólica cruce la puerta.'
          }
        : {
            en: 'Watch the predicted escape curve—gravity bends it before it straightens out, so rotate your aim until it passes right through the amber gate.',
            es: 'Observa la curva de escape prevista: la gravedad la dobla antes de enderezarse, así que gira tu puntería hasta cruzar la puerta ámbar.'
          },
      completeSummary: {
        en: 'Hyperbolic escape achieved! Like Voyager 1 and 2, your spacecraft now has positive orbital energy and will journey indefinitely into interstellar space.',
        es: '¡Escape hiperbólico logrado! Como Voyager 1 y 2, tu nave tiene ahora energía orbital positiva y viajará indefinidamente hacia el espacio interestelar.'
      },
      steps: [
        {
          id: 'vel',
          label: isYoung
            ? { en: 'Reach escape speed (line breaks open)', es: 'Alcanzar velocidad de escape (línea abierta)' }
            : { en: 'Achieve escape energy (e ≥ 1.0)', es: 'Alcanzar energía de escape (e ≥ 1.0)' }
        },
        {
          id: 'exit',
          label: isYoung
            ? { en: 'Fly past the outer deep-space boundary', es: 'Cruzar el borde del espacio profundo' }
            : { en: 'Exit through the deep-space escape gate', es: 'Salir a través de la puerta de escape' }
        }
      ],
      milestoneQuiz: {
        q: isTech
          ? {
              en: 'At any circular orbital distance r, how does escape velocity compare to circular orbital velocity v_c?',
              es: 'A cualquier distancia orbital circular r, ¿cómo se compara la velocidad de escape con la velocidad circular v_c?'
            }
          : {
              en: 'What happens when a spacecraft travels faster than escape speed?',
              es: '¿Qué ocurre cuando una nave viaja más rápido que la velocidad de escape?'
            },
        options: isTech
          ? [
              { en: 'v_esc = √2 · v_c (about 1.41× faster)', es: 'v_esc = √2 · v_c (unas 1,41× más rápido)' },
              { en: 'v_esc = 2 · v_c (exactly twice as fast)', es: 'v_esc = 2 · v_c (exactamente el doble)' },
              { en: 'v_esc = v_c / 2 (half as fast)', es: 'v_esc = v_c / 2 (la mitad de rápido)' },
              { en: 'They are always identical', es: 'Siempre son idénticas' }
            ]
          : isYoung
          ? [
              { en: 'It breaks free and does not come back around', es: 'Se libera y ya no vuelve a dar vueltas' },
              { en: 'It instantly falls straight onto the planet', es: 'Cae al instante sobre el planeta' },
              { en: 'It turns into a moon', es: 'Se convierte en una luna' }
            ]
          : [
              { en: 'It escapes the planet’s gravity on an open path', es: 'Escapa de la gravedad del planeta en una ruta abierta' },
              { en: 'It shrinks into a tighter circular orbit', es: 'Se encoge en una órbita circular más cerrada' },
              { en: 'It stops moving at the edge of the atmosphere', es: 'Se detiene en el borde de la atmósfera' },
              { en: 'Gravity turns off permanently', es: 'La gravedad se apaga para siempre' }
            ],
        answer: 0,
        explain: isTech
          ? {
              en: 'Since v_c = √(μ/r) and v_esc = √(2μ/r), escape velocity is always √2 (≈ 1.414) times the local circular speed.',
              es: 'Como v_c = √(μ/r) y v_esc = √(2μ/r), la velocidad de escape siempre es √2 (≈ 1,414) veces la velocidad circular local.'
            }
          : {
              en: 'Above escape velocity, the planet’s gravity still slows the spacecraft slightly, but can never pull it back into a closed loop.',
              es: 'Por encima de la velocidad de escape, la gravedad del planeta aún frena ligeramente la nave, pero nunca logra devolverla a una órbita cerrada.'
            }
      }
    }
  ];
}

/* ==========================================================================
   Quiz / Mastery Question Bank — 8 Curated Visual Scenarios per Age Bracket
   Each entry drives a live animated orbital diagram on the main Canvas.
   ========================================================================== */

const QUIZ_BANK = {
  '5-7': [
    {
      diagram: 'circular_balance',
      topic: { en: 'Gravity', es: 'Gravedad' },
      q: {
        en: 'Look at the satellite circling the planet. What invisible force keeps pulling it around in a loop?',
        es: 'Mira el satélite dando vueltas al planeta. ¿Qué fuerza invisible lo atrae para que gire en círculo?'
      },
      hint: {
        en: 'It is the same force that pulls a dropped ball back to the ground.',
        es: 'Es la misma fuerza que hace caer una pelota hacia el suelo.'
      },
      options: [
        { en: 'Gravity from the planet', es: 'La gravedad del planeta' },
        { en: 'Air blowing in space', es: 'El aire soplando en el espacio' },
        { en: 'A giant metal rope', es: 'Una cuerda gigante de metal' }
      ],
      answer: 0,
      explain: {
        en: 'Gravity reaches far into space and pulls the satellite inward, bending its path into an orbit.',
        es: 'La gravedad llega muy lejos en el espacio y atrae el satélite hacia adentro, curvando su camino en órbita.'
      }
    },
    {
      diagram: 'suborbital_drop',
      topic: { en: 'Launch Speed', es: 'Velocidad' },
      q: {
        en: 'What happens if you launch a satellite much too slowly?',
        es: '¿Qué pasa si lanzas un satélite demasiado despacio?'
      },
      hint: {
        en: 'Watch the amber curved line falling toward the planet.',
        es: 'Observa la línea curva ámbar cayendo hacia el planeta.'
      },
      options: [
        { en: 'Gravity pulls it down to the planet', es: 'La gravedad lo atrae hasta caer al planeta' },
        { en: 'It floats away to another star', es: 'Sale volando hacia otra estrella' },
        { en: 'It freezes still in mid-air', es: 'Se queda congelado quieto en el aire' }
      ],
      answer: 0,
      explain: {
        en: 'Without enough sideways speed, the satellite cannot miss the planet and falls back down.',
        es: 'Sin suficiente velocidad lateral, el satélite no logra esquivar el planeta y vuelve a caer.'
      }
    },
    {
      diagram: 'escape_compare',
      topic: { en: 'Escape Speed', es: 'Escape' },
      q: {
        en: 'What happens when a rocket blasts off way faster than orbital speed?',
        es: '¿Qué pasa cuando un cohete despega mucho más rápido que la velocidad orbital?'
      },
      hint: {
        en: 'Look at the bright cyan path shooting past the planet.',
        es: 'Mira la trayectoria cian brillante alejándose del planeta.'
      },
      options: [
        { en: 'It escapes into deep space', es: 'Escapa hacia el espacio profundo' },
        { en: 'It makes a tiny circle near the ground', es: 'Hace un círculo pequeñito cerca del suelo' },
        { en: 'It stops moving right away', es: 'Se detiene de inmediato' }
      ],
      answer: 0,
      explain: {
        en: 'When a spacecraft is fast enough, gravity cannot bend it back into a circle and it escapes!',
        es: 'Cuando una nave va bastante rápido, la gravedad no logra cerrarla en círculo y ¡escapa!'
      }
    },
    {
      diagram: 'elliptical_speed',
      topic: { en: 'Oval Orbits', es: 'Órbitas ovaladas' },
      q: {
        en: 'Watch the probe on this oval path. Where does it move the fastest?',
        es: 'Observa la sonda en esta ruta ovalada. ¿Dónde se mueve más rápido?'
      },
      hint: {
        en: 'Watch closely when it swings near the planet vs. far away.',
        es: 'Fíjate bien cuando pasa cerca del planeta frente a cuando está lejos.'
      },
      options: [
        { en: 'When it swings closest to the planet', es: 'Cuando pasa más cerca del planeta' },
        { en: 'When it is farthest away', es: 'Cuando está más lejos' },
        { en: 'It never speeds up or slows down', es: 'Nunca acelera ni frena' }
      ],
      answer: 0,
      explain: {
        en: 'Gravity pulls harder closer to the planet, speeding the probe up as it swoops nearby!',
        es: 'La gravedad atrae con más fuerza cerca del planeta, ¡acelerando la sonda cuando pasa cerca!'
      }
    },
    {
      diagram: 'lunar_slingshot',
      topic: { en: 'The Moon', es: 'La Luna' },
      q: {
        en: 'Does the Moon have its own gravity that can pull on passing spaceships?',
        es: '¿Tiene la Luna su propia gravedad capaz de atraer naves que pasan cerca?'
      },
      hint: {
        en: 'Watch the spacecraft’s path bend as it passes the Moon.',
        es: 'Observa cómo se curva el camino de la nave al pasar cerca de la Luna.'
      },
      options: [
        { en: 'Yes—every planet and moon has gravity', es: 'Sí: todos los planetas y lunas tienen gravedad' },
        { en: 'No—only Earth has gravity', es: 'No: solo la Tierra tiene gravedad' },
        { en: 'Only when the Moon is full', es: 'Solo cuando hay Luna llena' }
      ],
      answer: 0,
      explain: {
        en: 'Every world with mass has gravity! The Moon is smaller than Earth, so its pull is gentler, but it still bends spacecraft paths.',
        es: '¡Todo cuerpo con masa tiene gravedad! La Luna es menor que la Tierra, así que su atracción es más suave, pero aun así desvía las naves.'
      }
    },
    {
      diagram: 'prograde_burn',
      topic: { en: 'Thrusters', es: 'Impulsores' },
      q: {
        en: 'Your satellite is in a low circle. What happens if you fire Boost in the direction it is already going?',
        es: 'Tu satélite está en un círculo bajo. ¿Qué pasa si activas Acelerar en la misma dirección en que viaja?'
      },
      hint: {
        en: 'Look at the new dotted orbit stretching outward on the far side.',
        es: 'Mira la nueva órbita punteada estirándose hacia afuera en el lado opuesto.'
      },
      options: [
        { en: 'The far side of the orbit grows higher', es: 'El lado opuesto de la órbita sube más alto' },
        { en: 'The satellite immediately turns backward', es: 'El satélite gira al instante hacia atrás' },
        { en: 'The planet gets smaller', es: 'El planeta se hace más pequeño' }
      ],
      answer: 0,
      explain: {
        en: 'Adding forward speed gives the satellite more energy so it swings farther out on the opposite side!',
        es: 'Añadir velocidad hacia adelante da más energía al satélite para alejarse más en el lado opuesto.'
      }
    },
    {
      diagram: 'kepler_period',
      topic: { en: 'Orbit Size', es: 'Tamaño orbital' },
      q: {
        en: 'Compare the inner satellite and the outer satellite. Which one finishes a full lap first?',
        es: 'Compara el satélite interior y el exterior. ¿Cuál termina una vuelta completa primero?'
      },
      hint: {
        en: 'Watch the two satellites orbiting side by side right now.',
        es: 'Mira los dos satélites orbitando a la vez ahora mismo.'
      },
      options: [
        { en: 'The closer inner satellite', es: 'El satélite interior más cercano' },
        { en: 'The farther outer satellite', es: 'El satélite exterior más lejano' },
        { en: 'They always finish together', es: 'Siempre terminan a la vez' }
      ],
      answer: 0,
      explain: {
        en: 'Inner orbits are shorter AND move faster because gravity is stronger closer to the planet.',
        es: 'Las órbitas interiores son más cortas Y más rápidas porque la gravedad es mayor cerca del planeta.'
      }
    },
    {
      diagram: 'retrograde_burn',
      topic: { en: 'Coming Home', es: 'Regresar' },
      q: {
        en: 'How do astronauts slow down in orbit to come back down toward the planet?',
        es: '¿Cómo frenan los astronautas en órbita para volver a bajar hacia el planeta?'
      },
      hint: {
        en: 'Look at the brake arrow pointing opposite the direction of motion.',
        es: 'Mira la flecha de freno apuntando en contra del movimiento.'
      },
      options: [
        { en: 'Fire their thrusters backward to slow down', es: 'Encienden los impulsores al revés para frenar' },
        { en: 'Open a giant parachute in empty space', es: 'Abren un paracaídas gigante en el espacio vacío' },
        { en: 'Speed up as fast as possible', es: 'Aceleran lo más rápido posible' }
      ],
      answer: 0,
      explain: {
        en: 'Slowing down lets gravity pull the spacecraft’s path lower so it dips back toward the atmosphere.',
        es: 'Frenar permite que la gravedad baje la trayectoria de la nave para regresar hacia la atmósfera.'
      }
    }
  ],

  '8-10': [
    {
      diagram: 'circular_balance',
      topic: { en: 'Orbital Motion', es: 'Movimiento orbital' },
      q: {
        en: 'Scientists say an orbiting satellite is "constantly falling." Why doesn’t it ever hit the ground?',
        es: 'Los científicos dicen que un satélite en órbita "cae constantemente". ¿Por qué nunca choca contra el suelo?'
      },
      hint: {
        en: 'Think about the round shape of the planet curving beneath the fast-moving satellite.',
        es: 'Piensa en la forma redonda del planeta curvándose debajo del satélite rápido.'
      },
      options: [
        { en: 'It moves sideways so fast that the planet curves away underneath it', es: 'Se mueve de lado tan rápido que el planeta se curva debajo de él' },
        { en: 'There is zero gravity outside Earth’s clouds', es: 'No hay nada de gravedad fuera de las nubes de la Tierra' },
        { en: 'Solar panels push against sunlight like wings', es: 'Los paneles solares empujan la luz del Sol como alas' },
        { en: 'Space air holds it up like a balloon', es: 'El aire del espacio lo sostiene como un globo' }
      ],
      answer: 0,
      explain: {
        en: 'An orbit is a continuous free-fall where sideways velocity matches the planet’s curvature, so the craft falls around the planet!',
        es: 'Una órbita es una caída libre continua donde la velocidad lateral iguala la curvatura del planeta, cayendo alrededor de él.'
      }
    },
    {
      diagram: 'elliptical_speed',
      topic: { en: 'Kepler’s Law', es: 'Ley de Kepler' },
      q: {
        en: 'Watch the elliptical orbit above. How does the spacecraft’s speed change around its path?',
        es: 'Observa la órbita elíptica arriba. ¿Cómo cambia la velocidad de la nave durante su recorrido?'
      },
      hint: {
        en: 'Compare its motion near the planet (left) with its motion far from the planet (right).',
        es: 'Compara su movimiento cerca del planeta con su movimiento en el extremo lejano.'
      },
      options: [
        { en: 'Fastest at the closest point, slowest at the farthest point', es: 'Más rápido en el punto cercano y más lento en el más lejano' },
        { en: 'Slowest at the closest point, fastest at the farthest point', es: 'Más lento en el punto cercano y más rápido en el más lejano' },
        { en: 'Constant speed all the way around', es: 'Velocidad constante durante toda la vuelta' },
        { en: 'Stops momentarily at the top and bottom', es: 'Se detiene un instante arriba y abajo' }
      ],
      answer: 0,
      explain: {
        en: 'Gravity accelerates the craft as it falls inward toward the closest point and slows it down as it climbs outward to the farthest point.',
        es: 'La gravedad acelera la nave al caer hacia el punto cercano y la frena al subir hacia el punto más lejano.'
      }
    },
    {
      diagram: 'kepler_period',
      topic: { en: 'Orbital Period', es: 'Periodo orbital' },
      q: {
        en: 'Both satellites are in circular orbits around the same planet. Why does the outer satellite take much longer to complete one orbit?',
        es: 'Ambos satélites tienen órbitas circulares en el mismo planeta. ¿Por qué tarda mucho más el satélite exterior en dar una vuelta?'
      },
      hint: {
        en: 'Think about BOTH the distance it travels and how fast it moves.',
        es: 'Piensa tanto en la distancia que recorre como en su velocidad.'
      },
      options: [
        { en: 'It has a longer path AND moves more slowly where gravity is weaker', es: 'Tiene un camino más largo Y va más despacio donde la gravedad es menor' },
        { en: 'It has a shorter path but moves slower', es: 'Tiene un camino más corto pero va más despacio' },
        { en: 'It moves faster, so it overshoots the circle', es: 'Va más rápido y se pasa del círculo' },
        { en: 'Outer satellites always weigh more', es: 'Los satélites exteriores siempre pesan más' }
      ],
      answer: 0,
      explain: {
        en: 'Farther from the planet, gravity is weaker so circular speed is slower—and the circumference is larger too!',
        es: 'Más lejos del planeta la gravedad es más débil, así que la velocidad circular es menor y además la circunferencia es mayor.'
      }
    },
    {
      diagram: 'prograde_burn',
      topic: { en: 'Maneuvers', es: 'Maniobras' },
      q: {
        en: 'A probe fires its Boost thruster forward at the bottom of its circular orbit. Which part of the orbit rises the most?',
        es: 'Una sonda enciende su impulsor hacia adelante en la parte baja de su órbita circular. ¿Qué parte de la órbita sube más?'
      },
      hint: {
        en: 'Follow the dashed trajectory expanding away from the burn point.',
        es: 'Sigue la trayectoria punteada que se expande desde el punto de encendido.'
      },
      options: [
        { en: 'The opposite side (180° around the orbit)', es: 'El lado opuesto (a 180° de la órbita)' },
        { en: 'Only the exact spot where it fired', es: 'Solo el punto exacto donde encendió' },
        { en: 'The whole circle instantly jumps outward equally', es: 'Todo el círculo salta hacia afuera por igual al instante' },
        { en: 'The orbit shrinks closer to the planet', es: 'La órbita se encoge hacia el planeta' }
      ],
      answer: 0,
      explain: {
        en: 'Boosting forward stretches the orbit into an ellipse whose farthest point rises on the exact opposite side of the planet.',
        es: 'Acelerar hacia adelante estira la órbita en una elipse cuyo punto más lejano sube en el lado exactamente opuesto del planeta.'
      }
    },
    {
      diagram: 'planet_mass',
      topic: { en: 'Gravity & Mass', es: 'Gravedad y masa' },
      q: {
        en: 'Imagine orbiting at the exact same distance around a massive ringed gas giant versus a smaller rocky planet. How does orbital speed compare?',
        es: 'Imagina orbitar a la misma distancia un gigante gaseoso masivo frente a un planeta rocoso más pequeño. ¿Cómo se compara la velocidad orbital?'
      },
      hint: {
        en: 'Stronger gravity pulls harder—do you need more or less speed to stay in orbit?',
        es: 'Una gravedad más fuerte atrae más: ¿necesitas más o menos velocidad para mantenerte en órbita?'
      },
      options: [
        { en: 'You must orbit faster around the more massive planet', es: 'Debes orbitar más rápido alrededor del planeta más masivo' },
        { en: 'You must orbit slower around the more massive planet', es: 'Debes orbitar más lento alrededor del planeta más masivo' },
        { en: 'Orbital speed is identical regardless of planet mass', es: 'La velocidad orbital es idéntica sin importar la masa' },
        { en: 'Massive planets cannot hold circular orbits', es: 'Los planetas masivos no pueden mantener órbitas circulares' }
      ],
      answer: 0,
      explain: {
        en: 'More mass creates stronger gravitational pull, requiring higher sideways speed to avoid falling inward.',
        es: 'Más masa genera mayor atracción gravitatoria, exigiendo una velocidad lateral mayor para no caer hacia adentro.'
      }
    },
    {
      diagram: 'hohmann_two_burn',
      topic: { en: 'Transfers', es: 'Transferencias' },
      q: {
        en: 'To move smoothly from a low circular orbit into a high circular orbit, what sequence of thruster burns works best?',
        es: 'Para pasar suavemente de una órbita circular baja a una alta, ¿qué secuencia de encendidos funciona mejor?'
      },
      hint: {
        en: 'Watch the two burn markers on the transfer ellipse above.',
        es: 'Observa las dos marcas de encendido en la elipse de transferencia arriba.'
      },
      options: [
        { en: 'Boost once to climb, coast to the high side, then boost again to round out', es: 'Acelerar para subir, viajar al punto alto y acelerar de nuevo para redondear' },
        { en: 'Brake first, then point directly straight up', es: 'Frenar primero y luego apuntar directamente hacia arriba' },
        { en: 'Boost once and never touch the thrusters again', es: 'Acelerar una sola vez y no volver a tocar los impulsores' },
        { en: 'Brake twice at opposite sides of the orbit', es: 'Frenar dos veces en lados opuestos de la órbita' }
      ],
      answer: 0,
      explain: {
        en: 'This fuel-efficient two-step path is a Hohmann transfer: Burn 1 lifts the far side, and Burn 2 lifts the near side to match.',
        es: 'Esta ruta eficiente en dos pasos es una transferencia de Hohmann: el primer impulso sube el lado lejano y el segundo iguala el cercano.'
      }
    },
    {
      diagram: 'lunar_slingshot',
      topic: { en: 'Gravity Assist', es: 'Asistencia gravitatoria' },
      q: {
        en: 'Why do space agencies like NASA fly deep-space probes close past moving moons or planets?',
        es: '¿Por qué las agencias espaciales hacen pasar sondas cerca de lunas o planetas en movimiento?'
      },
      hint: {
        en: 'Watch how the passing probe gets deflected and accelerated without firing engines.',
        es: 'Observa cómo la sonda se desvía y acelera sin encender motores.'
      },
      options: [
        { en: 'To steal a tiny bit of orbital speed and bend direction without fuel', es: 'Para ganar velocidad y cambiar de dirección sin gastar combustible' },
        { en: 'To refuel from moon dust in orbit', es: 'Para repostar con polvo lunar en órbita' },
        { en: 'Because probes cannot fly in straight lines', es: 'Porque las sondas no pueden viajar rectas' },
        { en: 'To hide from sunlight', es: 'Para esconderse de la luz del Sol' }
      ],
      answer: 0,
      explain: {
        en: 'A gravity assist (slingshot) borrows a tiny fraction of a moving planet’s or moon’s momentum to boost a spacecraft for free!',
        es: 'Una asistencia gravitatoria toma una diminuta fracción del impulso de un planeta o luna en movimiento para acelerar la nave gratis.'
      }
    },
    {
      diagram: 'atmosphere_drag',
      topic: { en: 'Atmosphere', es: 'Atmósfera' },
      q: {
        en: 'What happens if a low satellite dips slightly into the upper atmosphere on every lap?',
        es: '¿Qué ocurre si un satélite bajo roza ligeramente la atmósfera superior en cada vuelta?'
      },
      hint: {
        en: 'Thin air pushes opposite to the satellite’s motion—like gently pressing Brake.',
        es: 'El aire tenue empuja en contra del movimiento, como pulsar suavemente Frenar.'
      },
      options: [
        { en: 'Air drag slows it down and its orbit spirals lower over time', es: 'El rozamiento lo frena y su órbita desciende en espiral con el tiempo' },
        { en: 'Air pushes it into a higher, faster orbit', es: 'El aire lo empuja hacia una órbita más alta y rápida' },
        { en: 'Nothing happens because space air is warm', es: 'No pasa nada porque el aire superior está tibio' },
        { en: 'It immediately escapes into deep space', es: 'Escapa de inmediato al espacio profundo' }
      ],
      answer: 0,
      explain: {
        en: 'Even whisper-thin upper air removes orbital energy each pass, causing orbital decay unless periodic reboost burns are performed.',
        es: 'Incluso el aire muy tenue quita energía orbital en cada pasada, causando decaimiento orbital salvo que se hagan impulsos periódicos.'
      }
    }
  ],

  '11-13': [
    {
      diagram: 'elliptical_speed',
      topic: { en: 'Kepler’s 2nd Law', es: '2.ª Ley de Kepler' },
      q: {
        en: 'In an elliptical orbit with eccentricity e = 0.5, why is velocity significantly higher at periapsis than at apoapsis?',
        es: 'En una órbita elíptica con excentricidad e = 0.5, ¿por qué la velocidad es mucho mayor en el periapsis que en el apoapsis?'
      },
      hint: {
        en: 'Consider conservation of angular momentum (r × v) and gravitational potential energy.',
        es: 'Piensa en la conservación del momento angular (r × v) y la energía potencial gravitatoria.'
      },
      options: [
        { en: 'Potential energy converts to kinetic energy and angular momentum r·v is conserved', es: 'La energía potencial pasa a cinética y se conserva el momento angular r·v' },
        { en: 'Thrusters automatically fire near the planet', es: 'Los impulsores se encienden solos cerca del planeta' },
        { en: 'Orbital energy increases near periapsis and decreases near apoapsis', es: 'La energía orbital total aumenta cerca del periapsis y baja en el apoapsis' },
        { en: 'Centrifugal force shuts off at apoapsis', es: 'La fuerza centrífuga se apaga en el apoapsis' }
      ],
      answer: 0,
      explain: {
        en: 'Total mechanical energy stays constant: as radius r shrinks toward periapsis, potential energy drops and kinetic energy rises proportionally, conserving h = r·v_t.',
        es: 'La energía mecánica total es constante: al disminuir el radio r hacia el periapsis, baja la energía potencial y sube la cinética, conservando h = r·v_t.'
      }
    },
    {
      diagram: 'prograde_burn',
      topic: { en: 'Apsidal Maneuvers', es: 'Maniobras apsidales' },
      q: {
        en: 'You are in an elliptical orbit with periapsis too low (grazing atmosphere). Where is the most fuel-efficient place to fire Prograde to lift periapsis?',
        es: 'Estás en órbita elíptica con un periapsis demasiado bajo (rozando la atmósfera). ¿Dónde es más eficiente encender en Progrado para elevarlo?'
      },
      hint: {
        en: 'A tangential burn primarily alters the altitude 180° opposite the burn location.',
        es: 'Un encendido tangencial modifica principalmente la altitud a 180° del punto de maniobra.'
      },
      options: [
        { en: 'At apoapsis (farthest point)', es: 'En el apoapsis (punto más lejano)' },
        { en: 'At periapsis (closest point)', es: 'En el periapsis (punto más cercano)' },
        { en: 'Directly halfway while descending', es: 'Justo a mitad del descenso' },
        { en: 'Fire Retrograde at apoapsis instead', es: 'Encender en Retrógrado en el apoapsis' }
      ],
      answer: 0,
      explain: {
        en: 'Burning prograde at apoapsis adds angular momentum precisely where it lifts the opposite point—your periapsis—safely out of the atmosphere.',
        es: 'Encender en progrado en el apoapsis añade momento angular exactamente donde eleva el punto opuesto —el periapsis— fuera de la atmósfera.'
      }
    },
    {
      diagram: 'retrograde_burn',
      topic: { en: 'Deorbit & Capture', es: 'Desorbitado y captura' },
      q: {
        en: 'A probe arrives on a fast hyperbolic approach past Mars and wants to enter a bound elliptical orbit. Which burn should it execute at closest approach (periapsis)?',
        es: 'Una sonda llega en trayectoria hiperbólica rápida a Marte y quiere entrar en órbita elíptica cerrada. ¿Qué maniobra debe hacer en el periapsis?'
      },
      hint: {
        en: 'To move from escape (e ≥ 1) to bound orbit (e < 1), you must reduce orbital energy.',
        es: 'Para pasar de escape (e ≥ 1) a órbita cerrada (e < 1), debes reducir la energía orbital.'
      },
      options: [
        { en: 'Retrograde burn (opposite velocity) to shed energy', es: 'Encendido retrógrado (contra la velocidad) para reducir energía' },
        { en: 'Prograde burn to increase angular momentum', es: 'Encendido progrado para aumentar el momento angular' },
        { en: 'Radial Out burn directly away from Mars', es: 'Encendido radial exterior alejándose de Marte' },
        { en: 'Wait until far past Mars, then burn Prograde', es: 'Esperar a alejarse de Marte y encender en Progrado' }
      ],
      answer: 0,
      explain: {
        en: 'A retrograde orbital insertion burn at periapsis removes kinetic energy most efficiently (Oberth effect), dropping eccentricity below 1.',
        es: 'Un encendido retrógrado de inserción en el periapsis reduce la energía cinética con máxima eficiencia (efecto Oberth), bajando la excentricidad por debajo de 1.'
      }
    },
    {
      diagram: 'escape_compare',
      topic: { en: 'Escape Velocity', es: 'Velocidad de escape' },
      q: {
        en: 'A satellite orbits in a circle at 6.0 km/s. Roughly how fast must it travel at that same altitude to escape the planet’s gravity completely?',
        es: 'Un satélite orbita en círculo a 6.0 km/s. ¿Aproximadamente a qué velocidad debe viajar en esa misma altitud para escapar por completo?'
      },
      hint: {
        en: 'Escape velocity equals √2 (about 1.41) times the local circular velocity.',
        es: 'La velocidad de escape equivale a √2 (unos 1,41) veces la velocidad circular local.'
      },
      options: [
        { en: 'About 8.5 km/s (√2 × 6.0 km/s)', es: 'Unos 8,5 km/s (√2 × 6,0 km/s)' },
        { en: '12.0 km/s (exactly double)', es: '12,0 km/s (exactamente el doble)' },
        { en: '6.5 km/s (just slightly above circular)', es: '6,5 km/s (apenas sobre la circular)' },
        { en: '18.0 km/s (triple circular speed)', es: '18,0 km/s (el triple de la circular)' }
      ],
      answer: 0,
      explain: {
        en: 'Because v_esc = √(2μ/r) = √2 · v_c, you need ~41.4% more speed than circular velocity—about 8.49 km/s here.',
        es: 'Como v_esc = √(2μ/r) = √2 · v_c, necesitas ~41,4 % más velocidad que la circular: unos 8,49 km/s aquí.'
      }
    },
    {
      diagram: 'kepler_period',
      topic: { en: 'Orbital Rendezvous', es: 'Encuentro orbital' },
      q: {
        en: 'Two spacecraft share the same circular orbit, with Craft B slightly behind Craft A. How should Craft B catch up to Craft A?',
        es: 'Dos naves comparten la misma órbita circular, con la Nave B algo detrás de la Nave A. ¿Cómo debe alcanzar la Nave B a la A?'
      },
      hint: {
        en: 'Remember: lower orbits have shorter orbital periods than higher orbits!',
        es: 'Recuerda: ¡las órbitas más bajas tienen periodos orbitales más cortos que las altas!'
      },
      options: [
        { en: 'Burn Retrograde briefly to dip into a lower, faster-period phasing orbit', es: 'Frenar brevemente (Retrógrado) para bajar a una órbita inferior de periodo más corto' },
        { en: 'Burn Prograde so it climbs higher and overtakes from above', es: 'Acelerar (Progrado) para subir más alto y adelantar desde arriba' },
        { en: 'Point directly at Craft A and thrust straight toward it', es: 'Apuntar directo a la Nave A y acelerar en línea recta' },
        { en: 'Wait—both spacecraft automatically drift together', es: 'Esperar: ambas naves se acercan solas automáticamente' }
      ],
      answer: 0,
      explain: {
        en: 'Orbital mechanics is wonderfully counterintuitive: braking lowers your orbit where angular rate ω is higher, letting you catch up from below!',
        es: 'La mecánica orbital es sorprendentemente contraintuitiva: frenar te baja a una órbita con mayor velocidad angular ω, ¡permitiendo alcanzar desde abajo!'
      }
    },
    {
      diagram: 'hohmann_two_burn',
      topic: { en: 'Hohmann Transfer', es: 'Transferencia de Hohmann' },
      q: {
        en: 'During a Hohmann transfer from LEO to a higher circular orbit, what is the shape of the intermediate transfer trajectory?',
        es: 'Durante una transferencia de Hohmann desde órbita baja a una circular más alta, ¿qué forma tiene la trayectoria intermedia?'
      },
      hint: {
        en: 'Look at the cyan transfer arc connecting the inner and outer circles above.',
        es: 'Mira el arco cian de transferencia que conecta los círculos interior y exterior arriba.'
      },
      options: [
        { en: 'Half of an ellipse tangent to both the inner and outer orbits', es: 'Media elipse tangente tanto a la órbita interior como a la exterior' },
        { en: 'A straight line perpendicular to the inner orbit', es: 'Una línea recta perpendicular a la órbita interior' },
        { en: 'A hyperbolic curve that passes through the planet’s center', es: 'Una curva hiperbólica que cruza el centro del planeta' },
        { en: 'A spiral requiring constant radial thrust', es: 'Una espiral que requiere empuje radial constante' }
      ],
      answer: 0,
      explain: {
        en: 'A Hohmann transfer uses an elliptical arc whose periapsis equals the inner radius and whose apoapsis equals the outer radius, minimizing Δv.',
        es: 'La transferencia de Hohmann usa un arco elíptico cuyo periapsis iguala el radio interior y cuyo apoapsis iguala el exterior, minimizando Δv.'
      }
    },
    {
      diagram: 'gravity_distance',
      topic: { en: 'Inverse-Square Law', es: 'Ley del inverso del cuadrado' },
      q: {
        en: 'If a satellite moves to an orbit 3 times farther from a planet’s center, how does the planet’s gravitational pull change?',
        es: 'Si un satélite pasa a una órbita 3 veces más lejos del centro del planeta, ¿cómo cambia la atracción gravitatoria?'
      },
      hint: {
        en: 'Gravitational force falls off with distance squared (1 / r²).',
        es: 'La fuerza gravitatoria disminuye con el cuadrado de la distancia (1 / r²).'
      },
      options: [
        { en: 'It becomes 9 times weaker (1/3²)', es: 'Se vuelve 9 veces más débil (1/3²)' },
        { en: 'It becomes 3 times weaker (1/3)', es: 'Se vuelve 3 veces más débil (1/3)' },
        { en: 'It becomes 6 times weaker', es: 'Se vuelve 6 veces más débil' },
        { en: 'It stays the same until leaving the solar system', es: 'Permanece igual hasta salir del sistema solar' }
      ],
      answer: 0,
      explain: {
        en: 'By Newton’s law of universal gravitation (F ∝ 1/r²), tripling the distance reduces gravitational force to 1/9th.',
        es: 'Según la ley de gravitación universal de Newton (F ∝ 1/r²), triplicar la distancia reduce la fuerza gravitatoria a 1/9.'
      }
    },
    {
      diagram: 'binary_orbits',
      topic: { en: 'Multi-Body Gravity', es: 'Gravedad multicuerpo' },
      q: {
        en: 'In a binary star system of equal masses, what point do both stars orbit around?',
        es: 'En un sistema estelar binario de masas iguales, ¿alrededor de qué punto orbitan ambas estrellas?'
      },
      hint: {
        en: 'Watch the empty center crosshair between the two orbiting stars above.',
        es: 'Observa la cruz central vacía entre las dos estrellas orbitando arriba.'
      },
      options: [
        { en: 'Their shared center of mass (barycenter) midway between them', es: 'Su centro de masas común (baricentro) justo a mitad de camino' },
        { en: 'The heavier star never moves at all', es: 'Una de las estrellas queda totalmente fija' },
        { en: 'They orbit in opposite directions around random points', es: 'Orbitan en sentidos opuestos alrededor de puntos aleatorios' },
        { en: 'Binary stars cannot maintain stable orbits', es: 'Las estrellas binarias no pueden mantener órbitas estables' }
      ],
      answer: 0,
      explain: {
        en: 'Every two-body system orbits its mutual barycenter. When masses are equal, the barycenter lies in empty space directly between the stars.',
        es: 'Todo sistema de dos cuerpos orbita su baricentro mutuo. Si las masas son iguales, el baricentro está en el espacio vacío justo entre ambas.'
      }
    }
  ],

  '14+': [
    {
      diagram: 'elliptical_speed',
      topic: { en: 'Vis-Viva & Energy', es: 'Ecuación vis-viva' },
      q: {
        en: 'For a bound Keplerian orbit with semi-major axis a, what does the specific orbital energy ε = −μ / (2a) depend on?',
        es: 'Para una órbita kepleriana cerrada con semieje mayor a, ¿de qué depende la energía orbital específica ε = −μ / (2a)?'
      },
      hint: {
        en: 'Inspect the terms inside ε = −μ / (2a)—does eccentricity e appear?',
        es: 'Observa los términos de ε = −μ / (2a): ¿aparece la excentricidad e?'
      },
      options: [
        { en: 'Only the semi-major axis a (and central μ)—independent of eccentricity e', es: 'Solo del semieje mayor a (y μ central), independiente de la excentricidad e' },
        { en: 'Both semi-major axis a and eccentricity e equally', es: 'Por igual del semieje mayor a y de la excentricidad e' },
        { en: 'Only instantaneous altitude r at periapsis', es: 'Solo de la altitud instantánea r en el periapsis' },
        { en: 'The spacecraft’s dry mass alone', es: 'Únicamente de la masa seca de la nave' }
      ],
      answer: 0,
      explain: {
        en: 'A circular orbit of radius a and a highly eccentric ellipse with semi-major axis a have the exact same specific orbital energy ε and orbital period T!',
        es: 'Una órbita circular de radio a y una elipse muy excéntrica con semieje mayor a tienen exactamente la misma energía específica ε y periodo T.'
      }
    },
    {
      diagram: 'prograde_burn',
      topic: { en: 'Oberth Effect', es: 'Efecto Oberth' },
      q: {
        en: 'Why does a fixed Δv prograde burn increase specific orbital energy Δε = v·Δv + ½(Δv)² more effectively at periapsis than at apoapsis?',
        es: '¿Por qué un encendido progrado de Δv fijo aumenta más la energía específica Δε = v·Δv + ½(Δv)² en el periapsis que en el apoapsis?'
      },
      hint: {
        en: 'Compare the term v·Δv when initial speed v is maximized deep inside the gravity well.',
        es: 'Compara el término v·Δv cuando la velocidad inicial v es máxima en el fondo del pozo gravitatorio.'
      },
      options: [
        { en: 'Initial speed v is highest at periapsis, maximizing mechanical work v·Δv', es: 'La velocidad inicial v es máxima en el periapsis, maximizando el trabajo v·Δv' },
        { en: 'Gravity is weaker at periapsis so propellant weighs less', es: 'La gravedad es menor en el periapsis y el propelente pesa menos' },
        { en: 'Rocket nozzles produce higher exhaust velocity near planets', es: 'Las toberas generan mayor velocidad de escape cerca de planetas' },
        { en: 'Apoapsis burns violate conservation of angular momentum', es: 'Los encendidos en el apoapsis violan la conservación del momento angular' }
      ],
      answer: 0,
      explain: {
        en: 'This is the Oberth effect: kinetic energy grows with v², so applying Δv when already moving fast deep in a gravity well yields far larger Δε.',
        es: 'Es el efecto Oberth: la energía cinética crece con v², así que aplicar Δv cuando ya vas muy rápido en el pozo gravitatorio produce mucho mayor Δε.'
      }
    },
    {
      diagram: 'kepler_period',
      topic: { en: 'Kepler’s 3rd Law', es: '3.ª Ley de Kepler' },
      q: {
        en: 'Orbital period scales as T = 2π√(a³/μ). If you quadruple the semi-major axis (4a), how does the orbital period change?',
        es: 'El periodo orbital escala como T = 2π√(a³/μ). Si cuadruplicas el semieje mayor (4a), ¿cómo cambia el periodo orbital?'
      },
      hint: {
        en: 'Compute (4)^(3/2) = √(4³).',
        es: 'Calcula (4)^(3/2) = √(4³).'
      },
      options: [
        { en: 'It becomes 8 times longer (4^1.5 = 8)', es: 'Se vuelve 8 veces más largo (4^1,5 = 8)' },
        { en: 'It becomes 4 times longer', es: 'Se vuelve 4 veces más largo' },
        { en: 'It becomes 16 times longer', es: 'Se vuelve 16 veces más largo' },
        { en: 'It becomes 2 times longer', es: 'Se vuelve 2 veces más largo' }
      ],
      answer: 0,
      explain: {
        en: 'Since T ∝ a^(3/2), multiplying a by 4 increases T by √(64) = 8×—a key relationship for geostationary and resonant orbits.',
        es: 'Como T ∝ a^(3/2), multiplicar a por 4 incrementa T en √(64) = 8×, clave en órbitas geoestacionarias y resonantes.'
      }
    },
    {
      diagram: 'escape_compare',
      topic: { en: 'Hyperbolic Excess', es: 'Exceso hiperbólico' },
      q: {
        en: 'For a hyperbolic escape trajectory (e > 1), what is the sign of specific orbital energy ε = v²/2 − μ/r?',
        es: 'Para una trayectoria hiperbólica de escape (e > 1), ¿qué signo tiene la energía orbital específica ε = v²/2 − μ/r?'
      },
      hint: {
        en: 'At escape threshold (parabola, e = 1), v² = 2μ/r so ε = 0.',
        es: 'En el umbral de escape (parábola, e = 1), v² = 2μ/r, por lo que ε = 0.'
      },
      options: [
        { en: 'Strictly positive (ε = ½ v_∞² > 0)', es: 'Estrictamente positiva (ε = ½ v_∞² > 0)' },
        { en: 'Strictly negative (ε < 0)', es: 'Estrictamente negativa (ε < 0)' },
        { en: 'Identically zero (ε = 0)', es: 'Idénticamente cero (ε = 0)' },
        { en: 'Oscillates between positive and negative', es: 'Oscila entre positiva y negativa' }
      ],
      answer: 0,
      explain: {
        en: 'Bound ellipses have ε < 0, exact parabolic escape has ε = 0, and hyperbolic escapes retain excess kinetic energy ε = ½ v_∞² > 0 at infinity.',
        es: 'Las elipses cerradas tienen ε < 0, el escape parabólico exacto ε = 0, y las hipérbolas conservan exceso cinético ε = ½ v_∞² > 0 al infinito.'
      }
    },
    {
      diagram: 'hohmann_two_burn',
      topic: { en: 'Eccentricity Formula', es: 'Excentricidad' },
      q: {
        en: 'A Hohmann transfer connects r_p = 7,000 km to r_a = 42,000 km (LEO to GEO). What is the transfer ellipse’s eccentricity e = (r_a − r_p)/(r_a + r_p)?',
        es: 'Una transferencia de Hohmann une r_p = 7.000 km con r_a = 42.000 km (LEO a GEO). ¿Cuál es su excentricidad e = (r_a − r_p)/(r_a + r_p)?'
      },
      hint: {
        en: 'Substitute r_a − r_p = 35,000 and r_a + r_p = 49,000, then simplify 35/49.',
        es: 'Sustituye r_a − r_p = 35.000 y r_a + r_p = 49.000, y simplifica 35/49.'
      },
      options: [
        { en: 'e = 5/7 ≈ 0.714', es: 'e = 5/7 ≈ 0,714' },
        { en: 'e = 1/6 ≈ 0.167', es: 'e = 1/6 ≈ 0,167' },
        { en: 'e = 0.500', es: 'e = 0,500' },
        { en: 'e = 6/7 ≈ 0.857', es: 'e = 6/7 ≈ 0,857' }
      ],
      answer: 0,
      explain: {
        en: '(42,000 − 7,000) / (42,000 + 7,000) = 35/49 = 5/7 ≈ 0.714—the classic Geostationary Transfer Orbit (GTO) eccentricity.',
        es: '(42.000 − 7.000) / (42.000 + 7.000) = 35/49 = 5/7 ≈ 0,714: la excentricidad clásica de una órbita de transferencia geoestacionaria (GTO).'
      }
    },
    {
      diagram: 'lunar_slingshot',
      topic: { en: 'Gravity Assist Frame', es: 'Marco gravitatorio' },
      q: {
        en: 'In the planet’s rest frame, an unpowered flyby leaves hyperbolic excess speed v_∞ unchanged in magnitude. How then can a gravity assist increase heliocentric speed?',
        es: 'En el marco de reposo de un planeta, un sobrevuelo sin motor conserva la magnitud de v_∞. ¿Cómo aumenta entonces la velocidad heliocéntrica?'
      },
      hint: {
        en: 'Think about vector addition: v_helio = v_planet + v_∞_out when the direction of v_∞ rotates.',
        es: 'Piensa en la suma vectorial: v_helio = v_planeta + v_∞_salida al rotar la dirección de v_∞.'
      },
      options: [
        { en: 'The planet rotates the v_∞ vector so it aligns more closely with the planet’s orbital velocity', es: 'El planeta rota el vector v_∞ alineándolo mejor con su propia velocidad orbital' },
        { en: 'The planet’s magnetic field accelerates the spacecraft hull', es: 'El campo magnético del planeta acelera el casco de la nave' },
        { en: 'Energy conservation does not hold during planetary flybys', es: 'La conservación de energía no se cumple en sobrevuelos planetarios' },
        { en: 'The spacecraft gains mass from planetary gravity', es: 'La nave gana masa debido a la gravedad planetaria' }
      ],
      answer: 0,
      explain: {
        en: 'Rotating v_∞ toward the planet’s velocity vector increases |v_planet + v_∞| in the sun-centered frame, transferring a minuscule bit of the planet’s momentum.',
        es: 'Rotar v_∞ hacia el vector velocidad del planeta aumenta |v_planeta + v_∞| en el marco solar, transfiriendo una fracción ínfima del momento del planeta.'
      }
    },
    {
      diagram: 'retrograde_burn',
      topic: { en: 'Radial vs Tangential', es: 'Radial vs tangencial' },
      q: {
        en: 'You are in a circular orbit and fire a pure Radial Out burst (perpendicular to velocity, directly away from the planet). What happens to your orbit?',
        es: 'En una órbita circular enciendes un pulso puro Radial Exterior (perpendicular a la velocidad, alejándote del planeta). ¿Qué ocurre con la órbita?'
      },
      hint: {
        en: 'A radial impulse changes velocity direction and energy without changing angular momentum h = r·v_t.',
        es: 'Un impulso radial cambia la dirección y energía sin alterar el momento angular h = r·v_t.'
      },
      options: [
        { en: 'The orbit becomes elliptical—higher ahead by ~90° and lower behind by ~90°', es: 'Se vuelve elíptica: más alta ~90° adelante y más baja ~90° atrás' },
        { en: 'It stays a perfect circle at a larger radius', es: 'Sigue siendo un círculo perfecto de radio mayor' },
        { en: 'Only apoapsis rises 180° opposite the burn', es: 'Solo sube el apoapsis a 180° del encendido' },
        { en: 'The orbit reverses direction', es: 'La órbita invierte su sentido de giro' }
      ],
      answer: 0,
      explain: {
        en: 'Radial burns rotate the line of apsides and introduce eccentricity without raising angular momentum—which is why tangential (prograde/retrograde) burns are far more efficient for altitude changes.',
        es: 'Los encendidos radiales rotan la línea de ápsides e introducen excentricidad sin aumentar el momento angular; por eso los encendidos tangenciales son mucho más eficientes.'
      }
    },
    {
      diagram: 'binary_orbits',
      topic: { en: 'Three-Body & Lagrange', es: 'Tres cuerpos y Lagrange' },
      q: {
        en: 'Why can the James Webb Space Telescope remain near the Sun–Earth L2 Lagrange point, even though L2 is farther from the Sun than Earth?',
        es: '¿Por qué puede el telescopio James Webb permanecer cerca del punto de Lagrange L2 Sol–Tierra, aunque L2 está más lejos del Sol que la Tierra?'
      },
      hint: {
        en: 'At L2, both the Sun AND Earth pull in the same inward direction!',
        es: '¡En L2 tanto el Sol como la Tierra tiran en la misma dirección hacia adentro!'
      },
      options: [
        { en: 'Combined Sun + Earth gravity provides extra centripetal pull, matching Earth’s 1-year period', es: 'La gravedad combinada Sol + Tierra aporta fuerza centrípeta extra, igualando el periodo de 1 año' },
        { en: 'Sun and Earth gravity cancel out completely to zero at L2', es: 'La gravedad del Sol y la Tierra se anulan completamente a cero en L2' },
        { en: 'Earth’s shadow eliminates solar gravity at L2', es: 'La sombra terrestre elimina la gravedad solar en L2' },
        { en: 'L2 lies inside Earth’s upper atmosphere', es: 'L2 se encuentra dentro de la atmósfera superior terrestre' }
      ],
      answer: 0,
      explain: {
        en: 'Normally a farther orbit would have a longer period than 1 year, but Earth’s added inward pull at L2 accelerates the orbit to stay synchronized with Earth.',
        es: 'Normalmente una órbita más lejana tendría un periodo mayor a 1 año, pero la atracción adicional de la Tierra en L2 acelera el giro para sincronizarse con ella.'
      }
    }
  ]
};
