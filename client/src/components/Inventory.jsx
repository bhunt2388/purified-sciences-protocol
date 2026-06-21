import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import * as Dialog from '@radix-ui/react-dialog';

const UNIT_OPTIONS = ['mg', 'mL', 'IU', 'vials'];

function getStatusInfo(daysRemaining) {
  if (daysRemaining <= 0) return { label: 'Out', color: '#FF4757', bg: 'rgba(255,71,87,0.15)' };
  if (daysRemaining < 7) return { label: 'Critical', color: '#FF4757', bg: 'rgba(255,71,87,0.15)' };
  if (daysRemaining <= 14) return { label: 'Low', color: '#FFD93D', bg: 'rgba(255,217,61,0.15)' };
  return { label: 'Good', color: '#00E7C3', bg: 'rgba(0,231,195,0.15)' };
}

export default function Inventory({ user }) {
  const [inventory, setInventory] = useState([]);
  const [protocols, setProtocols] = useState([]);
  const [protocolCompounds, setProtocolCompounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formQty, setFormQty] = useState('');
  const [formUnit, setFormUnit] = useState('mg');
  const [formVials, setFormVials] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    fetchAll();
  }, [user?.id]);

  async function fetchAll() {
    setLoading(true);
    const [invRes, protRes] = await Promise.all([
      supabase.from('inventory').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('protocols').select('*, protocol_compounds(*)').eq('user_id', user.id).eq('is_active', true),
    ]);
    setInventory(invRes.data || []);
    setProtocols(protRes.data || []);

    // Flatten all protocol_compounds from all active protocols, dedupe by compound_name
    const allPCs = (protRes.data || []).flatMap(p => p.protocol_compounds || []);
    const seen = new Set();
    const deduped = allPCs.filter(pc => {
      const key = (pc.compound_name || '').toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setProtocolCompounds(deduped);

    setLoading(false);
  }

  function getDailyUsage(compoundName) {
    let dailyMcg = 0;
    protocols.forEach((p) => {
      (p.protocol_compounds || []).forEach((c) => {
        if (c.compound_name?.toLowerCase() === compoundName?.toLowerCase()) {
          const dose = c.dose_mcg || 0;
          const freq = c.frequency || 'daily';
          if (freq === 'daily') dailyMcg += dose;
          else if (freq === 'eod') dailyMcg += dose / 2;
          else if (freq === '3x_week') dailyMcg += (dose * 3) / 7;
          else if (freq === 'weekly') dailyMcg += dose / 7;
        }
      });
    });
    return dailyMcg;
  }

  const inventoryWithDays = useMemo(() => {
    return inventory.map((item) => {
      const dailyUsage = getDailyUsage(item.compound_name);
      const remainingMcg = item.unit === 'mg' ? item.quantity * 1000 : item.quantity;
      const daysRemaining = dailyUsage > 0 ? Math.floor(remainingMcg / dailyUsage) : 999;
      const totalMcg = item.total_quantity ? (item.unit === 'mg' ? item.total_quantity * 1000 : item.total_quantity) : remainingMcg;
      const progressPct = totalMcg > 0 ? (remainingMcg / totalMcg) * 100 : 100;
      return { ...item, daysRemaining: Math.min(daysRemaining, 999), progressPct, dailyUsage };
    });
  }, [inventory, protocols]);

  const reorderAlerts = useMemo(() => {
    return inventoryWithDays.filter((i) => i.daysRemaining <= 14);
  }, [inventoryWithDays]);

  async function handleSave() {
    if (!formName.trim() || !formQty) return;
    setSaving(true);
    const { error } = await supabase.from('inventory').insert({
      user_id: user.id,
      compound_name: formName.trim(),
      quantity: parseFloat(formQty),
      total_quantity: parseFloat(formQty),
      unit: formUnit,
      vial_count: parseInt(formVials) || 1,
    });
    if (!error) {
      setFormName('');
      setFormQty('');
      setFormUnit('mg');
      setFormVials('');
      setModalOpen(false);
      await fetchAll();
    }
    setSaving(false);
  }

  function trackClick(vendor, compound) {
    supabase.from('shop_clicks').insert({
      user_id: user?.id || null,
      vendor,
      compound,
      clicked_at: new Date().toISOString(),
    }).then(() => {});
  }

  const s = {
    container: {
      padding: '20px 16px 100px',
      background: '#060F1A',
      fontFamily: 'Inter, sans-serif',
      color: '#E6EDF3',
      overflowY: 'auto',
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    title: { fontSize: 22, fontWeight: 700, margin: 0 },
    addBtn: {
      padding: '8px 16px',
      background: '#027fff',
      border: 'none',
      borderRadius: 10,
      color: '#fff',
      fontSize: 13,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: 'pointer',
    },
    card: {
      background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 14,
      padding: '16px',
      marginBottom: 12,
    },
    // Protocol-sourced card gets an aqua left border
    protocolCard: {
      background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.06)',
      borderLeft: '3px solid #00E7C3',
      borderRadius: 14,
      padding: '16px',
      marginBottom: 12,
    },
    cardTop: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    compoundName: { fontSize: 16, fontWeight: 700, margin: 0 },
    badge: (color, bg) => ({
      padding: '3px 10px',
      borderRadius: 12,
      background: bg,
      color: color,
      fontSize: 11,
      fontWeight: 700,
    }),
    protocolBadge: {
      padding: '3px 10px',
      borderRadius: 12,
      background: 'rgba(0,231,195,0.12)',
      color: '#00E7C3',
      fontSize: 11,
      fontWeight: 700,
    },
    detailRow: {
      display: 'flex',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    detailLabel: { fontSize: 12, color: '#4A6A8A' },
    detailValue: { fontSize: 12, fontWeight: 600, color: '#E6EDF3' },
    progressBg: {
      height: 6,
      borderRadius: 3,
      background: 'rgba(255,255,255,0.06)',
      marginTop: 10,
      overflow: 'hidden',
    },
    sectionTitle: { fontSize: 17, fontWeight: 700, margin: '24px 0 12px' },
    sectionSubtitle: { fontSize: 11, color: '#4A6A8A', fontWeight: 500, marginTop: -8, marginBottom: 12 },
    divider: { height: 1, background: 'rgba(255,255,255,0.06)', margin: '20px 0 16px' },
    alertCard: {
      background: '#0B1929',
      border: '1px solid rgba(255,71,87,0.3)',
      borderRadius: 14,
      padding: '16px',
      marginBottom: 12,
    },
    alertTitle: { fontSize: 15, fontWeight: 700, color: '#FF4757', margin: '0 0 6px' },
    alertDays: { fontSize: 12, color: '#4A6A8A', marginBottom: 12 },
    vendorCard: (highlighted) => ({
      background: highlighted ? 'rgba(0,231,195,0.05)' : '#0F2137',
      border: highlighted ? '1px solid #00E7C3' : '1px solid rgba(255,255,255,0.06)',
      borderRadius: 10,
      padding: '12px 14px',
      marginBottom: 8,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    }),
    vendorName: { fontSize: 14, fontWeight: 600 },
    vendorBadge: {
      fontSize: 10,
      fontWeight: 700,
      color: '#00E7C3',
      background: 'rgba(0,231,195,0.12)',
      padding: '2px 8px',
      borderRadius: 8,
      marginLeft: 8,
    },
    shopBtn: (highlighted) => ({
      padding: '6px 14px',
      border: 'none',
      borderRadius: 8,
      background: highlighted ? '#00E7C3' : '#027fff',
      color: highlighted ? '#060F1A' : '#fff',
      fontSize: 12,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: 'pointer',
    }),
    overlay: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.7)',
      zIndex: 100,
    },
    modal: {
      position: 'fixed',
      bottom: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '100%',
      maxWidth: 390,
      background: '#0B1929',
      borderRadius: '20px 20px 0 0',
      padding: '24px 20px 32px',
      zIndex: 101,
      fontFamily: 'Inter, sans-serif',
      color: '#E6EDF3',
    },
    modalTitle: { fontSize: 18, fontWeight: 700, margin: '0 0 20px' },
    inputGroup: { marginBottom: 14 },
    label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#4A6A8A', marginBottom: 6 },
    input: {
      width: '100%',
      padding: '12px 14px',
      background: '#060F1A',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 10,
      color: '#E6EDF3',
      fontSize: 15,
      fontFamily: 'Inter, sans-serif',
      outline: 'none',
      boxSizing: 'border-box',
    },
    select: {
      width: '100%',
      padding: '12px 14px',
      background: '#060F1A',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 10,
      color: '#E6EDF3',
      fontSize: 15,
      fontFamily: 'Inter, sans-serif',
      outline: 'none',
      boxSizing: 'border-box',
      appearance: 'none',
    },
    saveBtn: {
      width: '100%',
      padding: '14px 0',
      background: saving ? '#025cbf' : '#027fff',
      border: 'none',
      borderRadius: 12,
      color: '#fff',
      fontSize: 15,
      fontWeight: 600,
      fontFamily: 'Inter, sans-serif',
      cursor: saving ? 'not-allowed' : 'pointer',
      marginTop: 8,
    },
    emptyState: { textAlign: 'center', padding: '40px 20px', color: '#4A6A8A', fontSize: 14 },
  };

  if (loading) {
    return (
      <div style={s.container}>
        <div style={s.header}>
          <h1 style={s.title}>My Products</h1>
        </div>
        <div style={s.emptyState}>Loading...</div>
      </div>
    );
  }

  const hasProtocolCompounds = protocolCompounds.length > 0;

  return (
    <div style={s.container}>
      <div style={s.header}>
        <h1 style={s.title}>My Products</h1>
        <Dialog.Root open={modalOpen} onOpenChange={setModalOpen}>
          <Dialog.Trigger asChild>
            <button style={s.addBtn}>Add Item</button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay style={s.overlay} />
            <Dialog.Content style={s.modal}>
              <Dialog.Title style={s.modalTitle}>Add Inventory Item</Dialog.Title>
              <div style={s.inputGroup}>
                <label style={s.label}>Compound Name</label>
                <input
                  style={s.input}
                  placeholder="e.g. BPC-157"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ ...s.inputGroup, flex: 2 }}>
                  <label style={s.label}>Quantity</label>
                  <input
                    type="number"
                    style={s.input}
                    placeholder="e.g. 5"
                    value={formQty}
                    onChange={(e) => setFormQty(e.target.value)}
                    min="0"
                    step="any"
                  />
                </div>
                <div style={{ ...s.inputGroup, flex: 1 }}>
                  <label style={s.label}>Unit</label>
                  <select style={s.select} value={formUnit} onChange={(e) => setFormUnit(e.target.value)}>
                    {UNIT_OPTIONS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={s.inputGroup}>
                <label style={s.label}>Vial Count</label>
                <input
                  type="number"
                  style={s.input}
                  placeholder="e.g. 1"
                  value={formVials}
                  onChange={(e) => setFormVials(e.target.value)}
                  min="1"
                />
              </div>
              <button style={s.saveBtn} onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Item'}
              </button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>

      {/* ── From Your Protocol section ──────────────────────────────────── */}
      {hasProtocolCompounds && (
        <>
          <h2 style={s.sectionTitle}>From Your Protocol</h2>
          <p style={s.sectionSubtitle}>Auto-populated from your active protocol — read only</p>
          {protocolCompounds.map((pc) => (
            <div key={pc.id} style={s.protocolCard}>
              <div style={s.cardTop}>
                <h3 style={s.compoundName}>{pc.compound_name || 'Unknown'}</h3>
                <span style={s.protocolBadge}>Protocol</span>
              </div>
              <div style={s.detailRow}>
                <span style={s.detailLabel}>Dose</span>
                <span style={s.detailValue}>
                  {pc.dose_amount} {pc.dose_unit || 'mcg'}
                </span>
              </div>
              {pc.route && (
                <div style={s.detailRow}>
                  <span style={s.detailLabel}>Route</span>
                  <span style={s.detailValue}>{pc.route}</span>
                </div>
              )}
            </div>
          ))}

          {/* Divider between protocol items and custom items */}
          <div style={s.divider} />
          <h2 style={{ ...s.sectionTitle, marginTop: 0 }}>Custom Items</h2>
        </>
      )}

      {/* ── Manual inventory items ──────────────────────────────────────── */}
      {inventoryWithDays.length === 0 ? (
        <div style={s.emptyState}>
          {hasProtocolCompounds
            ? 'No custom items yet. Tap "Add Item" to track additional products.'
            : 'No inventory items yet. Tap "Add Item" to get started.'}
        </div>
      ) : (
        inventoryWithDays.map((item) => {
          const status = getStatusInfo(item.daysRemaining);
          return (
            <div key={item.id} style={s.card}>
              <div style={s.cardTop}>
                <h3 style={s.compoundName}>{item.compound_name}</h3>
                <span style={s.badge(status.color, status.bg)}>{status.label}</span>
              </div>
              <div style={s.detailRow}>
                <span style={s.detailLabel}>Remaining</span>
                <span style={s.detailValue}>{item.quantity} {item.unit}</span>
              </div>
              <div style={s.detailRow}>
                <span style={s.detailLabel}>Vials</span>
                <span style={s.detailValue}>{item.vial_count || 1}</span>
              </div>
              <div style={s.detailRow}>
                <span style={s.detailLabel}>Days Remaining</span>
                <span style={{ ...s.detailValue, color: status.color }}>
                  {item.daysRemaining >= 999 ? 'N/A' : `${item.daysRemaining} days`}
                </span>
              </div>
              <div style={s.detailRow}>
                <span style={s.detailLabel}>Last Updated</span>
                <span style={s.detailValue}>
                  {new Date(item.updated_at || item.created_at).toLocaleDateString()}
                </span>
              </div>
              <div style={s.progressBg}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(item.progressPct, 100)}%`,
                    borderRadius: 3,
                    background: status.color,
                    transition: 'width 0.3s',
                  }}
                />
              </div>
            </div>
          );
        })
      )}

      {reorderAlerts.length > 0 && (
        <>
          <h2 style={s.sectionTitle}>Reorder Alerts</h2>
          {reorderAlerts.map((item) => (
            <div key={`alert-${item.id}`} style={s.alertCard}>
              <h4 style={s.alertTitle}>Reorder {item.compound_name}</h4>
              <div style={s.alertDays}>
                {item.daysRemaining <= 0 ? 'Out of stock' : `${item.daysRemaining} days remaining`}
              </div>

              <div
                style={s.vendorCard(true)}
                onClick={() => {
                  trackClick('Axis Chems', item.compound_name);
                  window.open('https://axischems.com', '_blank');
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={s.vendorName}>Axis Chems</span>
                  <span style={s.vendorBadge}>Preferred Partner</span>
                </div>
                <button
                  style={s.shopBtn(true)}
                  onClick={(e) => {
                    e.stopPropagation();
                    trackClick('Axis Chems', item.compound_name);
                    window.open('https://axischems.com', '_blank');
                  }}
                >
                  Shop
                </button>
              </div>

              <div style={s.vendorCard(false)}>
                <span style={s.vendorName}>Research Peptides Co</span>
                <button
                  style={s.shopBtn(false)}
                  onClick={() => trackClick('Research Peptides Co', item.compound_name)}
                >
                  View
                </button>
              </div>

              <div style={s.vendorCard(false)}>
                <span style={s.vendorName}>PeptideSciences</span>
                <button
                  style={s.shopBtn(false)}
                  onClick={() => trackClick('PeptideSciences', item.compound_name)}
                >
                  View
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
