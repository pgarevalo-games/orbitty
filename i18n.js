/* ==========================================================================
   ORBITTY — Bilingual Dictionary (EN / ES)
   All UI labels, telemetry terms, feedback, hints, and status strings.
   ========================================================================== */

const i18n = {
  en: {
    'app.title': 'Orbitty — Orbital Mechanics Lab',

    // Start overlay & age setup
    'start.subtitle': 'Interactive Orbital Mechanics & Flight Dynamics Lab',
    'start.selectAge': '1. Select Age Bracket',
    'start.ageHint': 'Adapts vocabulary, precision, hints & mission complexity',
    'start.selectMode': '2. Choose Mode',
    'start.inputHint': 'Drag to aim & launch · Touch, mouse, and keyboard ready',
    'start.launch': 'Launch Orbitty',

    'age.5-7.role': 'Explorer',
    'age.5-7.desc': 'Simple words, wide orbit bands, full path preview',
    'age.8-10.role': 'Navigator',
    'age.8-10.desc': 'Core gravity science, moon flybys, balanced guidance',
    'age.11-13.role': 'Flight Engineer',
    'age.11-13.desc': 'Orbital terms, Hohmann transfers, Δv fuel management',
    'age.14+.role': 'Astrodynamics',
    'age.14+.desc': 'Tight tolerances, live formulas, precision maneuvers',

    // Game modes
    'mode.sandbox.short': 'Sandbox',
    'mode.sandbox.name': 'Free Sandbox',
    'mode.sandbox.desc': 'Open space lab. Launch satellites, place moons, explore gravity freely.',

    'mode.guided.short': 'Guided',
    'mode.guided.name': 'Guided Challenge',
    'mode.guided.desc': 'Step-by-step orbital missions with progressive flight objectives.',

    'mode.drill.short': 'Drill',
    'mode.drill.name': 'Timed Precision',
    'mode.drill.desc': 'Beat the clock injecting probes into changing target corridors.',

    'mode.quiz.short': 'Quiz',
    'mode.quiz.name': 'Quiz & Mastery',
    'mode.quiz.desc': 'Visual orbital scenarios and applied physics mastery checks.',

    // General UI
    'ui.backHub': '← All Games',
    'ui.backHubAria': 'Back to pgarevalo-games hub',
    'ui.resume': 'Resume',
    'ui.hint': 'Hint',
    'ui.showHint': 'Show Hint',
    'ui.hideHint': 'Hide Hint',
    'ui.objectives': 'Objectives',
    'ui.continue': 'Continue',
    'ui.replay': 'Replay',
    'ui.nextMission': 'Next Mission',
    'ui.switchMode': 'Switch Mode',
    'ui.textSize': 'Text size',
    'ui.mute': 'Mute audio',
    'ui.unmute': 'Unmute audio',
    'ui.menu': 'Age & mode menu',

    // Mobile PWA install
    'install.btn': 'Install as App',
    'install.aria': 'Add shortcut to home screen',
    'install.iosKicker': 'MOBILE APP SHORTCUT',
    'install.iosTitle': 'Install Orbitty',
    'install.iosSubtitle': 'Add a shortcut to your home screen to open Orbitty full-screen like an app:',
    'install.iosStep1': 'Tap the Share button (⬆) in your browser toolbar.',
    'install.iosStep2': 'Choose "Add to Home Screen" and tap "Add".',
    'install.iosClose': 'Got it',

    // Flight & time controls
    'controls.reset': 'Reset',
    'controls.pause': 'Pause',
    'controls.play': 'Resume',
    'thrust.pro': 'Boost',
    'thrust.pro.tech': 'Prograde',
    'thrust.retro': 'Brake',
    'thrust.retro.tech': 'Retrograde',
    'thrust.radIn': 'In',
    'thrust.radOut': 'Out',

    // Telemetry (age-scaled labels)
    'telemetry.title': 'Telemetry',
    'telemetry.speed.simple': 'Speed',
    'telemetry.speed.tech': 'Velocity',
    'telemetry.pe.simple': 'Closest',
    'telemetry.pe.tech': 'Periapsis',
    'telemetry.ap.simple': 'Farthest',
    'telemetry.ap.tech': 'Apoapsis',
    'telemetry.ecc.simple': 'Orbit Shape',
    'telemetry.ecc.tech': 'Eccentricity',
    'telemetry.fuel.simple': 'Thruster Fuel',
    'telemetry.fuel.tech': 'Thruster Δv',

    'shape.circle': 'Round',
    'shape.oval': 'Oval',
    'shape.stretched': 'Long Oval',
    'shape.escape': 'Escape',

    'status.staged': 'Ready to Launch',
    'status.aiming': 'Aiming',
    'status.orbit': 'Stable Orbit',
    'status.target': 'In Target Band',
    'status.suborbital': 'Suborbital',
    'status.escape': 'Escape Path',
    'status.crashed': 'Surface Impact',
    'status.lost': 'Deep Space',

    // Canvas annotations
    'canvas.dragLaunch': 'Drag from probe to aim & launch',
    'canvas.dragSandbox': 'Drag anywhere to launch a satellite',
    'canvas.tapMoon': 'Tap anywhere to place an orbiting moon',
    'canvas.targetBand': 'TARGET ORBIT',
    'canvas.innerBand': 'INNER ORBIT',
    'canvas.outerBand': 'OUTER ORBIT',
    'canvas.flybyZone': 'FLYBY ZONE',
    'canvas.escapeGate': 'ESCAPE GATE',
    'canvas.idealSpeed': 'Circular speed',
    'canvas.peShort': 'Pe',
    'canvas.apShort': 'Ap',
    'canvas.closeShort': 'Near',
    'canvas.farShort': 'Far',
    'canvas.paused': 'PAUSED',
    'canvas.burnPro': 'PROGRADE',
    'canvas.burnRetro': 'RETROGRADE',
    'canvas.burnRadIn': 'RADIAL IN',
    'canvas.burnRadOut': 'RADIAL OUT',

    // Sandbox controls & goals
    'sandbox.kicker': 'OPEN LAB',
    'sandbox.title': 'Free Space Sandbox',
    'sandbox.desc.5-7': 'Drag anywhere in space to launch satellites! Try making a smooth circle around the planet.',
    'sandbox.desc.8-10': 'Drag anywhere to launch satellites, switch worlds, or add moons to watch gravity in action.',
    'sandbox.desc.11-13': 'Experiment freely with multi-body orbits, velocity vectors, gravity contours, and thruster burns.',
    'sandbox.desc.14+': 'Unconstrained RK4 orbital dynamics lab. Inspect Keplerian elements, energy regimes, and n-body transfers.',
    'sandbox.system': 'System',
    'sandbox.preset.terran': 'Terran',
    'sandbox.preset.giant': 'Ringed',
    'sandbox.preset.binary': 'Binary',
    'sandbox.tool': 'Tool',
    'sandbox.tool.launch': 'Launch Probe',
    'sandbox.tool.planet': 'Add Moon',
    'sandbox.gravity': 'Gravity',
    'sandbox.vectors': 'Vectors',
    'sandbox.field': 'Field',
    'sandbox.guide': 'Orbit Guide',
    'sandbox.clear': 'Clear',

    'sandbox.goal.orbit': 'Establish a closed orbit',
    'sandbox.goal.multi': 'Orbit 3 satellites at once',
    'sandbox.goal.escape': 'Achieve escape velocity',
    'sandbox.goal.flyby': 'Swing past a moon or second star',

    // Guided mode HUD
    'guided.kicker': 'MISSION {n} OF {total}',
    'guided.completeKicker': 'MISSION COMPLETE',
    'guided.allDoneTitle': 'All Missions Mastered',
    'guided.allDoneSummary': 'You completed every orbital challenge for the {age} bracket! Try Timed Precision, Quiz Mastery, or a higher age tier.',

    // Drill mode HUD
    'drill.kicker': 'TIMED PRECISION',
    'drill.title': 'Orbital Injection Drill',
    'drill.desc.5-7': 'Launch your satellite into the glowing green ring before time runs out!',
    'drill.desc.8-10': 'Aim carefully to place your orbit inside the target ring. Clean hits earn bonus time!',
    'drill.desc.11-13': 'Inject probes cleanly within target altitude and eccentricity tolerances to build your multiplier.',
    'drill.desc.14+': 'High-precision orbital insertion drill. Minimize eccentricity error and maintain streak multipliers.',
    'drill.time': 'Time',
    'drill.score': 'Score',
    'drill.streak': 'Streak',
    'drill.best': 'Best',
    'drill.newRun': 'New Run',
    'drill.goal.inject': 'Launch into target band ({min}–{max})',
    'drill.goal.sweep': 'Hold orbit through target sweep ({pct}%)',
    'drill.spec': 'Target e ≤ {ecc}',
    'drill.ready': 'Drag from the probe to start the clock',
    'drill.hit': 'Target locked! +{pts} pts (+{sec}s)',
    'drill.missCrash': 'Impact — streak reset. Aim slightly faster or higher.',
    'drill.missEscape': 'Escaped gravity — streak reset. Use less launch speed.',
    'drill.missBand': 'Outside target ring — adjust velocity or press Reset.',
    'drill.overKicker': 'DRILL COMPLETE',
    'drill.overTitle': 'Precision Run Debrief',
    'drill.overSummary': 'Completed {hits} clean orbital injections with a peak streak of ×{streak}.',
    'drill.newRecord': 'New personal best for ages {age}!',
    'drill.stat.score': 'Final Score',
    'drill.stat.hits': 'Orbits Locked',
    'drill.stat.accuracy': 'Accuracy',

    // Quiz mode HUD
    'quiz.score': 'Score',
    'quiz.best': 'Best',
    'quiz.restart': 'Restart',
    'quiz.next': 'Next Question',
    'quiz.finish': 'View Mastery Summary',
    'quiz.correct': 'Correct',
    'quiz.incorrect': 'Not quite',
    'quiz.doneKicker': 'MASTERY COMPLETE',
    'quiz.doneTitle': 'Orbital Mastery Report',
    'quiz.doneSummary': 'You answered {correct} of {total} scenarios correctly in the {age} tier.',
    'quiz.stat.correct': 'Correct',
    'quiz.stat.mastery': 'Mastery',
    'quiz.stat.best': 'Best Score',

    // Milestone modal
    'milestone.checkTitle': 'Quick Concept Check',
    'milestone.stat.ecc': 'Final Eccentricity',
    'milestone.stat.speed': 'Final Speed',
    'milestone.stat.fuel': 'Fuel Remaining',

    // Live coaching / feedback messages
    'fb.welcome.guided': 'Drag from the probe to aim its velocity vector and release to launch.',
    'fb.welcome.sandbox': 'Drag anywhere in space to launch satellites, or tap to inspect them.',
    'fb.welcome.drill': 'Clock starts on your first launch. Lock the probe inside the target band.',
    'fb.crashed.simple': 'Oops! Too slow — gravity pulled the satellite down. Try a bit more speed!',
    'fb.crashed.tech': 'Surface impact. Increase tangential velocity or raise periapsis above the atmosphere.',
    'fb.escaped.simple': 'Whoa, super fast! Your satellite flew off into deep space. Try pulling a little less.',
    'fb.escaped.tech': 'Hyperbolic escape exceeded mission boundary. Reduce launch speed below escape velocity.',
    'fb.fuelEmpty': 'Thruster Δv depleted — coasting on orbital momentum.',
    'fb.stepDone': 'Objective complete: {step}',
    'fb.orbitFormed': 'Stable closed orbit achieved!',
    'fb.moonPlaced': 'Orbiting moon added to the system.',
    'fb.moonLimit': 'Maximum custom moons reached. Clear or switch preset to add more.',
    'fb.sandboxCleared': 'Cleared probes and restored the system.',
    'fb.ageSwitched': 'Adapted difficulty and vocabulary for ages {age}.',
    'fb.probeSelected': 'Probe selected — use thrusters or keyboard (W/S/A/D) to maneuver.'
  },

  es: {
    'app.title': 'Orbitty — Laboratorio de Mecánica Orbital',

    // Start overlay & age setup
    'start.subtitle': 'Laboratorio Interactivo de Mecánica Orbital y Dinámica de Vuelo',
    'start.selectAge': '1. Elige tu rango de edad',
    'start.ageHint': 'Adapta vocabulario, precisión, pistas y complejidad de misiones',
    'start.selectMode': '2. Elige un modo',
    'start.inputHint': 'Arrastra para apuntar y lanzar · Compatible con táctil, ratón y teclado',
    'start.launch': 'Iniciar Orbitty',

    'age.5-7.role': 'Explorador',
    'age.5-7.desc': 'Palabras sencillas, bandas amplias y trayectoria completa visible',
    'age.8-10.role': 'Navegante',
    'age.8-10.desc': 'Bases de gravedad, sobrevuelos lunares y guía equilibrada',
    'age.11-13.role': 'Ingeniero de Vuelo',
    'age.11-13.desc': 'Términos orbitales, transferencias de Hohmann y combustible Δv',
    'age.14+.role': 'Astrodinámica',
    'age.14+.desc': 'Tolerancias estrictas, fórmulas en vivo y maniobras de precisión',

    // Game modes
    'mode.sandbox.short': 'Libre',
    'mode.sandbox.name': 'Modo Libre (Sandbox)',
    'mode.sandbox.desc': 'Laboratorio abierto. Lanza satélites, añade lunas y explora la gravedad.',

    'mode.guided.short': 'Misiones',
    'mode.guided.name': 'Desafío Guiado',
    'mode.guided.desc': 'Misiones orbitales paso a paso con dificultad progresiva.',

    'mode.drill.short': 'Precisión',
    'mode.drill.name': 'Práctica Contrarreloj',
    'mode.drill.desc': 'Vence al reloj insertando sondas en corredores orbitales cambiantes.',

    'mode.quiz.short': 'Cuestionario',
    'mode.quiz.name': 'Cuestionario y Dominio',
    'mode.quiz.desc': 'Escenarios orbitales visuales y preguntas aplicadas de física.',

    // General UI
    'ui.backHub': '← Todos los juegos',
    'ui.backHubAria': 'Volver al catálogo de pgarevalo-games',
    'ui.resume': 'Continuar',
    'ui.hint': 'Pista',
    'ui.showHint': 'Ver pista',
    'ui.hideHint': 'Ocultar pista',
    'ui.objectives': 'Objetivos',
    'ui.continue': 'Continuar',
    'ui.replay': 'Repetir',
    'ui.nextMission': 'Siguiente misión',
    'ui.switchMode': 'Cambiar modo',
    'ui.textSize': 'Tamaño de texto',
    'ui.mute': 'Silenciar audio',
    'ui.unmute': 'Activar audio',
    'ui.menu': 'Menú de edad y modo',

    // Mobile PWA install
    'install.btn': 'Instalar como app',
    'install.aria': 'Crear acceso directo en la pantalla de inicio',
    'install.iosKicker': 'ACCESO DIRECTO MÓVIL',
    'install.iosTitle': 'Instalar Orbitty',
    'install.iosSubtitle': 'Añade un acceso directo a tu pantalla de inicio para abrir Orbitty a pantalla completa como una app:',
    'install.iosStep1': 'Pulsa el botón Compartir (⬆) en la barra del navegador.',
    'install.iosStep2': 'Elige «Añadir a pantalla de inicio» y pulsa «Añadir».',
    'install.iosClose': 'Entendido',

    // Flight & time controls
    'controls.reset': 'Reiniciar',
    'controls.pause': 'Pausar',
    'controls.play': 'Reanudar',
    'thrust.pro': 'Acelerar',
    'thrust.pro.tech': 'Progrado',
    'thrust.retro': 'Frenar',
    'thrust.retro.tech': 'Retrógrado',
    'thrust.radIn': 'Adentro',
    'thrust.radOut': 'Afuera',

    // Telemetry (age-scaled labels)
    'telemetry.title': 'Telemetría',
    'telemetry.speed.simple': 'Velocidad',
    'telemetry.speed.tech': 'Velocidad',
    'telemetry.pe.simple': 'Más cercano',
    'telemetry.pe.tech': 'Periapsis',
    'telemetry.ap.simple': 'Más lejano',
    'telemetry.ap.tech': 'Apoapsis',
    'telemetry.ecc.simple': 'Forma orbital',
    'telemetry.ecc.tech': 'Excentricidad',
    'telemetry.fuel.simple': 'Combustible',
    'telemetry.fuel.tech': 'Δv Impulsores',

    'shape.circle': 'Redonda',
    'shape.oval': 'Ovalada',
    'shape.stretched': 'Muy ovalada',
    'shape.escape': 'Escape',

    'status.staged': 'Listo para lanzar',
    'status.aiming': 'Apuntando',
    'status.orbit': 'Órbita estable',
    'status.target': 'En banda objetivo',
    'status.suborbital': 'Suborbital',
    'status.escape': 'Ruta de escape',
    'status.crashed': 'Impacto',
    'status.lost': 'Espacio profundo',

    // Canvas annotations
    'canvas.dragLaunch': 'Arrastra desde la sonda para apuntar y lanzar',
    'canvas.dragSandbox': 'Arrastra en cualquier punto para lanzar un satélite',
    'canvas.tapMoon': 'Toca en el espacio para colocar una luna en órbita',
    'canvas.targetBand': 'ÓRBITA OBJETIVO',
    'canvas.innerBand': 'ÓRBITA INTERIOR',
    'canvas.outerBand': 'ÓRBITA EXTERIOR',
    'canvas.flybyZone': 'ZONA DE SOBREVUELO',
    'canvas.escapeGate': 'PUERTA DE ESCAPE',
    'canvas.idealSpeed': 'Velocidad circular',
    'canvas.peShort': 'Pe',
    'canvas.apShort': 'Ap',
    'canvas.closeShort': 'Cerca',
    'canvas.farShort': 'Lejos',
    'canvas.paused': 'PAUSA',
    'canvas.burnPro': 'PROGRADO',
    'canvas.burnRetro': 'RETRÓGRADO',
    'canvas.burnRadIn': 'RADIAL INT.',
    'canvas.burnRadOut': 'RADIAL EXT.',

    // Sandbox controls & goals
    'sandbox.kicker': 'LABORATORIO LIBRE',
    'sandbox.title': 'Espacio Libre (Sandbox)',
    'sandbox.desc.5-7': '¡Arrastra en el espacio para lanzar satélites! Intenta hacer un círculo suave alrededor del planeta.',
    'sandbox.desc.8-10': 'Arrastra para lanzar satélites, cambia de sistema o añade lunas para ver cómo actúa la gravedad.',
    'sandbox.desc.11-13': 'Experimenta libremente con órbitas multicuerpo, vectores de velocidad, campo gravitatorio e impulsores.',
    'sandbox.desc.14+': 'Laboratorio RK4 sin restricciones. Analiza elementos keplerianos, energía orbital y dinámica de n-cuerpos.',
    'sandbox.system': 'Sistema',
    'sandbox.preset.terran': 'Terrestre',
    'sandbox.preset.giant': 'Anillado',
    'sandbox.preset.binary': 'Binario',
    'sandbox.tool': 'Herramienta',
    'sandbox.tool.launch': 'Lanzar sonda',
    'sandbox.tool.planet': 'Añadir luna',
    'sandbox.gravity': 'Gravedad',
    'sandbox.vectors': 'Vectores',
    'sandbox.field': 'Campo',
    'sandbox.guide': 'Guía orbital',
    'sandbox.clear': 'Limpiar',

    'sandbox.goal.orbit': 'Lograr una órbita cerrada',
    'sandbox.goal.multi': 'Mantener 3 satélites en órbita a la vez',
    'sandbox.goal.escape': 'Alcanzar la velocidad de escape',
    'sandbox.goal.flyby': 'Pasar cerca de una luna o segunda estrella',

    // Guided mode HUD
    'guided.kicker': 'MISIÓN {n} DE {total}',
    'guided.completeKicker': 'MISIÓN COMPLETADA',
    'guided.allDoneTitle': 'Todas las misiones dominadas',
    'guided.allDoneSummary': '¡Completaste todos los desafíos orbitales para el nivel {age}! Prueba Práctica Contrarreloj, Cuestionario o un nivel superior.',

    // Drill mode HUD
    'drill.kicker': 'PRECISIÓN CONTRARRELOJ',
    'drill.title': 'Práctica de Inserción Orbital',
    'drill.desc.5-7': '¡Lanza tu satélite dentro del anillo verde brillante antes de que se acabe el tiempo!',
    'drill.desc.8-10': 'Apunta con cuidado para ubicar tu órbita en la banda objetivo. ¡Cada acierto suma tiempo!',
    'drill.desc.11-13': 'Inserta sondas dentro de los márgenes de altitud y excentricidad para subir tu multiplicador.',
    'drill.desc.14+': 'Práctica de inserción de alta precisión. Minimiza el error de excentricidad y mantén tu racha.',
    'drill.time': 'Tiempo',
    'drill.score': 'Puntos',
    'drill.streak': 'Racha',
    'drill.best': 'Récord',
    'drill.newRun': 'Nueva ronda',
    'drill.goal.inject': 'Entrar en la banda ({min}–{max})',
    'drill.goal.sweep': 'Mantener órbita durante el barrido ({pct}%)',
    'drill.spec': 'Objetivo e ≤ {ecc}',
    'drill.ready': 'Arrastra desde la sonda para iniciar el cronómetro',
    'drill.hit': '¡Órbita fijada! +{pts} pts (+{sec} s)',
    'drill.missCrash': 'Impacto: racha reiniciada. Apunta un poco más rápido o más alto.',
    'drill.missEscape': 'Escape gravitatorio: racha reiniciada. Usa menos velocidad inicial.',
    'drill.missBand': 'Fuera de la banda objetivo: ajusta la velocidad o pulsa Reiniciar.',
    'drill.overKicker': 'PRÁCTICA FINALIZADA',
    'drill.overTitle': 'Resumen de Precisión',
    'drill.overSummary': 'Completaste {hits} inserciones orbitales limpias con una racha máxima de ×{streak}.',
    'drill.newRecord': '¡Nuevo récord personal para edades {age}!',
    'drill.stat.score': 'Puntuación final',
    'drill.stat.hits': 'Órbitas logradas',
    'drill.stat.accuracy': 'Precisión',

    // Quiz mode HUD
    'quiz.score': 'Puntos',
    'quiz.best': 'Récord',
    'quiz.restart': 'Reiniciar',
    'quiz.next': 'Siguiente pregunta',
    'quiz.finish': 'Ver resumen de dominio',
    'quiz.correct': '¡Correcto!',
    'quiz.incorrect': 'Casi, revisemos',
    'quiz.doneKicker': 'DOMINIO COMPLETADO',
    'quiz.doneTitle': 'Informe de Dominio Orbital',
    'quiz.doneSummary': 'Respondiste correctamente {correct} de {total} escenarios en el nivel {age}.',
    'quiz.stat.correct': 'Aciertos',
    'quiz.stat.mastery': 'Dominio',
    'quiz.stat.best': 'Mejor marca',

    // Milestone modal
    'milestone.checkTitle': 'Comprobación rápida',
    'milestone.stat.ecc': 'Excentricidad final',
    'milestone.stat.speed': 'Velocidad final',
    'milestone.stat.fuel': 'Combustible restante',

    // Live coaching / feedback messages
    'fb.welcome.guided': 'Arrastra desde la sonda para orientar el vector de velocidad y suelta para lanzar.',
    'fb.welcome.sandbox': 'Arrastra en cualquier punto del espacio para lanzar satélites o tócalos para ver su telemetría.',
    'fb.welcome.drill': 'El cronómetro arranca en tu primer lanzamiento. Fija la sonda en la banda objetivo.',
    'fb.crashed.simple': '¡Uy! Muy despacio: la gravedad atrajo el satélite hacia el planeta. ¡Prueba con un poco más de impulso!',
    'fb.crashed.tech': 'Impacto superficial. Aumenta la velocidad tangencial o eleva el periapsis fuera de la atmósfera.',
    'fb.escaped.simple': '¡Demasiado rápido! El satélite salió volando al espacio profundo. Prueba arrastrando un poco menos.',
    'fb.escaped.tech': 'Trayectoria hiperbólica de escape fuera del sector. Reduce la velocidad bajo la velocidad de escape.',
    'fb.fuelEmpty': 'Δv de impulsores agotado: continuando por inercia orbital.',
    'fb.stepDone': 'Objetivo completado: {step}',
    'fb.orbitFormed': '¡Órbita cerrada estable lograda!',
    'fb.moonPlaced': 'Luna en órbita añadida al sistema.',
    'fb.moonLimit': 'Máximo de lunas alcanzado. Limpia o cambia de sistema para añadir más.',
    'fb.sandboxCleared': 'Sondas limpiadas y sistema restablecido.',
    'fb.ageSwitched': 'Dificultad y vocabulario adaptados para edades {age}.',
    'fb.probeSelected': 'Sonda seleccionada: usa los impulsores o las teclas (W/S/A/D) para maniobrar.'
  }
};

