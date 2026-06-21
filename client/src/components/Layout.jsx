import { useState } from 'react';
import { supabase } from '../lib/supabase';
import Today from './Today';
import ProtocolBuilder from './ProtocolBuilder';
import AIAssistant from './AIAssistant';
import InsightsComponent from './Insights';
import ShopComponent from './Shop';
import SettingsComponent from './Settings';
import Calculator from './Calculator';
import Inventory from './Inventory';

const TABS = [
  {
    id: 'today',
    label: 'Today',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? '#027fff' : '#4A6A8A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    id: 'protocol',
    label: 'Protocol',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? '#027fff' : '#4A6A8A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
        <polyline points="10 9 9 9 8 9"/>
      </svg>
    ),
  },
  {
    id: 'ai',
    label: 'AI',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? '#027fff' : '#4A6A8A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    ),
  },
  {
    id: 'insights',
    label: 'Calc',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? '#027fff' : '#4A6A8A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="10" y2="10"/><line x1="14" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="10" y2="14"/><line x1="14" y1="14" x2="16" y2="14"/><line x1="8" y1="18" x2="10" y2="18"/><line x1="14" y1="18" x2="16" y2="18"/>
      </svg>
    ),
  },
  {
    id: 'shop',
    label: 'Shop',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? '#027fff' : '#4A6A8A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="21" r="1"/>
        <circle cx="20" cy="21" r="1"/>
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
      </svg>
    ),
  },
];

export default function Layout({ session, profile, onProfileUpdate }) {
  const [activeTab, setActiveTab] = useState('today');
  const [showSettings, setShowSettings] = useState(false);
  const [subView, setSubView] = useState(null);
  const [shopCompound, setShopCompound] = useState(null);

  const user = session?.user;

  function handleNavigate(view) {
    setSubView(view);
    setShowSettings(false);
  }

  function handleShopCompound(compound) {
    setShopCompound(compound);
    setActiveTab('shop');
    setShowSettings(false);
    setSubView(null);
  }

  function renderContent() {
    if (subView === 'calculator') return <Calculator user={user} />;
    if (subView === 'inventory') return <Inventory user={user} />;

    if (showSettings) {
      return <SettingsComponent user={user} session={session} onNavigate={handleNavigate} />;
    }

    switch (activeTab) {
      case 'today':   return <Today user={user} session={session} />;
      case 'protocol': return <ProtocolBuilder user={user} session={session} />;
      case 'ai':      return <AIAssistant user={user} session={session} onShopCompound={handleShopCompound} />;
      case 'insights': return <Calculator user={user} />;
      case 'shop':    return <ShopComponent user={user} session={session} initialCompound={shopCompound} onClearCompound={() => setShopCompound(null)} />;
      default:        return <Today user={user} session={session} />;
    }
  }

  const s = {
    screen: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      height: 0,
      overflow: 'hidden',
    },
    topBar: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '12px 16px 0',
      background: '#060F1A',
      flexShrink: 0,
    },
    logo: {
      fontSize: 14,
      fontWeight: 700,
      color: '#E6EDF3',
      letterSpacing: '0.3px',
    },
    logoAccent: {
      color: '#00E7C3',
      fontWeight: 600,
      fontSize: 10,
      letterSpacing: '2px',
      marginLeft: 6,
    },
    gearBtn: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: 4,
    },
    contentArea: {
      flex: 1,
      height: 0,
      overflowY: 'auto',
      overflowX: 'hidden',
      paddingBottom: 80,
      scrollbarWidth: 'none',
    },
    bottomNav: {
      display: 'flex',
      justifyContent: 'space-around',
      alignItems: 'center',
      padding: '8px 0 12px',
      background: '#0B1929',
      borderTop: '1px solid rgba(255,255,255,0.06)',
      flexShrink: 0,
    },
    navItem: (active) => ({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 3,
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: '4px 8px',
    }),
    navLabel: (active) => ({
      fontSize: 10,
      fontWeight: 600,
      color: active ? '#027fff' : '#4A6A8A',
      fontFamily: 'Inter, sans-serif',
    }),
  };

  return (
    <>
      <div style={s.topBar}>
        <div>
          <span style={s.logo}>Purified Sciences</span>
          <span style={s.logoAccent}>PROTOCOL</span>
        </div>
        <button
          style={s.gearBtn}
          onClick={() => { setSubView(null); setShowSettings(!showSettings); }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={showSettings ? '#027fff' : '#4A6A8A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>

      <div style={s.contentArea}>
        {renderContent()}
      </div>

      <nav style={s.bottomNav}>
        {TABS.map((tab) => {
          const isActive = !showSettings && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              style={s.navItem(isActive)}
              onClick={() => { setActiveTab(tab.id); setShowSettings(false); setSubView(null); }}
            >
              {tab.icon(isActive)}
              <span style={s.navLabel(isActive)}>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
