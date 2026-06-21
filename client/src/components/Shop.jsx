import { useState, useEffect } from 'react';
import posthog from '../lib/posthog';

// ─── Product Data ─────────────────────────────────────────────────────────────

const SHOP_URL = 'https://axischems.com?ref=bhunt';

const PRODUCTS = [
  // GLP Series
  { id: 'sema_30',       name: 'Semaglutide',          dose: '30mg',   category: 'GLP Series',      price: 100 },
  { id: 'tirze_10',      name: 'Tirzepatide',           dose: '10mg',   category: 'GLP Series',      price: 80  },
  { id: 'tirze_15',      name: 'Tirzepatide',           dose: '15mg',   category: 'GLP Series',      price: 100 },
  { id: 'tirze_30',      name: 'Tirzepatide',           dose: '30mg',   category: 'GLP Series',      price: 130 },
  { id: 'tirze_50',      name: 'Tirzepatide',           dose: '50mg',   category: 'GLP Series',      price: 250 },
  { id: 'tirze_60',      name: 'Tirzepatide',           dose: '60mg',   category: 'GLP Series',      price: 290 },
  { id: 'reta_10',       name: 'Retatrutide',           dose: '10mg',   category: 'GLP Series',      price: 99  },
  { id: 'reta_15',       name: 'Retatrutide',           dose: '15mg',   category: 'GLP Series',      price: 140 },
  { id: 'reta_20',       name: 'Retatrutide',           dose: '20mg',   category: 'GLP Series',      price: 170 },
  { id: 'reta_30',       name: 'Retatrutide',           dose: '30mg',   category: 'GLP Series',      price: 250 },
  { id: 'reta_50',       name: 'Retatrutide',           dose: '50mg',   category: 'GLP Series',      price: 350 },
  { id: 'cagri_10',      name: 'Cagrilintide',          dose: '10mg',   category: 'GLP Series',      price: 75  },
  // Healing & Recovery
  { id: 'bpc_5',         name: 'BPC-157',               dose: '5mg',    category: 'Healing',         price: 35  },
  { id: 'bpc_10',        name: 'BPC-157',               dose: '10mg',   category: 'Healing',         price: 60  },
  { id: 'tb500_5',       name: 'TB-500',                dose: '5mg',    category: 'Healing',         price: 50  },
  { id: 'tb500_10',      name: 'TB-500',                dose: '10mg',   category: 'Healing',         price: 80  },
  { id: 'bpc_tb_10',     name: 'BPC + TB500 Blend',     dose: '10mg',   category: 'Healing',         price: 70  },
  { id: 'bpc_tb_20',     name: 'BPC + TB500 Blend',     dose: '20mg',   category: 'Healing',         price: 90  },
  { id: 'kpv_5',         name: 'KPV',                   dose: '5mg',    category: 'Healing',         price: 45  },
  { id: 'kpv_10',        name: 'KPV',                   dose: '10mg',   category: 'Healing',         price: 75  },
  { id: 'll37_5',        name: 'LL-37',                 dose: '5mg',    category: 'Healing',         price: 130 },
  { id: 'glow_70',       name: 'GLOW Blend',            dose: '70mg',   category: 'Healing',         price: 125 },
  { id: 'klow_80',       name: 'KLOW Blend',            dose: '80mg',   category: 'Healing',         price: 140 },
  // Longevity
  { id: 'epith_10',      name: 'Epithalon',             dose: '10mg',   category: 'Longevity',       price: 55  },
  { id: 'epith_50',      name: 'Epithalon',             dose: '50mg',   category: 'Longevity',       price: 165 },
  { id: 'foxo4_10',      name: 'FOXO4',                 dose: '10mg',   category: 'Longevity',       price: 250 },
  { id: 'ghkcu_50',      name: 'GHK-Cu',               dose: '50mg',   category: 'Longevity',       price: 60  },
  { id: 'ghkcu_100',     name: 'GHK-Cu',               dose: '100mg',  category: 'Longevity',       price: 80  },
  { id: 'motsc_10',      name: 'MOTS-C',                dose: '10mg',   category: 'Longevity',       price: 50  },
  { id: 'motsc_40',      name: 'MOTS-C',                dose: '40mg',   category: 'Longevity',       price: 150 },
  { id: 'nad_500',       name: 'NAD+',                  dose: '500mg',  category: 'Longevity',       price: 100 },
  { id: 'nad_1000',      name: 'NAD+',                  dose: '1000mg', category: 'Longevity',       price: 100 },
  { id: 'ss31_10',       name: 'SS-31',                 dose: '10mg',   category: 'Longevity',       price: 70  },
  { id: 'ss31_50',       name: 'SS-31',                 dose: '50mg',   category: 'Longevity',       price: 210 },
  { id: 'ta1_10',        name: 'Thymosin Alpha-1',      dose: '10mg',   category: 'Longevity',       price: 185 },
  { id: 'gluta_1500',    name: 'Glutathione',           dose: '1500mg', category: 'Longevity',       price: 80  },
  // Growth Hormone
  { id: 'cjcdac_5',      name: 'CJC-1295 w/DAC',       dose: '5mg',    category: 'Growth Hormone',  price: 55  },
  { id: 'cjcdac_10',     name: 'CJC-1295 w/DAC',       dose: '10mg',   category: 'Growth Hormone',  price: 80  },
  { id: 'cjcnodac_5',    name: 'CJC-1295 w/o DAC',     dose: '5mg',    category: 'Growth Hormone',  price: 50  },
  { id: 'cjcnodac_10',   name: 'CJC-1295 w/o DAC',     dose: '10mg',   category: 'Growth Hormone',  price: 80  },
  { id: 'ipa_5',         name: 'Ipamorelin',            dose: '5mg',    category: 'Growth Hormone',  price: 55  },
  { id: 'ipa_10',        name: 'Ipamorelin',            dose: '10mg',   category: 'Growth Hormone',  price: 75  },
  { id: 'ghrp6_10',      name: 'GHRP-6',               dose: '10mg',   category: 'Growth Hormone',  price: 50  },
  { id: 'tesa_5',        name: 'Tesamorelin',           dose: '5mg',    category: 'Growth Hormone',  price: 60  },
  { id: 'tesa_10',       name: 'Tesamorelin',           dose: '10mg',   category: 'Growth Hormone',  price: 90  },
  { id: 'igf_1',         name: 'IGF1-LR3',              dose: '1mg',    category: 'Growth Hormone',  price: 130 },
  { id: 'amino1mq_5',    name: '5-Amino-1MQ',           dose: '5mg',    category: 'Growth Hormone',  price: 75  },
  { id: 'amino1mq_50',   name: '5-Amino-1MQ',           dose: '50mg',   category: 'Growth Hormone',  price: 160 },
  { id: 'aod_5',         name: 'AOD9604',               dose: '5mg',    category: 'Growth Hormone',  price: 80  },
  { id: 'lcar_500',      name: 'L-Carnitine',           dose: '500mg',  category: 'Growth Hormone',  price: 75  },
  // Nootropics
  { id: 'selank_11',     name: 'Selank',                dose: '11mg',   category: 'Nootropics',      price: 50  },
  { id: 'semax_11',      name: 'Semax',                 dose: '11mg',   category: 'Nootropics',      price: 60  },
  { id: 'dsip_5',        name: 'DSIP',                  dose: '5mg',    category: 'Nootropics',      price: 75  },
  { id: 'pe2228_10',     name: 'PE-22-28',              dose: '10mg',   category: 'Nootropics',      price: 130 },
  { id: 'pt141_10',      name: 'PT-141',                dose: '10mg',   category: 'Nootropics',      price: 60  },
  { id: 'mt2_10',        name: 'Melanotan II',          dose: '10mg',   category: 'Nootropics',      price: 50  },
  { id: 'kiss_10',       name: 'Kisspeptin',            dose: '10mg',   category: 'Nootropics',      price: 92  },
  { id: 'slu_5',         name: 'SLU-PP-332',            dose: '5mg',    category: 'Nootropics',      price: 109 },
  // BAC Water
  { id: 'bac_3',         name: 'BAC Water',             dose: '3mL',    category: 'BAC Water',       price: 7   },
  { id: 'bac_10',        name: 'BAC Water',             dose: '10mL',   category: 'BAC Water',       price: 15  },
  { id: 'bac_30',        name: 'BAC Water',             dose: '30mL',   category: 'BAC Water',       price: 30  },
];

