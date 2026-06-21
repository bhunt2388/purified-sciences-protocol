import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

export default function Insights({ user }) {
  const [doseLogs, setDoseLogs] = useState([]);
  const [protocols, setProtocols] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    async function fetchData() {
      setLoading(true);
      const [logsRes, protocolRes] = await Promise.all([
        supabase
          .from('dose_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('logged_at', { ascending: false }),
        supabase
          .from('protocols')
          .select('*, protocol_compounds(*)')
          .eq('user_id', user.id)
          .eq('is_active', true),
      ]);
      setDoseLogs(logsRes.data || []);
      setProtocols(protocolRes.data || []);
      setLoading(false);
    }
    fetchData();
  }, [user?.id]);

  const today = new Date();
  const weekStart = getWeekStart(today);

  const weeklyAdherence = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(weekStart);
      day.setDate(day.getDate() + i);
      const dayLogs = doseLogs.filter((l) => isSameDay(new Date(l.logged_at), day));

      let scheduled = 0;
      protocols.forEach((p) => {
        const compounds = p.protocol_compounds || [];
        compounds.forEach((c) => {
          const freq = c.frequency || 'daily';
          if (freq === 'daily') scheduled++;
          else if (freq === 'eod' && i % 2 === 0) scheduled++;
          else if (freq === 'weekly' && i === 0) scheduled++;
          else if (freq === '3x_week' && [0, 2, 4].includes(i)) scheduled++;
        });
      });

      const adherence = scheduled > 0 ? Math.min((dayLogs.length / scheduled) * 100, 100) : (dayLogs.length > 0 ? 100 : 0);
      days.push({ day, logged: dayLogs.length, scheduled, adherence });
    }
    return days;
  }, [doseLogs, protocols, weekStart]);

  const overallWeekAdherence = useMemo(() => {
    const totalScheduled = weeklyAdherence.reduce((s, d) => s + d.scheduled, 0);
    const totalLogged = weeklyAdherence.reduce((s, d) => s + d.logged, 0);
    if (totalScheduled === 0) return totalLogged > 0 ? 100 : 0;
    return Math.min((totalLogged / totalScheduled) * 100, 100);
  }, [weeklyAdherence]);

  const compoundAdherence = useMemo(() => {
    const result = [];
    protocols.forEach((p) => {
      (p.protocol_compounds || []).forEach((c) => {
        const compoundLogs = doseLogs.filter((l) => l.compound_name === c.compound_name);
        const totalExpected = Math.max(1, c.total_doses || 30);
        const pct = Math.min((compoundLogs.length / totalExpected) * 100, 100);
        result.push({ name: c.compound_name, pct, logged: compoundLogs.length, expected: totalExpected });
      });
    });
    return result;
  }, [doseLogs, protocols]);

  const stats = useMemo(() => {
    const totalDoses = doseLogs.length;

    const logDates = [...new Set(doseLogs.map((l) => new Date(l.logged_at).toDateString()))].sort(
      (a, b) => new Date(a) - new Date(b)
    );

    let currentStreak = 0;
    let longestStreak = 0;
    let streak = 0;
    const todayStr = today.toDateString();

    for (let i = 0; i <= 365; i++) {
      const check = new Date(today);
      check.setDate(check.getDate() - i);
      if (logDates.includes(check.toDateString())) {
        streak++;
        if (streak > longestStreak) longestStreak = streak;
        if (i === 0 || i === currentStreak) currentStreak = streak;
      } else {
        if (i === 0) currentStreak = 0;
        streak = 0;
      }
    }

    const activeProtocol = protocols[0];
    let protocolCompletion = 0;
    if (activeProtocol) {
      const start = new Date(activeProtocol.created_at);
      const durationDays = activeProtocol.duration_weeks ? activeProtocol.duration_weeks * 7 : 56;
      const elapsed = Math.floor((today - start) / (1000 * 60 * 60 * 24));
      protocolCompletion = Math.min((elapsed / durationDays) * 100, 100);
    }

    return { totalDoses, currentStreak, longestStreak, protocolCompletion };
  }, [doseLogs, protocols]);

  const streakDots = useMemo(() => {
    const dots = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dayLogs = doseLogs.filter((l) => isSameDay(new Date(l.logged_at), d));

      let scheduled = 0;
      protocols.forEach((p) => {
        (p.protocol_compounds || []).forEach(() => { scheduled++; });
      });

      let status = 'missed';
      if (dayLogs.length > 0 && dayLogs.length >= scheduled) status = 'full';
      else if (dayLogs.length > 0) status = 'partial';

      dots.push({ date: d, status });
    }
    return dots;
  }, [doseLogs, protocols]);

  const s = {
    container: {
      padding: '20px 16px 100px',
      background: '#060F1A',
      
      fontFamily: 'Inter, sans-serif',
      color: '#E6EDF3',
      overflowY: 'auto',
    },
    title: { fontSize: 22, fontWeight: 700, margin: '0 0 20px' },
    card: {
      background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 14,
      padding: '18px 16px',
      marginBottom: 16,
    },
    sectionTitle: { fontSize: 15, fontWeight: 700, margin: '0 0 14px', color: '#E6EDF3' },
    emptyState: {
      textAlign: 'center',
      padding: '60px 20px',
      color: '#4A6A8A',
      fontSize: 14,
    },
    ringContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
      height: 160,
    },
    ringText: {
      position: 'absolute',
      textAlign: 'center',
    },
    ringPct: {
      fontSize: 32,
      fontWeight: 700,
      color: '#E6EDF3',
      display: 'block',
    },
    ringLabel: {
      fontSize: 12,
      color: '#4A6A8A',
    },
    barChart: {
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      height: 100,
      gap: 6,
      marginBottom: 8,
    },
    barWrapper: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      flex: 1,
      gap: 6,
    },
    barLabel: {
      fontSize: 11,
      color: '#4A6A8A',
      fontWeight: 600,
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 10,
    },
    statCard: {
      background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 12,
      padding: '14px 12px',
      textAlign: 'center',
    },
    statValue: {
      fontSize: 24,
      fontWeight: 700,
      color: '#027fff',
      margin: '0 0 4px',
    },
    statLabel: {
      fontSize: 11,
      color: '#4A6A8A',
      fontWeight: 600,
    },
    compoundRow: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      marginBottom: 12,
    },
    compoundName: {
      fontSize: 13,
      fontWeight: 600,
      width: 90,
      flexShrink: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    progressBarBg: {
      flex: 1,
      height: 8,
      borderRadius: 4,
      background: 'rgba(255,255,255,0.06)',
      overflow: 'hidden',
    },
    compoundPct: {
      fontSize: 12,
      fontWeight: 700,
      width: 40,
      textAlign: 'right',
      flexShrink: 0,
    },
    dotGrid: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 6,
    },
    dot: (status) => ({
      width: 14,
      height: 14,
      borderRadius: '50%',
      background: status === 'full' ? '#00E7C3' : status === 'partial' ? '#FFD93D' : 'rgba(255,255,255,0.06)',
    }),
  };

  if (loading) {
    return (
      <div style={s.container}>
        <h1 style={s.title}>Insights</h1>
        <div style={s.emptyState}>Loading...</div>
      </div>
    );
  }

  if (doseLogs.length === 0) {
    return (
      <div style={s.container}>
        <h1 style={s.title}>Insights</h1>
        <div style={s.emptyState}>Start logging doses to see insights</div>
      </div>
    );
  }

  const ringRadius = 60;
  const ringStroke = 10;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (overallWeekAdherence / 100) * ringCircumference;

  function getAdherenceColor(pct) {
    if (pct >= 80) return '#00E7C3';
    if (pct >= 60) return '#FFD93D';
    return '#FF4757';
  }

  return (
    <div style={s.container}>
      <h1 style={s.title}>Insights</h1>

      {/* Adherence Ring */}
      <div style={s.card}>
        <h3 style={s.sectionTitle}>Weekly Adherence</h3>
        <div style={s.ringContainer}>
          <svg width="150" height="150" viewBox="0 0 150 150">
            <circle
              cx="75" cy="75" r={ringRadius}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={ringStroke}
            />
            <circle
              cx="75" cy="75" r={ringRadius}
              fill="none"
              stroke="#00E7C3"
              strokeWidth={ringStroke}
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 75 75)"
              style={{ transition: 'stroke-dashoffset 0.6s ease' }}
            />
          </svg>
          <div style={s.ringText}>
            <span style={s.ringPct}>{Math.round(overallWeekAdherence)}%</span>
            <span style={s.ringLabel}>This Week</span>
          </div>
        </div>
      </div>

      {/* Weekly Bar Chart */}
      <div style={s.card}>
        <h3 style={s.sectionTitle}>Daily Breakdown</h3>
        <div style={s.barChart}>
          {weeklyAdherence.map((d, i) => {
            const isToday = isSameDay(d.day, today);
            const h = Math.max(d.adherence, 4);
            return (
              <div key={i} style={s.barWrapper}>
                <div
                  style={{
                    width: '100%',
                    height: `${h}%`,
                    borderRadius: 4,
                    background: isToday ? '#00E7C3' : '#027fff',
                    minHeight: 4,
                    transition: 'height 0.3s ease',
                  }}
                />
                <span style={{ ...s.barLabel, color: isToday ? '#00E7C3' : '#4A6A8A' }}>
                  {DAY_LABELS[i]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Compound Adherence */}
      {compoundAdherence.length > 0 && (
        <div style={s.card}>
          <h3 style={s.sectionTitle}>Per-Compound Adherence</h3>
          {compoundAdherence.map((c) => (
            <div key={c.name} style={s.compoundRow}>
              <span style={s.compoundName}>{c.name}</span>
              <div style={s.progressBarBg}>
                <div
                  style={{
                    height: '100%',
                    width: `${c.pct}%`,
                    borderRadius: 4,
                    background: getAdherenceColor(c.pct),
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
              <span style={{ ...s.compoundPct, color: getAdherenceColor(c.pct) }}>
                {Math.round(c.pct)}%
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Stats Grid */}
      <div style={{ ...s.statsGrid, marginBottom: 16 }}>
        <div style={s.statCard}>
          <div style={s.statValue}>{stats.totalDoses}</div>
          <div style={s.statLabel}>Total Doses Logged</div>
        </div>
        <div style={s.statCard}>
          <div style={s.statValue}>{stats.currentStreak}</div>
          <div style={s.statLabel}>Current Streak</div>
        </div>
        <div style={s.statCard}>
          <div style={s.statValue}>{stats.longestStreak}</div>
          <div style={s.statLabel}>Longest Streak</div>
        </div>
        <div style={s.statCard}>
          <div style={{ ...s.statValue, color: '#00E7C3' }}>{Math.round(stats.protocolCompletion)}%</div>
          <div style={s.statLabel}>Protocol Completion</div>
        </div>
      </div>

      {/* Streak History */}
      <div style={s.card}>
        <h3 style={s.sectionTitle}>Last 30 Days</h3>
        <div style={s.dotGrid}>
          {streakDots.map((dot, i) => (
            <div key={i} style={s.dot(dot.status)} title={dot.date.toLocaleDateString()} />
          ))}
        </div>
      </div>
    </div>
  );
}
