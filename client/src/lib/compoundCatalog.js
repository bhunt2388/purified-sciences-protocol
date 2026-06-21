// Master catalog — maps compound names to Axis Chems product data
// Used by AIAssistant (inline cards) and Shop (browse + deep link)

export const CATALOG = [
  { name: 'BPC-157', slug: 'bpc-157', category: 'Healing & Recovery', url: 'https://axischems.com/products/bpc-157', description: 'Tissue repair, gut healing, anti-inflammatory' },
  { name: 'TB-500', slug: 'tb-500', category: 'Healing & Recovery', url: 'https://axischems.com/products/tb-500', description: 'Muscle repair, flexibility, wound healing' },
  { name: 'Ipamorelin', slug: 'ipamorelin', category: 'Growth & Body Comp', url: 'https://axischems.com/products/ipamorelin', description: 'GH secretagogue, clean pulse, no cortisol spike' },
  { name: 'CJC-1295', slug: 'cjc-1295', category: 'Growth & Body Comp', url: 'https://axischems.com/products/cjc-1295', description: 'GHRH analog, sustained GH release' },
  { name: 'Semaglutide', slug: 'semaglutide', category: 'Metabolic', url: 'https://axischems.com/products/semaglutide', description: 'GLP-1 agonist, appetite regulation, fat loss' },
  { name: 'Tirzepatide', slug: 'tirzepatide', category: 'Metabolic', url: 'https://axischems.com/products/tirzepatide', description: 'GLP-1/GIP dual agonist, superior fat loss' },
  { name: 'Retatrutide', slug: 'retatrutide', category: 'Metabolic', url: 'https://axischems.com/products/retatrutide', description: 'Triple agonist, next-gen metabolic compound' },
  { name: 'Tesamorelin', slug: 'tesamorelin', category: 'Growth & Body Comp', url: 'https://axischems.com/products/tesamorelin', description: 'Visceral fat reduction, IGF-1 elevation' },
  { name: 'Sermorelin', slug: 'sermorelin', category: 'Growth & Body Comp', url: 'https://axischems.com/products/sermorelin', description: 'GHRH analog, natural GH stimulation' },
  { name: 'PT-141', slug: 'pt-141', category: 'Sexual Health', url: 'https://axischems.com/products/pt-141', description: 'Melanocortin, libido and arousal' },
  { name: 'GHK-Cu', slug: 'ghk-cu', category: 'Anti-Aging', url: 'https://axischems.com/products/ghk-cu', description: 'Copper peptide, skin, hair, anti-aging' },
  { name: 'NAD+', slug: 'nad-plus', category: 'Longevity', url: 'https://axischems.com/products/nad-plus', description: 'Cellular energy, mitochondrial support' },
  { name: 'Epithalon', slug: 'epithalon', category: 'Longevity', url: 'https://axischems.com/products/epithalon', description: 'Telomere support, anti-aging tetrapeptide' },
  { name: 'Selank', slug: 'selank', category: 'Cognitive', url: 'https://axischems.com/products/selank', description: 'Anxiolytic, cognitive enhancement, nootropic' },
  { name: 'Semax', slug: 'semax', category: 'Cognitive', url: 'https://axischems.com/products/semax', description: 'ACTH analog, focus, neuroprotection' },
  { name: 'Thymosin Alpha-1', slug: 'thymosin-alpha-1', category: 'Immune', url: 'https://axischems.com/products/thymosin-alpha-1', description: 'Immune modulation, antiviral support' },
  { name: 'Melanotan II', slug: 'melanotan-2', category: 'Aesthetic', url: 'https://axischems.com/products/melanotan-2', description: 'Tanning, libido, appetite suppression' },
  { name: 'Kisspeptin-10', slug: 'kisspeptin-10', category: 'Hormonal', url: 'https://axischems.com/products/kisspeptin-10', description: 'LH/FSH stimulation, testosterone support' },
  { name: 'Gonadorelin', slug: 'gonadorelin', category: 'Hormonal', url: 'https://axischems.com/products/gonadorelin', description: 'GnRH analog, testicular function maintenance' },
  { name: 'AOD-9604', slug: 'aod-9604', category: 'Metabolic', url: 'https://axischems.com/products/aod-9604', description: 'HGH fragment, fat metabolism, no IGF-1 impact' },
  { name: 'Hexarelin', slug: 'hexarelin', category: 'Growth & Body Comp', url: 'https://axischems.com/products/hexarelin', description: 'Potent GHRP, cardiac and GH benefits' },
  { name: 'IGF-1 LR3', slug: 'igf-1-lr3', category: 'Growth & Body Comp', url: 'https://axischems.com/products/igf-1-lr3', description: 'Insulin-like growth factor, muscle hypertrophy' },
  { name: 'LL-37', slug: 'll-37', category: 'Immune', url: 'https://axischems.com/products/ll-37', description: 'Antimicrobial peptide, immune defense' },
  { name: 'Methylene Blue', slug: 'methylene-blue', category: 'Cognitive', url: 'https://axischems.com/products/methylene-blue', description: 'Mitochondrial support, cognitive function' },
  { name: 'Oxytocin', slug: 'oxytocin', category: 'Hormonal', url: 'https://axischems.com/products/oxytocin', description: 'Bonding, social behavior, anti-anxiety' },
  { name: 'VIP', slug: 'vip', category: 'Immune', url: 'https://axischems.com/products/vip', description: 'Vasoactive intestinal peptide, anti-inflammatory' },
  { name: 'KPV', slug: 'kpv', category: 'Immune', url: 'https://axischems.com/products/kpv', description: 'Gut healing, anti-inflammatory tripeptide' },
];

// Build a fast lookup: lowercase name → catalog entry
const _index = {};
CATALOG.forEach(p => {
  _index[p.name.toLowerCase()] = p;
  // also index common aliases
  _index[p.slug.replace(/-/g, ' ')] = p;
});

/**
 * Find catalog entries mentioned in a block of text.
 * Returns deduplicated array of matching products.
 */
export function detectCompounds(text) {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found = new Map();
  CATALOG.forEach(product => {
    const key = product.name.toLowerCase();
    // match whole word / boundary
    const regex = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(lower) && !found.has(product.slug)) {
      found.set(product.slug, product);
    }
  });
  return Array.from(found.values()).slice(0, 4); // max 4 cards per message
}

export function getByName(name) {
  return _index[name?.toLowerCase()] || null;
}
