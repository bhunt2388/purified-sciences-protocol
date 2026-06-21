import { useState, useEffect, useMemo } from 'react';

const PRESETS = [
  { name: 'BPC-157', vialMg: 5, defaultDose: 250 },
  { name: 'TB-500', vialMg: 5, defaultDose: 750 },
  { name: 'Ipamorelin', vialMg: 5, defaultDose: 200 },
  { name: 'CJC-1295', vialMg: 2, defaultDose: 100 },
  { name: 'Semaglutide', vialMg: 3, defaultDose: 250 },
  { name: 'GHK-Cu', vialMg: 5, defaultDose: 200 },
  { name: 'Tesamorelin', vialMg: 2, defaultDose: 1000 },
  { name: 'Sermorelin', vialMg: 5, defaultDose: 300 },
];

const HISTORY_KEY = 'psp_calc_history';

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 5)));
}

export default function Calculator({ user }) {
  const [vialMg, setVialMg] = useState('');
  const [bacWater, setBacWater] = useState('');
  const [desiredDose, setDesiredDose] = useState('');
  const [selectedPreset, setSelectedPreset] = useState(null);
  const [history, setHistory] = useState(loadHistory);

  const results = useMemo(() => {
    const v = parseFloat(vialMg);
    const b = parseFloat(bacWater);
    const d = parseFloat(desiredDose);
    if (!v || !b || !d || v <= 0 || b <= 0 || d <= 0) return null;

    const concentrationPerMl = (v * 1000) / b;
    const concentrationPer01 = concentrationPerMl / 10;
    const volumeToDraw = d / concentrationPerMl;
    const syringeUnits = volumeToDraw * 100;
    const dosesPerVial = (v * 1000) / d;

    return {
      concentrationPerMl,
      concentrationPer01,
      volumeToDraw,
      syringeUnits,
      dosesPerVial,
    };
  }, [vialMg, bacWater, desiredDose]);

  function handlePreset(preset) {
    setSelectedPreset(preset.name);
    setVialMg(String(preset.vialMg));
    setDesiredDose(String(preset.defaultDose));
    if (!bacWater) setBacWater('2');
  }

  function handleSaveCalculation() {
    if (!results) return;
    const entry = {
      id: Date.now(),
      compound: selectedPreset || 'Custom',
      vialMg,
      bacWater,
      desiredDose,
      volumeToDraw: results.volumeToDraw.toFixed(3),
      syringeUnits: results.syringeUnits.toFixed(1),
      dosesPerVial: Math.floor(results.dosesPerVial),
      date: new Date().toLocaleDateString(),
    };
    const updated = [entry, ...history].slice(0, 5);
    setHistory(updated);
    saveHistory(updated);
  }

  const s = {
    container: {
      padding: '20px 16px 100px',
      background: '#060F1A',
      
      fontFamily: 'Inter, sans-serif',
      color: '#E6EDF3',
      overflowY: 'auto',
    },
    title: {
      fontSize: 22,
      fontWeight: 700,
      margin: '0 0 20px',
    },
    pillRow: {
      display: 'flex',
      gap: 8,
      overflowX: 'auto',
      paddingBottom: 8,
      marginBottom: 20,
      scrollbarWidth: 'none',
    },
    pill: (active) => ({
      flexShrink: 0,
      padding: '8px 16px',
      borderRadius: 20,
      border: 'none',
      background: active ? '#027fff' : '#0B1929',
      color: active ? '#fff' : '#4A6A8A',
      fontSize: 13,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      transition: 'all 0.2s',
    }),
    inputGroup: {
      marginBottom: 14,
    },
    label: {
      display: 'block',
      fontSize: 13,
      fontWeight: 600,
      color: '#4A6A8A',
      marginBottom: 6,
    },
    input: {
      width: '100%',
      padding: '12px 14px',
      background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 10,
      color: '#E6EDF3',
      fontSize: 15,
      fontFamily: 'Inter, sans-serif',
      outline: 'none',
      boxSizing: 'border-box',
    },
    resultsCard: {
      background: '#0B1929',
      border: '1px solid #00E7C3',
      borderRadius: 14,
      padding: '18px 16px',
      marginTop: 20,
      marginBottom: 16,
    },
    resultsTitle: {
      fontSize: 15,
      fontWeight: 700,
      color: '#00E7C3',
      margin: '0 0 14px',
    },
    resultRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '8px 0',
      borderBottom: '1px solid rgba(255,255,255,0.04)',
    },
    resultLabel: {
      fontSize: 13,
      color: '#4A6A8A',
    },
    resultValue: {
      fontSize: 16,
      fontWeight: 700,
      color: '#E6EDF3',
    },
    saveBtn: {
      width: '100%',
      padding: '12px 0',
      background: '#027fff',
      border: 'none',
      borderRadius: 10,
      color: '#fff',
      fontSize: 14,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: 'pointer',
      marginBottom: 24,
    },
    historyTitle: {
      fontSize: 16,
      fontWeight: 700,
      margin: '0 0 12px',
      color: '#E6EDF3',
    },
    historyCard: {
      background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 10,
      padding: '12px 14px',
      marginBottom: 8,
    },
    historyTop: {
      display: 'flex',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    historyName: {
      fontSize: 14,
      fontWeight: 600,
      color: '#E6EDF3',
    },
    historyDate: {
      fontSize: 12,
      color: '#4A6A8A',
    },
    historyDetail: {
      fontSize: 12,
      color: '#4A6A8A',
      lineHeight: 1.6,
    },
    emptyState: {
      textAlign: 'center',
      padding: '20px 0',
      color: '#4A6A8A',
      fontSize: 13,
    },
  };

  return (
    <div style={s.container}>
      <h1 style={s.title}>Reconstitution Calculator</h1>

      <div style={s.pillRow}>
        {PRESETS.map((p) => (
          <button
            key={p.name}
            style={s.pill(selectedPreset === p.name)}
            onClick={() => handlePreset(p)}
          >
            {p.name} ({p.vialMg}mg)
          </button>
        ))}
      </div>

      <div style={s.inputGroup}>
        <label style={s.label}>Vial Amount (mg)</label>
        <input
          type="number"
          style={s.input}
          placeholder="e.g. 5"
          value={vialMg}
          onChange={(e) => { setVialMg(e.target.value); setSelectedPreset(null); }}
          min="0"
          step="any"
        />
      </div>

      <div style={s.inputGroup}>
        <label style={s.label}>BAC Water Added (mL)</label>
        <input
          type="number"
          style={s.input}
          placeholder="e.g. 2"
          value={bacWater}
          onChange={(e) => setBacWater(e.target.value)}
          min="0"
          step="any"
        />
      </div>

      <div style={s.inputGroup}>
        <label style={s.label}>Desired Dose (mcg)</label>
        <input
          type="number"
          style={s.input}
          placeholder="e.g. 250"
          value={desiredDose}
          onChange={(e) => { setDesiredDose(e.target.value); setSelectedPreset(null); }}
          min="0"
          step="any"
        />
      </div>

      {results && (
        <>
          <div style={s.resultsCard}>
            <h3 style={s.resultsTitle}>Results</h3>
            <div style={s.resultRow}>
              <span style={s.resultLabel}>Concentration</span>
              <span style={s.resultValue}>{results.concentrationPer01.toFixed(1)} mcg / 0.1mL</span>
            </div>
            <div style={s.resultRow}>
              <span style={s.resultLabel}>Volume to Draw</span>
              <span style={s.resultValue}>{results.volumeToDraw.toFixed(3)} mL</span>
            </div>
            <div style={s.resultRow}>
              <span style={s.resultLabel}>Syringe Units</span>
              <span style={s.resultValue}>{results.syringeUnits.toFixed(1)} units</span>
            </div>
            <div style={{ ...s.resultRow, borderBottom: 'none' }}>
              <span style={s.resultLabel}>Doses per Vial</span>
              <span style={s.resultValue}>{Math.floor(results.dosesPerVial)}</span>
            </div>
          </div>

          <button style={s.saveBtn} onClick={handleSaveCalculation}>
            Save Calculation
          </button>
        </>
      )}

      <h3 style={s.historyTitle}>Recent Calculations</h3>
      {history.length === 0 ? (
        <div style={s.emptyState}>No calculations saved yet.</div>
      ) : (
        history.map((h) => (
          <div key={h.id} style={s.historyCard}>
            <div style={s.historyTop}>
              <span style={s.historyName}>{h.compound}</span>
              <span style={s.historyDate}>{h.date}</span>
            </div>
            <div style={s.historyDetail}>
              {h.vialMg}mg vial &middot; {h.bacWater}mL water &middot; {h.desiredDose}mcg dose
              <br />
              Draw: {h.volumeToDraw}mL ({h.syringeUnits} units) &middot; {h.dosesPerVial} doses/vial
            </div>
          </div>
        ))
      )}
    </div>
  );
}
