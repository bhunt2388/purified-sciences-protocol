import { useState, useEffect, useCallback, useMemo } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { supabase } from '../lib/supabase';
import { getSuggestion } from '../data/protocolSuggestions';
import posthog from '../lib/posthog';

const DAY_KEY_MAP = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const TIME_SLOTS = {
  morning:   { label: 'Morning',   time24: '08:00' },
  midday:    { label: 'Midday',    time24: '10:30' },
  afternoon: { label: 'Afternoon', time24: '14:00' },
  evening:   { label: 'Evening',   time24: '18:00' },
  bedtime:   { label: 'Bedtime',   time24: '21:30' },
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
function formatDate() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}
function getDisplayName(email) { return email ? email.split('@')[0] : ''; }
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1));
  d.setHours(0,0,0,0);
  return d;
}
function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Returns ISO string for start of today (midnight local → UTC)
function todayStartISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
// Returns ISO string for start of tomorrow
function tomorrowStartISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return d.toISOString();
}

export default function Today({ user, session }) {
  const [activeProtocol, setActiveProtocol] = useState(null);
  const [compounds, setCompounds]           = useState([]);
  const [allCompounds, setAllCompounds]     = useState([]);
  const [doseLogs, setDoseLogs]             = useState([]);
  const [allLogs, setAllLogs]               = useState([]);
  const [schedule, setSchedule]             = useState([]);
  const [logModalOpen, setLogModalOpen]     = useState(false);
  const [selectedDose, setSelectedDose]     = useState(null);
  const [logNotes, setLogNotes]             = useState('');
  const [logging, setLogging]               = useState(false);
  const [streak, setStreak]                 = useState(0);
  const [adherence, setAdherence]           = useState(0);

  // ── Reconstitution Guide state ────────────────────────────────────────────
  const [reconGuideOpen, setReconGuideOpen]     = useState(false);

  // ── Benefits & Timeline state ─────────────────────────────────────────────
  const [benefitsOpen, setBenefitsOpen]         = useState(false);

  // ── Manual dose log state ──────────────────────────────────────────────────
  const [manualModalOpen, setManualModalOpen]   = useState(false);
  const [manualCompound, setManualCompound]     = useState('');
  const [manualDoseAmount, setManualDoseAmount] = useState('');
  const [manualUnit, setManualUnit]             = useState('mcg');
  const [manualNotes, setManualNotes]           = useState('');
  const [manualLogging, setManualLogging]       = useState(false);

  const userId  = session?.user?.id;
  const email   = session?.user?.email;
  const today   = new Date();
  const todayKey = DAY_KEY_MAP[today.getDay()]; // e.g. 'mon'

  const fetchData = useCallback(async () => {
    if (!userId) return;

    const { data: protocol } = await supabase
      .from('protocols')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .single();

    if (!protocol) {
      setActiveProtocol(null); setCompounds([]); setAllCompounds([]); setSchedule([]);
      return;
    }
    setActiveProtocol(protocol);

    const { data: protocolCompounds } = await supabase
      .from('protocol_compounds')
      .select('*')
      .eq('protocol_id', protocol.id);

    // Filter compounds scheduled for today's day of week
    const todayComps = (protocolCompounds || []).filter(pc => {
      if (!pc.days) return true; // no day restriction = every day
      try {
        const days = typeof pc.days === 'string' ? JSON.parse(pc.days) : pc.days;
        return days[todayKey] === true;
      } catch { return true; }
    });

    setCompounds(todayComps);

    // Store ALL protocol compounds (deduplicated by compound_name) for the Reconstitution Guide
    const seen = new Set();
    const deduped = (protocolCompounds || []).filter(pc => {
      const key = (pc.compound_name || '').toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setAllCompounds(deduped);

    // Fetch today's logs using logged_at range (no logged_date column)
    const { data: todayLogs } = await supabase
      .from('dose_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('logged_at', todayStartISO())
      .lt('logged_at', tomorrowStartISO());

    const { data: logs } = await supabase
      .from('dose_logs')
      .select('*')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })
      .limit(500);

    setDoseLogs(todayLogs || []);
    setAllLogs(logs || []);
    setSchedule(buildSchedule(todayComps, todayLogs || []));
    calculateStreak(userId, logs || []);
    calculateAdherence(userId, todayComps, todayLogs || []);
  }, [userId, todayKey]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Build today's schedule: one entry per compound per dose-time slot ───────
  function buildSchedule(comps, logs) {
    const items = [];
    comps.forEach((pc) => {
      // Determine which time slots this compound uses today.
      // New: dose_times is an array of objects [{id, label, time}, ...]
      // Legacy: single pc.slot string
      let slots = [];
      if (pc.dose_times) {
        const dt = typeof pc.dose_times === 'string' ? JSON.parse(pc.dose_times) : pc.dose_times;
        if (Array.isArray(dt) && dt.length > 0) {
          // dt may be strings ["morning"] or objects [{id:"morning",...}]
          slots = dt.map(t => (typeof t === 'object' ? t.id : t));
        }
      }
      if (slots.length === 0) {
        slots = [pc.slot || 'morning'];
      }

      slots.forEach(slotId => {
        const slotInfo = TIME_SLOTS[slotId] || TIME_SLOTS['morning'];
        const time24 = slotInfo.time24;
        const slotLabel = slotInfo.label;
        // A slot is logged only if there's a log matching BOTH this compound AND this slot key
        const isLogged = logs.some(
          l => l.protocol_compound_id === pc.id && (l.scheduled_slot === slotId)
        );
        // Also accept legacy logs (no scheduled_slot) for compounds with only one slot
        const isLoggedLegacy = slots.length === 1 && logs.some(
          l => l.protocol_compound_id === pc.id && !l.scheduled_slot
        );
        // Only include unlogged doses — they disappear from the list once logged
        if (!(isLogged || isLoggedLegacy)) {
          items.push({
            id: `${pc.id}:${slotId}`,   // unique key per slot instance
            compoundName: pc.compound_name || 'Unknown',
            dose: pc.dose_amount,
            unit: pc.dose_unit || 'mcg',
            time: time24,
            slotLabel,
            slotKey: slotId,
            route: pc.route || 'SubQ',
            logged: false,
            protocolCompoundId: pc.id,
            isMultiDose: slots.length > 1,
          });
        }
      });
    });
    items.sort((a, b) => a.time.localeCompare(b.time));
    return items;
  }

  function calculateStreak(uid, logs) {
    const uniqueDates = [...new Set(logs.map(l => l.logged_at?.split('T')[0]))].sort().reverse();
    let count = 0;
    for (let i = 0; i < uniqueDates.length; i++) {
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);
      if (uniqueDates[i] === expected.toISOString().split('T')[0]) count++;
      else break;
    }
    setStreak(count);
  }

  function calculateAdherence(uid, comps, todayLogs) {
    if (!comps.length) { setAdherence(0); return; }
    const pct = Math.min(100, Math.round((todayLogs.length / comps.length) * 100));
    setAdherence(pct);
  }

  // ── Log a scheduled dose ───────────────────────────────────────────────────
  async function confirmLog() {
    if (!selectedDose || !userId) return;
    setLogging(true);
    const { error } = await supabase.from('dose_logs').insert({
      user_id: userId,
      protocol_compound_id: selectedDose.protocolCompoundId,
      compound_name: selectedDose.compoundName,
      dose_amount: selectedDose.dose || 0,
      dose_unit: selectedDose.unit,
      notes: logNotes || null,
      logged_at: new Date().toISOString(),
      scheduled_slot: selectedDose.slotKey || null,  // tracks which slot was logged
    });
    if (!error) {
      posthog.capture('dose_logged', {
        compound_name: selectedDose.compoundName,
        dose_amount: selectedDose.dose || 0,
        dose_unit: selectedDose.unit,
        scheduled_slot: selectedDose.slotKey || null,
        is_manual: false,
      });
      setLogModalOpen(false);
      fetchData();
    }
    else console.error('Log error:', error);
    setLogging(false);
  }

  // ── Log a manual dose ──────────────────────────────────────────────────────
  async function confirmManualLog() {
    if (!manualCompound || !manualDoseAmount || !userId) return;
    setManualLogging(true);

    // Find the protocol_compound_id for selected compound id (from allCompounds)
    const matchedComp = allCompounds.find(c => c.id === manualCompound);

    const { error } = await supabase.from('dose_logs').insert({
      user_id: userId,
      protocol_compound_id: matchedComp?.id ?? allCompounds[0]?.id ?? '00000000-0000-0000-0000-000000000000',
      compound_name: matchedComp?.compound_name ?? manualCompound,
      dose_amount: parseFloat(manualDoseAmount) || 0,
      dose_unit: manualUnit,
      notes: manualNotes || null,
      logged_at: new Date().toISOString(),
    });

    if (!error) {
      posthog.capture('dose_logged', {
        compound_name: matchedComp?.compound_name ?? manualCompound,
        dose_amount: parseFloat(manualDoseAmount) || 0,
        dose_unit: manualUnit,
        scheduled_slot: null,
        is_manual: true,
      });
      setManualModalOpen(false);
      setManualCompound('');
      setManualDoseAmount('');
      setManualUnit('mcg');
      setManualNotes('');
      fetchData();
    } else {
      console.error('Manual log error:', error);
    }
    setManualLogging(false);
  }

  function openManualModal() {
    posthog.capture('manual_dose_opened');
    // Pre-select first compound if available
    if (allCompounds.length > 0 && !manualCompound) {
      setManualCompound(allCompounds[0].id || '');
      setManualUnit(allCompounds[0].dose_unit || 'mcg');
    }
    setManualModalOpen(true);
  }

  // ── Parse reconstitution string into structured parts ──────────────────────
  // Input e.g.: "Add 2mL BAC water to 5mg vial → 2.5mg/mL (0.1–0.2mL per dose)"
  // Returns { bacWater, concentration, full } or null
  function parseRecon(reconStr) {
    if (!reconStr) return null;
    const full = reconStr;
    // Extract BAC water volume: "Add XmL BAC water"
    const bacMatch = full.match(/Add\s+([\d.]+)\s*mL\s+BAC\s+water/i);
    // Extract concentration: "→ Xmg/mL" or "→ Xmcg/mL"
    const concMatch = full.match(/→\s*([\d.,]+\s*[a-z]+\/mL)/i);
    return {
      bacWater: bacMatch ? `${bacMatch[1]}mL` : null,
      concentration: concMatch ? concMatch[1].trim() : null,
      full,
    };
  }

  // ── Insights data ───────────────────────────────────────────────────────────
  const weekStart = getWeekStart(today);

  const weeklyAdherence = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(weekStart);
      day.setDate(day.getDate() + i);
      const dayLogs = allLogs.filter(l => isSameDay(new Date(l.logged_at), day));
      days.push({ day, logged: dayLogs.length });
    }
    return days;
  }, [allLogs, weekStart]);

  const overallWeekAdherence = useMemo(() => {
    const total = weeklyAdherence.reduce((s, d) => s + d.logged, 0);
    const expected = compounds.length * 7 || 1;
    return Math.min(100, Math.round((total / expected) * 100));
  }, [weeklyAdherence, compounds]);

  const streakDots = useMemo(() => {
    const dots = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dayLogs = allLogs.filter(l => isSameDay(new Date(l.logged_at), d));
      dots.push({ date: d, status: dayLogs.length > 0 ? 'full' : 'missed' });
    }
    return dots;
  }, [allLogs]);

  // Total doses scheduled today (logged + unlogged)
  const totalScheduledToday = compounds.length;
  const loggedTodayCount    = doseLogs.length;

  const nextDose = schedule[0]; // schedule only has unlogged items now

  // ── Styles ──────────────────────────────────────────────────────────────────
  const s = {
    container:   { padding: '20px 16px 24px', background: '#060F1A', fontFamily: 'Inter, sans-serif', color: '#E6EDF3' },
    greeting:    { fontSize: 20, fontWeight: 700, margin: 0 },
    date:        { fontSize: 13, color: '#4A6A8A', marginTop: 4, marginBottom: 20 },
    card:        { background: '#0B1929', borderRadius: 14, padding: '18px 16px', border: '1px solid rgba(255,255,255,0.06)', marginBottom: 16 },
    cardLabel:   { fontSize: 11, color: '#4A6A8A', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 10 },
    sectionTitle:{ fontSize: 15, fontWeight: 700, margin: '0 0 14px' },
    divider:     { height: 1, background: 'rgba(255,255,255,0.06)', margin: '24px 0 20px' },
    logBtn:      { marginTop: 14, width: '100%', padding: '12px', background: '#027fff', border: 'none', borderRadius: 10, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
    scheduleRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' },
    statusDot:   { width: 22, height: 22, borderRadius: '50%', border: '2px solid #4A6A8A', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    statsRow:    { display: 'flex', gap: 12, marginBottom: 16 },
    statCard:    { flex: 1, background: '#0B1929', borderRadius: 14, padding: '16px', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' },
    statVal:     { fontSize: 24, fontWeight: 700 },
    statLabel:   { fontSize: 11, color: '#4A6A8A', marginTop: 4 },
    ctaCard:     { background: '#0B1929', borderRadius: 14, padding: '24px 16px', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center', marginBottom: 16 },
    barChart:    { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: 80, gap: 6, marginBottom: 8 },
    barWrapper:  { display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, gap: 6 },
    barLabel:    { fontSize: 10, color: '#4A6A8A', fontWeight: 600 },
    dotGrid:     { display: 'flex', flexWrap: 'wrap', gap: 5 },
    dot:         (status) => ({ width: 13, height: 13, borderRadius: '50%', background: status === 'full' ? '#00E7C3' : 'rgba(255,255,255,0.06)' }),
    insightCard: { background: '#0B1929', borderRadius: 14, padding: '16px', border: '1px solid rgba(0,231,195,0.3)', marginBottom: 16 },
    manualBtn:   { width: '100%', padding: '12px', background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, color: '#E6EDF3', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 },
    inputStyle:  { width: '100%', background: '#060F1A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#E6EDF3', padding: '10px 12px', fontSize: 14, fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box' },
    selectStyle: { width: '100%', background: '#060F1A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#E6EDF3', padding: '10px 12px', fontSize: 14, fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box', appearance: 'none' },
    fieldLabel:  { fontSize: 11, color: '#4A6A8A', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 6, display: 'block' },
  };

  const modalStyles = {
    overlay:  { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
    content:  { background: '#0B1929', borderRadius: 16, padding: '24px 20px', width: '90%', maxWidth: 340, color: '#E6EDF3', fontFamily: 'Inter, sans-serif', border: '1px solid rgba(255,255,255,0.06)' },
    textarea: { width: '100%', minHeight: 70, background: '#060F1A', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, color: '#E6EDF3', padding: '10px 12px', fontSize: 14, fontFamily: 'Inter, sans-serif', resize: 'vertical', outline: 'none', marginTop: 12, boxSizing: 'border-box' },
  };

  const ringR   = 54;
  const ringC   = 2 * Math.PI * ringR;
  const ringOff = ringC - (overallWeekAdherence / 100) * ringC;

  return (
    <div style={s.container}>
      <h1 style={s.greeting}>{getGreeting()}, {getDisplayName(email)}</h1>
      <p style={s.date}>{formatDate()}</p>

      {/* ── Stats row ─────────────────────────────────────────────────────── */}
      <div style={s.statsRow}>
        <div style={s.statCard}>
          <div style={s.statVal}>
            <span style={{ color: '#FF4757' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#FF4757" stroke="none" style={{ verticalAlign: 'middle', marginRight: 3 }}><path d="M12 23c-1 0-8-5.5-8-12.5C4 5.5 7.5 2 12 2s8 3.5 8 8.5c0 7-7 12.5-8 12.5z"/></svg>
            </span>
            {streak}
          </div>
          <div style={s.statLabel}>Day Streak</div>
        </div>
        <div style={s.statCard}>
          <div style={s.statVal}>{adherence}%</div>
          <div style={s.statLabel}>Today</div>
        </div>
      </div>

      {/* ── No protocol ───────────────────────────────────────────────────── */}
      {!activeProtocol ? (
        <div style={s.ctaCard}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#027fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12 }}>
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
          <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>No active protocol</p>
          <p style={{ fontSize: 13, color: '#4A6A8A' }}>Go to Protocol tab to build your stack.</p>
        </div>
      ) : (
        <>
          {/* Protocol name badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#00E7C3' }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#00E7C3' }}>{activeProtocol.name}</span>
            <span style={{ fontSize: 11, color: '#4A6A8A', marginLeft: 'auto' }}>
              {loggedTodayCount}/{totalScheduledToday} dosed today
            </span>
          </div>

          {/* ── Next dose card ─────────────────────────────────────────────── */}
          <div style={s.card}>
            <div style={s.cardLabel}>Next Dose</div>
            {nextDose ? (
              <>
                <p style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>{nextDose.compoundName}</p>
                <p style={{ fontSize: 13, color: '#4A6A8A', marginTop: 4 }}>
                  {nextDose.dose} {nextDose.unit} · {nextDose.slotLabel} · {nextDose.route}
                </p>
                <button style={s.logBtn} onClick={() => { setSelectedDose(nextDose); setLogNotes(''); setLogModalOpen(true); }}>
                  LOG NOW
                </button>
              </>
            ) : (
              <p style={{ color: '#00E7C3', fontSize: 14, fontWeight: 600 }}>All doses logged for today! ✓</p>
            )}
          </div>

          {/* ── Daily schedule ─────────────────────────────────────────────── */}
          <div style={s.card}>
            <div style={s.cardLabel}>Remaining Today</div>
            {schedule.length === 0 ? (
              <p style={{ fontSize: 13, color: '#00E7C3', fontWeight: 600 }}>
                {totalScheduledToday > 0
                  ? 'All doses logged for today! ✓'
                  : `No doses scheduled for ${todayKey.charAt(0).toUpperCase() + todayKey.slice(1)}.`}
              </p>
            ) : (
              schedule.map((dose, i) => (
                <div
                  key={`${dose.id}-${i}`}
                  style={s.scheduleRow}
                  onClick={() => { setSelectedDose(dose); setLogNotes(''); setLogModalOpen(true); }}
                >
                  <div style={s.statusDot} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{dose.compoundName}</div>
                    <div style={{ fontSize: 12, color: '#4A6A8A' }}>{dose.dose} {dose.unit} · {dose.route}</div>
                  </div>
                  <div style={{ fontSize: 12, color: '#4A6A8A', fontWeight: 500, textAlign: 'right' }}>
                    <div>{dose.slotLabel}</div>
                    <div style={{ fontSize: 11 }}>{dose.time}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ── Manual Dose Log button ─────────────────────────────────────── */}
          <button style={s.manualBtn} onClick={openManualModal}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Log Manual Dose
          </button>

          {/* ── Reconstitution Guide ───────────────────────────────────────── */}
          <div style={{ marginTop: 12 }}>
            {/* Collapsible header row */}
            <button
              style={{
                ...s.manualBtn,
                justifyContent: 'space-between',
                border: reconGuideOpen ? '1px solid rgba(0,231,195,0.35)' : '1px solid rgba(255,255,255,0.12)',
                borderRadius: reconGuideOpen ? '10px 10px 0 0' : 10,
                background: reconGuideOpen ? 'rgba(0,231,195,0.06)' : 'transparent',
                color: reconGuideOpen ? '#00E7C3' : '#E6EDF3',
              }}
              onClick={() => {
                if (!reconGuideOpen) posthog.capture('recon_guide_opened');
                setReconGuideOpen(o => !o);
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16 }}>🧪</span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>Reconstitution Guide</span>
              </span>
              <svg
                width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                style={{ transition: 'transform 0.25s', transform: reconGuideOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
              >
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            {/* Expanded content */}
            {reconGuideOpen && (
              <div style={{
                background: '#0B1929',
                border: '1px solid rgba(0,231,195,0.35)',
                borderTop: 'none',
                borderRadius: '0 0 10px 10px',
                padding: '12px 14px 14px',
              }}>
                {allCompounds.map((pc, idx) => {
                  const suggestion = getSuggestion(pc.compound_name);
                  const recon = suggestion ? parseRecon(suggestion.reconstitution) : null;
                  const isLast = idx === allCompounds.length - 1;

                  return (
                    <div
                      key={pc.id}
                      style={{
                        background: '#060F1A',
                        borderRadius: 10,
                        padding: '12px 14px',
                        marginBottom: isLast ? 0 : 10,
                        border: '1px solid rgba(255,255,255,0.05)',
                      }}
                    >
                      {/* Compound name + dose */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#E6EDF3' }}>
                          {pc.compound_name || 'Unknown'}
                        </span>
                        <span style={{ fontSize: 12, color: '#00E7C3', fontWeight: 600, marginLeft: 8, flexShrink: 0 }}>
                          {pc.dose_amount} {pc.dose_unit || 'mcg'}
                        </span>
                      </div>

                      {recon ? (
                        <>
                          {/* Visual formula pill */}
                          <div style={{
                            background: 'rgba(0,231,195,0.08)',
                            border: '1px solid rgba(0,231,195,0.2)',
                            borderRadius: 8,
                            padding: '8px 12px',
                            marginBottom: 8,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            flexWrap: 'wrap',
                          }}>
                            <span style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 500 }}>Add</span>
                            <span style={{ fontSize: 13, fontWeight: 700, color: '#00E7C3' }}>
                              {recon.bacWater || '—'}
                            </span>
                            <span style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 500 }}>BAC Water</span>
                            <span style={{ fontSize: 13, color: '#4A6A8A', margin: '0 2px' }}>→</span>
                            <span style={{ fontSize: 13, fontWeight: 700, color: '#00E7C3' }}>
                              {recon.concentration || '—'}
                            </span>
                          </div>

                          {/* Full instructions in smaller text */}
                          <div style={{ fontSize: 11, color: '#4A6A8A', lineHeight: 1.5, marginBottom: 6 }}>
                            {recon.full}
                          </div>
                        </>
                      ) : (
                        <div style={{
                          fontSize: 12,
                          color: '#4A6A8A',
                          fontStyle: 'italic',
                          marginBottom: 6,
                        }}>
                          See product label
                        </div>
                      )}

                      {/* Storage note */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                        <span style={{ fontSize: 11 }}>❄️</span>
                        <span style={{ fontSize: 11, color: '#4A6A8A' }}>
                          Refrigerate, use within 25–30 days
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Benefits & Timeline ───────────────────────────────────────── */}
          <div style={{ marginTop: 8 }}>
            {/* Collapsible header row */}
            <button
              style={{
                ...s.manualBtn,
                justifyContent: 'space-between',
                border: benefitsOpen ? '1px solid rgba(0,231,195,0.35)' : '1px solid rgba(255,255,255,0.12)',
                borderRadius: benefitsOpen ? '10px 10px 0 0' : 10,
                background: benefitsOpen ? 'rgba(0,231,195,0.06)' : 'transparent',
                color: benefitsOpen ? '#00E7C3' : '#E6EDF3',
              }}
              onClick={() => {
                if (!benefitsOpen) posthog.capture('benefits_guide_opened');
                setBenefitsOpen(o => !o);
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16 }}>📈</span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>Benefits &amp; Timeline</span>
              </span>
              <svg
                width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                style={{ transition: 'transform 0.25s', transform: benefitsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
              >
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            {/* Expanded content */}
            {benefitsOpen && (
              <div style={{
                background: '#0B1929',
                border: '1px solid rgba(0,231,195,0.35)',
                borderTop: 'none',
                borderRadius: '0 0 10px 10px',
                padding: '12px 14px 14px',
              }}>
                {allCompounds.map((pc, idx) => {
                  const suggestion = getSuggestion(pc.compound_name);
                  if (!suggestion || (!suggestion.benefits?.length && !suggestion.timeline?.length)) return null;
                  const isLast = idx === allCompounds.length - 1;
                  return (
                    <div
                      key={pc.id}
                      style={{
                        background: '#060F1A',
                        borderRadius: 10,
                        padding: '12px 14px',
                        marginBottom: isLast ? 0 : 10,
                        border: '1px solid rgba(255,255,255,0.05)',
                      }}
                    >
                      {/* Compound name + dose */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#E6EDF3' }}>
                          {pc.compound_name || 'Unknown'}
                        </span>
                        <span style={{ fontSize: 12, color: '#00E7C3', fontWeight: 600, marginLeft: 8, flexShrink: 0 }}>
                          {pc.dose_amount} {pc.dose_unit || 'mcg'}
                        </span>
                      </div>

                      {/* Benefits */}
                      {suggestion.benefits && suggestion.benefits.length > 0 && (
                        <>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#4A6A8A', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>
                            Key Benefits
                          </div>
                          {suggestion.benefits.map((b, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 7, marginBottom: 5 }}>
                              <span style={{ color: '#00E7C3', fontSize: 14, lineHeight: 1.3, flexShrink: 0 }}>·</span>
                              <span style={{ fontSize: 13, color: '#C8D8E8', lineHeight: 1.45 }}>{b}</span>
                            </div>
                          ))}
                        </>
                      )}

                      {/* Timeline */}
                      {suggestion.timeline && suggestion.timeline.length > 0 && (
                        <>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#4A6A8A', textTransform: 'uppercase', letterSpacing: 0.8, margin: '10px 0 6px' }}>
                            Timeline
                          </div>
                          {suggestion.timeline.map((t, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 7 }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#027fff', width: 60, flexShrink: 0, paddingTop: 1 }}>
                                Wk {t.week}
                              </span>
                              <span style={{ fontSize: 12, color: '#8A9BAD', lineHeight: 1.4 }}>{t.expect}</span>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* ── AI Insight card ────────────────────────────────────────────────── */}
      <div style={{ ...s.insightCard, marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00E7C3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#00E7C3', textTransform: 'uppercase', letterSpacing: '1px' }}>AI Insight</span>
        </div>
        <p style={{ fontSize: 13, color: '#E6EDF3', lineHeight: 1.5, margin: 0 }}>
          Stay consistent with your protocol. Research shows regular subcutaneous administration yields the best outcomes.
        </p>
      </div>

      {/* ════════════════ INSIGHTS SECTION ════════════════════════════════════ */}
      <div style={s.divider} />
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 16px' }}>Insights</h2>

      {allLogs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: '#4A6A8A', fontSize: 13 }}>
          Start logging doses to see insights
        </div>
      ) : (
        <>
          {/* Weekly adherence ring + bar chart side by side */}
          <div style={{ ...s.card, display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ position: 'relative', width: 100, height: 100, flexShrink: 0 }}>
              <svg width="100" height="100" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={ringR} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10"/>
                <circle cx="60" cy="60" r={ringR} fill="none" stroke="#00E7C3" strokeWidth="10"
                  strokeLinecap="round" strokeDasharray={ringC} strokeDashoffset={ringOff}
                  transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{overallWeekAdherence}%</span>
                <span style={{ fontSize: 9, color: '#4A6A8A' }}>This Week</span>
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Daily Doses</div>
              <div style={s.barChart}>
                {weeklyAdherence.map((d, i) => {
                  const isToday = isSameDay(d.day, today);
                  const h = Math.max(d.logged * 20, 4);
                  return (
                    <div key={i} style={s.barWrapper}>
                      <div style={{ width: '100%', height: h, maxHeight: 60, borderRadius: 3, background: isToday ? '#00E7C3' : '#027fff', minHeight: 4 }} />
                      <span style={{ ...s.barLabel, color: isToday ? '#00E7C3' : '#4A6A8A' }}>{DAY_LABELS[i]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Stats grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
            {[
              { val: allLogs.length, label: 'Total Logged', color: '#027fff' },
              { val: streak, label: 'Day Streak', color: '#FF4757' },
              { val: `${adherence}%`, label: 'Today', color: '#00E7C3' },
              { val: `${overallWeekAdherence}%`, label: 'This Week', color: '#FFD93D' },
            ].map(stat => (
              <div key={stat.label} style={{ background: '#0B1929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '14px 12px', textAlign: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: stat.color, marginBottom: 4 }}>{stat.val}</div>
                <div style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 600 }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* 30-day dot grid */}
          <div style={s.card}>
            <div style={s.sectionTitle}>Last 30 Days</div>
            <div style={s.dotGrid}>
              {streakDots.map((dot, i) => (
                <div key={i} style={s.dot(dot.status)} title={dot.date.toLocaleDateString()} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#00E7C3' }} />
                <span style={{ fontSize: 11, color: '#4A6A8A' }}>Dosed</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
                <span style={{ fontSize: 11, color: '#4A6A8A' }}>Missed</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── Scheduled dose log modal ───────────────────────────────────────── */}
      <Dialog.Root open={logModalOpen} onOpenChange={setLogModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={modalStyles.overlay}>
            <Dialog.Content style={modalStyles.content}>
              <Dialog.Title style={{ fontSize: 18, fontWeight: 700, margin: '0 0 4px' }}>Log Dose</Dialog.Title>
              {selectedDose && (
                <>
                  <p style={{ fontSize: 15, fontWeight: 600, margin: '12px 0 2px' }}>{selectedDose.compoundName}</p>
                  <p style={{ fontSize: 13, color: '#4A6A8A', margin: 0 }}>
                    {selectedDose.dose} {selectedDose.unit} · {selectedDose.route} · {selectedDose.slotLabel}
                  </p>
                  <p style={{ fontSize: 12, color: '#027fff', margin: '6px 0 0', fontWeight: 600 }}>
                    {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                  </p>
                  <textarea
                    style={modalStyles.textarea}
                    placeholder="Notes (optional)"
                    value={logNotes}
                    onChange={e => setLogNotes(e.target.value)}
                  />
                  <button style={{ ...s.logBtn, marginTop: 16, opacity: logging ? 0.7 : 1 }} onClick={confirmLog} disabled={logging}>
                    {logging ? 'Logging...' : 'Confirm'}
                  </button>
                  <button style={{ width: '100%', marginTop: 8, padding: '10px', background: 'transparent', border: 'none', color: '#4A6A8A', fontSize: 14, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }} onClick={() => setLogModalOpen(false)}>
                    Cancel
                  </button>
                </>
              )}
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>

      {/* ── Manual dose log modal ──────────────────────────────────────────── */}
      <Dialog.Root open={manualModalOpen} onOpenChange={setManualModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={modalStyles.overlay}>
            <Dialog.Content style={modalStyles.content}>
              <Dialog.Title style={{ fontSize: 18, fontWeight: 700, margin: '0 0 16px' }}>Log Manual Dose</Dialog.Title>

              {/* Compound selector */}
              <div style={{ marginBottom: 14 }}>
                <label style={s.fieldLabel}>Compound</label>
                {allCompounds.length > 0 ? (
                  <select
                    style={s.selectStyle}
                    value={manualCompound}
                    onChange={e => {
                      setManualCompound(e.target.value);
                      const match = allCompounds.find(c => c.id === e.target.value);
                      if (match) setManualUnit(match.dose_unit || 'mcg');
                    }}
                  >
                    {allCompounds.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.compound_name || 'Unknown'} — {c.dose_amount}{c.dose_unit || 'mcg'}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    style={s.inputStyle}
                    placeholder="Compound name"
                    value={manualCompound}
                    onChange={e => setManualCompound(e.target.value)}
                  />
                )}
              </div>

              {/* Dose amount + unit row */}
              <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                <div style={{ flex: 2 }}>
                  <label style={s.fieldLabel}>Amount</label>
                  <input
                    style={s.inputStyle}
                    type="number"
                    inputMode="decimal"
                    placeholder="0"
                    value={manualDoseAmount}
                    onChange={e => setManualDoseAmount(e.target.value)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={s.fieldLabel}>Unit</label>
                  <select
                    style={s.selectStyle}
                    value={manualUnit}
                    onChange={e => setManualUnit(e.target.value)}
                  >
                    {['mcg', 'mg', 'IU', 'ml', 'units'].map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div style={{ marginBottom: 16 }}>
                <label style={s.fieldLabel}>Notes (optional)</label>
                <input
                  style={s.inputStyle}
                  placeholder="e.g. extra dose, felt low"
                  value={manualNotes}
                  onChange={e => setManualNotes(e.target.value)}
                />
              </div>

              <button
                style={{ ...s.logBtn, marginTop: 0, opacity: (manualLogging || !manualCompound || !manualDoseAmount) ? 0.5 : 1 }}
                onClick={confirmManualLog}
                disabled={manualLogging || !manualCompound || !manualDoseAmount}
              >
                {manualLogging ? 'Logging...' : 'Log Dose'}
              </button>
              <button
                style={{ width: '100%', marginTop: 8, padding: '10px', background: 'transparent', border: 'none', color: '#4A6A8A', fontSize: 14, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}
                onClick={() => setManualModalOpen(false)}
              >
                Cancel
              </button>
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
