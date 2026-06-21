import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const ADMIN_EMAIL = 'brysonhunter801@gmail.com';

// ─── Helpers ────────────────────────────────────────────────────────────────

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const now = new Date();
  const then = new Date(dateStr);
  const diffSec = Math.floor((now - then) / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${diffDay}d ago`;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return 'N/A';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}m ${s}s`;
}

function displayName(user) {
  if (!user) return 'Unknown';
  if (user.full_name) return user.full_name;
  if (user.email) return user.email.split('@')[0];
  return 'Unknown';
}

function getConvLastUserMsg(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return 'No messages';
  const userMsgs = messages.filter((m) => m.role === 'user' || m.sender === 'user');
  const last = userMsgs[userMsgs.length - 1] || messages[messages.length - 1];
  const content = last?.content || last?.text || '';
  return content.length > 100 ? content.slice(0, 100) + '…' : content;
}

function topCompoundFromLogs(logs) {
  if (!logs || logs.length === 0) return '—';
  const counts = {};
  logs.forEach((l) => {
    const name = l.compound_name || 'Unknown';
    counts[name] = (counts[name] || 0) + 1;
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatCard({ label, value, accent, icon }) {
  return (
    <div style={{
      flex: 1,
      minWidth: 0,
      background: 'linear-gradient(135deg, #0B1929 0%, #060F1A 100%)',
      borderRadius: 12,
      padding: '16px 14px',
      textAlign: 'center',
      border: `1px solid ${accent ? accent + '33' : 'rgba(255,255,255,0.07)'}`,
      boxShadow: accent ? `0 0 20px ${accent}15` : 'none',
    }}>
      {icon && (
        <div style={{ fontSize: 20, marginBottom: 6 }}>{icon}</div>
      )}
      <div style={{
        fontSize: 32,
        fontWeight: 800,
        color: accent || '#E6EDF3',
        lineHeight: 1,
        marginBottom: 6,
        fontVariantNumeric: 'tabular-nums',
      }}>
        {value === null || value === undefined ? '—' : value}
      </div>
      <div style={{
        fontSize: 11,
        color: '#4A6A8A',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.6px',
      }}>
        {label}
      </div>
    </div>
  );
}

function SectionCard({ title, badge, children, style }) {
  return (
    <div style={{
      background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 14,
      padding: '18px 16px',
      marginBottom: 16,
      ...style,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <h3 style={{
          fontSize: 12,
          fontWeight: 700,
          margin: 0,
          color: '#8B9EC7',
          textTransform: 'uppercase',
          letterSpacing: '0.8px',
        }}>
          {title}
        </h3>
        {badge !== undefined && (
          <span style={{
            background: 'rgba(2,127,255,0.15)',
            color: '#027fff',
            fontSize: 10,
            fontWeight: 700,
            borderRadius: 99,
            padding: '2px 8px',
            border: '1px solid rgba(2,127,255,0.2)',
          }}>
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

// ─── User Detail Modal ────────────────────────────────────────────────────────

function UserDetailModal({ user, userDetail, onClose }) {
  if (!user) return null;

  const name = displayName(user);
  const doses = userDetail?.doses || [];
  const sessions = userDetail?.sessions || [];
  const conversations = userDetail?.conversations || [];
  const protocol = userDetail?.protocol || null;
  const protocolCompounds = userDetail?.protocolCompounds || [];

  const topCompounds = (() => {
    const counts = {};
    doses.forEach((d) => {
      const n = d.compound_name || 'Unknown';
      counts[n] = (counts[n] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  })();

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.85)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'center',
      overflowY: 'auto',
      padding: '20px 12px 40px',
      backdropFilter: 'blur(6px)',
    }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        background: '#060F1A',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 16,
        width: '100%',
        maxWidth: 560,
        fontFamily: 'Inter, sans-serif',
        color: '#E6EDF3',
        overflow: 'hidden',
      }}>
        {/* Modal Header */}
        <div style={{
          padding: '16px 18px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          background: 'linear-gradient(135deg, #0B1929, #060F1A)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{name}</div>
            <div style={{ fontSize: 12, color: '#4A6A8A', marginTop: 2 }}>{user.email}</div>
            <div style={{ fontSize: 11, color: '#2A4A6A', marginTop: 2 }}>
              Joined {formatDate(user.created_at)}
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'rgba(255,255,255,0.07)',
            border: 'none',
            color: '#E6EDF3',
            borderRadius: 8,
            padding: '7px 14px',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'Inter, sans-serif',
          }}>✕ Close</button>
        </div>

        <div style={{ padding: '16px' }}>

          {/* Recent Doses */}
          <SectionCard title="Recent Doses" badge={doses.length}>
            {doses.length === 0 ? (
              <p style={{ fontSize: 13, color: '#4A6A8A', textAlign: 'center', padding: '12px 0', margin: 0 }}>
                No dose logs yet
              </p>
            ) : (
              doses.slice(0, 10).map((d, i) => (
                <div key={d.id || i} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 0',
                  borderBottom: i < Math.min(doses.length, 10) - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#00E7C3' }}>
                      {d.compound_name}
                    </div>
                    <div style={{ fontSize: 11, color: '#4A6A8A', marginTop: 2 }}>
                      {d.dose_amount} {d.dose_unit}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: '#4A6A8A', textAlign: 'right' }}>
                    {formatDateTime(d.logged_at)}
                  </div>
                </div>
              ))
            )}
          </SectionCard>

          {/* Top Compounds */}
          {topCompounds.length > 0 && (
            <SectionCard title="Top Compounds">
              {topCompounds.map(([name, count], i) => {
                const maxCount = topCompounds[0][1];
                const pct = Math.round((count / maxCount) * 100);
                return (
                  <div key={name} style={{ marginBottom: i < topCompounds.length - 1 ? 10 : 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, color: '#E6EDF3' }}>{name}</span>
                      <span style={{ fontSize: 11, color: '#4A6A8A' }}>{count} logs</span>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 4, height: 4 }}>
                      <div style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #00E7C3, #027fff)',
                        borderRadius: 4,
                        transition: 'width 0.6s ease',
                      }} />
                    </div>
                  </div>
                );
              })}
            </SectionCard>
          )}

          {/* Session History */}
          <SectionCard title="Session History" badge={sessions.length}>
            {sessions.length === 0 ? (
              <p style={{ fontSize: 13, color: '#4A6A8A', textAlign: 'center', padding: '12px 0', margin: 0 }}>
                No session data
              </p>
            ) : (
              sessions.slice(0, 5).map((s, i) => (
                <div key={s.id || i} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '8px 0',
                  borderBottom: i < Math.min(sessions.length, 5) - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                }}>
                  <span style={{ fontSize: 12, color: '#8B9EC7' }}>
                    {formatDateTime(s.started_at || s.created_at)}
                  </span>
                  <span style={{ fontSize: 12, color: '#027fff' }}>
                    {formatDuration(s.duration_seconds)}
                  </span>
                </div>
              ))
            )}
          </SectionCard>

          {/* AI Conversations */}
          <SectionCard title="AI Conversations" badge={conversations.length}>
            {conversations.length === 0 ? (
              <p style={{ fontSize: 13, color: '#4A6A8A', textAlign: 'center', padding: '12px 0', margin: 0 }}>
                No AI conversations yet
              </p>
            ) : (
              conversations.slice(0, 5).map((c, i) => (
                <div key={c.id || i} style={{
                  padding: '9px 0',
                  borderBottom: i < Math.min(conversations.length, 5) - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{
                      fontSize: 10,
                      background: 'rgba(2,127,255,0.12)',
                      color: '#027fff',
                      borderRadius: 4,
                      padding: '2px 6px',
                      fontWeight: 600,
                    }}>
                      {c.mode || 'research'}
                    </span>
                    <span style={{ fontSize: 11, color: '#4A6A8A' }}>{timeAgo(c.created_at)}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#8B9EC7', lineHeight: 1.5 }}>
                    {getConvLastUserMsg(c.messages)}
                  </div>
                </div>
              ))
            )}
          </SectionCard>

          {/* Protocol */}
          <SectionCard title="Active Protocol">
            {!protocol ? (
              <p style={{ fontSize: 13, color: '#4A6A8A', textAlign: 'center', padding: '12px 0', margin: 0 }}>
                No active protocol
              </p>
            ) : (
              <>
                <div style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#E6EDF3',
                  marginBottom: 10,
                  paddingBottom: 8,
                  borderBottom: '1px solid rgba(255,255,255,0.06)',
                }}>
                  {protocol.name}
                  {protocol.start_date && (
                    <span style={{ fontSize: 11, color: '#4A6A8A', fontWeight: 400, marginLeft: 8 }}>
                      Started {formatDate(protocol.start_date)}
                    </span>
                  )}
                </div>
                {protocolCompounds.length === 0 ? (
                  <p style={{ fontSize: 12, color: '#4A6A8A', margin: 0 }}>No compounds added</p>
                ) : (
                  protocolCompounds.map((pc, i) => (
                    <div key={pc.id || i} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '7px 0',
                      borderBottom: i < protocolCompounds.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                    }}>
                      <span style={{ fontSize: 13, color: '#00E7C3', fontWeight: 600 }}>{pc.compound_name}</span>
                      <span style={{ fontSize: 12, color: '#8B9EC7' }}>
                        {pc.dose_amount} {pc.dose_unit} · {pc.frequency}
                      </span>
                    </div>
                  ))
                )}
              </>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function AdminDashboard({ session, onClose }) {
  const userEmail = session?.user?.email;

  // Guard — only Bryson can see this
  if (userEmail !== ADMIN_EMAIL) return null;

  const [stats, setStats] = useState({
    totalUsers: null,
    activeToday: null,
    totalDoseLogs: null,
    totalAiMessages: null,
  });
  const [users, setUsers] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [activityFeed, setActivityFeed] = useState([]);
  const [topCompounds, setTopCompounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetail, setUserDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // ── fetch all dashboard data ──────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().slice(0, 10);

      // 1. All users
      const { data: usersData } = await supabase
        .from('users')
        .select('id, email, created_at, age_range, gender, experience_level')
        .order('created_at', { ascending: false });

      const uList = usersData || [];
      const uMap = {};
      uList.forEach((u) => { uMap[u.id] = u; });
      setUserMap(uMap);

      // 2. Total users count
      const { count: totalUsers } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      // 3. All dose logs (for per-user stats + top compounds + feed)
      const { data: allDoseLogs } = await supabase
        .from('dose_logs')
        .select('id, user_id, compound_name, dose_amount, dose_unit, logged_at')
        .order('logged_at', { ascending: false });

      const doseLogs = allDoseLogs || [];

      // Active today
      const todayLogs = doseLogs.filter((l) => l.logged_at?.startsWith(todayStr));
      const activeToday = new Set(todayLogs.map((l) => l.user_id)).size;

      // 4. All AI conversations
      const { data: allConvs } = await supabase
        .from('ai_conversations')
        .select('id, user_id, mode, messages, created_at')
        .order('created_at', { ascending: false });

      const convs = allConvs || [];

      // Total AI messages (count all messages in all conversations)
      let totalAiMessages = 0;
      convs.forEach((c) => {
        if (Array.isArray(c.messages)) {
          totalAiMessages += c.messages.filter((m) => m.role === 'user' || m.sender === 'user').length;
        }
      });

      // 5. Build per-user rows
      const dosesByUser = {};
      doseLogs.forEach((l) => {
        if (!dosesByUser[l.user_id]) dosesByUser[l.user_id] = [];
        dosesByUser[l.user_id].push(l);
      });

      const convsByUser = {};
      convs.forEach((c) => {
        if (!convsByUser[c.user_id]) convsByUser[c.user_id] = [];
        convsByUser[c.user_id].push(c);
      });

      const enrichedUsers = uList.map((u) => {
        const userDoses = dosesByUser[u.id] || [];
        const userConvs = convsByUser[u.id] || [];

        const lastDose = userDoses[0]?.logged_at || null;
        const lastConv = userConvs[0]?.created_at || null;
        const lastActive = !lastDose && !lastConv
          ? null
          : !lastDose ? lastConv
          : !lastConv ? lastDose
          : lastDose > lastConv ? lastDose : lastConv;

        return {
          ...u,
          totalDoses: userDoses.length,
          lastActive,
          topCompound: topCompoundFromLogs(userDoses),
          avgSessionTime: null, // app_sessions table not yet present
        };
      });

      setUsers(enrichedUsers);

      // 6. Top compounds leaderboard
      const compoundCounts = {};
      doseLogs.forEach((l) => {
        const name = l.compound_name || 'Unknown';
        compoundCounts[name] = (compoundCounts[name] || 0) + 1;
      });
      const leaderboard = Object.entries(compoundCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12);
      setTopCompounds(leaderboard);

      // 7. Activity feed — merge dose logs + ai conversations, last 30
      const feedDoses = doseLogs.slice(0, 30).map((l) => ({
        type: 'dose',
        user_id: l.user_id,
        detail: `${l.compound_name} — ${l.dose_amount} ${l.dose_unit}`,
        time: l.logged_at,
        id: `dose-${l.id}`,
      }));

      const feedConvs = convs.slice(0, 30).map((c) => {
        const msg = getConvLastUserMsg(c.messages);
        return {
          type: 'ai',
          user_id: c.user_id,
          detail: msg,
          time: c.created_at,
          id: `conv-${c.id}`,
        };
      });

      const combined = [...feedDoses, ...feedConvs]
        .sort((a, b) => new Date(b.time) - new Date(a.time))
        .slice(0, 30);

      setActivityFeed(combined);

      // 8. Set stats
      setStats({
        totalUsers: totalUsers ?? uList.length,
        activeToday,
        totalDoseLogs: doseLogs.length,
        totalAiMessages,
      });

      setLastRefresh(new Date());
    } catch (err) {
      console.error('[AdminDashboard] fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 60_000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  // ── fetch user detail on [View] click ────────────────────────────────────
  const openUserDetail = useCallback(async (user) => {
    setSelectedUser(user);
    setUserDetail(null);
    setDetailLoading(true);
    try {
      const [dosesRes, convsRes, protocolsRes] = await Promise.all([
        supabase
          .from('dose_logs')
          .select('id, compound_name, dose_amount, dose_unit, logged_at, notes')
          .eq('user_id', user.id)
          .order('logged_at', { ascending: false })
          .limit(50),
        supabase
          .from('ai_conversations')
          .select('id, mode, messages, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('protocols')
          .select('id, name, is_active, start_date, end_date, cycle_length_weeks')
          .eq('user_id', user.id)
          .eq('is_active', true)
          .limit(1),
      ]);

      const activeProtocol = protocolsRes.data?.[0] || null;
      let protocolCompounds = [];
      if (activeProtocol) {
        const { data: pcData } = await supabase
          .from('protocol_compounds')
          .select('id, compound_name, dose_amount, dose_unit, frequency, route')
          .eq('protocol_id', activeProtocol.id);
        protocolCompounds = pcData || [];
      }

      setUserDetail({
        doses: dosesRes.data || [],
        sessions: [], // app_sessions not yet created
        conversations: convsRes.data || [],
        protocol: activeProtocol,
        protocolCompounds,
      });
    } catch (err) {
      console.error('[AdminDashboard] user detail error:', err);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // ── Styles ────────────────────────────────────────────────────────────────
  const S = {
    overlay: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.75)',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      backdropFilter: 'blur(4px)',
    },
    sheet: {
      background: '#060F1A',
      flex: 1,
      overflowY: 'auto',
      fontFamily: 'Inter, sans-serif',
      color: '#E6EDF3',
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '14px 16px',
      borderBottom: '1px solid rgba(255,255,255,0.07)',
      position: 'sticky',
      top: 0,
      background: '#060F1A',
      zIndex: 10,
    },
    body: { padding: '16px 16px 48px' },
    refreshText: { fontSize: 11, color: '#4A6A8A' },
    refreshBtn: {
      background: 'none',
      border: '1px solid rgba(2,127,255,0.35)',
      color: '#027fff',
      borderRadius: 8,
      padding: '6px 14px',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer',
      fontFamily: 'Inter, sans-serif',
      opacity: loading ? 0.5 : 1,
    },
    closeBtn: {
      background: 'rgba(255,255,255,0.06)',
      border: 'none',
      color: '#E6EDF3',
      borderRadius: 8,
      padding: '7px 14px',
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      fontFamily: 'Inter, sans-serif',
    },
    tableWrap: {
      overflowX: 'auto',
      borderRadius: 10,
      border: '1px solid rgba(255,255,255,0.07)',
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 12,
    },
    th: {
      textAlign: 'left',
      padding: '10px 12px',
      color: '#4A6A8A',
      fontWeight: 600,
      fontSize: 10,
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      borderBottom: '1px solid rgba(255,255,255,0.07)',
      background: '#0B1929',
      whiteSpace: 'nowrap',
    },
    td: {
      padding: '11px 12px',
      borderBottom: '1px solid rgba(255,255,255,0.04)',
      verticalAlign: 'middle',
      whiteSpace: 'nowrap',
    },
    viewBtn: {
      background: 'rgba(2,127,255,0.12)',
      border: '1px solid rgba(2,127,255,0.25)',
      color: '#027fff',
      borderRadius: 6,
      padding: '4px 10px',
      fontSize: 11,
      fontWeight: 600,
      cursor: 'pointer',
      fontFamily: 'Inter, sans-serif',
    },
  };

  const maxCompoundCount = topCompounds[0]?.[1] || 1;

  return (
    <div style={S.overlay}>
      <div style={S.sheet}>

        {/* ── HEADER ── */}
        <div style={S.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.3px' }}>
              Admin Dashboard
            </span>
            <span style={{
              background: 'linear-gradient(135deg, #027fff, #00E7C3)',
              color: '#fff',
              fontSize: 9,
              fontWeight: 800,
              letterSpacing: '1px',
              textTransform: 'uppercase',
              borderRadius: 6,
              padding: '3px 7px',
            }}>
              Private
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={S.refreshText}>
              {lastRefresh
                ? `Refreshed ${timeAgo(lastRefresh.toISOString())} · auto every 60s`
                : 'Loading…'}
            </span>
            <button style={S.refreshBtn} onClick={fetchAll} disabled={loading}>
              {loading ? '⟳ Loading…' : '↻ Refresh'}
            </button>
            <button style={S.closeBtn} onClick={onClose}>
              ✕ Close
            </button>
          </div>
        </div>

        <div style={S.body}>

          {/* ── SECTION 1: TOP STATS ── */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
            <StatCard label="Total Users" value={stats.totalUsers} accent="#027fff" icon="👥" />
            <StatCard label="Active Today" value={stats.activeToday} accent="#00E7C3" icon="⚡" />
            <StatCard label="Dose Logs" value={stats.totalDoseLogs} accent="#9B6DFF" icon="💉" />
            <StatCard label="AI Messages" value={stats.totalAiMessages} accent="#FF6B6B" icon="🤖" />
          </div>

          {/* ── SECTION 2: USER TABLE ── */}
          <SectionCard title="All Users" badge={users.length}>
            {users.length === 0 ? (
              <p style={{ fontSize: 13, color: '#4A6A8A', textAlign: 'center', padding: '20px 0', margin: 0 }}>
                {loading ? 'Loading users…' : 'No users found'}
              </p>
            ) : (
              <div style={S.tableWrap}>
                <table style={S.table}>
                  <thead>
                    <tr>
                      <th style={S.th}>Name</th>
                      <th style={S.th}>Email</th>
                      <th style={S.th}>Joined</th>
                      <th style={S.th}>Last Active</th>
                      <th style={{ ...S.th, textAlign: 'center' }}>Doses</th>
                      <th style={S.th}>Avg Session</th>
                      <th style={S.th}>Top Compound</th>
                      <th style={{ ...S.th, textAlign: 'center' }}>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <tr key={u.id} style={{
                        background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)',
                      }}>
                        <td style={{ ...S.td, fontWeight: 600, color: '#E6EDF3', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {displayName(u)}
                        </td>
                        <td style={{ ...S.td, color: '#8B9EC7', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {u.email}
                        </td>
                        <td style={{ ...S.td, color: '#4A6A8A' }}>
                          {formatDate(u.created_at)}
                        </td>
                        <td style={{ ...S.td, color: u.lastActive ? '#00E7C3' : '#4A6A8A' }}>
                          {u.lastActive ? timeAgo(u.lastActive) : 'Never'}
                        </td>
                        <td style={{ ...S.td, textAlign: 'center' }}>
                          <span style={{
                            background: u.totalDoses > 0 ? 'rgba(0,231,195,0.12)' : 'rgba(255,255,255,0.04)',
                            color: u.totalDoses > 0 ? '#00E7C3' : '#4A6A8A',
                            borderRadius: 6,
                            padding: '2px 8px',
                            fontWeight: 700,
                            fontSize: 12,
                          }}>
                            {u.totalDoses}
                          </span>
                        </td>
                        <td style={{ ...S.td, color: '#4A6A8A' }}>
                          {formatDuration(u.avgSessionTime)}
                        </td>
                        <td style={{ ...S.td, color: u.topCompound !== '—' ? '#9B6DFF' : '#4A6A8A', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {u.topCompound}
                        </td>
                        <td style={{ ...S.td, textAlign: 'center' }}>
                          <button
                            style={S.viewBtn}
                            onClick={() => openUserDetail(u)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          {/* ── SECTION 3 + 4: SIDE-BY-SIDE ACTIVITY + LEADERBOARD ── */}
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>

            {/* RECENT ACTIVITY FEED */}
            <div style={{ flex: '1 1 300px', minWidth: 0 }}>
              <SectionCard title="Recent Activity" badge={activityFeed.length}>
                {activityFeed.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#4A6A8A', textAlign: 'center', padding: '20px 0', margin: 0 }}>
                    {loading ? 'Loading…' : 'No activity yet'}
                  </p>
                ) : (
                  activityFeed.map((event, i) => {
                    const user = userMap[event.user_id];
                    const name = user ? displayName(user) : event.user_id?.slice(0, 8) + '…';
                    const isDose = event.type === 'dose';
                    return (
                      <div key={event.id} style={{
                        display: 'flex',
                        gap: 10,
                        padding: '9px 0',
                        borderBottom: i < activityFeed.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                        alignItems: 'flex-start',
                      }}>
                        {/* Type Badge */}
                        <div style={{
                          flexShrink: 0,
                          marginTop: 2,
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: isDose ? '#00E7C3' : '#027fff',
                          boxShadow: isDose ? '0 0 6px #00E7C388' : '0 0 6px #027fff88',
                        }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                            <span style={{
                              fontSize: 10,
                              fontWeight: 700,
                              color: isDose ? '#00E7C3' : '#027fff',
                              textTransform: 'uppercase',
                              letterSpacing: '0.4px',
                            }}>
                              {isDose ? 'Logged Dose' : 'AI Message'}
                            </span>
                            <span style={{ fontSize: 10, color: '#2A4A6A', flexShrink: 0, marginLeft: 6 }}>
                              {timeAgo(event.time)}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: '#8B9EC7', fontWeight: 500, marginBottom: 2 }}>
                            {name}
                          </div>
                          <div style={{
                            fontSize: 12,
                            color: '#4A6A8A',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: '100%',
                          }}>
                            {event.detail}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </SectionCard>
            </div>

            {/* TOP COMPOUNDS LEADERBOARD */}
            <div style={{ flex: '1 1 260px', minWidth: 0 }}>
              <SectionCard title="Top Compounds Leaderboard" badge={topCompounds.length}>
                {topCompounds.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#4A6A8A', textAlign: 'center', padding: '20px 0', margin: 0 }}>
                    {loading ? 'Loading…' : 'No data yet'}
                  </p>
                ) : (
                  topCompounds.map(([name, count], i) => {
                    const pct = Math.round((count / maxCompoundCount) * 100);
                    const colors = ['#00E7C3', '#027fff', '#9B6DFF', '#FF6B6B', '#FFB347', '#00E7C3', '#027fff', '#9B6DFF', '#FF6B6B', '#FFB347', '#00E7C3', '#027fff'];
                    const color = colors[i % colors.length];
                    return (
                      <div key={name} style={{ marginBottom: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span style={{ fontSize: 10, color: '#4A6A8A', fontWeight: 700, width: 18, textAlign: 'right' }}>
                              #{i + 1}
                            </span>
                            <span style={{ fontSize: 13, color: '#E6EDF3', fontWeight: 500 }}>{name}</span>
                          </div>
                          <span style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color,
                            background: `${color}15`,
                            borderRadius: 6,
                            padding: '2px 7px',
                          }}>
                            {count}
                          </span>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 4, height: 5 }}>
                          <div style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: `linear-gradient(90deg, ${color}, ${color}99)`,
                            borderRadius: 4,
                            transition: 'width 0.8s ease',
                          }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </SectionCard>
            </div>
          </div>

        </div>
      </div>

      {/* ── USER DETAIL MODAL ── */}
      {selectedUser && (
        <UserDetailModal
          user={selectedUser}
          userDetail={detailLoading ? null : userDetail}
          onClose={() => { setSelectedUser(null); setUserDetail(null); }}
        />
      )}
      {selectedUser && detailLoading && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 3000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(4px)',
        }}>
          <div style={{ color: '#027fff', fontSize: 14, fontFamily: 'Inter, sans-serif' }}>
            Loading user data…
          </div>
        </div>
      )}
    </div>
  );
}
