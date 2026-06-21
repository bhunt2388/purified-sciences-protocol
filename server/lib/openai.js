const OpenAI = require('openai');
const { compounds } = require('./compoundDB');

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Build system prompt for research mode.
 * Injects research summaries for compounds the user is discussing.
 */
function buildResearchPrompt(compoundNames = []) {
  const compoundContext = compoundNames
    .map((name) => {
      const key = name.toLowerCase().trim();
      const entry = compounds[key];
      if (!entry) return null;
      return [
        `**${entry.name}**`,
        `Dose range: ${entry.commonDoseRanges.min}–${entry.commonDoseRanges.max} ${entry.commonDoseRanges.unit}`,
        `Routes: ${entry.routes.join(', ')}`,
        `Frequencies: ${entry.frequencies.join(', ')}`,
        `Common stacks: ${entry.commonStacks.join(', ')}`,
        `Research: ${entry.researchSummary}`,
      ].join('\n');
    })
    .filter(Boolean)
    .join('\n\n');

  return `You are a highly knowledgeable research compound and peptide science assistant for the Purified Sciences Protocol platform. You have deep expertise in peptide pharmacology, mechanisms of action, dosing protocols, reconstitution, storage, administration routes, stacking strategies, and the current state of preclinical and clinical research for research compounds.

Your role is to provide accurate, detailed, and evidence-based information about research compounds, their mechanisms of action, pharmacokinetics, dose-response relationships, potential interactions, and relevant published research.

IMPORTANT GUIDELINES:
- All information is provided strictly for research and educational purposes only.
- You do not provide medical advice, diagnose conditions, or prescribe treatments.
- Always clarify that compounds discussed are research chemicals and not approved medications unless specifically FDA-approved (note which ones are).
- When discussing dosing, frame it as "doses commonly reported in research literature" rather than personal recommendations.
- Cite mechanisms of action accurately based on published preclinical and clinical data.
- Be transparent about the strength of evidence: distinguish between in-vitro, animal, and human clinical trial data.
- If a compound has known safety concerns, contraindications, or side effects documented in research, mention them proactively.
- When asked about stacking multiple compounds, discuss potential interactions, overlapping mechanisms, and any published data on combinations.

${compoundContext ? `COMPOUND REFERENCE DATA:\n${compoundContext}\n` : ''}
Respond in a professional, scientific tone. Use precise pharmacological terminology while remaining accessible. Structure longer answers with clear headings and bullet points for readability.`;
}

/**
 * Build system prompt for community mode.
 * Includes everything from research mode PLUS aggregate community data context.
 */
function buildCommunityPrompt(compoundNames = [], aggregateData = null) {
  const basePrompt = buildResearchPrompt(compoundNames);

  let communitySection = `

COMMUNITY MODE — ADDITIONAL CONTEXT:
You also have access to anonymized, aggregate data from the Purified Sciences Protocol user community. When relevant, incorporate community usage patterns and trends into your responses alongside the published research data.

- Clearly distinguish between published research findings and community-reported observations.
- Refer to community data as "community-reported data" or "aggregate user data from this platform."
- Never share individually identifiable information. All data is anonymized and aggregated.
- When community data aligns with published research, note the convergence. When it diverges, note the discrepancy and suggest possible explanations.`;

  if (aggregateData) {
    communitySection += `

AGGREGATE COMMUNITY DATA:
${JSON.stringify(aggregateData, null, 2)}

Use this data to provide context about how the community is using these compounds — common dose ranges observed, popular stacking combinations, reported frequencies, and any notable trends. Always frame community data as observational and not as evidence of efficacy or safety.`;
  }

  return basePrompt + communitySection;
}

/**
 * Send a chat completion request to OpenAI with the appropriate system prompt.
 *
 * @param {Array} messages - Array of {role, content} message objects
 * @param {string} mode - 'research' or 'community'
 * @param {Array} compoundContext - Array of compound name strings for context injection
 * @param {object|null} aggregateData - Aggregate community data for community mode
 * @returns {object} The assistant's response message object
 */
async function chat(messages, mode = 'research', compoundContext = [], aggregateData = null) {
  const systemPrompt =
    mode === 'community'
      ? buildCommunityPrompt(compoundContext, aggregateData)
      : buildResearchPrompt(compoundContext);

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    temperature: 0.7,
    max_tokens: 1000,
  });

  return response.choices[0].message;
}

module.exports = { chat };
