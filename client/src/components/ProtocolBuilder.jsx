import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { getSuggestion } from '../data/protocolSuggestions';
import posthog from '../lib/posthog';

const COMPOUND_LIST = [
  // Recovery
  { name: 'BPC-157', category: 'Recovery' },
  { name: 'TB-500', category: 'Recovery' },
  { name: 'BPC-157 + TB500 Blend', category: 'Recovery' },
  { name: 'KPV', category: 'Recovery' },
  { name: 'LL-37', category: 'Recovery' },
  { name: 'GLOW Blend', category: 'Recovery' },
  { name: 'KLOW Blend', category: 'Recovery' },
  // Growth Hormone
  { name: 'Ipamorelin', category: 'Growth Hormone' },
  { name: 'CJC-1295 (no DAC)', category: 'Growth Hormone' },
  { name: 'CJC-1295 (with DAC)', category: 'Growth Hormone' },
  { name: 'CJC with IPA', category: 'Growth Hormone' },
  { name: 'GHRP-6', category: 'Growth Hormone' },
  { name: 'Sermorelin', category: 'Growth Hormone' },
  { name: 'IGF-1 LR3', category: 'Growth Hormone' },
  { name: 'Tesamorelin', category: 'Growth Hormone' },
  // Metabolic / GLP
  { name: 'Semaglutide', category: 'Metabolic / GLP' },
  { name: 'Tirzepatide', category: 'Metabolic / GLP' },
  { name: 'Retatrutide', category: 'Metabolic / GLP' },
  { name: 'Cagrilintide', category: 'Metabolic / GLP' },
  { name: 'AOD-9604', category: 'Metabolic / GLP' },
  { name: '5-Amino-1MQ', category: 'Metabolic / GLP' },
  { name: 'L-Carnitine', category: 'Metabolic / GLP' },
  { name: 'SLU-PP-332', category: 'Metabolic / GLP' },
  // Longevity
  { name: 'Epithalon', category: 'Longevity' },
  { name: 'FOXO4', category: 'Longevity' },
  { name: 'GHK-Cu', category: 'Longevity' },
  { name: 'MOTS-C', category: 'Longevity' },
  { name: 'NAD+', category: 'Longevity' },
  { name: 'SS-31', category: 'Longevity' },
  { name: 'Thymosin Alpha-1', category: 'Longevity' },
  { name: 'Glutathione', category: 'Longevity' },

  // Cognitive
  { name: 'Selank', category: 'Cognitive' },
  { name: 'Semax', category: 'Cognitive' },
  { name: 'DSIP', category: 'Cognitive' },
  { name: 'PE-22-28', category: 'Cognitive' },
  // Sexual Health
  { name: 'Melanotan II', category: 'Sexual Health' },
  { name: 'Kisspeptin-10', category: 'Sexual Health' },
];

const DOSE_UNITS = ['mcg', 'mg', 'ml', 'IU', 'units'];
const FREQUENCIES = ['Daily', '2x Daily', 'EOD', '3x Weekly', 'Weekly', 'Bi-Weekly'];
const ROUTES = ['SubQ', 'IM', 'Oral', 'Nasal', 'Topical'];

const TIME_SLOTS = [
  { id: 'morning', label: 'Morning', time: '08:00 AM' },
  { id: 'midday', label: 'Midday', time: '10:30 AM' },
  { id: 'afternoon', label: 'Afternoon', time: '02:00 PM' },
  { id: 'evening', label: 'Evening', time: '06:00 PM' },
  { id: 'bedtime', label: 'Bedtime', time: '09:30 PM' },
];

// Max dose times per compound per day
const MAX_DOSE_TIMES = 4;

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const COMPOUND_COLORS = ['#6C63FF', '#027fff', '#FF6B35', '#00E7C3', '#FF4757', '#FFB347', '#A8E063', '#F093FB'];

function getColor(index) { return COMPOUND_COLORS[index % COMPOUND_COLORS.length]; }

