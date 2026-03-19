/**
 * SALESCREW — Seed Strategy Library
 * ===================================
 * Run this AFTER setup_schema.gs to populate the 24 strategies
 * (12 OICP for Service clients + 12 PRISM for Product clients).
 *
 * Run: seedStrategyLibrary()
 */

function seedStrategyLibrary() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Strategy_Library");
  if (!sheet) {
    SpreadsheetApp.getUi().alert("❌ Strategy_Library tab not found. Run setupSalescrewSchema() first.");
    return;
  }

  const now = new Date().toISOString();

  // ── OICP Strategies (Service clients) — S1 to S12 ──────────
  const oicpStrategies = [
    ["S1",  "Pain Amplification",       "Directly addresses the prospect's biggest operational pain point with evidence of cost."],
    ["S2",  "Social Proof Stack",        "Leads with relevant case studies, testimonials, and peer-company success stories."],
    ["S3",  "Competitive Displacement",  "Positions against a named competitor or category weakness the prospect likely experiences."],
    ["S4",  "Authority Building",        "Shares insight or data the prospect hasn't seen, positioning sender as a thought leader."],
    ["S5",  "Trigger Event Response",    "References a specific company event (funding, expansion, hire) and links it to the offer."],
    ["S6",  "Mutual Connection",         "Leverages a shared connection, community, or event as the opening hook."],
    ["S7",  "Direct Ask",               "Straightforward value proposition with a clear, low-friction CTA."],
    ["S8",  "Contrarian Insight",        "Challenges a common assumption in the prospect's industry to provoke curiosity."],
    ["S9",  "ROI Calculator",           "Leads with a specific financial outcome (time saved, revenue gained, cost cut)."],
    ["S10", "Before-After Bridge",       "Paints the current state vs. the improved state after using the service."],
    ["S11", "Question-Led",             "Opens with a thought-provoking question that the prospect can't ignore."],
    ["S12", "Story-Led",                "Uses a short narrative of a similar client's transformation journey."]
  ];

  // ── PRISM Strategies (Product clients) — P1 to P12 ─────────
  const prismStrategies = [
    ["P1",  "Demand Signal Match",       "Directly references a procurement notice, tender, or buying signal found in research."],
    ["P2",  "Technical Spec Fit",        "Highlights how the product's specifications match the prospect's requirements."],
    ["P3",  "Price-Value Comparison",    "Positions the product's price competitiveness or total cost of ownership advantage."],
    ["P4",  "Supply Chain Reliability",  "Emphasises delivery reliability, lead times, and logistics advantages."],
    ["P5",  "Sample Offer",             "Leads with a free sample or trial offering to reduce buying risk."],
    ["P6",  "Certification Lead",        "Opens with relevant certifications (IATF 16949, ISO, etc.) as credibility proof."],
    ["P7",  "Capacity Announcement",     "Highlights new capacity, facility expansion, or ability to handle volume."],
    ["P8",  "Industry Benchmark",        "Shares benchmarking data showing product quality vs. industry standards."],
    ["P9",  "Partnership Approach",      "Positions as a long-term strategic partner, not a transactional vendor."],
    ["P10", "Trade Show Follow-Up",      "References a trade show, exhibition, or industry event as the connection point."],
    ["P11", "Geographic Advantage",      "Leverages geographic proximity for faster delivery, easier communication, or local support."],
    ["P12", "Innovation Showcase",       "Leads with a new product, technology, or process innovation relevant to the prospect."]
  ];

  const rows = [];

  oicpStrategies.forEach(([sid, name, desc], i) => {
    rows.push([
      _uuid(),                         // id
      sid,                              // strategy_id
      name,                             // strategy_name
      "OICP",                           // framework
      i + 1,                            // strategy_index
      desc,                             // description
      _promptPlaceholder(sid, name),     // prompt_template
      '["trigger_events","pain_hypothesis"]',   // research_dependencies
      '["case_study","testimonial"]',            // proof_dependencies
      '["Email","WhatsApp","LinkedIn_Note"]',    // applicable_channels
      '[0, 3, 7, 10, 14]',                      // cadence_days
      "TRUE",                           // active
      now,                              // created_at
      now                               // updated_at
    ]);
  });

  prismStrategies.forEach(([sid, name, desc], i) => {
    rows.push([
      _uuid(),
      sid,
      name,
      "PRISM",
      i + 1,
      desc,
      _promptPlaceholder(sid, name),
      '["trigger_events","personalization_hooks"]',
      '["product_spec","certification"]',
      '["Email","WhatsApp","LinkedIn_Note"]',
      '[0, 3, 5, 7, 10]',
      "TRUE",
      now,
      now
    ]);
  });

  // Write all 24 rows starting from row 2
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);

  SpreadsheetApp.getUi().alert(
    "✅ Strategy Library seeded!\n\n" +
    "24 strategies added (12 OICP + 12 PRISM).\n" +
    "You can customise the prompt_template column later."
  );
}


// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

function _uuid() {
  return Utilities.getUuid();
}

function _promptPlaceholder(sid, name) {
  return (
    "You are a world-class B2B copywriter. Strategy: " + name + " (" + sid + ").\n\n" +
    "INPUTS:\n" +
    "- {{prospect_name}}, {{title}} at {{company_name}}\n" +
    "- Research: {{company_summary}}\n" +
    "- Pain hypothesis: {{pain_hypothesis}}\n" +
    "- Trigger events: {{trigger_events}}\n" +
    "- Personalisation hooks: {{personalization_hooks}}\n" +
    "- Client voice brief: {{voice_brief}}\n" +
    "- Proof assets: {{proof_assets}}\n\n" +
    "CHANNEL: {{channel}}\n" +
    "CADENCE DAY: {{cadence_day}}\n\n" +
    "RULES:\n" +
    "- Email: ≤80 words body, subject ≤8 words\n" +
    "- WhatsApp: ≤500 characters total\n" +
    "- LinkedIn Note: ≤280 characters\n" +
    "- LinkedIn DM: ≤300 characters\n" +
    "- No spam trigger words\n" +
    "- Must feel 1:1 written, not template\n\n" +
    "OUTPUT: JSON {subject_line, message_body, hook_used}"
  );
}