const CATEGORIES = ['All', 'GLP Series', 'Healing', 'Longevity', 'Growth Hormone', 'Nootropics', 'BAC Water'];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Shop({ user, session, initialCompound, onClearCompound }) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');

  // Track shop_viewed on mount
  useEffect(() => {
    posthog.capture('shop_viewed');
  }, []);

  // If an initialCompound was passed in, pre-fill the search
  useEffect(() => {
    if (initialCompound) {
      setSearch(initialCompound);
      if (onClearCompound) onClearCompound();
    }
  }, [initialCompound, onClearCompound]);

  const filtered = PRODUCTS.filter((p) => {
    const matchCat = activeCategory === 'All' || p.category === activeCategory;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.dose.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  // Group filtered products by category for display
  const grouped = CATEGORIES.slice(1).reduce((acc, cat) => {
    const items = filtered.filter((p) => p.category === cat);
    if (items.length) acc[cat] = items;
    return acc;
  }, {});

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100%',
      }}
    >
      {/* ── Header ── */}
      <div style={{ padding: '24px 20px 0' }}>
        <h2
          style={{
            margin: '0 0 4px',
            fontSize: '22px',
            fontWeight: 700,
            color: 'var(--text-primary, #E6EDF3)',
          }}
        >
          Product Catalog
        </h2>
        <p style={{ margin: '0 0 20px', fontSize: '13px', color: 'var(--text-muted, #4A6A8A)' }}>
          Browse available compounds — visit the shop to order.
        </p>

        {/* ── Search ── */}
        <div style={{ position: 'relative', marginBottom: '14px' }}>
          <span
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted, #4A6A8A)',
              fontSize: '14px',
              pointerEvents: 'none',
            }}
          >
            🔍
          </span>
          <input
            type="text"
            placeholder="Search products…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (e.target.value.trim()) {
                posthog.capture('product_searched', { query: e.target.value.trim() });
              }
            }}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '10px 12px 10px 36px',
              borderRadius: '8px',
              border: '1px solid rgba(0,231,195,0.15)',
              background: 'var(--bg-card, #0B1929)',
              color: 'var(--text-primary, #E6EDF3)',
              fontSize: '14px',
              outline: 'none',
            }}
          />
        </div>

        {/* ── Category Pills ── */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => {
                  posthog.capture('category_filtered', { category: cat });
                  setActiveCategory(cat);
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  border: active
                    ? '1px solid var(--aqua, #00E7C3)'
                    : '1px solid rgba(74,106,138,0.4)',
                  background: active ? 'rgba(0,231,195,0.12)' : 'transparent',
                  color: active ? 'var(--aqua, #00E7C3)' : 'var(--text-muted, #4A6A8A)',
                  fontSize: '13px',
                  fontWeight: active ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Product List ── */}
      <div style={{ flex: 1, padding: '0 20px' }}>
        {Object.keys(grouped).length === 0 ? (
          <p
            style={{
              textAlign: 'center',
              color: 'var(--text-muted, #4A6A8A)',
              marginTop: '40px',
              fontSize: '14px',
            }}
          >
            No products match your search.
          </p>
        ) : (
          Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} style={{ marginBottom: '24px' }}>
              {/* Category heading */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginBottom: '10px',
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: 'var(--aqua, #00E7C3)',
                  }}
                >
                  {cat}
                </span>
                <div
                  style={{
                    flex: 1,
                    height: '1px',
                    background: 'rgba(0,231,195,0.12)',
                  }}
                />
              </div>

              {/* Product cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {items.map((product) => (
                  <div
                    key={product.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      background: 'var(--bg-card, #0B1929)',
                      border: '1px solid rgba(2,127,255,0.12)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '14px',
                        fontWeight: 500,
                        color: 'var(--text-primary, #E6EDF3)',
                      }}
                    >
                      {product.name}
                    </span>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--accent, #027fff)',
                        background: 'rgba(2,127,255,0.1)',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        whiteSpace: 'nowrap',
                        marginLeft: '12px',
                      }}
                    >
                      {product.dose}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── Shop Button ── */}
      <div
        style={{
          padding: '16px 20px 24px',
        }}
      >
        <a
          href={SHOP_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => posthog.capture('shop_now_clicked')}
          style={{
            display: 'block',
            width: '100%',
            padding: '14px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #027fff, #00E7C3)',
            color: '#fff',
            fontSize: '16px',
            fontWeight: 700,
            textAlign: 'center',
            textDecoration: 'none',
            letterSpacing: '0.02em',
            boxShadow: '0 4px 20px rgba(0,231,195,0.25)',
          }}
        >
          Shop Now →
        </a>
      </div>
    </div>
  );
}