// ── Step indicator ────────────────────────────────────────────────────────────
function StepBar({ step }) {
  const steps = ['Compounds', 'Schedule', 'Reminders', 'Review'];
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, margin: '16px 0 24px' }}>
      {steps.map((label, i) => {
        const num = i + 1;
        const done = num < step;
        const active = num === step;
        return (
          <div key={label} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: done ? '#00E7C3' : active ? '#027fff' : 'rgba(255,255,255,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
                color: done || active ? '#fff' : '#4A6A8A',
                transition: 'all 0.2s',
              }}>
                {done ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#060F1A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                ) : num}
              </div>
              <span style={{ fontSize: 9, color: active ? '#027fff' : done ? '#00E7C3' : '#4A6A8A', fontWeight: 600, whiteSpace: 'nowrap' }}>{label}</span>
            </div>
            {i < steps.length - 1 && (
              <div style={{ width: 36, height: 1, background: done ? '#00E7C3' : 'rgba(255,255,255,0.08)', margin: '0 4px', marginBottom: 18, transition: 'background 0.2s' }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Suggested Protocol Card ──────────────────────────────────────────────────
function SuggestedProtocolCard({ compound }) {
  const [open, setOpen] = useState(false);
  const suggestion = getSuggestion(compound.name);
  if (!suggestion) return null;

  const aqua = '#00E7C3';
  const muted = '#4A6A8A';
  const cardBg = 'rgba(0,231,195,0.04)';
  const borderColor = open ? 'rgba(0,231,195,0.25)' : 'rgba(0,231,195,0.12)';

  const rows = [
    { label: 'Dose', value: suggestion.dose },
    { label: 'Frequency', value: suggestion.frequency },
    { label: 'Route', value: suggestion.route },
    { label: 'Cycle Length', value: suggestion.cycleLength },
  ];

  return (
    <div style={{
      background: cardBg,
      border: `1px solid ${borderColor}`,
      borderRadius: 10,
      marginTop: 6,
      marginBottom: 2,
      overflow: 'hidden',
      transition: 'border-color 0.2s',
    }}>
      {/* Header / Toggle */}
      <button
        onClick={e => { e.stopPropagation(); setOpen(o => !o); }}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          fontFamily: 'Inter, sans-serif',
        }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={aqua} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span style={{ fontSize: 12, fontWeight: 700, color: aqua, flex: 1, textAlign: 'left' }}>
          Suggested Starting Protocol
        </span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke={muted} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ flexShrink: 0, transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {/* Expandable body */}
      {open && (
        <div style={{ padding: '4px 12px 12px', borderTop: '1px solid rgba(0,231,195,0.08)' }} onClick={e => e.stopPropagation()}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', marginBottom: 8 }}>
            {rows.map(({ label, value }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: muted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: aqua }}>{value}</div>
              </div>
            ))}
          </div>
          {suggestion.notes && (
            <div style={{ fontSize: 12, color: '#8BA3BF', lineHeight: 1.5, marginBottom: 6, borderTop: '1px solid rgba(0,231,195,0.08)', paddingTop: 8 }}>
              💡 {suggestion.notes}
            </div>
          )}
          {suggestion.reconstitution && (
            <div style={{
              background: 'rgba(2,127,255,0.07)',
              border: '1px solid rgba(2,127,255,0.18)',
              borderRadius: 7,
              padding: '6px 10px',
              fontSize: 11,
              color: '#8BA3BF',
              lineHeight: 1.4,
            }}>
              <span style={{ color: '#027fff', fontWeight: 700 }}>Reconstitution: </span>
              {suggestion.reconstitution}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


// ── Auto-fill helpers ─────────────────────────────────────────────────────────

/**
 * Parse a dose string like "250–500mcg", "2.5–5mg", "1–2mg", "50–100mg"
 * Returns { amount: string, unit: string }
 */
function parseDoseSuggestion(doseStr) {
  if (!doseStr) return { amount: '', unit: 'mcg' };
  // Normalise unicode dash variants to ASCII hyphen
  const normalized = doseStr.replace(/[–—]/g, '-').trim();
  // Match: optional number, optional dash+number, then unit
  const match = normalized.match(/^([\d.]+)(?:\s*-\s*[\d.]+)?\s*(mcg|mg|IU|mL|ml|units)/i);
  if (!match) return { amount: '', unit: 'mcg' };
  const amount = match[1];
  const rawUnit = match[2];
  // Normalise unit casing to match DOSE_UNITS array
  let unit = rawUnit;
  if (/^ml$/i.test(rawUnit)) unit = 'ml';
  else if (/^iu$/i.test(rawUnit)) unit = 'IU';
  else if (/^mcg$/i.test(rawUnit)) unit = 'mcg';
  else if (/^mg$/i.test(rawUnit)) unit = 'mg';
  return { amount, unit };
}

/**
 * Parse a frequency string and return:
 *   { frequency: string (from FREQUENCIES), doseTimes: array of TIME_SLOTS objects, days: object }
 *
 * FREQUENCIES = ['Daily', '2x Daily', 'EOD', '3x Weekly', 'Weekly', 'Bi-Weekly']
 * TIME_SLOTS ids: morning, midday, afternoon, evening, bedtime
 */
function parseFrequencySuggestion(freqStr) {
  if (!freqStr) return { frequency: 'Daily', doseTimes: [TIME_SLOTS[0]], days: null };
  const f = freqStr.toLowerCase();

  // ── Weekly / 2x-per-week / 3x-per-week ──────────────────────────────────────
  if (/3x\s*\/?\s*week|3\s*times?\s*(a|per)\s*week/.test(f)) {
    return {
      frequency: '3x Weekly',
      doseTimes: [TIME_SLOTS[0]], // morning
      days: { mon: true, tue: false, wed: true, thu: false, fri: true, sat: false, sun: false },
    };
  }
  if (/2x\s*\/?\s*week|2\s*times?\s*(a|per)\s*week/.test(f)) {
    return {
      frequency: '3x Weekly', // closest in FREQUENCIES; EOD also possible — use 3x Weekly
      doseTimes: [TIME_SLOTS[0]],
      days: { mon: true, tue: false, wed: false, thu: true, fri: false, sat: false, sun: false },
    };
  }
  if (/1x\s*\/?\s*week|once\s*(a|per)\s*week|weekly/.test(f)) {
    return {
      frequency: 'Weekly',
      doseTimes: [TIME_SLOTS[0]],
      days: { mon: true, tue: false, wed: false, thu: false, fri: false, sat: false, sun: false },
    };
  }

  // ── EOD ──────────────────────────────────────────────────────────────────────
  if (/eod|every\s*other\s*day/.test(f)) {
    return {
      frequency: 'EOD',
      doseTimes: [TIME_SLOTS[0]],
      days: { mon: true, tue: false, wed: true, thu: false, fri: true, sat: false, sun: true },
    };
  }

  // ── x daily ──────────────────────────────────────────────────────────────────
  // Capture the leading count, e.g. "2-3x daily" → 2, "3x daily" → 3, "1x daily" → 1
  const dailyMatch = f.match(/^(\d+)(?:\s*-\s*\d+)?\s*x\s*(daily|\/day)/);
  if (dailyMatch) {
    const count = parseInt(dailyMatch[1], 10);
    if (count >= 3) {
      return {
        frequency: 'Daily',
        doseTimes: [TIME_SLOTS[0], TIME_SLOTS[2], TIME_SLOTS[4]], // morning, afternoon, bedtime
        days: null,
      };
    }
    if (count === 2) {
      return {
        frequency: '2x Daily',
        doseTimes: [TIME_SLOTS[0], TIME_SLOTS[3]], // morning, evening
        days: null,
      };
    }
    // count === 1
    return {
      frequency: 'Daily',
      doseTimes: [TIME_SLOTS[0]], // morning
      days: null,
    };
  }

  // ── Bedtime / pre-sleep keyword ───────────────────────────────────────────────
  if (/bedtime|pre-sleep|pre\s*sleep|night/.test(f)) {
    return {
      frequency: 'Daily',
      doseTimes: [TIME_SLOTS[4]], // bedtime
      days: null,
    };
  }

  // ── "1x daily" without explicit count (plain "daily") ────────────────────────
  if (/daily/.test(f)) {
    return {
      frequency: 'Daily',
      doseTimes: [TIME_SLOTS[0]],
      days: null,
    };
  }

  // Fallback
  return { frequency: 'Daily', doseTimes: [TIME_SLOTS[0]], days: null };
}

export default function ProtocolBuilder({ user, session }) {
  const [view, setView] = useState('list');
  const [protocols, setProtocols] = useState([]);
  const [editingProtocol, setEditingProtocol] = useState(null);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Auto-fill confirmation banners: { [compoundName]: boolean }
  const [autoFillConfirm, setAutoFillConfirm] = useState({});
  const autoFillTimers = useRef({});

  function applyAutoFill(compoundName) {
    const suggestion = getSuggestion(compoundName);
    if (!suggestion) return;

    posthog.capture('autofill_used', { compound_name: compoundName });

    const { amount, unit } = parseDoseSuggestion(suggestion.dose);
    const { frequency, doseTimes, days } = parseFrequencySuggestion(suggestion.frequency);

    // Normalize route from suggestion (e.g. 'subQ', 'subQ or oral') to a ROUTES value
    function normalizeRoute(rawRoute) {
      if (!rawRoute) return 'SubQ';
      const r = rawRoute.toLowerCase();
      if (r.includes('oral') && !r.includes('subq') && !r.includes('sub')) return 'Oral';
      if (r.includes('intranasal') || r.includes('nasal')) return 'Nasal';
      if (r.includes('topical')) return 'Topical';
      if (r.includes('im') && !r.includes('subq')) return 'IM';
      return 'SubQ'; // default for subQ or mixed routes
    }

    setSchedule(prev => ({
      ...prev,
      [compoundName]: {
        ...(prev[compoundName] || {}),
        dose_amount: amount,
        dose_unit: unit,
        frequency,
        route: normalizeRoute(suggestion.route),
        dose_times: doseTimes,
        ...(days ? { days } : {}),
      },
    }));

    // Show confirmation banner for 2 seconds
    setAutoFillConfirm(prev => ({ ...prev, [compoundName]: true }));
    if (autoFillTimers.current[compoundName]) {
      clearTimeout(autoFillTimers.current[compoundName]);
    }
    autoFillTimers.current[compoundName] = setTimeout(() => {
      setAutoFillConfirm(prev => ({ ...prev, [compoundName]: false }));
    }, 2000);
  }

  // Step 1: selected compounds
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCompounds, setSelectedCompounds] = useState([]); // [{name, category}]

  // Step 2: schedule per compound
  const [schedule, setSchedule] = useState({}); // {compoundName: {dose_amount, dose_unit, frequency, route, slot}}

  // Step 3: reminders
  const [reminders, setReminders] = useState({
    morning: true, midday: true, evening: false, bedtime: true,
  });

  // Protocol meta
  const [protocolName, setProtocolName] = useState('');
  const [isActive, setIsActive] = useState(true);

  const userId = session?.user?.id;

  const fetchProtocols = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('protocols')
      .select('*, protocol_compounds(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    setProtocols(data || []);
  }, [userId]);

  useEffect(() => { fetchProtocols(); }, [fetchProtocols]);

  // ── Filtered compound list ──────────────────────────────────────────────────
  const filteredCompounds = COMPOUND_LIST.filter(c =>
    !searchQuery || c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  function toggleCompound(compound) {
    setSelectedCompounds(prev => {
      const exists = prev.find(c => c.name === compound.name);
      if (exists) {
        // remove and clean up schedule
        setSchedule(s => { const n = {...s}; delete n[compound.name]; return n; });
        return prev.filter(c => c.name !== compound.name);
      }
      return [...prev, compound];
    });
  }

  function isSelected(compound) {
    return selectedCompounds.some(c => c.name === compound.name);
  }

  function updateSchedule(compoundName, field, value) {
    setSchedule(prev => ({
      ...prev,
      [compoundName]: { ...prev[compoundName], [field]: value },
    }));
  }

  function getSchedule(compoundName) {
    return schedule[compoundName] || {
      dose_amount: '', dose_unit: 'mcg', frequency: 'Daily', route: 'SubQ',
      slot: 'morning', // legacy fallback
      dose_times: [{ id: 'morning', label: 'Morning', time: '08:00 AM' }],
      days: { mon: true, tue: true, wed: true, thu: true, fri: true, sat: true, sun: true },
      weeks: 8,
    };
  }

  function openNewProtocol() {
    setEditingProtocol(null);
    setProtocolName('My Protocol');
    setSelectedCompounds([]);
    setSchedule({});
    setReminders({ morning: true, midday: true, evening: false, bedtime: true });
    setIsActive(true);
    setStep(1);
    setView('wizard');
  }

  function openEditProtocol(protocol) {
    setEditingProtocol(protocol);
    setProtocolName(protocol.name);
    setIsActive(protocol.is_active || false);
    const comps = (protocol.protocol_compounds || []).map(pc => ({
      name: pc.compound_name || 'Unknown',
      category: 'Research',
    }));
    setSelectedCompounds(comps);
    const sched = {};
    (protocol.protocol_compounds || []).forEach(pc => {
      // Support new dose_times array or fall back to legacy single slot
      let dose_times;
      if (pc.dose_times && Array.isArray(pc.dose_times) && pc.dose_times.length > 0) {
        dose_times = pc.dose_times;
      } else {
        // Migrate legacy single slot to array
        const legacySlot = TIME_SLOTS.find(t => t.id === (pc.slot || 'morning')) || TIME_SLOTS[0];
        dose_times = [{ id: legacySlot.id, label: legacySlot.label, time: legacySlot.time }];
      }
      sched[pc.compound_name] = {
        dose_amount: pc.dose_amount || '',
        dose_unit: pc.dose_unit || 'mcg',
        frequency: pc.frequency || 'Daily',
        route: pc.route || 'SubQ',
        slot: pc.slot || 'morning', // keep legacy
        dose_times,
      };
    });
    setSchedule(sched);
    setStep(1);
    setView('wizard');
  }

  async function saveProtocol() {
    if (!protocolName.trim() || selectedCompounds.length === 0) return;
    setSaving(true);
    posthog.capture('protocol_step_completed', { step: 4 });
    try {
      if (isActive) {
        await supabase.from('protocols').update({ is_active: false }).eq('user_id', userId);
      }
      let protocolId;
      if (editingProtocol) {
        const { data, error } = await supabase
          .from('protocols')
          .update({ name: protocolName.trim(), is_active: isActive, updated_at: new Date().toISOString() })
          .eq('id', editingProtocol.id).select().single();
        if (error) throw error;
        protocolId = data.id;
        await supabase.from('protocol_compounds').delete().eq('protocol_id', protocolId);
      } else {
        const { data, error } = await supabase
          .from('protocols')
          .insert({ user_id: userId, name: protocolName.trim(), cycle_length_weeks: 8, start_date: new Date().toISOString().split('T')[0], is_active: isActive })
          .select().single();
        if (error) throw error;
        protocolId = data.id;
      }
      const rows = selectedCompounds.map(c => {
        const s = getSchedule(c.name);
        // dose_times: array of slot ID strings, e.g. ["morning","evening"]
        // If the schedule has objects (from UI), extract just the IDs.
        // Fall back to [slot] for backward compat with legacy single-slot data.
        const rawDoseTimes = s.dose_times && s.dose_times.length > 0
          ? s.dose_times
          : null;
        const doseTimesArr = rawDoseTimes
          ? rawDoseTimes.map(t => (typeof t === 'object' ? t.id : t))
          : [s.slot || 'morning'];
        return {
          protocol_id: protocolId,
          compound_name: c.name,
          dose_amount: s.dose_amount || '0',
          dose_unit: s.dose_unit || 'mcg',
          frequency: s.frequency || 'Daily',
          route: s.route || 'SubQ',
          slot: doseTimesArr[0] || 'morning',  // primary slot for legacy compat
          dose_times: doseTimesArr,
          times_per_day: s.times_per_day || doseTimesArr.length || 1,
          days: s.days || null,
          days_of_week: s.days || null,
        };
      });
      const { error: compError } = await supabase.from('protocol_compounds').insert(rows);
      if (compError) throw compError;
      // Track protocol creation (not edits)
      if (!editingProtocol) {
        posthog.capture('protocol_created', {
          protocol_name: protocolName.trim(),
          compound_count: selectedCompounds.length,
        });
      }
      await fetchProtocols();
      setView('list');
    } catch (err) {
      alert('Failed to save: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProtocol(protocolId) {
    setDeleting(true);
    try {
      // protocol_compounds cascade deletes automatically (ON DELETE CASCADE)
      const { error } = await supabase
        .from('protocols')
        .delete()
        .eq('id', protocolId);
      if (error) throw error;
      posthog.capture('protocol_deleted');
      setProtocols(prev => prev.filter(p => p.id !== protocolId));
      // If the deleted protocol was being edited, go back to list
      if (editingProtocol && editingProtocol.id === protocolId) {
        setView('list');
        setEditingProtocol(null);
      }
    } catch (err) {
      alert('Failed to delete: ' + err.message);
    } finally {
      setDeleting(false);
      setDeleteConfirmId(null);
    }
  }

  // ── Styles ──────────────────────────────────────────────────────────────────
  const s = {
    container: { padding: '20px 16px 100px', background: '#060F1A', fontFamily: 'Inter, sans-serif', color: '#E6EDF3', minHeight: '100%' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    title: { fontSize: 20, fontWeight: 700, margin: 0 },
    newBtn: { padding: '10px 18px', background: '#027fff', border: 'none', borderRadius: 10, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif' },
    card: { background: '#0B1929', borderRadius: 14, padding: '16px', border: '1px solid rgba(255,255,255,0.06)', marginBottom: 12, cursor: 'pointer' },
    badge: (active) => ({ display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: active ? 'rgba(0,231,195,0.15)' : 'rgba(255,255,255,0.06)', color: active ? '#00E7C3' : '#4A6A8A', marginLeft: 8 }),
    backBtn: { background: 'none', border: 'none', color: '#027fff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: 0, fontFamily: 'Inter, sans-serif', display: 'flex', alignItems: 'center', gap: 4 },
    stepTitle: { fontSize: 18, fontWeight: 700, margin: '0 0 4px' },
    stepSub: { fontSize: 13, color: '#4A6A8A', margin: '0 0 16px' },
    searchBar: { width: '100%', padding: '10px 14px 10px 38px', background: '#0B1929', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#E6EDF3', fontSize: 14, fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box', marginBottom: 12 },
    compoundRow: (selected) => ({ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: selected ? 'rgba(2,127,255,0.06)' : '#0B1929', border: selected ? '1px solid rgba(2,127,255,0.3)' : '1px solid rgba(255,255,255,0.06)', borderRadius: 12, marginBottom: 8, cursor: 'pointer', transition: 'all 0.15s' }),
    compoundIcon: (color) => ({ width: 36, height: 36, borderRadius: 10, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }),
    checkCircle: (selected) => ({ width: 22, height: 22, borderRadius: '50%', border: selected ? 'none' : '2px solid #4A6A8A', background: selected ? '#027fff' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginLeft: 'auto' }),
    scheduleCard: { background: '#0B1929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: '16px', marginBottom: 12 },
    inputRow: { display: 'flex', gap: 8, marginTop: 10 },
    input: { padding: '10px 12px', background: '#060F1A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#E6EDF3', fontSize: 14, fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box' },
    select: { padding: '10px 12px', background: '#060F1A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#E6EDF3', fontSize: 14, fontFamily: 'Inter, sans-serif', outline: 'none', appearance: 'none', boxSizing: 'border-box' },
    reminderRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' },
    toggle: (on) => ({ width: 44, height: 24, borderRadius: 12, background: on ? '#027fff' : 'rgba(255,255,255,0.1)', position: 'relative', cursor: 'pointer', border: 'none', padding: 0, flexShrink: 0, transition: 'background 0.2s' }),
    toggleKnob: (on) => ({ width: 20, height: 20, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: on ? 22 : 2, transition: 'left 0.2s' }),
    continueBtn: { width: '100%', padding: '14px', background: '#027fff', border: 'none', borderRadius: 12, color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif', marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 },
    reviewCard: { background: '#0B1929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '14px 16px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 14 },
    reviewIcon: { width: 40, height: 40, borderRadius: 10, background: 'rgba(2,127,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    reviewDose: { background: 'rgba(2,127,255,0.15)', borderRadius: 8, padding: '4px 10px', fontSize: 13, fontWeight: 700, color: '#027fff', whiteSpace: 'nowrap' },
    infoBox: { background: 'rgba(2,127,255,0.06)', border: '1px solid rgba(2,127,255,0.2)', borderRadius: 10, padding: '12px 14px', display: 'flex', gap: 10, marginTop: 4, marginBottom: 4 },
    saveBtn: (disabled) => ({ width: '100%', padding: '14px', background: disabled ? 'rgba(2,127,255,0.3)' : '#027fff', border: 'none', borderRadius: 12, color: '#fff', fontSize: 15, fontWeight: 700, cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'Inter, sans-serif', marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }),
  };

  // ── List view ────────────────────────────────────────────────────────────────
  if (view === 'list') {
    return (
      <div style={s.container}>
        <div style={s.header}>
          <h1 style={s.title}>Protocols</h1>
          <button style={s.newBtn} onClick={openNewProtocol}>+ New</button>
        </div>
        {protocols.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 0', color: '#4A6A8A' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#4A6A8A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 14 }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/>
              <line x1="9" y1="15" x2="15" y2="15"/>
            </svg>
            <p style={{ fontSize: 14 }}>No protocols yet.</p>
            <p style={{ fontSize: 12, marginTop: 4 }}>Tap + New to build your stack.</p>
          </div>
        )}
        {protocols.map(p => (
          <div key={p.id} style={{ position: 'relative' }}>
            <div style={s.card} onClick={() => openEditProtocol(p)}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>{p.name}</span>
                  {p.is_active && <span style={s.badge(true)}>Active</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <button
                    onClick={e => { e.stopPropagation(); setDeleteConfirmId(p.id); }}
                    style={{
                      background: 'rgba(255,71,87,0.10)',
                      border: '1px solid rgba(255,71,87,0.22)',
                      borderRadius: 8,
                      width: 32,
                      height: 32,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      padding: 0,
                      flexShrink: 0,
                    }}
                    title="Delete protocol"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FF4757" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                    </svg>
                  </button>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A6A8A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </div>
              </div>
              <div style={{ fontSize: 13, color: '#4A6A8A', marginTop: 6 }}>
                {(p.protocol_compounds || []).length} compound{(p.protocol_compounds || []).length !== 1 ? 's' : ''}
              </div>
            </div>

            {/* Delete confirmation overlay */}
            {deleteConfirmId === p.id && (
              <div
                style={{
                  position: 'fixed', inset: 0, zIndex: 1000,
                  background: 'rgba(6,15,26,0.82)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '0 24px',
                }}
                onClick={() => setDeleteConfirmId(null)}
              >
                <div
                  style={{
                    background: '#0B1929',
                    border: '1px solid rgba(255,71,87,0.25)',
                    borderRadius: 16,
                    padding: '24px 20px',
                    width: '100%',
                    maxWidth: 340,
                    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                  }}
                  onClick={e => e.stopPropagation()}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(255,71,87,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FF4757" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#E6EDF3' }}>Delete Protocol?</div>
                      <div style={{ fontSize: 12, color: '#4A6A8A', marginTop: 2 }}>"{p.name}"</div>
                    </div>
                  </div>
                  <p style={{ fontSize: 13, color: '#4A6A8A', lineHeight: 1.5, margin: '0 0 20px' }}>
                    This will permanently delete this protocol and all its compounds. This action cannot be undone.
                  </p>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      onClick={() => setDeleteConfirmId(null)}
                      style={{
                        flex: 1, padding: '12px', background: 'transparent',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 10, color: '#4A6A8A',
                        fontSize: 14, fontWeight: 600, cursor: 'pointer',
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => deleteProtocol(p.id)}
                      disabled={deleting}
                      style={{
                        flex: 1, padding: '12px',
                        background: deleting ? 'rgba(255,71,87,0.4)' : '#FF4757',
                        border: 'none',
                        borderRadius: 10, color: '#fff',
                        fontSize: 14, fontWeight: 700, cursor: deleting ? 'not-allowed' : 'pointer',
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      {deleting ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  // ── Wizard ────────────────────────────────────────────────────────────────────
  return (
    <div style={s.container}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 0 }}>
        <button style={s.backBtn} onClick={() => step === 1 ? setView('list') : setStep(step - 1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#027fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          Back
        </button>
        <span style={{ fontSize: 16, fontWeight: 700 }}>Build Your Protocol</span>
        <div style={{ width: 40 }} />
      </div>

      <StepBar step={step} />

      {/* ── Step 1: Select Compounds ───────────────────────────────────────── */}
      {step === 1 && (
        <>
          <h2 style={s.stepTitle}>Select Compounds</h2>
          <p style={s.stepSub}>Choose the research compounds you want to track</p>

          <div style={{ position: 'relative', marginBottom: 12 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A6A8A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input style={s.searchBar} placeholder="Search peptides..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>

          {filteredCompounds.map((compound, i) => {
            const selected = isSelected(compound);
            const color = getColor(COMPOUND_LIST.indexOf(compound));
            return (
              <div key={compound.name}>
                <div style={s.compoundRow(selected)} onClick={() => toggleCompound(compound)}>
                  <div style={s.compoundIcon(color)}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                    </svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{compound.name}</div>
                    <div style={{ fontSize: 11, color: '#4A6A8A', marginTop: 2 }}>{compound.category} · 99%+ Purity</div>
                  </div>
                  <div style={s.checkCircle(selected)}>
                    {selected && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    )}
                  </div>
                </div>
                {selected && <SuggestedProtocolCard compound={compound} />}
              </div>
            );
          })}

          <button
            style={{ ...s.continueBtn, opacity: selectedCompounds.length > 0 ? 1 : 0.4, cursor: selectedCompounds.length > 0 ? 'pointer' : 'not-allowed' }}
            disabled={selectedCompounds.length === 0}
            onClick={() => { posthog.capture('protocol_step_completed', { step: 1 }); setStep(2); }}
          >
            › Continue
            {selectedCompounds.length > 0 && <span style={{ fontSize: 12, opacity: 0.8 }}>({selectedCompounds.length} selected)</span>}
          </button>
        </>
      )}

      {/* ── Step 2: Configure Schedule ─────────────────────────────────────── */}
      {step === 2 && (
        <>
          <h2 style={s.stepTitle}>Configure Schedule</h2>
          <p style={s.stepSub}>Define the dosage and slots for selected compounds</p>

          {selectedCompounds.map((compound, i) => {
            const sched = getSchedule(compound.name);
            const color = getColor(i);
            return (
              <div key={compound.name} style={s.scheduleCard}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, flexShrink: 0 }} />
                  <span style={{ fontSize: 15, fontWeight: 700 }}>{compound.name}</span>
                </div>

                {/* ── Auto-fill from Guide button ── */}
                {getSuggestion(compound.name) && (
                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      onClick={() => applyAutoFill(compound.name)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '5px 11px',
                        background: 'transparent',
                        border: '1px solid rgba(0,231,195,0.4)',
                        borderRadius: 8,
                        color: '#00E7C3',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: 'Inter, sans-serif',
                        transition: 'background 0.15s, border-color 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,231,195,0.08)'; e.currentTarget.style.borderColor = 'rgba(0,231,195,0.7)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(0,231,195,0.4)'; }}
                    >
                      ✨ Auto-fill from Guide
                    </button>
                    {autoFillConfirm[compound.name] && (
                      <span style={{
                        fontSize: 11,
                        color: '#4A6A8A',
                        fontStyle: 'italic',
                        animation: 'fadeIn 0.2s ease',
                      }}>
                        Filled from reference guide
                      </span>
                    )}
                  </div>
                )}

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Log Amount</div>
                  <div style={s.inputRow}>
                    <input
                      style={{ ...s.input, flex: 1 }}
                      type="number"
                      placeholder="Amount"
                      value={sched.dose_amount}
                      onChange={e => updateSchedule(compound.name, 'dose_amount', e.target.value)}
                    />
                    <select style={{ ...s.select, width: 80 }} value={sched.dose_unit} onChange={e => updateSchedule(compound.name, 'dose_unit', e.target.value)}>
                      {DOSE_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Dose Times</div>
                    {(sched.dose_times || []).length < MAX_DOSE_TIMES && (
                      <button
                        onClick={() => {
                          const current = sched.dose_times || [];
                          // Pick the next slot not already in the list
                          const usedIds = current.map(t => t.id);
                          const next = TIME_SLOTS.find(ts => !usedIds.includes(ts.id));
                          if (next) {
                            updateSchedule(compound.name, 'dose_times', [...current, { id: next.id, label: next.label, time: next.time }]);
                          }
                        }}
                        style={{ background: 'rgba(2,127,255,0.15)', border: '1px solid rgba(2,127,255,0.3)', borderRadius: 8, color: '#027fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: '5px 10px', fontFamily: 'Inter, sans-serif', display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        + Add Time
                      </button>
                    )}
                  </div>
                  {(sched.dose_times && sched.dose_times.length > 0 ? sched.dose_times : [{ id: sched.slot || 'morning', label: TIME_SLOTS.find(t => t.id === (sched.slot || 'morning'))?.label || 'Morning', time: TIME_SLOTS.find(t => t.id === (sched.slot || 'morning'))?.time || '08:00 AM' }]).map((doseTime, dtIdx) => (
                    <div key={dtIdx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(2,127,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 13, fontWeight: 700, color: '#027fff' }}>
                        {dtIdx + 1}
                      </div>
                      <select
                        style={{ ...s.select, flex: 1 }}
                        value={doseTime.id}
                        onChange={e => {
                          const chosen = TIME_SLOTS.find(ts => ts.id === e.target.value);
                          if (!chosen) return;
                          const updated = [...(sched.dose_times || [])];
                          updated[dtIdx] = { id: chosen.id, label: chosen.label, time: chosen.time };
                          updateSchedule(compound.name, 'dose_times', updated);
                        }}
                      >
                        {TIME_SLOTS.map(ts => (
                          <option key={ts.id} value={ts.id} disabled={(sched.dose_times || []).some((t, i) => i !== dtIdx && t.id === ts.id)}>
                            {ts.label} ({ts.time})
                          </option>
                        ))}
                      </select>
                      {(sched.dose_times || []).length > 1 && (
                        <button
                          onClick={() => {
                            const updated = (sched.dose_times || []).filter((_, i) => i !== dtIdx);
                            updateSchedule(compound.name, 'dose_times', updated);
                          }}
                          style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,71,87,0.12)', border: '1px solid rgba(255,71,87,0.25)', color: '#FF4757', fontSize: 16, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, padding: 0, fontFamily: 'Inter, sans-serif', lineHeight: 1 }}
                          title="Remove this dose time"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                  {(sched.dose_times || []).length > 1 && (
                    <div style={{ fontSize: 11, color: '#4A6A8A', marginTop: 2 }}>
                      {(sched.dose_times || []).length} doses/day · {(sched.dose_times || []).map(t => t.label).join(', ')}
                    </div>
                  )}
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Days of Week</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {DAY_KEYS.map((key, di) => {
                      const on = sched.days ? sched.days[key] : true;
                      return (
                        <button
                          key={key}
                          onClick={() => updateSchedule(compound.name, 'days', { ...(sched.days || {}), [key]: !on })}
                          style={{
                            flex: 1, padding: '7px 0', borderRadius: 8, border: 'none',
                            background: on ? '#027fff' : '#060F1A',
                            color: on ? '#fff' : '#4A6A8A',
                            fontSize: 11, fontWeight: 700, cursor: 'pointer',
                            fontFamily: 'Inter, sans-serif',
                            transition: 'all 0.15s',
                          }}
                        >
                          {DAYS[di]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Duration (Weeks)</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      onClick={() => updateSchedule(compound.name, 'weeks', Math.max(1, (sched.weeks || 8) - 1))}
                      style={{ width: 34, height: 34, borderRadius: 8, background: '#060F1A', border: '1px solid rgba(255,255,255,0.08)', color: '#E6EDF3', fontSize: 18, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >−</button>
                    <div style={{ flex: 1, textAlign: 'center', background: '#060F1A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '8px 0' }}>
                      <span style={{ fontSize: 18, fontWeight: 700 }}>{sched.weeks || 8}</span>
                      <span style={{ fontSize: 12, color: '#4A6A8A', marginLeft: 6 }}>weeks</span>
                    </div>
                    <button
                      onClick={() => updateSchedule(compound.name, 'weeks', Math.min(52, (sched.weeks || 8) + 1))}
                      style={{ width: 34, height: 34, borderRadius: 8, background: '#060F1A', border: '1px solid rgba(255,255,255,0.08)', color: '#E6EDF3', fontSize: 18, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >+</button>
                  </div>
                </div>
              </div>
            );
          })}

          <button style={s.continueBtn} onClick={() => { posthog.capture('protocol_step_completed', { step: 2 }); setStep(3); }}>
            › Continue
          </button>
        </>
      )}

      {/* ── Step 3: Reminders ─────────────────────────────────────────────── */}
      {step === 3 && (
        <>
          <h2 style={s.stepTitle}>Configure Reminders</h2>
          <p style={s.stepSub}>Set push alerts for schedule slots to ensure consistency</p>

          <div style={{ background: '#0B1929', borderRadius: 14, padding: '4px 16px', border: '1px solid rgba(255,255,255,0.06)' }}>
            {TIME_SLOTS.map((slot, i) => (
              <div key={slot.id} style={{ ...s.reminderRow, borderBottom: i < TIME_SLOTS.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(2,127,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#027fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                  </svg>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{slot.label} Alert</div>
                  <div style={{ fontSize: 12, color: '#4A6A8A', marginTop: 2 }}>{slot.time}</div>
                </div>
                <button style={s.toggle(reminders[slot.id])} onClick={() => setReminders(r => ({ ...r, [slot.id]: !r[slot.id] }))}>
                  <div style={s.toggleKnob(reminders[slot.id])} />
                </button>
              </div>
            ))}
          </div>

          <button style={s.continueBtn} onClick={() => { posthog.capture('protocol_step_completed', { step: 3 }); setStep(4); }}>
            › Continue
          </button>
        </>
      )}

      {/* ── Step 4: Review ────────────────────────────────────────────────── */}
      {step === 4 && (
        <>
          <h2 style={s.stepTitle}>Review Protocol</h2>
          <p style={s.stepSub}>Confirm your stack before saving</p>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Protocol Name</div>
            <input
              style={{ ...s.input, width: '100%', padding: '12px 14px', background: '#0B1929', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, fontSize: 15 }}
              value={protocolName}
              onChange={e => setProtocolName(e.target.value)}
            />
          </div>

          {selectedCompounds.map((compound, i) => {
            const sched = getSchedule(compound.name);
            const dose_times = (sched.dose_times && sched.dose_times.length > 0)
              ? sched.dose_times
              : [TIME_SLOTS.find(t => t.id === (sched.slot || 'morning')) || TIME_SLOTS[0]];
            const timesLabel = dose_times.map(t => t.label).join(' · ');
            return (
              <div key={compound.name} style={s.reviewCard}>
                <div style={s.reviewIcon}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#027fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{compound.name}</div>
                  <div style={{ fontSize: 12, color: '#4A6A8A', marginTop: 2 }}>
                    {timesLabel}
                    {dose_times.length > 1 && <span style={{ color: '#027fff', fontWeight: 700 }}> ×{dose_times.length}/day</span>}
                  </div>
                  <div style={{ fontSize: 11, color: '#4A6A8A', marginTop: 2 }}>
                    {sched.days ? DAY_KEYS.filter(k => sched.days[k]).map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(', ') : 'Daily'}
                    {' · '}{sched.weeks || 8} wks
                  </div>
                </div>
                <div style={s.reviewDose}>
                  {sched.dose_amount || '—'} {sched.dose_unit}
                </div>
              </div>
            );
          })}

          <div style={s.infoBox}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#027fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <p style={{ fontSize: 12, color: '#4A6A8A', lineHeight: 1.5, margin: 0 }}>
              By saving this protocol, your dashboard timeline and adherence metrics will be reset to match this active daily schedule.
            </p>
          </div>

          <button style={s.saveBtn(!protocolName || saving)} disabled={!protocolName || saving} onClick={saveProtocol}>
            {saving ? 'Saving...' : '› Save Protocol'}
          </button>
        </>
      )}
    </div>
  );
}
