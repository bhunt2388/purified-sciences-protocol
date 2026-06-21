const compounds = {
  'bpc-157': {
    name: 'BPC-157',
    aliases: ['BPC157', 'Body Protection Compound-157', 'Bepecin'],
    commonDoseRanges: { min: 200, max: 800, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily'],
    routes: ['SubQ', 'IM', 'Oral'],
    researchSummary: 'BPC-157 is a pentadecapeptide derived from human gastric juice that promotes angiogenesis and accelerates wound healing through upregulation of growth factor expression. It has demonstrated cytoprotective and anti-inflammatory properties in preclinical models of tendon, ligament, muscle, and GI tract injuries. Research suggests it modulates the nitric oxide system and the FAK-paxillin signaling pathway to promote tissue repair.',
    commonStacks: ['TB-500', 'GHK-Cu', 'Ipamorelin'],
  },
  'tb-500': {
    name: 'TB-500',
    aliases: ['TB500', 'Thymosin Beta-4', 'Tβ4'],
    commonDoseRanges: { min: 2, max: 10, unit: 'mg' },
    frequencies: ['2x weekly', '1x weekly'],
    routes: ['SubQ', 'IM'],
    researchSummary: 'TB-500 is a synthetic fraction of thymosin beta-4 that promotes cell migration, blood vessel formation, and tissue repair by sequestering actin monomers and regulating cell motility. It has shown significant benefits in preclinical models of cardiac, dermal, and corneal tissue repair. TB-500 also modulates inflammatory responses by downregulating pro-inflammatory cytokines.',
    commonStacks: ['BPC-157', 'GHK-Cu', 'Ipamorelin'],
  },
  'ipamorelin': {
    name: 'Ipamorelin',
    aliases: ['Ipam', 'NNC 26-0161'],
    commonDoseRanges: { min: 100, max: 300, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily', '3x daily'],
    routes: ['SubQ'],
    researchSummary: 'Ipamorelin is a selective growth hormone secretagogue that stimulates GH release from the anterior pituitary by binding to the ghrelin receptor (GHS-R1a) without significantly affecting cortisol, prolactin, or ACTH levels. It produces a dose-dependent GH pulse similar to natural physiological secretion patterns. Research has demonstrated benefits for bone density, body composition, and recovery in various preclinical models.',
    commonStacks: ['CJC-1295 (no DAC)', 'CJC-1295 (with DAC)', 'Sermorelin'],
  },
  'cjc-1295 (no dac)': {
    name: 'CJC-1295 (no DAC)',
    aliases: ['CJC-1295 without DAC', 'Mod GRF 1-29', 'Modified GRF'],
    commonDoseRanges: { min: 100, max: 300, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily', '3x daily'],
    routes: ['SubQ'],
    researchSummary: 'CJC-1295 without DAC (also known as Mod GRF 1-29) is a modified growth hormone-releasing hormone analog with a short half-life of approximately 30 minutes, producing pulsatile GH release that closely mimics natural physiology. It acts on the GHRH receptor in the anterior pituitary to amplify endogenous GH secretion. Its short duration of action helps preserve the natural GH feedback loop while enhancing overall GH output.',
    commonStacks: ['Ipamorelin', 'GHRP-2', 'GHRP-6'],
  },
  'cjc-1295 (with dac)': {
    name: 'CJC-1295 (with DAC)',
    aliases: ['CJC-1295 DAC', 'Drug Affinity Complex CJC-1295'],
    commonDoseRanges: { min: 1, max: 2, unit: 'mg' },
    frequencies: ['1x weekly', '2x weekly'],
    routes: ['SubQ'],
    researchSummary: 'CJC-1295 with Drug Affinity Complex binds to serum albumin, extending its half-life to 6-8 days and producing a sustained elevation of growth hormone and IGF-1 levels. Clinical studies have shown it increases mean GH concentrations by 2-10 fold and IGF-1 levels by 1.5-3 fold over baseline. The prolonged GH elevation differs from natural pulsatile secretion, which may carry distinct physiological implications.',
    commonStacks: ['Ipamorelin', 'GHRP-6', 'Tesamorelin'],
  },
  'ghrp-2': {
    name: 'GHRP-2',
    aliases: ['Growth Hormone Releasing Peptide 2', 'Pralmorelin'],
    commonDoseRanges: { min: 100, max: 300, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily', '3x daily'],
    routes: ['SubQ'],
    researchSummary: 'GHRP-2 is a synthetic hexapeptide that stimulates GH secretion by acting as an agonist at the ghrelin/GHS receptor, producing one of the strongest GH releases among GHRPs. It also modestly increases cortisol, prolactin, and appetite through ghrelin-receptor-mediated pathways. Research indicates it has cytoprotective effects on the liver and anti-inflammatory properties in various tissue models.',
    commonStacks: ['CJC-1295 (no DAC)', 'Ipamorelin', 'Sermorelin'],
  },
  'ghrp-6': {
    name: 'GHRP-6',
    aliases: ['Growth Hormone Releasing Peptide 6'],
    commonDoseRanges: { min: 100, max: 300, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily', '3x daily'],
    routes: ['SubQ'],
    researchSummary: 'GHRP-6 is a synthetic hexapeptide GH secretagogue that stimulates the anterior pituitary via the ghrelin receptor, producing robust GH release alongside a notable increase in appetite through ghrelin-pathway activation. It has demonstrated cardioprotective properties in ischemia-reperfusion models by reducing infarct size and inflammatory markers. GHRP-6 also stimulates gastric motility and has shown hepatoprotective effects in preclinical liver fibrosis models.',
    commonStacks: ['CJC-1295 (no DAC)', 'CJC-1295 (with DAC)', 'Ipamorelin'],
  },
  'sermorelin': {
    name: 'Sermorelin',
    aliases: ['GRF 1-29', 'Geref'],
    commonDoseRanges: { min: 200, max: 500, unit: 'mcg' },
    frequencies: ['1x daily'],
    routes: ['SubQ'],
    researchSummary: 'Sermorelin is a 29-amino-acid analog of endogenous GHRH that stimulates the pituitary to produce and secrete growth hormone in a physiological, pulsatile manner. It was FDA-approved for diagnostic evaluation and treatment of GH deficiency in children, making it one of the most clinically studied GH peptides. It preserves the hypothalamic-pituitary feedback axis and has a favorable safety profile in long-term use studies.',
    commonStacks: ['Ipamorelin', 'GHRP-2', 'GHRP-6'],
  },
  'ghk-cu': {
    name: 'GHK-Cu',
    aliases: ['Copper Peptide', 'GHK Copper', 'Glycyl-Histidyl-Lysine Copper'],
    commonDoseRanges: { min: 1, max: 3, unit: 'mg' },
    frequencies: ['1x daily'],
    routes: ['SubQ', 'Topical'],
    researchSummary: 'GHK-Cu is a naturally occurring copper-binding tripeptide found in human plasma, saliva, and urine that declines with age. It acts as a potent activator of tissue remodeling by stimulating collagen synthesis, glycosaminoglycan production, and angiogenesis while also recruiting immune cells and exerting antioxidant effects. Genomic studies show it modulates expression of over 4,000 genes, with effects favoring tissue repair, anti-inflammation, and stem cell recruitment.',
    commonStacks: ['BPC-157', 'TB-500', 'Epithalon'],
  },
  'ss-31': {
    name: 'SS-31',
    aliases: ['Elamipretide', 'Bendavia', 'MTP-131'],
    commonDoseRanges: { min: 10, max: 50, unit: 'mg' },
    frequencies: ['1x daily'],
    routes: ['SubQ', 'IV'],
    researchSummary: 'SS-31 is a mitochondria-targeted tetrapeptide that selectively concentrates in the inner mitochondrial membrane, binding to cardiolipin to stabilize electron transport chain complexes and reduce reactive oxygen species production. It has advanced through multiple Phase II and Phase III clinical trials for Barth syndrome and age-related mitochondrial dysfunction. Research demonstrates it improves mitochondrial bioenergetics, reduces oxidative damage, and preserves organ function in models of heart failure, kidney injury, and neurodegeneration.',
    commonStacks: ['NAD+', 'Epithalon', 'Methylene Blue'],
  },
  'pt-141': {
    name: 'PT-141',
    aliases: ['Bremelanotide', 'Vyleesi'],
    commonDoseRanges: { min: 0.5, max: 2, unit: 'mg' },
    frequencies: ['As needed'],
    routes: ['SubQ'],
    researchSummary: 'PT-141 (bremelanotide) is a melanocortin receptor agonist that activates MC3R and MC4R in the central nervous system to modulate sexual arousal pathways, acting through dopaminergic and oxytocinergic signaling rather than vascular mechanisms. It received FDA approval in 2019 as Vyleesi for the treatment of hypoactive sexual desire disorder in premenopausal women. Clinical trials demonstrated statistically significant improvements in desire and reduction in distress related to low sexual desire.',
    commonStacks: ['Ipamorelin', 'CJC-1295 (no DAC)'],
  },
  'tesamorelin': {
    name: 'Tesamorelin',
    aliases: ['Egrifta', 'TH9507'],
    commonDoseRanges: { min: 1, max: 2, unit: 'mg' },
    frequencies: ['1x daily'],
    routes: ['SubQ'],
    researchSummary: 'Tesamorelin is a synthetic GHRH analog with a trans-3-hexenoic acid modification that enhances stability and receptor binding affinity. It is FDA-approved (as Egrifta) for reduction of excess abdominal fat in HIV-positive patients with lipodystrophy, making it one of few peptides with full regulatory approval for body composition. Clinical trials have also demonstrated improvements in cognitive function, with studies showing enhanced verbal memory and executive function in both HIV-positive and older adult populations.',
    commonStacks: ['Ipamorelin', 'CJC-1295 (with DAC)', 'AOD-9604'],
  },
  'hexarelin': {
    name: 'Hexarelin',
    aliases: ['Examorelin', 'HEX'],
    commonDoseRanges: { min: 100, max: 300, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily'],
    routes: ['SubQ'],
    researchSummary: 'Hexarelin is a synthetic hexapeptide GH secretagogue that produces one of the most potent GH releases among GHRPs, acting through both the ghrelin receptor and non-ghrelin-mediated cardiac receptors. It has demonstrated significant cardioprotective effects in preclinical studies, protecting cardiomyocytes from apoptosis and reducing cardiac fibrosis. Unlike other GHRPs, hexarelin exhibits desensitization of the GH response with chronic use, typically requiring cycling protocols.',
    commonStacks: ['CJC-1295 (no DAC)', 'Sermorelin', 'Ipamorelin'],
  },
  'aod-9604': {
    name: 'AOD-9604',
    aliases: ['Advanced Obesity Drug 9604', 'Tyr-hGH Fragment 177-191'],
    commonDoseRanges: { min: 250, max: 500, unit: 'mcg' },
    frequencies: ['1x daily'],
    routes: ['SubQ', 'Oral'],
    researchSummary: 'AOD-9604 is a modified fragment of human growth hormone (amino acids 177-191) that retains the lipolytic activity of GH without its growth-promoting or diabetogenic effects. It stimulates lipolysis and inhibits lipogenesis by mimicking the way natural GH regulates fat metabolism through beta-3 adrenergic receptor-mediated pathways. Clinical studies have demonstrated fat loss without affecting IGF-1 levels, blood glucose, or tissue growth markers.',
    commonStacks: ['Tesamorelin', 'Ipamorelin', 'Semaglutide'],
  },
  'semaglutide': {
    name: 'Semaglutide',
    aliases: ['Ozempic', 'Wegovy', 'Rybelsus'],
    commonDoseRanges: { min: 0.25, max: 2.4, unit: 'mg' },
    frequencies: ['1x weekly'],
    routes: ['SubQ', 'Oral'],
    researchSummary: 'Semaglutide is a long-acting GLP-1 receptor agonist with 94% amino acid homology to native GLP-1, modified with an albumin-binding fatty acid chain that extends its half-life to approximately 7 days. FDA-approved for type 2 diabetes (Ozempic) and chronic weight management (Wegovy), it has demonstrated up to 15-17% body weight reduction in the STEP clinical trial series. It acts centrally to reduce appetite and peripherally to slow gastric emptying and improve insulin sensitivity.',
    commonStacks: ['Tirzepatide', 'AOD-9604', 'BPC-157'],
  },
  'tirzepatide': {
    name: 'Tirzepatide',
    aliases: ['Mounjaro', 'Zepbound', 'LY3298176'],
    commonDoseRanges: { min: 2.5, max: 15, unit: 'mg' },
    frequencies: ['1x weekly'],
    routes: ['SubQ'],
    researchSummary: 'Tirzepatide is a dual GIP/GLP-1 receptor agonist that uniquely activates both incretin pathways, producing superior glycemic control and weight loss compared to selective GLP-1 agonists. In the SURMOUNT-1 trial, it achieved up to 22.5% mean body weight reduction at the highest dose. It enhances insulin secretion, suppresses glucagon, slows gastric emptying, and centrally reduces appetite through complementary hypothalamic signaling pathways.',
    commonStacks: ['Semaglutide', 'BPC-157', 'AOD-9604'],
  },
  'retatrutide': {
    name: 'Retatrutide',
    aliases: ['LY3437943', 'Reta'],
    commonDoseRanges: { min: 1, max: 12, unit: 'mg' },
    frequencies: ['1x weekly'],
    routes: ['SubQ'],
    researchSummary: 'Retatrutide is a triple agonist targeting GIP, GLP-1, and glucagon receptors simultaneously, representing the next generation of incretin-based therapies. In Phase 2 trials, it produced up to 24.2% body weight reduction at 48 weeks, the largest weight loss observed in any obesity pharmacotherapy trial to date. The addition of glucagon receptor agonism increases energy expenditure and hepatic lipid oxidation beyond what dual agonists achieve.',
    commonStacks: ['Semaglutide', 'Tirzepatide', 'BPC-157'],
  },
  'nad+': {
    name: 'NAD+',
    aliases: ['Nicotinamide Adenine Dinucleotide', 'NAD Plus', 'Beta-NAD'],
    commonDoseRanges: { min: 50, max: 500, unit: 'mg' },
    frequencies: ['1x daily', '2x weekly'],
    routes: ['IV', 'SubQ', 'Oral'],
    researchSummary: 'NAD+ is an essential coenzyme involved in over 500 enzymatic reactions, serving as a critical substrate for sirtuins (SIRT1-7) and PARPs that regulate DNA repair, gene expression, and cellular stress responses. Intracellular NAD+ levels decline significantly with age, contributing to mitochondrial dysfunction, genomic instability, and metabolic dysregulation. Supplementation and IV infusion protocols aim to restore NAD+ pools to support cellular energy metabolism, activate longevity-associated sirtuin pathways, and enhance DNA repair capacity.',
    commonStacks: ['Epithalon', 'SS-31', 'Methylene Blue'],
  },
  'epithalon': {
    name: 'Epithalon',
    aliases: ['Epitalon', 'Epithalone', 'AEDG Peptide'],
    commonDoseRanges: { min: 5, max: 10, unit: 'mg' },
    frequencies: ['1x daily'],
    routes: ['SubQ', 'IV'],
    researchSummary: 'Epithalon is a synthetic tetrapeptide (Ala-Glu-Asp-Gly) based on the naturally occurring pineal peptide epithalamin, designed to stimulate telomerase activity and thereby elongate telomeres in somatic cells. Developed by Professor Vladimir Khavinson, it has shown telomere-lengthening effects in human cell cultures and has been associated with increased lifespan in multiple animal models. It also modulates melatonin secretion from the pineal gland, contributing to circadian rhythm normalization and neuroendocrine regulation.',
    commonStacks: ['NAD+', 'GHK-Cu', 'SS-31'],
  },
  'selank': {
    name: 'Selank',
    aliases: ['TP-7', 'Selanc'],
    commonDoseRanges: { min: 200, max: 600, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily'],
    routes: ['Intranasal', 'SubQ'],
    researchSummary: 'Selank is a synthetic heptapeptide analog of the immunomodulatory peptide tuftsin with an added Pro-Gly-Pro sequence for enhanced metabolic stability. It modulates the expression of brain-derived neurotrophic factor (BDNF) and influences the balance of T-helper cytokines, producing both anxiolytic and immunomodulatory effects. Clinical studies in Russia have demonstrated reductions in generalized anxiety disorder symptoms comparable to benzodiazepines but without sedative or addictive properties.',
    commonStacks: ['Semax', 'NAD+', 'Thymosin Alpha-1'],
  },
  'semax': {
    name: 'Semax',
    aliases: ['ACTH 4-10 Pro-Gly-Pro', 'Semax 1%'],
    commonDoseRanges: { min: 200, max: 1000, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily', '3x daily'],
    routes: ['Intranasal', 'SubQ'],
    researchSummary: 'Semax is a synthetic heptapeptide derived from the ACTH(4-10) fragment with a Pro-Gly-Pro C-terminal extension that provides enzymatic stability and enhanced blood-brain barrier penetration. It increases BDNF and NGF expression in the hippocampus and prefrontal cortex, supporting neuroplasticity, cognitive function, and neuroprotection. Approved in Russia for treatment of stroke, cognitive disorders, and peptic ulcers, it has demonstrated nootropic effects without hormonal side effects despite its ACTH origins.',
    commonStacks: ['Selank', 'NAD+', 'Methylene Blue'],
  },
  'thymosin alpha-1': {
    name: 'Thymosin Alpha-1',
    aliases: ['Tα1', 'Ta1', 'Zadaxin'],
    commonDoseRanges: { min: 1, max: 3, unit: 'mg' },
    frequencies: ['2x weekly', '3x weekly', '1x daily'],
    routes: ['SubQ'],
    researchSummary: 'Thymosin Alpha-1 is a 28-amino-acid peptide naturally produced by the thymus gland that plays a central role in adaptive immunity by promoting T-cell maturation, dendritic cell differentiation, and antibody responses. It is approved in over 30 countries (as Zadaxin) for treatment of hepatitis B and C and as an immune adjuvant in cancer immunotherapy. It activates toll-like receptors TLR2 and TLR9 on dendritic cells, bridging innate and adaptive immune responses.',
    commonStacks: ['Thymulin', 'LL-37', 'Selank'],
  },
  'thymulin': {
    name: 'Thymulin',
    aliases: ['Facteur Thymique Serique', 'FTS', 'Thymulin Zinc Complex'],
    commonDoseRanges: { min: 50, max: 200, unit: 'mcg' },
    frequencies: ['1x daily', '3x weekly'],
    routes: ['SubQ', 'Intranasal'],
    researchSummary: 'Thymulin is a zinc-dependent nonapeptide secreted by the thymic epithelium that requires zinc binding for biological activity and plays a critical role in T-cell differentiation and immune regulation. It modulates the hypothalamic-pituitary-adrenal axis and has demonstrated anti-inflammatory effects through inhibition of pro-inflammatory cytokine release in preclinical models. Age-related decline in thymulin levels correlates with immune senescence, making it a target for immunorestoration therapies.',
    commonStacks: ['Thymosin Alpha-1', 'LL-37', 'Selank'],
  },
  'll-37': {
    name: 'LL-37',
    aliases: ['Cathelicidin', 'hCAP18', 'Human Cathelicidin Antimicrobial Peptide'],
    commonDoseRanges: { min: 50, max: 200, unit: 'mcg' },
    frequencies: ['1x daily', '2x daily'],
    routes: ['SubQ', 'Topical'],
    researchSummary: 'LL-37 is the only human cathelicidin antimicrobial peptide, derived from the C-terminal cleavage of hCAP18, with broad-spectrum activity against bacteria, fungi, and enveloped viruses through membrane disruption mechanisms. Beyond direct antimicrobial effects, it functions as a host defense peptide that modulates immune cell chemotaxis, promotes wound healing through angiogenesis, and neutralizes bacterial lipopolysaccharide to prevent excessive inflammation. It also stimulates formation of neutrophil extracellular traps and promotes epithelial cell migration for wound closure.',
    commonStacks: ['Thymosin Alpha-1', 'BPC-157', 'Thymulin'],
  },
  '5-amino-1mq': {
    name: '5-Amino-1MQ',
    aliases: ['5-Amino 1MQ', '5A1MQ', '5-amino-1-methylquinolinium'],
    commonDoseRanges: { min: 50, max: 150, unit: 'mg' },
    frequencies: ['1x daily', '2x daily'],
    routes: ['Oral'],
    researchSummary: '5-Amino-1MQ is a small-molecule selective inhibitor of nicotinamide N-methyltransferase (NNMT), an enzyme overexpressed in adipose tissue that regulates cellular energy expenditure and the NAD+ salvage pathway. By blocking NNMT, it increases intracellular NAD+ and S-adenosylmethionine (SAM) levels, stimulating cellular energy metabolism and reducing lipogenesis. Preclinical studies have shown it reduces body weight, white adipose tissue mass, and adipocyte size without affecting food intake, suggesting a direct metabolic mechanism of action.',
    commonStacks: ['NAD+', 'Semaglutide', 'AOD-9604'],
  },
  'methylene blue': {
    name: 'Methylene Blue',
    aliases: ['Methylthioninium Chloride', 'MB', 'Provayblue'],
    commonDoseRanges: { min: 0.5, max: 4, unit: 'mg/kg' },
    frequencies: ['1x daily'],
    routes: ['Oral', 'IV'],
    researchSummary: 'Methylene Blue is a phenothiazine compound that functions as an alternative electron carrier in the mitochondrial electron transport chain, capable of bypassing Complex I and Complex III blockade to maintain ATP production and reduce electron leak. At low concentrations (0.5-4 mg/kg) it acts as a potent antioxidant, reducing reactive oxygen species by cycling between oxidized and reduced forms, while at higher doses it becomes pro-oxidant. It has demonstrated neuroprotective effects in Alzheimer disease models by inhibiting tau aggregation and monoamine oxidase, and is FDA-approved for treatment of methemoglobinemia.',
    commonStacks: ['NAD+', 'SS-31', 'Semax'],
  },
  'rapamycin': {
    name: 'Rapamycin',
    aliases: ['Sirolimus', 'Rapamune', 'RAPA'],
    commonDoseRanges: { min: 1, max: 6, unit: 'mg' },
    frequencies: ['1x weekly', 'EOD'],
    routes: ['Oral'],
    researchSummary: 'Rapamycin is a macrolide compound that inhibits the mechanistic target of rapamycin (mTOR) pathway, specifically the mTORC1 complex, to modulate cell growth, autophagy, and protein synthesis. It is the most consistently demonstrated pharmacological intervention for lifespan extension in mammals, extending median lifespan by 9-26% across multiple mouse studies including the NIH Interventions Testing Program. Low-dose intermittent protocols are being investigated for geroprotective effects in humans, with early clinical trials showing improvements in immune function, reduced infections, and potential cardiovascular benefits.',
    commonStacks: ['NAD+', 'Epithalon', 'Methylene Blue'],
  },
};

/**
 * Search compounds by name or alias (case-insensitive).
 * Returns an array of matching compound objects.
 */
function searchCompounds(query) {
  if (!query || typeof query !== 'string') return [];
  const q = query.toLowerCase().trim();
  if (q.length === 0) return [];

  return Object.values(compounds).filter((compound) => {
    if (compound.name.toLowerCase().includes(q)) return true;
    return compound.aliases.some((alias) => alias.toLowerCase().includes(q));
  });
}

/**
 * Get a single compound by exact or close name match.
 * Returns the compound object or null.
 */
function getCompound(name) {
  if (!name || typeof name !== 'string') return null;
  const key = name.toLowerCase().trim();

  // Direct key lookup
  if (compounds[key]) return compounds[key];

  // Try matching by name or alias
  for (const compound of Object.values(compounds)) {
    if (compound.name.toLowerCase() === key) return compound;
    if (compound.aliases.some((a) => a.toLowerCase() === key)) return compound;
  }

  return null;
}

module.exports = { compounds, searchCompounds, getCompound };
