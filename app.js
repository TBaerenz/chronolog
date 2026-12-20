/* ChronoLog — Geteilte Welt: Punkte- & Spieltracker
 * Modulare Vanilla-JS-Logik (ES6+), 100 % lokal, keine externen Requests.
 *
 * Hinweis zur Genauigkeit:
 * Alle Punkte werden intern als ganzzahlige HALBPUNKTE (scoreHalf = Punkte * 2)
 * gespeichert und berechnet. Dadurch entstehen niemals Rundungsfehler bei 0,5-Schritten.
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'chronolog_state_v1';
  const MAX_UNDO_STEPS = 50;

  /* ---------- Farbpalette mit deutschen Farbnamen ---------- */
  const COLOR_PALETTE = [
    { key: 'yellow', name: 'Gelb', hex: '#eab308' },
    { key: 'blue', name: 'Blau', hex: '#2563eb' },
    { key: 'red', name: 'Rot', hex: '#dc2626' },
    { key: 'green', name: 'Grün', hex: '#16a34a' },
    { key: 'purple', name: 'Lila', hex: '#9333ea' },
    { key: 'orange', name: 'Orange', hex: '#ea580c' },
    { key: 'teal', name: 'Türkis', hex: '#0d9488' },
    { key: 'pink', name: 'Pink', hex: '#db2777' }
  ];

  /* ---------- Spiel-Presets ---------- */
  const PRESETS = {
    cold_war: {
      id: 'cold_war',
      label: 'Kalter Krieg',
      subtitle: 'Geteilte Welt · Der Kalte Krieg',
      totalRounds: 3,
      cardsPerRound: 4,
      strategySec: 300,
      turnSec: 90,
      attackDestroyActiveHalf: 2, // +1,0 Zusatzpkt (1. Pkt bei „Normales Ausspielen“)
      attackDestroyTargetHalf: -2, // -1,0 Pkt
      allowSelfAlliance: false,
      allianceMode: 'per_turn',
      restCardPenaltyHalf: -1, // -0,5 Pkt pro Restkarte
      winnerBonusHalf: 10 // +5,0 Pkt
    },
    ancient_med: {
      id: 'ancient_med',
      label: 'Antike Mittelmeerwelt',
      subtitle: 'Game of Thrones: Edition Antike Mittelmeerwelt',
      totalRounds: 3,
      cardsPerRound: 4,
      strategySec: 300,
      turnSec: 120,
      attackDestroyActiveHalf: 2, // +1,0 Zusatzpkt (1. Pkt bei „Normales Ausspielen“)
      attackDestroyTargetHalf: -2, // -1,0 Pkt
      allowSelfAlliance: true,
      allianceMode: 'per_turn',
      restCardPenaltyHalf: -1, // -0,5 Pkt pro Restkarte
      winnerBonusHalf: 10 // +5,0 Pkt
    }
  };

  /* ---------- Kartendeck-Referenz: Kalter Krieg (lokal) ---------- */
  const COLD_WAR_DECK = [
    { year: '1945', title: 'Konferenz von Jalta', cat: 'Nachkriegsordnung' },
    { year: '1945', title: 'Potsdamer Konferenz', cat: 'Nachkriegsordnung' },
    { year: '1945', title: 'Atombombenabwürfe Hiroshima & Nagasaki', cat: 'Wettrüsten' },
    { year: '1946', title: 'Churchills „Eiserner Vorhang“-Rede', cat: 'Blockbildung' },
    { year: '1947', title: 'Truman-Doktrin (Containment)', cat: 'Blockbildung' },
    { year: '1947', title: 'Marshallplan (ERP)', cat: 'Wirtschaft' },
    { year: '1948', title: 'Währungsreform in Westdeutschland', cat: 'Deutschland' },
    { year: '1948–1949', title: 'Berlin-Blockade & Luftbrücke', cat: 'Krise' },
    { year: '1949', title: 'Gründung der NATO', cat: 'Bündnisse' },
    { year: '1949', title: 'Gründung der BRD', cat: 'Deutschland' },
    { year: '1949', title: 'Gründung der DDR', cat: 'Deutschland' },
    { year: '1949', title: 'Erste sowjetische Atombombe', cat: 'Wettrüsten' },
    { year: '1950–1953', title: 'Koreakrieg', cat: 'Stellvertreterkrieg' },
    { year: '1953', title: 'Volksaufstand vom 17. Juni (DDR)', cat: 'Ostblock' },
    { year: '1955', title: 'Gründung des Warschauer Pakts', cat: 'Bündnisse' },
    { year: '1956', title: 'Ungarn-Aufstand', cat: 'Ostblock' },
    { year: '1956', title: 'Sueskrise', cat: 'Krise' },
    { year: '1957', title: 'Sputnik-Schock', cat: 'Wettrüsten' },
    { year: '1958', title: 'Chruschtschows Berlin-Ultimatum', cat: 'Deutschland' },
    { year: '1961', title: 'Bau der Berliner Mauer', cat: 'Deutschland' },
    { year: '1962', title: 'Kubakrise', cat: 'Krise' },
    { year: '1963', title: '„Heißer Draht“ & Atomteststoppabkommen', cat: 'Entspannung' },
    { year: '1964–1975', title: 'Vietnamkrieg (Eskalation USA)', cat: 'Stellvertreterkrieg' },
    { year: '1968', title: 'Prager Frühling', cat: 'Ostblock' },
    { year: '1968', title: 'Atomwaffensperrvertrag', cat: 'Entspannung' },
    { year: '1969', title: 'Neue Ostpolitik (Willy Brandt)', cat: 'Entspannung' },
    { year: '1970', title: 'Moskauer Vertrag & Kniefall von Warschau', cat: 'Entspannung' },
    { year: '1972', title: 'SALT-I-Abkommen', cat: 'Entspannung' },
    { year: '1972', title: 'Grundlagenvertrag BRD–DDR', cat: 'Deutschland' },
    { year: '1975', title: 'KSZE-Schlussakte von Helsinki', cat: 'Entspannung' },
    { year: '1979', title: 'NATO-Doppelbeschluss', cat: 'Wettrüsten' },
    { year: '1979', title: 'Einmarsch der Sowjetunion in Afghanistan', cat: 'Stellvertreterkrieg' },
    { year: '1980', title: 'Gründung der Gewerkschaft Solidarność', cat: 'Ostblock' },
    { year: '1985', title: 'Gorbatschow: Glasnost & Perestroika', cat: 'Wende' },
    { year: '1987', title: 'INF-Vertrag (Abrüstung)', cat: 'Entspannung' },
    { year: '1989', title: 'Fall der Berliner Mauer (9. November)', cat: 'Wende' },
    { year: '1990', title: 'Zwei-plus-Vier-Vertrag & Wiedervereinigung', cat: 'Wende' },
    { year: '1991', title: 'Auflösung von Warschauer Pakt & UdSSR', cat: 'Ende' }
  ];

  /* ---------- Globale Hilfsfunktionen ---------- */
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(num, min, max) {
    const n = Number(num);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Formatiert ganzzahlige Halbpunkte exakt mit deutschem Komma.
   * Beispiele:
   *  formatHalfPts(9) -> "4,5 Pkt"
   *  formatHalfPts(4, { signed: true, decimals: 1 }) -> "+2,0 Pkt"
   *  formatHalfPts(-1, { signed: true, unit: false }) -> "−0,5"
   */
  function formatHalfPts(halfVal, { signed = false, unit = true, forceDecimal = false } = {}) {
    const val = Math.round(Number(halfVal) || 0);
    const abs = Math.abs(val);
    const whole = Math.floor(abs / 2);
    const hasHalf = abs % 2 === 1;
    let numStr = `${whole}`;
    if (hasHalf) {
      numStr += ',5';
    } else if (forceDecimal) {
      numStr += ',0';
    }
    const sign = val < 0 ? '−' : val > 0 && signed ? '+' : '';
    return `${sign}${numStr}${unit ? ' Pkt' : ''}`;
  }

  function formatSeconds(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function formatClockNow() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  /** Extrahiert ausschließlich eine ganzzahlige Jahreszahl (inkl. negative Jahre v. Chr.). */
  function normalizeYearString(val) {
    const s = String(val ?? '').trim();
    if (!s) return '';
    const m = s.match(/-?\d{1,4}/);
    return m ? m[0] : '';
  }

  /** Berechnet kontraststarken Text (weiß oder dunkel) für beliebige Hex-Farben. */
  function getContrastInk(hex) {
    const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : '2563eb';
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const toLin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    return lum > 0.42 ? '#141920' : '#ffffff';
  }

  function findPaletteByHex(hex) {
    const target = String(hex || '').toLowerCase();
    return COLOR_PALETTE.find((p) => p.hex.toLowerCase() === target) || null;
  }

  function getTeamDisplayName(team, fallbackIndex = 0) {
    const custom = (team.name || '').trim();
    if (custom) return custom;
    if (team.colorName && team.colorName.trim()) {
      return `Team ${team.colorName.trim()}`;
    }
    return `Team ${fallbackIndex + 1}`;
  }

  function getTeamInitials(team, fallbackIndex = 0) {
    const name = getTeamDisplayName(team, fallbackIndex).replace(/^Team\s+/i, '').trim();
    return (name[0] || String(fallbackIndex + 1)).toUpperCase();
  }

  /* ---------- Web Audio API Signalton (100 % lokal) ---------- */
  let audioCtx = null;
  function playTimerBeep() {
    if (!state.settings.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const now = audioCtx.currentTime;
      const tones = [880, 1046.5, 880];
      tones.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.19);
        gain.gain.setValueAtTime(0.001, now + idx * 0.19);
        gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.19 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.19 + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.19);
        osc.stop(now + idx * 0.19 + 0.17);
      });
    } catch {
      /* Stumm bleiben, falls Audio im Browser blockiert ist */
    }
  }

  /* ---------- Initialer Zustand ---------- */
  function createTeam({ colorHex, colorName, name = '', cardsPerRound = 4 }) {
    return {
      id: uid('team'),
      name,
      color: colorHex,
      colorName,
      scoreHalf: 0,
      playScoreHalf: 0,
      restPenaltyHalf: 0,
      winnerBonusHalf: 0,
      cardsLeft: cardsPerRound,
      stats: {
        turns: 0,
        correct: 0,
        attacks: 0,
        alliances: 0
      }
    };
  }

  function createDefaultTeams(cardsPerRound = 4) {
    return [
      createTeam({ colorHex: COLOR_PALETTE[0].hex, colorName: COLOR_PALETTE[0].name, cardsPerRound }),
      createTeam({ colorHex: COLOR_PALETTE[1].hex, colorName: COLOR_PALETTE[1].name, cardsPerRound }),
      createTeam({ colorHex: COLOR_PALETTE[2].hex, colorName: COLOR_PALETTE[2].name, cardsPerRound })
    ];
  }

  function createDefaultState() {
    const preset = PRESETS.cold_war;
    return {
      version: 1,
      screen: 'setup', // 'setup' | 'game'
      theme: 'light',
      presetId: preset.id,
      round: 1,
      chronoAnchor: '',
      chronoTimeMachineActive: false,
      winnerBonusApplied: false,
      settings: {
        totalRounds: preset.totalRounds,
        cardsPerRound: preset.cardsPerRound,
        strategySec: preset.strategySec,
        turnSec: preset.turnSec,
        allianceMode: preset.allianceMode,
        allowSelfAlliance: preset.allowSelfAlliance,
        winnerBonusEnabled: true,
        winnerBonusHalf: preset.winnerBonusHalf,
        tieMode: 'all', // 'all' | 'split' | 'none'
        autoResetTurnTimer: true,
        soundEnabled: true
      },
      teams: createDefaultTeams(preset.cardsPerRound),
      log: []
    };
  }

  function createEmptyDraft() {
    return {
      normal: 'none', // 'none' | 'correct' | 'fail' | 'pass'
      attack: 'none', // 'none' | 'general' | 'destroy' | 'fail'
      attackTargetId: null,
      alliance: 'none', // 'none' | 'ally' | 'self' | 'fail'
      alliancePartners: [], // max 2 teamIds (gleiches Team 2x erlaubt)
      cardNote: '',
      timeMachine: false,
      newChronoAnchor: '',
      joker: false,
      deductCard: true
    };
  }

  /* ---------- Laufzeitvariablen ---------- */
  let state = createDefaultState();
  let undoStack = [];
  let expandedTeamId = null;
  let draft = createEmptyDraft();
  let roundEndDraft = {}; // { [teamId]: remainingCards }
  let activeRulesTab = 'rules';
  let deckSearchQuery = '';

  const timers = {
    strategy: {
      remaining: state.settings.strategySec,
      running: false,
      intervalId: null,
      done: false
    },
    turn: {
      remaining: state.settings.turnSec,
      running: false,
      intervalId: null,
      done: false
    }
  };

  /* ---------- Persistenz (localStorage) ---------- */
  function saveState() {
    try {
      const payload = {
        state,
        undoStack: undoStack.slice(-20),
        expandedTeamId,
        draft,
        timerRemaining: {
          strategy: timers.strategy.remaining,
          turn: timers.turn.remaining
        }
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* Falls localStorage voll oder deaktiviert ist */
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state || !Array.isArray(parsed.state.teams)) return false;
      state = sanitizeState(parsed.state);
      undoStack = Array.isArray(parsed.undoStack) ? parsed.undoStack.slice(-20) : [];
      if (parsed.expandedTeamId && state.teams.some((t) => t.id === parsed.expandedTeamId)) {
        expandedTeamId = parsed.expandedTeamId;
      }
      if (parsed.draft && typeof parsed.draft === 'object') {
        draft = { ...createEmptyDraft(), ...parsed.draft };
        if (!Array.isArray(draft.alliancePartners)) draft.alliancePartners = [];
      }
      if (parsed.timerRemaining && typeof parsed.timerRemaining === 'object') {
        const sRem = Number(parsed.timerRemaining.strategy);
        const tRem = Number(parsed.timerRemaining.turn);
        timers.strategy.remaining = Number.isFinite(sRem) ? clamp(sRem, 0, state.settings.strategySec) : state.settings.strategySec;
        timers.turn.remaining = Number.isFinite(tRem) ? clamp(tRem, 0, state.settings.turnSec) : state.settings.turnSec;
      } else {
        timers.strategy.remaining = state.settings.strategySec;
        timers.turn.remaining = state.settings.turnSec;
      }
      return true;
    } catch {
      return false;
    }
  }

  function sanitizeState(raw) {
    const def = createDefaultState();
    const presetId = PRESETS[raw.presetId] ? raw.presetId : 'cold_war';
    const preset = PRESETS[presetId];
    const rs = raw.settings || {};
    const cardsPerRound = clamp(rs.cardsPerRound ?? preset.cardsPerRound, 1, 10);
    const totalRounds = clamp(rs.totalRounds ?? preset.totalRounds, 1, 10);

    const teams = Array.isArray(raw.teams) && raw.teams.length > 0
      ? raw.teams.map((t, idx) => ({
          id: typeof t.id === 'string' && t.id ? t.id : uid('team'),
          name: typeof t.name === 'string' ? t.name : '',
          color: /^#[0-9a-f]{6}$/i.test(t.color || '') ? t.color : COLOR_PALETTE[idx % COLOR_PALETTE.length].hex,
          colorName: typeof t.colorName === 'string' ? t.colorName : '',
          scoreHalf: Math.round(Number(t.scoreHalf) || 0),
          playScoreHalf: Math.round(Number(t.playScoreHalf) || 0),
          restPenaltyHalf: Math.round(Number(t.restPenaltyHalf) || 0),
          winnerBonusHalf: Math.round(Number(t.winnerBonusHalf) || 0),
          cardsLeft: clamp(t.cardsLeft ?? cardsPerRound, 0, cardsPerRound),
          stats: {
            turns: Math.max(0, Math.round(Number(t.stats?.turns) || 0)),
            correct: Math.max(0, Math.round(Number(t.stats?.correct) || 0)),
            attacks: Math.max(0, Math.round(Number(t.stats?.attacks) || 0)),
            alliances: Math.max(0, Math.round(Number(t.stats?.alliances) || 0))
          }
        }))
      : createDefaultTeams(cardsPerRound);

    return {
      ...def,
      version: 1,
      screen: raw.screen === 'game' ? 'game' : 'setup',
      theme: raw.theme === 'dark' ? 'dark' : 'light',
      presetId,
      round: clamp(raw.round ?? 1, 1, totalRounds),
      chronoAnchor: normalizeYearString(raw.chronoAnchor),
      chronoTimeMachineActive: Boolean(raw.chronoTimeMachineActive),
      winnerBonusApplied: Boolean(raw.winnerBonusApplied),
      settings: {
        totalRounds,
        cardsPerRound,
        strategySec: clamp(rs.strategySec ?? preset.strategySec, 10, 3600),
        turnSec: clamp(rs.turnSec ?? preset.turnSec, 10, 1800),
        allianceMode: rs.allianceMode === 'per_card' ? 'per_card' : 'per_turn',
        allowSelfAlliance: Boolean(rs.allowSelfAlliance ?? preset.allowSelfAlliance),
        winnerBonusEnabled: rs.winnerBonusEnabled !== false,
        winnerBonusHalf: clamp(Math.round(Number(rs.winnerBonusHalf ?? preset.winnerBonusHalf) || 0), 0, 100),
        tieMode: ['all', 'split', 'none'].includes(rs.tieMode) ? rs.tieMode : 'all',
        autoResetTurnTimer: rs.autoResetTurnTimer !== false,
        soundEnabled: rs.soundEnabled !== false
      },
      teams,
      log: Array.isArray(raw.log) ? raw.log : []
    };
  }

  function pushUndoSnapshot() {
    undoStack.push(deepClone(state));
    if (undoStack.length > MAX_UNDO_STEPS) {
      undoStack.shift();
    }
    updateUndoButton();
  }

  function performUndo() {
    if (undoStack.length === 0) return;
    state = sanitizeState(undoStack.pop());
    if (expandedTeamId && !state.teams.some((t) => t.id === expandedTeamId)) {
      expandedTeamId = null;
      draft = createEmptyDraft();
    }
    saveState();
    applyTheme();
    renderAll();
    showToast('Letzte Aktion rückgängig gemacht.');
  }

  function getPreset() {
    return PRESETS[state.presetId] || PRESETS.cold_war;
  }

  /* ---------- Toast ---------- */
  function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  /* ---------- Timer-Logik ---------- */
  function stopTimerInterval(kind) {
    const t = timers[kind];
    if (t.intervalId !== null) {
      clearInterval(t.intervalId);
      t.intervalId = null;
    }
    t.running = false;
  }

  function getTimerMax(kind) {
    return kind === 'strategy' ? state.settings.strategySec : state.settings.turnSec;
  }

  function resetTimer(kind, silent = false) {
    stopTimerInterval(kind);
    timers[kind].remaining = getTimerMax(kind);
    timers[kind].done = false;
    renderTimerUI(kind);
    if (!silent) {
      showToast(kind === 'strategy' ? 'Strategie-Timer zurückgesetzt.' : 'Zug-Timer zurückgesetzt.');
    }
  }

  function toggleTimer(kind) {
    const t = timers[kind];
    if (t.running) {
      stopTimerInterval(kind);
      renderTimerUI(kind);
      return;
    }
    if (t.remaining <= 0) {
      t.remaining = getTimerMax(kind);
      t.done = false;
    }
    t.running = true;
    t.done = false;
    t.intervalId = setInterval(() => {
      t.remaining -= 1;
      if (t.remaining <= 0) {
        t.remaining = 0;
        t.done = true;
        stopTimerInterval(kind);
        playTimerBeep();
        showToast(kind === 'strategy' ? 'Strategie-Zeit abgelaufen!' : 'Zug-Zeit abgelaufen!');
      }
      if (t.remaining % 5 === 0) saveState();
      renderTimerUI(kind);
    }, 1000);
    renderTimerUI(kind);
  }

  function renderTimerUI(kind) {
    const t = timers[kind];
    const max = Math.max(1, getTimerMax(kind));
    const card = document.getElementById(`${kind}-timer-card`);
    const display = document.getElementById(`${kind}-timer-display`);
    const bar = document.getElementById(`${kind}-timer-bar`);
    const icon = document.getElementById(`${kind}-timer-icon`);
    if (!card || !display || !bar || !icon) return;

    display.textContent = formatSeconds(t.remaining);
    const pct = clamp((t.remaining / max) * 100, 0, 100);
    bar.style.width = `${pct}%`;

    card.classList.toggle('is-running', t.running && !t.done);
    card.classList.toggle('is-warning', t.running && t.remaining > 0 && t.remaining <= 15);
    card.classList.toggle('is-done', t.done);
    icon.setAttribute('href', t.running ? '#i-pause' : '#i-play');
  }

  /* ---------- Theme & Sound ---------- */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme === 'dark' ? 'dark' : 'light');
    const icon = document.getElementById('theme-icon-use');
    if (icon) {
      icon.setAttribute('href', state.theme === 'dark' ? '#i-sun' : '#i-moon');
    }
    const soundIcon = document.getElementById('sound-icon-use');
    if (soundIcon) {
      soundIcon.setAttribute('href', state.settings.soundEnabled ? '#i-sound-on' : '#i-sound-off');
    }
  }

  /* ---------- Punkteberechnung für aktuellen Zug-Entwurf ---------- */
  function calculateDraftOutcome(activeTeamId, d) {
    const preset = getPreset();
    const deltas = new Map(); // teamId -> halfPoints
    const addDelta = (teamId, half) => {
      if (!teamId || half === 0) return;
      deltas.set(teamId, (deltas.get(teamId) || 0) + half);
    };

    const parts = [];
    const errors = [];
    let hasPlayAction = false;

    // 1. Normales Ausspielen
    if (d.normal === 'correct') {
      addDelta(activeTeamId, 2);
      parts.push('Korrekt (+1)');
      hasPlayAction = true;
    } else if (d.normal === 'fail') {
      addDelta(activeTeamId, -2);
      parts.push('Fehlversuch (−1)');
      hasPlayAction = true;
    } else if (d.normal === 'pass') {
      parts.push('Aussetzen (0)');
    }

    // 2. Zerstören / Angriff
    if (d.attack === 'general') {
      addDelta(activeTeamId, 2);
      parts.push('Angriff allgemein (+1)');
      hasPlayAction = true;
    } else if (d.attack === 'destroy') {
      addDelta(activeTeamId, preset.attackDestroyActiveHalf);
      const targetTeam = state.teams.find((t) => t.id === d.attackTargetId && t.id !== activeTeamId);
      if (!targetTeam) {
        errors.push('Bitte ein angegriffenes Team auswählen.');
      } else {
        addDelta(targetTeam.id, preset.attackDestroyTargetHalf);
        const tIdx = state.teams.findIndex((t) => t.id === targetTeam.id);
        parts.push(
          `Zerstören: ${getTeamDisplayName(targetTeam, tIdx)} (${formatHalfPts(preset.attackDestroyActiveHalf, { signed: true, unit: false })} Zusatzpkt / ${formatHalfPts(preset.attackDestroyTargetHalf, { signed: true, unit: false })})`
        );
      }
      hasPlayAction = true;
    } else if (d.attack === 'fail') {
      addDelta(activeTeamId, -2);
      parts.push('Angriff fehlgeschlagen (−1)');
      hasPlayAction = true;
    }

    // 3. Allianzen (Partner-Karten können auch aus dem eigenen Team stammen!)
    if (d.alliance === 'ally') {
      const validPartners = d.alliancePartners.filter((pid) => state.teams.some((t) => t.id === pid)).slice(0, 2);
      if (validPartners.length === 0) {
        errors.push('Bitte mindestens 1 Partner-Karte für die Allianz auswählen.');
      } else {
        const activeBonusHalf = state.settings.allianceMode === 'per_card' ? validPartners.length * 2 : 2;
        addDelta(activeTeamId, activeBonusHalf);
        const partnerCounts = new Map();
        validPartners.forEach((pid) => {
          addDelta(pid, 1); // +0,5 Pkt pro Partner-Karte (auch für eigenes Team)
          partnerCounts.set(pid, (partnerCounts.get(pid) || 0) + 1);
        });
        const partnerLabels = Array.from(partnerCounts.entries()).map(([pid, cnt]) => {
          const pIdx = state.teams.findIndex((t) => t.id === pid);
          const pName = getTeamDisplayName(state.teams[pIdx], pIdx);
          const ownTag = pid === activeTeamId ? ' [eigenes Team]' : '';
          return cnt > 1 ? `${pName}${ownTag} (${cnt}×)` : `${pName}${ownTag}`;
        });
        parts.push(`Allianz mit ${partnerLabels.join(' & ')}`);
      }
      hasPlayAction = true;
    } else if (d.alliance === 'self') {
      addDelta(activeTeamId, 3); // +1,5 Pkt
      parts.push('Selbst-Allianz (+1,5)');
      hasPlayAction = true;
    } else if (d.alliance === 'fail') {
      addDelta(activeTeamId, -2);
      parts.push('Allianz fehlgeschlagen (−1)');
      hasPlayAction = true;
    }

    if (d.timeMachine) {
      parts.push('Zeitmaschine');
    }
    if (d.joker) {
      parts.push('Blanko/Joker');
    }

    const canCommit =
      errors.length === 0 &&
      (hasPlayAction || d.normal === 'pass' || d.timeMachine || d.joker || d.cardNote.trim().length > 0);

    return { deltas, parts, errors, canCommit, hasPlayAction };
  }

  function autoUpdateDeductCardFlag() {
    const onlyPass =
      draft.normal === 'pass' &&
      draft.attack === 'none' &&
      draft.alliance === 'none';
    const nothingPicked =
      draft.normal === 'none' &&
      draft.attack === 'none' &&
      draft.alliance === 'none' &&
      !draft.joker &&
      !draft.timeMachine;
    draft.deductCard = !(onlyPass || nothingPicked);
  }

  /* ---------- Rendering: Header ---------- */
  function renderHeader() {
    const preset = getPreset();
    document.getElementById('brand-preset-label').textContent = preset.subtitle;
    document.getElementById('round-indicator').textContent = `Runde ${state.round} / ${state.settings.totalRounds}`;

    const isGame = state.screen === 'game';
    document.getElementById('game-round-controls').classList.toggle('hidden', !isGame);
    document.getElementById('topbar-tools').classList.toggle('hidden', !isGame);
    document.getElementById('setup-view').classList.toggle('hidden', isGame);
    document.getElementById('dashboard-view').classList.toggle('hidden', !isGame);

    const chronoInput = document.getElementById('chrono-anchor-input');
    if (chronoInput && document.activeElement !== chronoInput) {
      chronoInput.value = state.chronoAnchor;
    }
    document.getElementById('chrono-card').classList.toggle('is-timemachine', state.chronoTimeMachineActive);
    document.getElementById('chrono-tm-badge').classList.toggle('hidden', !state.chronoTimeMachineActive);

    updateUndoButton();
    renderTimerUI('strategy');
    renderTimerUI('turn');
  }

  function updateUndoButton() {
    const btn = document.getElementById('btn-undo');
    if (btn) btn.disabled = undoStack.length === 0;
  }

  /* ---------- Rendering: Team-Setup (Startansicht & Modal) ---------- */
  function renderTeamEditorList(containerId, allowRemoveToOne = false) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = state.teams
      .map((team, idx) => {
        const displayName = getTeamDisplayName(team, idx);
        const paletteMatch = findPaletteByHex(team.color);
        const minTeams = allowRemoveToOne ? 1 : 2;
        const paletteButtons = COLOR_PALETTE.map((c) => {
          const selected = paletteMatch && paletteMatch.key === c.key;
          return `
            <button
              type="button"
              class="color-dot-btn ${selected ? 'is-selected' : ''}"
              data-team-color-pick="${escapeHtml(team.id)}"
              data-hex="${c.hex}"
              data-cname="${c.name}"
              title="${c.name}"
            >
              <span class="color-dot" style="background:${c.hex}"></span>
              <span>${c.name}</span>
            </button>
          `;
        }).join('');

        return `
          <div class="team-setup-row" data-setup-team-id="${escapeHtml(team.id)}">
            <div class="team-setup-top">
              <span class="team-swatch-preview" style="background:${escapeHtml(team.color)}"></span>
              <input
                type="text"
                class="input team-setup-name"
                data-team-name-input="${escapeHtml(team.id)}"
                value="${escapeHtml(team.name)}"
                placeholder="Name optional (Standard: ${escapeHtml(team.colorName ? 'Team ' + team.colorName : 'Team ' + (idx + 1))})"
              />
              <span class="team-setup-default-hint" data-team-preview-label="${escapeHtml(team.id)}">→ ${escapeHtml(displayName)}</span>
              <button
                type="button"
                class="btn btn-sm btn-icon btn-danger"
                data-remove-team="${escapeHtml(team.id)}"
                ${state.teams.length <= minTeams ? 'disabled' : ''}
                title="Team entfernen"
                aria-label="${escapeHtml(displayName)} entfernen"
              >
                <svg class="icon icon-sm"><use href="#i-trash" /></svg>
              </button>
            </div>
            <div class="color-palette">
              ${paletteButtons}
              <label class="custom-color-label" title="Eigene Farbe wählen">
                <input
                  type="color"
                  class="custom-color-input"
                  data-team-custom-color="${escapeHtml(team.id)}"
                  value="${escapeHtml(team.color)}"
                />
                Eigene Farbe
              </label>
            </div>
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('[data-team-name-input]').forEach((input) => {
      input.addEventListener('input', () => {
        const id = input.dataset.teamNameInput;
        const idx = state.teams.findIndex((t) => t.id === id);
        if (idx === -1) return;
        state.teams[idx].name = input.value;
        const hint = container.querySelector(`[data-team-preview-label="${id}"]`);
        if (hint) hint.textContent = `→ ${getTeamDisplayName(state.teams[idx], idx)}`;
        saveState();
        if (state.screen === 'game') renderDashboardTeams();
      });
    });

    container.querySelectorAll('[data-team-color-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.teamColorPick;
        const team = state.teams.find((t) => t.id === id);
        if (!team) return;
        team.color = btn.dataset.hex;
        team.colorName = btn.dataset.cname;
        saveState();
        renderTeamEditorList(containerId, allowRemoveToOne);
        if (state.screen === 'game') {
          renderDashboardTeams();
          renderLog();
        }
      });
    });

    container.querySelectorAll('[data-team-custom-color]').forEach((picker) => {
      picker.addEventListener('input', () => {
        const id = picker.dataset.teamCustomColor;
        const team = state.teams.find((t) => t.id === id);
        if (!team) return;
        team.color = picker.value;
        const match = findPaletteByHex(picker.value);
        team.colorName = match ? match.name : '';
        saveState();
        const row = container.querySelector(`[data-setup-team-id="${id}"]`);
        if (row) {
          const swatch = row.querySelector('.team-swatch-preview');
          if (swatch) swatch.style.background = team.color;
          row.querySelectorAll('.color-dot-btn').forEach((b) => {
            b.classList.toggle('is-selected', Boolean(match && b.dataset.hex.toLowerCase() === team.color.toLowerCase()));
          });
          const idx = state.teams.findIndex((t) => t.id === id);
          const hint = row.querySelector(`[data-team-preview-label="${id}"]`);
          if (hint) hint.textContent = `→ ${getTeamDisplayName(team, idx)}`;
        }
        if (state.screen === 'game') {
          renderDashboardTeams();
          renderLog();
        }
      });
    });

    container.querySelectorAll('[data-remove-team]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.removeTeam;
        if (state.teams.length <= (allowRemoveToOne ? 1 : 2)) return;
        state.teams = state.teams.filter((t) => t.id !== id);
        if (expandedTeamId === id) {
          expandedTeamId = null;
          draft = createEmptyDraft();
        }
        saveState();
        renderTeamEditorList(containerId, allowRemoveToOne);
        if (state.screen === 'game') renderDashboardTeams();
      });
    });
  }

  function addNewTeam() {
    const usedHexes = new Set(state.teams.map((t) => t.color.toLowerCase()));
    const nextColor =
      COLOR_PALETTE.find((c) => !usedHexes.has(c.hex.toLowerCase())) ||
      COLOR_PALETTE[state.teams.length % COLOR_PALETTE.length];
    state.teams.push(
      createTeam({
        colorHex: nextColor.hex,
        colorName: nextColor.name,
        cardsPerRound: state.settings.cardsPerRound
      })
    );
    saveState();
    renderSetupView();
    if (!document.getElementById('teams-modal').classList.contains('hidden')) {
      renderTeamEditorList('modal-team-list', false);
    }
    if (state.screen === 'game') renderDashboardTeams();
  }

  function renderSetupView() {
    document.querySelectorAll('#setup-preset-grid .preset-option').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.preset === state.presetId);
    });
    document.getElementById('setup-rounds').value = state.settings.totalRounds;
    document.getElementById('setup-cards').value = state.settings.cardsPerRound;
    renderTeamEditorList('setup-team-list', false);
  }

  /* ---------- Rendering: Dashboard Team-Karten (Accordion) ---------- */
  function renderCardPips(cardsLeft, maxCards) {
    const pips = [];
    for (let i = 0; i < maxCards; i++) {
      pips.push(`<span class="card-pip ${i < cardsLeft ? 'is-filled' : ''}" aria-hidden="true"></span>`);
    }
    return pips.join('');
  }

  function buildTurnFormHtml(team, teamIdx) {
    const preset = getPreset();
    const otherTeams = state.teams.filter((t) => t.id !== team.id);
    const destroyLabel = `Team-Karte zerstört (${formatHalfPts(preset.attackDestroyActiveHalf, { signed: true, unit: false })} Zusatzpkt / Gegner ${formatHalfPts(preset.attackDestroyTargetHalf, { signed: true, unit: false })})`;

    const attackTargetHtml =
      draft.attack === 'destroy'
        ? `
          <div class="subpanel">
            <div class="subpanel-label">
              <span>Welches Team wurde angegriffen?</span>
              <span class="form-block-note">Gegner erhält ${formatHalfPts(preset.attackDestroyTargetHalf, { signed: true })}</span>
            </div>
            <div class="team-chips">
              ${
                otherTeams.length === 0
                  ? '<span class="form-block-note">Keine anderen Teams vorhanden.</span>'
                  : otherTeams
                      .map((ot) => {
                        const oi = state.teams.findIndex((t) => t.id === ot.id);
                        const selected = draft.attackTargetId === ot.id;
                        return `
                          <button
                            type="button"
                            class="team-chip ${selected ? 'is-selected' : ''}"
                            style="--chip-color:${escapeHtml(ot.color)}; --chip-ink:${getContrastInk(ot.color)};"
                            data-draft-attack-target="${escapeHtml(ot.id)}"
                          >
                            <span class="team-chip-dot"></span>
                            <span>${escapeHtml(getTeamDisplayName(ot, oi))}</span>
                            <span class="chip-penalty">(${formatHalfPts(preset.attackDestroyTargetHalf, { signed: true, unit: false })})</span>
                          </button>
                        `;
                      })
                      .join('')
              }
            </div>
          </div>
        `
        : '';

    const partnerCounts = new Map();
    draft.alliancePartners.forEach((pid) => {
      partnerCounts.set(pid, (partnerCounts.get(pid) || 0) + 1);
    });

    const slotsHtml = draft.alliancePartners
      .map((pid, slotIdx) => {
        const pi = state.teams.findIndex((t) => t.id === pid);
        const pt = state.teams[pi];
        if (!pt) return '';
        const ownLabel = pid === team.id ? ' (eigenes Team)' : '';
        return `
          <span class="partner-slot">
            <span class="color-dot" style="background:${escapeHtml(pt.color)}"></span>
            <span>${escapeHtml(getTeamDisplayName(pt, pi))}${ownLabel} (+0,5)</span>
            <button type="button" class="partner-slot-remove" data-remove-partner-slot="${slotIdx}" title="Partner entfernen" aria-label="Partner entfernen">×</button>
          </span>
        `;
      })
      .join('');

    const alliancePartnersHtml =
      draft.alliance === 'ally'
        ? `
          <div class="subpanel">
            <div class="subpanel-label">
              <span>Partner-Karten wählen (max. 2 — auch eigenes Team &amp; 2× möglich)</span>
              <span class="form-block-note">${
                state.settings.allianceMode === 'per_card'
                  ? 'Aktives Team: +1 je Karte'
                  : 'Aktives Team: +1 gesamt'
              } · Partner: +0,5 je Karte</span>
            </div>
            <div class="team-chips">
              ${state.teams
                .map((ot, oi) => {
                  const count = partnerCounts.get(ot.id) || 0;
                  const slotsFull = draft.alliancePartners.length >= 2;
                  const isOwn = ot.id === team.id;
                  return `
                    <button
                      type="button"
                      class="team-chip ${count > 0 ? 'is-selected' : ''}"
                      style="--chip-color:${escapeHtml(ot.color)}; --chip-ink:${getContrastInk(ot.color)};"
                      data-draft-add-partner="${escapeHtml(ot.id)}"
                      ${slotsFull ? 'disabled' : ''}
                    >
                      <span class="team-chip-dot"></span>
                      <span>${escapeHtml(getTeamDisplayName(ot, oi))}${isOwn ? ' (eigenes)' : ''}</span>
                      <span class="chip-penalty">${count > 0 ? `${count}×` : '+0,5'}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
            <div class="partner-slots-row">
              <strong>Gewählt (${draft.alliancePartners.length}/2):</strong>
              ${slotsHtml || '<span class="form-block-note">Noch kein Partner ausgewählt</span>'}
            </div>
          </div>
        `
        : '';

    const selfAllyBtn = state.settings.allowSelfAlliance
      ? `<button type="button" class="choice-btn tone-ally ${draft.alliance === 'self' ? 'is-active' : ''}" data-draft-alliance="self">Selbst-Allianz (+1,5)</button>`
      : '';

    const tmBox = draft.timeMachine
      ? `
        <div class="timemachine-box">
          <label class="field-label" for="tm-anchor-${escapeHtml(team.id)}">Neue Jahreszahl als Chronologie-Anker (setzt bisheriges Jahr zurück)</label>
          <input
            type="number"
            step="1"
            min="-5000"
            max="2100"
            inputmode="numeric"
            id="tm-anchor-${escapeHtml(team.id)}"
            class="input"
            data-draft-tm-anchor
            value="${escapeHtml(normalizeYearString(draft.newChronoAnchor))}"
            placeholder="z. B. 1945"
          />
        </div>
      `
      : '';

    return `
      <div class="turn-form" data-turn-form="${escapeHtml(team.id)}">
        <!-- 1. Normales Ausspielen -->
        <div class="form-block">
          <div class="form-block-header">
            <span class="form-block-title">1. Normales Ausspielen</span>
            <span class="form-block-note">Chronologie beachten</span>
          </div>
          <div class="choice-group">
            <button type="button" class="choice-btn ${draft.normal === 'none' ? 'is-active tone-neutral' : ''}" data-draft-normal="none">Keine</button>
            <button type="button" class="choice-btn tone-good ${draft.normal === 'correct' ? 'is-active' : ''}" data-draft-normal="correct">Korrekt (+1)</button>
            <button type="button" class="choice-btn tone-bad ${draft.normal === 'fail' ? 'is-active' : ''}" data-draft-normal="fail">Fehlversuch (−1)</button>
            <button type="button" class="choice-btn tone-neutral ${draft.normal === 'pass' ? 'is-active' : ''}" data-draft-normal="pass">Aussetzen (0)</button>
          </div>
        </div>

        <!-- 2. Zerstören / Angriff -->
        <div class="form-block">
          <div class="form-block-header">
            <span class="form-block-title">2. Zerstören / Angriff</span>
            <span class="form-block-note">Chronologie irrelevant · 1. Punkt über „Normales Ausspielen“</span>
          </div>
          <div class="choice-group">
            <button type="button" class="choice-btn ${draft.attack === 'none' ? 'is-active tone-neutral' : ''}" data-draft-attack="none">Keine</button>
            <button type="button" class="choice-btn tone-good ${draft.attack === 'general' ? 'is-active' : ''}" data-draft-attack="general">Allgemein (+1)</button>
            <button type="button" class="choice-btn tone-good ${draft.attack === 'destroy' ? 'is-active' : ''}" data-draft-attack="destroy">${escapeHtml(destroyLabel)}</button>
            <button type="button" class="choice-btn tone-bad ${draft.attack === 'fail' ? 'is-active' : ''}" data-draft-attack="fail">Fehlversuch (−1)</button>
          </div>
          ${attackTargetHtml}
        </div>

        <!-- 3. Allianzen -->
        <div class="form-block">
          <div class="form-block-header">
            <span class="form-block-title">3. Allianzen (Bonus)</span>
            <span class="form-block-note">Chronologie irrelevant · max. 2 andere Karten</span>
          </div>
          <div class="choice-group">
            <button type="button" class="choice-btn ${draft.alliance === 'none' ? 'is-active tone-neutral' : ''}" data-draft-alliance="none">Keine</button>
            <button type="button" class="choice-btn tone-ally ${draft.alliance === 'ally' ? 'is-active' : ''}" data-draft-alliance="ally">Allianz bilden</button>
            ${selfAllyBtn}
            <button type="button" class="choice-btn tone-bad ${draft.alliance === 'fail' ? 'is-active' : ''}" data-draft-alliance="fail">Fehlversuch (−1)</button>
          </div>
          ${alliancePartnersHtml}
        </div>

        <!-- 4. Zusatzoptionen -->
        <div class="form-block">
          <div class="extras-grid">
            <div>
              <label class="field-label" for="card-note-${escapeHtml(team.id)}">Gespielte Karte / Notiz (optional, Autocomplete)</label>
              <input
                type="text"
                id="card-note-${escapeHtml(team.id)}"
                class="input"
                style="width:100%"
                data-draft-note
                value="${escapeHtml(draft.cardNote)}"
                placeholder="z. B. 1961 – Bau der Berliner Mauer"
                list="card-deck-datalist"
              />
            </div>
            <div class="checks-row">
              <label class="check-pill">
                <input type="checkbox" data-draft-timemachine ${draft.timeMachine ? 'checked' : ''} />
                Zeitmaschinen-Karte
              </label>
              <label class="check-pill">
                <input type="checkbox" data-draft-joker ${draft.joker ? 'checked' : ''} />
                Blanko-/Joker-Karte
              </label>
            </div>
          </div>
          ${tmBox}
        </div>

        <!-- Manuelle Punkteänderung & Kartenabzug -->
        <div class="utility-row">
          <div class="quick-adjust-group">
            <span class="quick-adjust-label">Schnellkorrektur:</span>
            <button type="button" class="btn btn-sm" data-quick-adjust="${escapeHtml(team.id)}" data-delta="-2">−1</button>
            <button type="button" class="btn btn-sm" data-quick-adjust="${escapeHtml(team.id)}" data-delta="-1">−0,5</button>
            <button type="button" class="btn btn-sm" data-quick-adjust="${escapeHtml(team.id)}" data-delta="1">+0,5</button>
            <button type="button" class="btn btn-sm" data-quick-adjust="${escapeHtml(team.id)}" data-delta="2">+1</button>
          </div>
          <div class="manual-score-box">
            <label class="quick-adjust-label" for="manual-score-${escapeHtml(team.id)}">Gesamtpunkte:</label>
            <input
              type="number"
              step="0.5"
              id="manual-score-${escapeHtml(team.id)}"
              class="input manual-score-input"
              data-set-score-input="${escapeHtml(team.id)}"
              value="${team.scoreHalf / 2}"
            />
            <button type="button" class="btn btn-sm" data-set-score-btn="${escapeHtml(team.id)}">Setzen</button>
          </div>
          <label class="check-pill" style="min-height:32px; font-size:0.84rem;">
            <input type="checkbox" data-draft-deduct ${draft.deductCard ? 'checked' : ''} />
            1 Karte abziehen
          </label>
        </div>

        <!-- Live-Vorschau & Verbuchen -->
        <div class="preview-bar" data-preview-bar="${escapeHtml(team.id)}">
          ${renderPreviewInnerHtml(team, teamIdx)}
        </div>
      </div>
    `;
  }

  function renderPreviewInnerHtml(team, teamIdx) {
    const calc = calculateDraftOutcome(team.id, draft);
    const deltaItems = [];

    state.teams.forEach((t, idx) => {
      if (calc.deltas.has(t.id)) {
        const val = calc.deltas.get(t.id);
        const cls = val > 0 ? 'preview-delta-pos' : val < 0 ? 'preview-delta-neg' : '';
        deltaItems.push(
          `<span class="${cls}">${escapeHtml(getTeamDisplayName(t, idx))} ${formatHalfPts(val, { signed: true, forceDecimal: true })}</span>`
        );
      }
    });

    const summaryText =
      deltaItems.length > 0
        ? deltaItems.join(' <span style="color:var(--text-subtle)">|</span> ')
        : `${escapeHtml(getTeamDisplayName(team, teamIdx))} ±0,0 Pkt`;

    const cardMsg = draft.deductCard
      ? team.cardsLeft > 0
        ? `Karte: −1 (${Math.max(0, team.cardsLeft - 1)}/${state.settings.cardsPerRound} verbleiben)`
        : 'Hinweis: Bereits 0 Restkarten in dieser Runde'
      : 'Keine Karte wird abgezogen';

    return `
      <div class="preview-summary">
        <span class="preview-title">Vorschau</span>
        <div class="preview-line">${summaryText}</div>
        ${
          calc.errors.length > 0
            ? `<div class="preview-error">${escapeHtml(calc.errors[0])}</div>`
            : `<div class="preview-meta">${escapeHtml(cardMsg)}</div>`
        }
      </div>
      <div class="commit-actions">
        <button type="button" class="btn btn-sm btn-ghost" data-draft-reset>Zurücksetzen</button>
        <button type="button" class="btn btn-primary" data-commit-turn="${escapeHtml(team.id)}" ${calc.canCommit ? '' : 'disabled'}>
          <svg class="icon icon-sm"><use href="#i-check" /></svg>
          Zug verbuchen
        </button>
      </div>
    `;
  }

  function updatePreviewBarOnly() {
    if (!expandedTeamId) return;
    const teamIdx = state.teams.findIndex((t) => t.id === expandedTeamId);
    if (teamIdx === -1) return;
    const bar = document.querySelector(`[data-preview-bar="${expandedTeamId}"]`);
    if (!bar) return;
    bar.innerHTML = renderPreviewInnerHtml(state.teams[teamIdx], teamIdx);
    bindPreviewActionButtons(bar);
  }

  function bindPreviewActionButtons(scope) {
    const resetBtn = scope.querySelector('[data-draft-reset]');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        draft = createEmptyDraft();
        renderDashboardTeams();
      });
    }
    const commitBtn = scope.querySelector('[data-commit-turn]');
    if (commitBtn) {
      commitBtn.addEventListener('click', () => {
        commitTurn(commitBtn.dataset.commitTurn);
      });
    }
  }

  function renderDashboardTeams() {
    const stack = document.getElementById('teams-stack');
    if (!stack) return;

    stack.innerHTML = state.teams
      .map((team, idx) => {
        const isExpanded = team.id === expandedTeamId;
        const displayName = getTeamDisplayName(team, idx);
        const ink = getContrastInk(team.color);

        return `
          <article
            class="team-card ${isExpanded ? 'is-expanded' : ''}"
            style="--team-color:${escapeHtml(team.color)}; --team-ink:${ink};"
            data-team-card="${escapeHtml(team.id)}"
          >
            <button
              type="button"
              class="team-card-header"
              data-toggle-team="${escapeHtml(team.id)}"
              aria-expanded="${isExpanded ? 'true' : 'false'}"
            >
              <div class="team-identity">
                <span class="team-color-badge" aria-hidden="true">${escapeHtml(getTeamInitials(team, idx))}</span>
                <div class="team-name-block">
                  <div class="team-name-line">
                    <span class="team-name">${escapeHtml(displayName)}</span>
                    ${isExpanded ? '<span class="team-turn-pill">Am Zug</span>' : ''}
                  </div>
                </div>
              </div>

              <div class="team-cards-meter" title="Verbleibende Karten in dieser Runde">
                <div class="cards-pips">${renderCardPips(team.cardsLeft, state.settings.cardsPerRound)}</div>
                <span class="cards-count-text">${team.cardsLeft}/${state.settings.cardsPerRound} Karten</span>
              </div>

              <div class="team-score-box">
                <div class="team-score">${formatHalfPts(team.scoreHalf, { unit: false })}</div>
                <div class="team-score-unit">Pkt</div>
              </div>

              <svg class="team-chevron" aria-hidden="true"><use href="#i-chevron" /></svg>
            </button>

            <div class="team-accordion">
              <div class="team-accordion-inner">
                ${isExpanded ? buildTurnFormHtml(team, idx) : ''}
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    bindDashboardEvents(stack);
  }

  function bindDashboardEvents(stack) {
    stack.querySelectorAll('[data-toggle-team]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleTeam;
        if (expandedTeamId === id) {
          expandedTeamId = null;
          draft = createEmptyDraft();
        } else {
          expandedTeamId = id;
          draft = createEmptyDraft();
        }
        saveState();
        renderDashboardTeams();
      });
    });

    const form = stack.querySelector('[data-turn-form]');
    if (!form) return;

    form.querySelectorAll('[data-draft-normal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.normal = btn.dataset.draftNormal;
        autoUpdateDeductCardFlag();
        saveState();
        renderDashboardTeams();
      });
    });

    form.querySelectorAll('[data-draft-attack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.attack = btn.dataset.draftAttack;
        if (draft.attack !== 'destroy') {
          draft.attackTargetId = null;
        }
        autoUpdateDeductCardFlag();
        saveState();
        renderDashboardTeams();
      });
    });

    form.querySelectorAll('[data-draft-attack-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.draftAttackTarget;
        draft.attackTargetId = draft.attackTargetId === targetId ? null : targetId;
        saveState();
        renderDashboardTeams();
      });
    });

    form.querySelectorAll('[data-draft-alliance]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.alliance = btn.dataset.draftAlliance;
        if (draft.alliance !== 'ally') {
          draft.alliancePartners = [];
        }
        autoUpdateDeductCardFlag();
        saveState();
        renderDashboardTeams();
      });
    });

    form.querySelectorAll('[data-draft-add-partner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (draft.alliancePartners.length >= 2) return;
        draft.alliancePartners.push(btn.dataset.draftAddPartner);
        saveState();
        renderDashboardTeams();
      });
    });

    form.querySelectorAll('[data-remove-partner-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.removePartnerSlot);
        draft.alliancePartners.splice(idx, 1);
        saveState();
        renderDashboardTeams();
      });
    });

    const noteInput = form.querySelector('[data-draft-note]');
    if (noteInput) {
      noteInput.addEventListener('input', () => {
        draft.cardNote = noteInput.value;
        saveState();
        updatePreviewBarOnly();
      });
    }

    const tmCheck = form.querySelector('[data-draft-timemachine]');
    if (tmCheck) {
      tmCheck.addEventListener('change', () => {
        draft.timeMachine = tmCheck.checked;
        if (draft.timeMachine && !draft.newChronoAnchor) {
          draft.newChronoAnchor = '';
        }
        autoUpdateDeductCardFlag();
        saveState();
        renderDashboardTeams();
      });
    }

    const tmAnchorInput = form.querySelector('[data-draft-tm-anchor]');
    if (tmAnchorInput) {
      tmAnchorInput.addEventListener('input', () => {
        draft.newChronoAnchor = normalizeYearString(tmAnchorInput.value);
        saveState();
      });
    }

    const jokerCheck = form.querySelector('[data-draft-joker]');
    if (jokerCheck) {
      jokerCheck.addEventListener('change', () => {
        draft.joker = jokerCheck.checked;
        autoUpdateDeductCardFlag();
        saveState();
        updatePreviewBarOnly();
      });
    }

    const deductCheck = form.querySelector('[data-draft-deduct]');
    if (deductCheck) {
      deductCheck.addEventListener('change', () => {
        draft.deductCard = deductCheck.checked;
        saveState();
        updatePreviewBarOnly();
      });
    }

    form.querySelectorAll('[data-quick-adjust]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.quickAdjust;
        const deltaHalf = Number(btn.dataset.delta);
        applyQuickAdjustment(id, deltaHalf);
      });
    });

    const setScoreBtn = form.querySelector('[data-set-score-btn]');
    const setScoreInput = form.querySelector('[data-set-score-input]');
    if (setScoreBtn && setScoreInput) {
      const submitManualScore = () => {
        const raw = setScoreInput.value.replace(',', '.').trim();
        const num = Number(raw);
        if (!Number.isFinite(num)) {
          showToast('Bitte eine gültige Zahl (in 0,5-Schritten) eingeben.');
          return;
        }
        setManualTeamScore(setScoreBtn.dataset.setScoreBtn, Math.round(num * 2));
      };
      setScoreBtn.addEventListener('click', submitManualScore);
      setScoreInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitManualScore();
        }
      });
    }

    bindPreviewActionButtons(form);
  }

  /* ---------- Aktionen: Schnellkorrektur & Zug verbuchen ---------- */
  function applyQuickAdjustment(teamId, deltaHalf) {
    const tIdx = state.teams.findIndex((t) => t.id === teamId);
    if (tIdx === -1) return;
    pushUndoSnapshot();
    const team = state.teams[tIdx];
    team.scoreHalf += deltaHalf;
    team.playScoreHalf += deltaHalf;
    const dStr = formatHalfPts(deltaHalf, { signed: true });
    state.log.push({
      id: uid('log'),
      type: 'adjust',
      round: state.round,
      time: formatClockNow(),
      teamId: team.id,
      teamName: getTeamDisplayName(team, tIdx),
      color: team.color,
      desc: `Manuelle Korrektur (${dStr})`,
      deltasText: `${getTeamDisplayName(team, tIdx)} ${dStr}`,
      note: ''
    });
    saveState();
    renderDashboardTeams();
    renderLog();
    updateUndoButton();
    showToast(`${getTeamDisplayName(team, tIdx)}: ${dStr}`);
  }

  function setManualTeamScore(teamId, newScoreHalf) {
    const tIdx = state.teams.findIndex((t) => t.id === teamId);
    if (tIdx === -1) return;
    const team = state.teams[tIdx];
    const oldHalf = team.scoreHalf;
    const targetHalf = Math.round(Number(newScoreHalf) || 0);
    const deltaHalf = targetHalf - oldHalf;
    if (deltaHalf === 0) {
      showToast('Punktestand unverändert.');
      return;
    }
    pushUndoSnapshot();
    team.scoreHalf = targetHalf;
    team.playScoreHalf += deltaHalf;
    const oldStr = formatHalfPts(oldHalf, { unit: false, forceDecimal: true });
    const newStr = formatHalfPts(targetHalf, { unit: true, forceDecimal: true });
    const deltaStr = formatHalfPts(deltaHalf, { signed: true, forceDecimal: true });
    state.log.push({
      id: uid('log'),
      type: 'adjust',
      round: state.round,
      time: formatClockNow(),
      teamId: team.id,
      teamName: getTeamDisplayName(team, tIdx),
      color: team.color,
      desc: `Manuelle Änderung: ${oldStr} → ${newStr}`,
      deltasText: `${getTeamDisplayName(team, tIdx)} ${deltaStr}`,
      note: ''
    });
    saveState();
    renderDashboardTeams();
    renderLog();
    updateUndoButton();
    showToast(`${getTeamDisplayName(team, tIdx)}: ${oldStr} → ${newStr}`);
  }

  function commitTurn(activeTeamId) {
    const activeIdx = state.teams.findIndex((t) => t.id === activeTeamId);
    if (activeIdx === -1) return;
    const calc = calculateDraftOutcome(activeTeamId, draft);
    if (!calc.canCommit) return;

    pushUndoSnapshot();

    const activeTeam = state.teams[activeIdx];
    const deltaTextParts = [];

    state.teams.forEach((team, idx) => {
      const half = calc.deltas.get(team.id) || 0;
      if (half !== 0) {
        team.scoreHalf += half;
        team.playScoreHalf += half;
        deltaTextParts.push(`${getTeamDisplayName(team, idx)} ${formatHalfPts(half, { signed: true, forceDecimal: true })}`);
      }
    });

    if (draft.deductCard && activeTeam.cardsLeft > 0) {
      activeTeam.cardsLeft -= 1;
    }

    activeTeam.stats.turns += 1;
    if (draft.normal === 'correct') activeTeam.stats.correct += 1;
    if (draft.attack === 'general' || draft.attack === 'destroy') activeTeam.stats.attacks += 1;
    if (draft.alliance === 'ally' || draft.alliance === 'self') activeTeam.stats.alliances += 1;

    if (draft.timeMachine) {
      state.chronoTimeMachineActive = true;
      const newYr = normalizeYearString(draft.newChronoAnchor);
      if (newYr) {
        state.chronoAnchor = newYr;
      }
    } else if (draft.cardNote.trim() && !state.chronoAnchor.trim() && draft.normal === 'correct') {
      const extractedYr = normalizeYearString(draft.cardNote);
      if (extractedYr) {
        state.chronoAnchor = extractedYr;
      }
    }

    state.log.push({
      id: uid('log'),
      type: 'turn',
      round: state.round,
      time: formatClockNow(),
      teamId: activeTeam.id,
      teamName: getTeamDisplayName(activeTeam, activeIdx),
      color: activeTeam.color,
      desc: calc.parts.length > 0 ? calc.parts.join(', ') : 'Aktion erfasst',
      deltasText: deltaTextParts.join(' · '),
      note: draft.cardNote.trim()
    });

    if (state.settings.autoResetTurnTimer) {
      resetTimer('turn', true);
    }

    expandedTeamId = null;
    draft = createEmptyDraft();
    saveState();
    renderHeader();
    renderDashboardTeams();
    renderLog();
    showToast(`Zug für ${getTeamDisplayName(activeTeam, activeIdx)} verbucht.`);
  }

  /* ---------- Rendering: Zug-Protokoll (nach Runden gruppiert) ---------- */
  function renderLog() {
    const body = document.getElementById('log-body');
    const count = document.getElementById('log-count');
    if (!body || !count) return;

    count.textContent = `${state.log.length} ${state.log.length === 1 ? 'Eintrag' : 'Einträge'}`;

    if (state.log.length === 0) {
      body.innerHTML = '<div class="log-empty">Noch keine Züge verbucht.</div>';
      return;
    }

    const groups = new Map();
    state.log.forEach((entry) => {
      const r = entry.round || 1;
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(entry);
    });

    const sortedRounds = Array.from(groups.keys()).sort((a, b) => b - a);
    body.innerHTML = sortedRounds
      .map((roundNum) => {
        const entries = groups.get(roundNum).slice().reverse();
        const itemsHtml = entries
          .map((e) => {
            const typeClass =
              e.type === 'round_end' ? 'is-round-end' : e.type === 'game_end' ? 'is-game-end' : '';
            const liveTeam = e.teamId ? state.teams.find((t) => t.id === e.teamId) : null;
            const liveIdx = liveTeam ? state.teams.findIndex((t) => t.id === liveTeam.id) : -1;
            const actor = liveTeam ? getTeamDisplayName(liveTeam, liveIdx) : e.teamName || 'Spiel';
            const color = liveTeam ? liveTeam.color : e.color || '#64748b';
            return `
              <div class="log-entry ${typeClass}" style="--entry-color:${escapeHtml(color)}">
                <div class="log-entry-top">
                  <span class="log-entry-actor">${escapeHtml(actor)}</span>
                  <span class="log-entry-time">${escapeHtml(e.time || '')}</span>
                </div>
                <div class="log-entry-desc">${escapeHtml(e.desc)}</div>
                ${e.deltasText ? `<div class="log-entry-deltas">${escapeHtml(e.deltasText)}</div>` : ''}
                ${e.note ? `<div class="log-entry-note">Karte: ${escapeHtml(e.note)}</div>` : ''}
              </div>
            `;
          })
          .join('');
        return `
          <div class="log-round-group">
            <div class="log-round-title">Runde ${roundNum}</div>
            ${itemsHtml}
          </div>
        `;
      })
      .join('');
  }

  /* ---------- Modal-Steuerung ---------- */
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  /* ---------- Modal: Runde beenden (Restkarten-Abzug) ---------- */
  function openRoundEndModal() {
    roundEndDraft = {};
    state.teams.forEach((t) => {
      roundEndDraft[t.id] = clamp(t.cardsLeft, 0, state.settings.cardsPerRound);
    });
    const isFinalRound = state.round >= state.settings.totalRounds;
    document.getElementById('round-end-title').textContent = `Runde ${state.round} abschließen`;
    document.getElementById('btn-confirm-round-end').textContent = isFinalRound
      ? `Runde ${state.round} abschließen & auswerten`
      : `Runde ${state.round} abschließen & Runde ${state.round + 1} starten`;
    renderRoundEndList();
    openModal('round-end-modal');
  }

  function renderRoundEndList() {
    const list = document.getElementById('round-end-list');
    if (!list) return;
    const penaltyPerCardHalf = getPreset().restCardPenaltyHalf; // -1 (-0,5 Pkt)

    list.innerHTML = state.teams
      .map((team, idx) => {
        const remaining = clamp(roundEndDraft[team.id] ?? 0, 0, state.settings.cardsPerRound);
        const deductionHalf = remaining * penaltyPerCardHalf;
        return `
          <div class="round-end-row" style="--team-color:${escapeHtml(team.color)}">
            <div>
              <strong>${escapeHtml(getTeamDisplayName(team, idx))}</strong>
              <div class="form-block-note">Aktuell: ${formatHalfPts(team.scoreHalf)}</div>
            </div>
            <div class="stepper">
              <button type="button" class="btn btn-sm btn-icon" data-rest-step="${escapeHtml(team.id)}" data-step="-1" ${remaining <= 0 ? 'disabled' : ''}>−</button>
              <span class="stepper-value">${remaining}</span>
              <button type="button" class="btn btn-sm btn-icon" data-rest-step="${escapeHtml(team.id)}" data-step="1" ${remaining >= state.settings.cardsPerRound ? 'disabled' : ''}>+</button>
              <span class="form-block-note" style="margin-left:0.25rem">Restkarten</span>
            </div>
            <div class="round-end-deduction ${deductionHalf < 0 ? 'preview-delta-neg' : ''}">
              ${formatHalfPts(deductionHalf, { signed: deductionHalf !== 0, forceDecimal: true })}
            </div>
          </div>
        `;
      })
      .join('');

    list.querySelectorAll('[data-rest-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.restStep;
        const step = Number(btn.dataset.step);
        roundEndDraft[id] = clamp((roundEndDraft[id] ?? 0) + step, 0, state.settings.cardsPerRound);
        renderRoundEndList();
      });
    });
  }

  function confirmRoundEnd() {
    pushUndoSnapshot();
    const finishedRound = state.round;
    const isFinalRound = finishedRound >= state.settings.totalRounds;
    const penaltyPerCardHalf = getPreset().restCardPenaltyHalf;
    const summaryParts = [];

    state.teams.forEach((team, idx) => {
      const remaining = clamp(roundEndDraft[team.id] ?? 0, 0, state.settings.cardsPerRound);
      const deductionHalf = remaining * penaltyPerCardHalf;
      team.scoreHalf += deductionHalf;
      team.restPenaltyHalf += deductionHalf;
      team.cardsLeft = state.settings.cardsPerRound;
      summaryParts.push(
        `${getTeamDisplayName(team, idx)}: ${remaining} Restk. (${formatHalfPts(deductionHalf, { signed: deductionHalf !== 0, unit: false })})`
      );
    });

    state.log.push({
      id: uid('log'),
      type: 'round_end',
      round: finishedRound,
      time: formatClockNow(),
      teamName: `Ende Runde ${finishedRound}`,
      color: '#d97706',
      desc: 'Restkarten-Abzug verbucht.',
      deltasText: summaryParts.join(' · '),
      note: ''
    });

    if (!isFinalRound) {
      state.round += 1;
      state.chronoTimeMachineActive = false;
    }

    expandedTeamId = null;
    draft = createEmptyDraft();
    resetTimer('turn', true);
    saveState();
    closeModal('round-end-modal');
    renderAll();

    if (isFinalRound) {
      showToast(`Runde ${finishedRound} abgeschlossen. Endstand geöffnet!`);
      openGameEndModal();
    } else {
      showToast(`Runde ${finishedRound} abgeschlossen. Weiter mit Runde ${state.round}!`);
    }
  }

  /* ---------- Modal: Spiel auswerten & Siegerbonus ---------- */
  function getLeaders() {
    if (state.teams.length === 0) return [];
    const maxScore = Math.max(...state.teams.map((t) => t.scoreHalf));
    return state.teams.filter((t) => t.scoreHalf === maxScore);
  }

  function openGameEndModal() {
    renderGameEndModal();
    openModal('game-end-modal');
  }

  function renderGameEndModal() {
    const leaders = getLeaders();
    const bonusBtn = document.getElementById('btn-apply-winner-bonus');
    const bonusText = document.getElementById('winner-bonus-status-text');

    if (state.winnerBonusApplied) {
      bonusBtn.disabled = true;
      bonusBtn.textContent = 'Bonus bereits vergeben';
      bonusText.textContent = 'Der Siegerbonus wurde bereits gutgeschrieben (über „Rückgängig“ wieder entfernbar).';
    } else if (!state.settings.winnerBonusEnabled) {
      bonusBtn.disabled = true;
      bonusBtn.textContent = 'Bonus deaktiviert';
      bonusText.textContent = 'Der Siegerbonus ist in den Einstellungen ausgeschaltet.';
    } else if (leaders.length > 1 && state.settings.tieMode === 'none') {
      bonusBtn.disabled = true;
      bonusBtn.textContent = 'Kein Bonus (Gleichstand)';
      bonusText.textContent = 'Laut Einstellung wird bei Gleichstand kein Siegerbonus vergeben.';
    } else {
      bonusBtn.disabled = false;
      const bonusHalfTotal = state.settings.winnerBonusHalf;
      const bonusEach =
        leaders.length > 1 && state.settings.tieMode === 'split'
          ? Math.round(bonusHalfTotal / leaders.length)
          : bonusHalfTotal;
      bonusBtn.textContent = `+${formatHalfPts(bonusEach, { unit: false })} Bonus vergeben`;
      bonusText.textContent =
        leaders.length > 1
          ? `Gleichstand an der Spitze (${leaders.length} Teams) · Regel: ${
              state.settings.tieMode === 'split'
                ? 'Bonus aufteilen'
                : `Alle Führenden erhalten +${formatHalfPts(bonusHalfTotal, { unit: false })}`
            }`
          : `Führendes Team: ${getTeamDisplayName(leaders[0], state.teams.indexOf(leaders[0]))}`;
    }

    const sorted = state.teams
      .map((team, originalIdx) => ({ team, originalIdx }))
      .sort((a, b) => b.team.scoreHalf - a.team.scoreHalf);

    const rankingList = document.getElementById('ranking-list');
    let lastScore = null;
    let currentRank = 0;

    rankingList.innerHTML = sorted
      .map(({ team, originalIdx }, pos) => {
        if (team.scoreHalf !== lastScore) {
          currentRank = pos + 1;
          lastScore = team.scoreHalf;
        }
        const isWinner = currentRank === 1;
        return `
          <div class="ranking-card ${isWinner ? 'is-winner' : ''}" style="--team-color:${escapeHtml(team.color)}">
            <div class="rank-medal">${currentRank}</div>
            <div class="ranking-details">
              <div class="ranking-name">${escapeHtml(getTeamDisplayName(team, originalIdx))}</div>
              <div class="ranking-stats">
                Spielpunkte: ${formatHalfPts(team.playScoreHalf, { signed: team.playScoreHalf > 0 })}
                · Restkarten: ${formatHalfPts(team.restPenaltyHalf)}
                · Züge: ${team.stats.turns}
                · Korrekt: ${team.stats.correct}
                · Angriffe: ${team.stats.attacks}
                · Allianzen: ${team.stats.alliances}
              </div>
              ${
                team.winnerBonusHalf > 0
                  ? `<div class="ranking-bonus-note">inkl. Siegerbonus ${formatHalfPts(team.winnerBonusHalf, { signed: true })}</div>`
                  : ''
              }
            </div>
            <div class="ranking-score">${formatHalfPts(team.scoreHalf)}</div>
          </div>
        `;
      })
      .join('');
  }

  function applyWinnerBonus() {
    if (state.winnerBonusApplied || !state.settings.winnerBonusEnabled) return;
    const leaders = getLeaders();
    if (leaders.length === 0) return;
    if (leaders.length > 1 && state.settings.tieMode === 'none') return;

    const bonusHalfTotal = state.settings.winnerBonusHalf;
    const bonusEach =
      leaders.length > 1 && state.settings.tieMode === 'split'
        ? Math.round(bonusHalfTotal / leaders.length)
        : bonusHalfTotal;

    pushUndoSnapshot();
    const parts = [];
    leaders.forEach((leader) => {
      const idx = state.teams.findIndex((t) => t.id === leader.id);
      leader.scoreHalf += bonusEach;
      leader.winnerBonusHalf += bonusEach;
      parts.push(`${getTeamDisplayName(leader, idx)} ${formatHalfPts(bonusEach, { signed: true })}`);
    });
    state.winnerBonusApplied = true;

    state.log.push({
      id: uid('log'),
      type: 'game_end',
      round: state.round,
      time: formatClockNow(),
      teamName: 'Spielende · Siegerbonus',
      color: '#15803d',
      desc: 'Siegerbonus vergeben.',
      deltasText: parts.join(' · '),
      note: ''
    });

    saveState();
    renderAll();
    renderGameEndModal();
    showToast('Siegerbonus wurde gutgeschrieben!');
  }

  /* ---------- Modal: Regeln & Kartenliste ---------- */
  function renderRulesModalContent() {
    document.querySelectorAll('[data-rules-tab]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.rulesTab === activeRulesTab);
    });
    const content = document.getElementById('rules-tab-content');
    if (!content) return;

    if (activeRulesTab === 'rules') {
      const preset = getPreset();
      content.innerHTML = `
        <p class="info-callout">Aktives Preset: <strong>${escapeHtml(preset.label)}</strong> · Runden: <strong>${state.settings.totalRounds}</strong> · Karten/Runde: <strong>${state.settings.cardsPerRound}</strong></p>
        <table class="rules-table">
          <thead>
            <tr><th>Kategorie</th><th>Aktion</th><th>Punkte (Kalter Krieg)</th><th>Antike Mittelmeerwelt</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Normales Ausspielen</strong></td>
              <td>Korrekt eingeordnet (inkl. Chronologie)</td>
              <td><strong>+1</strong></td>
              <td><strong>+1</strong></td>
            </tr>
            <tr>
              <td><strong>Normales Ausspielen</strong></td>
              <td>Fehlversuch</td>
              <td><strong>−1</strong></td>
              <td><strong>−1</strong></td>
            </tr>
            <tr>
              <td><strong>Normales Ausspielen</strong></td>
              <td>Aussetzen</td>
              <td>0 (keine Karte abgezogen)</td>
              <td>0 (keine Karte abgezogen)</td>
            </tr>
            <tr>
              <td><strong>Zerstören / Angriff</strong></td>
              <td>Unbeanspruchte / allgemeine Karte</td>
              <td><strong>+1</strong></td>
              <td><strong>+1</strong></td>
            </tr>
            <tr>
              <td><strong>Zerstören / Angriff</strong></td>
              <td>Team-Karte eines Gegners zerstört<br /><span class="form-block-note">1. Punkt über „Normales Ausspielen“</span></td>
              <td><strong>+1</strong> Zusatzpkt / <strong>−1</strong> Gegner</td>
              <td><strong>+1</strong> Zusatzpkt / <strong>−1</strong> Gegner</td>
            </tr>
            <tr>
              <td><strong>Zerstören / Angriff</strong></td>
              <td>Fehlgeschlagener Angriff</td>
              <td><strong>−1</strong></td>
              <td><strong>−1</strong></td>
            </tr>
            <tr>
              <td><strong>Allianzen</strong></td>
              <td>Mit bis zu 2 fremden Karten</td>
              <td><strong>+1</strong> aktiv / <strong>+0,5</strong> je Partner-Karte</td>
              <td><strong>+1</strong> aktiv / <strong>+0,5</strong> je Partner-Karte</td>
            </tr>
            <tr>
              <td><strong>Allianzen</strong></td>
              <td>Selbst-Allianz</td>
              <td>Optional in Einstellungen (+1,5)</td>
              <td><strong>+1,5</strong> aktiv</td>
            </tr>
            <tr>
              <td><strong>Allianzen</strong></td>
              <td>Fehlgeschlagene Allianz</td>
              <td><strong>−1</strong></td>
              <td><strong>−1</strong></td>
            </tr>
            <tr>
              <td><strong>Rundenende</strong></td>
              <td>Nicht gespielte Restkarten</td>
              <td><strong>−0,5</strong> pro Restkarte</td>
              <td><strong>−0,5</strong> pro Restkarte</td>
            </tr>
            <tr>
              <td><strong>Spielende</strong></td>
              <td>Siegerbonus</td>
              <td><strong>+${formatHalfPts(state.settings.winnerBonusHalf, { unit: false })}</strong> für das führende Team</td>
              <td><strong>+${formatHalfPts(state.settings.winnerBonusHalf, { unit: false })}</strong> für das führende Team</td>
            </tr>
          </tbody>
        </table>
      `;
    } else if (activeRulesTab === 'deck') {
      const q = deckSearchQuery.trim().toLowerCase();
      const filtered = COLD_WAR_DECK.filter(
        (c) => !q || `${c.year} ${c.title} ${c.cat}`.toLowerCase().includes(q)
      );
      content.innerHTML = `
        <input
          type="search"
          class="input deck-search"
          id="rules-deck-search"
          placeholder="Nach Jahr, Ereignis oder Kategorie filtern..."
          value="${escapeHtml(deckSearchQuery)}"
        />
        <div class="deck-grid">
          ${filtered
            .map(
              (c) => `
              <div class="deck-card">
                <span class="deck-year">${escapeHtml(c.year)}</span>
                <span class="deck-title">${escapeHtml(c.title)}</span>
                <span class="deck-cat">${escapeHtml(c.cat)}</span>
              </div>
            `
            )
            .join('')}
        </div>
        ${filtered.length === 0 ? '<p class="form-block-note">Keine passenden Karten gefunden.</p>' : ''}
      `;
      const sInput = document.getElementById('rules-deck-search');
      if (sInput) {
        sInput.addEventListener('input', () => {
          deckSearchQuery = sInput.value;
          const pos = sInput.selectionStart;
          renderRulesModalContent();
          const newInput = document.getElementById('rules-deck-search');
          if (newInput) {
            newInput.focus();
            try { newInput.setSelectionRange(pos, pos); } catch {}
          }
        });
      }
    } else {
      content.innerHTML = `
        <div class="info-callout">
          <strong>Zeitmaschinen-Karte:</strong> Erlaubt es, die bisherige Chronologie zurückzusetzen und ein neues, früheres Datum als Anker der Runde einzutragen.
        </div>
        <div class="info-callout">
          <strong>Blanko-/Joker-Karte:</strong> Kann im Zugformular mit einem Häkchen vermerkt werden und taucht anschließend im Zug-Protokoll auf.
        </div>
      `;
    }
  }

  /* ---------- Modal: Einstellungen ---------- */
  function openSettingsModal() {
    document.getElementById('set-preset').value = state.presetId;
    document.getElementById('set-alliance-mode').value = state.settings.allianceMode;
    document.getElementById('set-total-rounds').value = state.settings.totalRounds;
    document.getElementById('set-cards-per-round').value = state.settings.cardsPerRound;
    document.getElementById('set-strategy-sec').value = state.settings.strategySec;
    document.getElementById('set-turn-sec').value = state.settings.turnSec;
    document.getElementById('set-winner-bonus-points').value = state.settings.winnerBonusHalf / 2;
    document.getElementById('set-winner-bonus-label').textContent = `Siegerbonus (+${formatHalfPts(state.settings.winnerBonusHalf, { unit: false })} Pkt) aktiv`;
    document.getElementById('set-tie-mode').value = state.settings.tieMode;
    document.getElementById('set-allow-self-alliance').checked = state.settings.allowSelfAlliance;
    document.getElementById('set-winner-bonus').checked = state.settings.winnerBonusEnabled;
    document.getElementById('set-auto-reset-timer').checked = state.settings.autoResetTurnTimer;
    document.getElementById('set-sound').checked = state.settings.soundEnabled;
    openModal('settings-modal');
  }

  function applyPresetDefaults(presetId) {
    const preset = PRESETS[presetId];
    if (!preset) return;
    state.presetId = presetId;
    state.settings.totalRounds = preset.totalRounds;
    state.settings.cardsPerRound = preset.cardsPerRound;
    state.settings.strategySec = preset.strategySec;
    state.settings.turnSec = preset.turnSec;
    state.settings.allowSelfAlliance = preset.allowSelfAlliance;
    if (state.screen === 'setup') {
      state.teams.forEach((t) => {
        t.cardsLeft = preset.cardsPerRound;
      });
    }
    resetTimer('strategy', true);
    resetTimer('turn', true);
    saveState();
  }

  /* ---------- JSON Export / Import / Reset ---------- */
  function exportJson() {
    const payload = {
      app: 'ChronoLog',
      exportedAt: new Date().toISOString(),
      state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `chronolog-spielstand-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Spielstand als JSON heruntergeladen.');
  }

  function triggerImportJson() {
    const input = document.getElementById('import-file-input');
    if (input) {
      input.value = '';
      input.click();
    }
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const importedState = parsed.state || parsed;
        if (!importedState || !Array.isArray(importedState.teams)) {
          throw new Error('Ungültiges Format');
        }
        pushUndoSnapshot();
        state = sanitizeState(importedState);
        expandedTeamId = null;
        draft = createEmptyDraft();
        resetTimer('strategy', true);
        resetTimer('turn', true);
        saveState();
        applyTheme();
        renderAll();
        closeModal('settings-modal');
        showToast('Spielstand erfolgreich importiert.');
      } catch {
        showToast('Import fehlgeschlagen: Ungültige JSON-Datei.');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  let resetArmedTimer = null;
  function resetToNewGame(triggerBtn) {
    if (triggerBtn && !triggerBtn.dataset.armed) {
      const originalHtml = triggerBtn.innerHTML;
      triggerBtn.dataset.armed = '1';
      triggerBtn.dataset.originalHtml = originalHtml;
      triggerBtn.textContent = 'Nochmal klicken zum Zurücksetzen';
      showToast('Klicke erneut auf „Neues Spiel“, um den Spielstand wirklich zurückzusetzen.');
      clearTimeout(resetArmedTimer);
      resetArmedTimer = setTimeout(() => {
        delete triggerBtn.dataset.armed;
        if (triggerBtn.dataset.originalHtml) {
          triggerBtn.innerHTML = triggerBtn.dataset.originalHtml;
          delete triggerBtn.dataset.originalHtml;
        }
      }, 4500);
      return;
    }
    if (triggerBtn) {
      clearTimeout(resetArmedTimer);
      delete triggerBtn.dataset.armed;
      if (triggerBtn.dataset.originalHtml) {
        triggerBtn.innerHTML = triggerBtn.dataset.originalHtml;
        delete triggerBtn.dataset.originalHtml;
      }
    }
    const keptTheme = state.theme;
    const keptSound = state.settings.soundEnabled;
    stopTimerInterval('strategy');
    stopTimerInterval('turn');
    state = createDefaultState();
    state.theme = keptTheme;
    state.settings.soundEnabled = keptSound;
    undoStack = [];
    expandedTeamId = null;
    draft = createEmptyDraft();
    resetTimer('strategy', true);
    resetTimer('turn', true);
    saveState();
    closeModal('settings-modal');
    closeModal('game-end-modal');
    applyTheme();
    renderAll();
    showToast('Neues Spiel vorbereitet.');
  }

  /* ---------- Autocomplete Datalist befüllen ---------- */
  function populateDeckDatalist() {
    const dl = document.getElementById('card-deck-datalist');
    if (!dl) return;
    dl.innerHTML = COLD_WAR_DECK.map(
      (c) => `<option value="${escapeHtml(`${c.year} – ${c.title}`)}">${escapeHtml(c.cat)}</option>`
    ).join('');
  }

  /* ---------- Komplettes Rendering ---------- */
  function renderAll() {
    renderHeader();
    if (state.screen === 'setup') {
      renderSetupView();
    } else {
      renderDashboardTeams();
      renderLog();
    }
  }

  /* ---------- Event-Registrierung ---------- */
  function initEvents() {
    // Setup Preset-Auswahl
    document.querySelectorAll('#setup-preset-grid .preset-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyPresetDefaults(btn.dataset.preset);
        renderAll();
      });
    });

    document.getElementById('setup-add-team').addEventListener('click', addNewTeam);
    document.getElementById('modal-add-team').addEventListener('click', addNewTeam);

    document.getElementById('setup-rounds').addEventListener('change', (e) => {
      state.settings.totalRounds = clamp(e.target.value, 1, 10);
      e.target.value = state.settings.totalRounds;
      saveState();
    });

    document.getElementById('setup-cards').addEventListener('change', (e) => {
      const c = clamp(e.target.value, 1, 10);
      state.settings.cardsPerRound = c;
      e.target.value = c;
      state.teams.forEach((t) => {
        t.cardsLeft = c;
      });
      saveState();
    });

    document.getElementById('setup-import-btn').addEventListener('click', triggerImportJson);

    document.getElementById('setup-start-btn').addEventListener('click', () => {
      if (state.teams.length === 0) {
        addNewTeam();
      }
      state.screen = 'game';
      state.round = 1;
      state.winnerBonusApplied = false;
      state.teams.forEach((t) => {
        t.cardsLeft = state.settings.cardsPerRound;
      });
      resetTimer('strategy', true);
      resetTimer('turn', true);
      saveState();
      renderAll();
      showToast('Spiel gestartet! Klicke ein Team an, um den ersten Zug einzugeben.');
    });

    // Header Actions
    document.getElementById('btn-undo').addEventListener('click', performUndo);
    document.getElementById('btn-end-round').addEventListener('click', openRoundEndModal);
    document.getElementById('btn-confirm-round-end').addEventListener('click', confirmRoundEnd);
    document.getElementById('btn-evaluate').addEventListener('click', openGameEndModal);
    document.getElementById('btn-apply-winner-bonus').addEventListener('click', applyWinnerBonus);
    document.getElementById('btn-eval-export').addEventListener('click', exportJson);
    document.getElementById('btn-eval-new-game').addEventListener('click', (e) => resetToNewGame(e.currentTarget));

    document.getElementById('btn-open-teams').addEventListener('click', () => {
      renderTeamEditorList('modal-team-list', false);
      openModal('teams-modal');
    });

    document.getElementById('btn-open-rules').addEventListener('click', () => {
      renderRulesModalContent();
      openModal('rules-modal');
    });

    document.querySelectorAll('[data-rules-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRulesTab = btn.dataset.rulesTab;
        renderRulesModalContent();
      });
    });

    document.getElementById('btn-open-settings').addEventListener('click', openSettingsModal);

    document.getElementById('btn-toggle-theme').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      saveState();
    });

    document.getElementById('btn-toggle-sound').addEventListener('click', () => {
      state.settings.soundEnabled = !state.settings.soundEnabled;
      applyTheme();
      saveState();
      showToast(state.settings.soundEnabled ? 'Timer-Signalton aktiviert.' : 'Timer-Signalton stummgeschaltet.');
    });

    // Timers
    document.getElementById('strategy-timer-toggle').addEventListener('click', () => toggleTimer('strategy'));
    document.getElementById('strategy-timer-reset').addEventListener('click', () => resetTimer('strategy'));
    document.getElementById('turn-timer-toggle').addEventListener('click', () => toggleTimer('turn'));
    document.getElementById('turn-timer-reset').addEventListener('click', () => resetTimer('turn'));

    // Chronologie-Anker (nur Jahreszahl)
    const chronoInput = document.getElementById('chrono-anchor-input');
    chronoInput.addEventListener('input', () => {
      state.chronoAnchor = normalizeYearString(chronoInput.value);
      saveState();
    });
    document.getElementById('chrono-clear-btn').addEventListener('click', () => {
      state.chronoAnchor = '';
      state.chronoTimeMachineActive = false;
      chronoInput.value = '';
      saveState();
      renderHeader();
    });

    // Settings Inputs
    document.getElementById('set-preset').addEventListener('change', (e) => {
      applyPresetDefaults(e.target.value);
      openSettingsModal();
      renderAll();
    });
    document.getElementById('set-alliance-mode').addEventListener('change', (e) => {
      state.settings.allianceMode = e.target.value === 'per_card' ? 'per_card' : 'per_turn';
      saveState();
      renderAll();
    });
    document.getElementById('set-total-rounds').addEventListener('change', (e) => {
      state.settings.totalRounds = clamp(e.target.value, 1, 10);
      e.target.value = state.settings.totalRounds;
      if (state.round > state.settings.totalRounds) state.round = state.settings.totalRounds;
      saveState();
      renderAll();
    });
    document.getElementById('set-cards-per-round').addEventListener('change', (e) => {
      const nextMax = clamp(e.target.value, 1, 10);
      state.settings.cardsPerRound = nextMax;
      e.target.value = nextMax;
      state.teams.forEach((t) => {
        if (t.cardsLeft > nextMax) t.cardsLeft = nextMax;
      });
      saveState();
      renderAll();
    });
    document.getElementById('set-strategy-sec').addEventListener('change', (e) => {
      state.settings.strategySec = clamp(e.target.value, 10, 3600);
      e.target.value = state.settings.strategySec;
      resetTimer('strategy', true);
      saveState();
    });
    document.getElementById('set-turn-sec').addEventListener('change', (e) => {
      state.settings.turnSec = clamp(e.target.value, 10, 1800);
      e.target.value = state.settings.turnSec;
      resetTimer('turn', true);
      saveState();
    });
    document.getElementById('set-winner-bonus-points').addEventListener('change', (e) => {
      const val = clamp(Math.round(Number(e.target.value) * 2), 0, 100);
      state.settings.winnerBonusHalf = val;
      e.target.value = val / 2;
      document.getElementById('set-winner-bonus-label').textContent = `Siegerbonus (+${formatHalfPts(val, { unit: false })} Pkt) aktiv`;
      saveState();
      renderAll();
    });
    document.getElementById('set-tie-mode').addEventListener('change', (e) => {
      state.settings.tieMode = ['all', 'split', 'none'].includes(e.target.value) ? e.target.value : 'all';
      saveState();
    });
    document.getElementById('set-allow-self-alliance').addEventListener('change', (e) => {
      state.settings.allowSelfAlliance = e.target.checked;
      if (!state.settings.allowSelfAlliance && draft.alliance === 'self') {
        draft.alliance = 'none';
      }
      saveState();
      renderDashboardTeams();
    });
    document.getElementById('set-winner-bonus').addEventListener('change', (e) => {
      state.settings.winnerBonusEnabled = e.target.checked;
      saveState();
    });
    document.getElementById('set-auto-reset-timer').addEventListener('change', (e) => {
      state.settings.autoResetTurnTimer = e.target.checked;
      saveState();
    });
    document.getElementById('set-sound').addEventListener('change', (e) => {
      state.settings.soundEnabled = e.target.checked;
      applyTheme();
      saveState();
    });

    document.getElementById('btn-export-json').addEventListener('click', exportJson);
    document.getElementById('btn-import-json').addEventListener('click', triggerImportJson);
    document.getElementById('btn-test-sound').addEventListener('click', () => {
      const prev = state.settings.soundEnabled;
      state.settings.soundEnabled = true;
      playTimerBeep();
      state.settings.soundEnabled = prev;
    });
    document.getElementById('btn-reset-game').addEventListener('click', (e) => resetToNewGame(e.currentTarget));

    document.getElementById('import-file-input').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      handleImportFile(file);
    });

    // Modals schließen (Button, Hintergrund, Escape)
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeModal(btn.dataset.closeModal);
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          backdrop.classList.add('hidden');
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      }
    });
  }

  /* ---------- Start ---------- */
  function init() {
    loadState();
    populateDeckDatalist();
    applyTheme();
    initEvents();
    renderAll();

    // Sicher speichern, falls der Tab/Browser unerwartet geschlossen wird
    window.addEventListener('beforeunload', saveState);
    window.addEventListener('pagehide', saveState);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveState();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
