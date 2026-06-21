import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import AdminDashboard from './AdminDashboard';

const ADMIN_EMAIL = 'brysonhunter801@gmail.com';

const NOTIF_KEY = 'psp_notification_prefs';

function loadNotifPrefs() {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    return raw ? JSON.parse(raw) : { doseReminders: true, reorderAlerts: true, weeklySummary: false };
  } catch {
    return { doseReminders: true, reorderAlerts: true, weeklySummary: false };
  }
}

function Toggle({ value, onChange, label }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '14px 0',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
      }}
    >
      <span style={{ fontSize: 14, color: '#E6EDF3', fontWeight: 500 }}>{label}</span>
      <button
        onClick={onChange}
        style={{
          width: 48,
          height: 28,
          borderRadius: 14,
          border: 'none',
          background: value ? '#027fff' : 'rgba(255,255,255,0.1)',
          position: 'relative',
          cursor: 'pointer',
          transition: 'background 0.2s',
          padding: 0,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: '#fff',
            position: 'absolute',
            top: 3,
            left: value ? 23 : 3,
            transition: 'left 0.2s',
          }}
        />
      </button>
    </div>
  );
}

export default function Settings({ user, session, onNavigate }) {
  const [aiMode, setAiMode] = useState(user?.ai_mode || 'research');
  const [dataSharing, setDataSharing] = useState(user?.data_sharing_consent || false);
  const [notifPrefs, setNotifPrefs] = useState(loadNotifPrefs);
  const [exporting, setExporting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  const isAdmin = session?.user?.email === ADMIN_EMAIL;

  useEffect(() => {
    if (user) {
      setAiMode(user.ai_mode || 'research');
      setDataSharing(user.data_sharing_consent || false);
    }
  }, [user]);

  async function handleAiModeChange(mode) {
    setAiMode(mode);
    await supabase.from('users').update({ ai_mode: mode }).eq('id', user.id);
  }

  async function handleDataSharingToggle() {
    const newVal = !dataSharing;
    setDataSharing(newVal);
    await supabase.from('users').update({ data_sharing_consent: newVal }).eq('id', user.id);
  }

  function handleNotifToggle(key) {
    const updated = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(updated);
    localStorage.setItem(NOTIF_KEY, JSON.stringify(updated));
  }

  async function handleExport() {
    setExporting(true);
    try {
      const [usersRes, logsRes, protocolsRes, inventoryRes] = await Promise.all([
        supabase.from('users').select('*').eq('id', user.id).single(),
        supabase.from('dose_logs').select('*').eq('user_id', user.id),
        supabase.from('protocols').select('*, protocol_compounds(*)').eq('user_id', user.id),
        supabase.from('inventory').select('*').eq('user_id', user.id),
      ]);

      const exportData = {
        exportedAt: new Date().toISOString(),
        profile: usersRes.data,
        doseLogs: logsRes.data || [],
        protocols: protocolsRes.data || [],
        inventory: inventoryRes.data || [],
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `psp-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
  }

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Unknown';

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
      padding: '16px',
      marginBottom: 14,
    },
    sectionTitle: { fontSize: 15, fontWeight: 700, margin: '0 0 12px', color: '#E6EDF3' },
    profileEmail: { fontSize: 15, fontWeight: 600, margin: '0 0 4px' },
    profileDetail: { fontSize: 12, color: '#4A6A8A', margin: '0 0 2px' },
    modeRow: {
      display: 'flex',
      borderRadius: 10,
      background: '#060F1A',
      padding: 3,
      gap: 0,
    },
    modeBtn: (active) => ({
      flex: 1,
      padding: '10px 0',
      border: 'none',
      borderRadius: 8,
      background: active ? '#027fff' : 'transparent',
      color: active ? '#fff' : '#4A6A8A',
      fontSize: 13,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: 'pointer',
      transition: 'all 0.2s',
    }),
    linkRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '14px 0',
      borderBottom: '1px solid rgba(255,255,255,0.04)',
      cursor: 'pointer',
    },
    linkLabel: { fontSize: 14, color: '#E6EDF3', fontWeight: 500 },
    linkArrow: { fontSize: 16, color: '#4A6A8A' },
    actionBtn: (danger) => ({
      width: '100%',
      padding: '14px 0',
      border: danger ? '1px solid rgba(255,71,87,0.3)' : 'none',
      borderRadius: 12,
      background: danger ? 'transparent' : '#027fff',
      color: danger ? '#FF4757' : '#fff',
      fontSize: 15,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: 'pointer',
      marginBottom: 10,
    }),
  };

  return (
    <div style={s.container}>
      <h1 style={s.title}>Settings</h1>

      {/* Admin Dashboard Overlay */}
      {showAdmin && (
        <AdminDashboard session={session} onClose={() => setShowAdmin(false)} />
      )}

      {/* Admin Card — only visible to Bryson */}
      {isAdmin && (
        <div style={{ ...s.card, borderColor: 'rgba(2,127,255,0.25)', background: 'linear-gradient(135deg, #0B1929 0%, #091624 100%)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ ...s.sectionTitle, color: '#027fff', margin: '0 0 4px' }}>Admin Panel</h3>
              <p style={{ ...s.profileDetail, margin: 0 }}>Platform analytics &amp; user activity</p>
            </div>
            <button
              onClick={() => setShowAdmin(true)}
              style={{
                background: 'linear-gradient(135deg, #027fff, #0055cc)',
                border: 'none',
                borderRadius: 10,
                color: '#fff',
                fontSize: 13,
                fontWeight: 700,
                padding: '10px 18px',
                cursor: 'pointer',
                fontFamily: 'Inter, sans-serif',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              Admin
            </button>
          </div>
        </div>
      )}

      <div style={s.card}>
        <h3 style={s.sectionTitle}>Profile</h3>
        <p style={s.profileEmail}>{session?.user?.email || user?.email || 'No email'}</p>
        <p style={s.profileDetail}>
          Experience: {user?.experience_level || 'Not set'}
        </p>
        <p style={s.profileDetail}>Member since {memberSince}</p>
      </div>

      {/* AI Mode Toggle */}
      <div style={s.card}>
        <h3 style={s.sectionTitle}>AI Mode</h3>
        <div style={s.modeRow}>
          <button
            style={s.modeBtn(aiMode === 'research')}
            onClick={() => handleAiModeChange('research')}
          >
            Research Mode
          </button>
          <button
            style={s.modeBtn(aiMode === 'community')}
            onClick={() => handleAiModeChange('community')}
          >
            Community Mode
          </button>
        </div>
      </div>

      {/* Quick Links */}
      <div style={s.card}>
        <h3 style={s.sectionTitle}>Quick Links</h3>
        <div style={s.linkRow} onClick={() => onNavigate('calculator')}>
          <span style={s.linkLabel}>Calculator</span>
          <span style={s.linkArrow}>&rsaquo;</span>
        </div>
        <div style={{ ...s.linkRow, borderBottom: 'none' }} onClick={() => onNavigate('inventory')}>
          <span style={s.linkLabel}>My Products</span>
          <span style={s.linkArrow}>&rsaquo;</span>
        </div>
      </div>

      {/* Notification Preferences */}
      <div style={s.card}>
        <h3 style={s.sectionTitle}>Notifications</h3>
        <Toggle
          label="Dose Reminders"
          value={notifPrefs.doseReminders}
          onChange={() => handleNotifToggle('doseReminders')}
        />
        <Toggle
          label="Reorder Alerts"
          value={notifPrefs.reorderAlerts}
          onChange={() => handleNotifToggle('reorderAlerts')}
        />
        <div style={{ borderBottom: 'none' }}>
          <Toggle
            label="Weekly Summary"
            value={notifPrefs.weeklySummary}
            onChange={() => handleNotifToggle('weeklySummary')}
          />
        </div>
      </div>

      {/* Privacy */}
      <div style={s.card}>
        <h3 style={s.sectionTitle}>Privacy</h3>
        <Toggle
          label="Share anonymous data for Community Mode"
          value={dataSharing}
          onChange={handleDataSharingToggle}
        />
      </div>

      {/* Account Actions */}
      <div style={s.card}>
        <h3 style={s.sectionTitle}>Account</h3>
        <button style={s.actionBtn(false)} onClick={handleExport} disabled={exporting}>
          {exporting ? 'Exporting...' : 'Export My Data'}
        </button>
        <button style={s.actionBtn(true)} onClick={handleSignOut} disabled={signingOut}>
          {signingOut ? 'Signing Out...' : 'Sign Out'}
        </button>
      </div>
    </div>
  );
}