const SHARED_LANG_KEY = 'pgarevalo_games_lang';

/**
 * Detect initial interface language synced across pgarevalo-games:
 * 1) ?lang=es|en URL query param (persisted to shared key)
 * 2) Shared localStorage key `pgarevalo_games_lang`
 * 3) Optional game-local saved preference
 * 4) Browser preferred languages (`navigator.languages` / `navigator.language`)
 * 5) Default 'es'
 */
function detectInitialLang(savedFallback) {
  try {
    if (typeof window !== 'undefined' && window.location && window.location.search) {
      const param = new URLSearchParams(window.location.search).get('lang');
      if (param === 'es' || param === 'en') {
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(SHARED_LANG_KEY, param);
          }
        } catch (_) {}
        return param;
      }
    }
    if (typeof localStorage !== 'undefined') {
      const shared = localStorage.getItem(SHARED_LANG_KEY);
      if (shared === 'es' || shared === 'en') return shared;
    }
    if (savedFallback === 'es' || savedFallback === 'en') return savedFallback;
    if (typeof navigator !== 'undefined') {
      const langs = Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : (navigator.language ? [navigator.language] : []);
      for (const l of langs) {
        const low = String(l || '').toLowerCase();
        if (low.startsWith('es')) return 'es';
        if (low.startsWith('en')) return 'en';
      }
      if (langs.length > 0) return 'en';
    }
  } catch (_) {}
  return 'es';
}

/**
 * Translate a key into the requested language with optional {param} interpolation.
 */
function translate(lang, key, params) {
  const dict = i18n[lang] || i18n.en;
  let str = dict[key] !== undefined ? dict[key] : (i18n.en[key] !== undefined ? i18n.en[key] : key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}
