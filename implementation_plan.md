# Salescrew MVP — Implementation Plan

Build the complete Salescrew multi-agent AI sales outreach platform: roughly 16 n8n workflows orchestrating Claude API agents, backed by Google Sheets as the database store, a custom React client portal from scratch, Instantly email delivery, WhatsApp Business API, and Perplexity for research.

### Phasing Strategy
We will adopt a phase-wise approach:
1. Start with the **core infrastructure** and database (Google Sheets).
2. Scaffold individual n8n workflows as exportable `.json` files.
3. You will import the JSON into your Hostinger VPS n8n instance and configure your API credentials (Claude, Perplexity, Instantly, WA, Google).
4. Implement and test one feature at a time.
5. Once workflows are verified, we will build the Custom Client Portal and do full integration testing.

---

## Proposed Changes

### Phase 1: Google Sheets Schema (Foundation)

All tables from [DataSchema.md](file:///Users/tanush/Desktop/salescrew-intro/DataSchema.md) adapted for Google Sheets:

#### [NEW] Google Sheet: `Salescrew_Production`

13 tabs to create in order (substituting Airtable linked records with simple text keys like `client_id` or `campaign_id`):

| # | Table | Key Fields | Links To |
|---|-------|-----------|----------|
| 1 | `Clients` | client_name, service_type, industry_category, voice_brief, outreach_fingerprint | — |
| 2 | `ICP_Segments` | segment_name, framework, target_industries, demand_signal_config | Clients |
| 3 | `Strategy_Library` | strategy_name, framework_type, prompt_template, research_dependencies | — |
| 4 | `Campaigns` | campaign_name, status, cadence_type, cadence_map, max_prospects | Clients |
| 5 | `Master_Registry` | email, client_id, cooling_expiry, permanent_block | Clients |
| 6 | `Prospects` | full_name, email, company_name, sequence_status, dice_score, prism_score | Campaigns, Clients |
| 7 | `Messages` | channel, cadence_day, message_body, status, qa_verdict | Prospects, Campaigns |
| 8 | `Replies` | reply_text, classification, dice_intent_delta, draft_response | Prospects |
| 9 | `Leads` | company_profile, score_breakdown, recommended_opener, softr_status | Prospects, Clients |
| 10 | `Collision_Log` | blocked_email, blocking_client_id, reason | — |
| 11 | `Compliance_Log` | email, opt_out_type, channel, processed_within | Prospects |
| 12 | `Agent_Runs` | agent_name, input_tokens, output_tokens, latency_ms, status | — |
| 13 | `Monthly_Reports` | month, report_text, generated_at | — |

---

### Phase 2: n8n Core Infrastructure Workflows

#### [NEW] WF-10: Registry Check Gate
- Pure logic (Google Sheets lookup), no Claude API
- Input: prospect email, client_id, industry_category
- Checks `Master_Registry` for blocks/cooling
- Returns Pass/Block/Permanent_Block
- Fail-safe: block on error

#### [NEW] WF-15: Slack Alerting Router
- Centralized Slack dispatcher
- Routes by `alert_type` to correct channel with emoji formatting
- 7 channel mappings: #registry-blocks, #hot-leads, #qa-review, #escalations, #system-errors, #unsubscribes, #new-clients

#### [NEW] WF-12: DICE/PRISM Score Updater
- Webhook trigger from engagement events
- Applies delta map for opens, clicks, replies
- Recalculates composite score per formula
- Triggers WF-09 when score ≥ 80

#### [NEW] WF-14: Unsubscribe Handler
- < 5 minute SLA (compliance critical)
- Cancels all queued messages, permanent blocks registry
- Creates compliance log record
- Removes from Instantly + WA blocklist

---

### Phase 3: Client Onboarding Pipeline

#### [NEW] WF-01: Client Intake + ICP Configuration
- Tally.so webhook → n8n
- Calls Claude Agent 1 (ICP Configuration)
- Writes to Clients + ICP_Segments tables
- Conditionally triggers WF-02 if same-category client exists

#### [NEW] WF-02: Client Differentiation
- Calls Claude Agent 2 (Differentiation)
- Assigns unique `outreach_fingerprint`
- Ensures ≤ 2/6 dimension overlap with existing clients

---

### Phase 4: Prospect Enrichment Pipeline

#### [NEW] WF-03 / WF-04: Demand & Research Intelligence
- Instead of Clay, n8n will orchestrate the Perplexity API directly.
- Calls Perplexity API to fetch comprehensive company context, pain hypothesis, and demand signals.
- Calls Claude Agent 4 to synthesize the `company_summary`, `trigger_events`, `personalization_hooks`.
- Scores signals 0-30 and maps to actions. Blocks prospect if research confidence < 60.

#### [NEW] WF-05: Strategy Selection
- Calls Claude Agent 5
- Selects primary + fallback strategy from Strategy_Library
- Flags low-confidence selections for human review

---

### Phase 5: Copy Generation + QA Loop

#### [NEW] WF-06: Copy Generation
- One Claude Agent 6 call per channel per cadence day
- Enforces channel character limits (Email ≤ 80 words, WA ≤ 500 chars, LinkedIn ≤ 280/300 chars)
- Creates Messages record with status = "QA_Pending"

#### [NEW] WF-07: QA Evaluation
- Claude Agent 7 scores on 4 dimensions + compliance gate
- Auto-approve (≥9), human review (7-8), regenerate (≤6 or compliance fail)
- Routes verdicts to appropriate next step

#### [NEW] WF-13: QA Regeneration Loop
- Max 3 attempts before routing to human
- Passes QA improvements back to WF-06 as feedback

---

### Phase 6: Execution + Delivery

#### [NEW] WF-11: Cadence Scheduler
- CRON every 15 min, 08:00-20:00 GST, Mon-Sat
- Fetches eligible prospects, resolves today's channels from cadence_map
- Dispatches to Instantly (email), WA Business API, LinkedIn API
- Advances cadence day, marks sequences complete

#### [NEW] WF-08: Conversation AI Reply Handler
- Inbound reply webhooks from all channels
- Claude Agent 8 classifies into 7 intent categories
- Drafts response, updates DICE score, escalates or auto-sends
- Routes Not_Interested to WF-14

#### [NEW] WF-09: Handoff Dossier + Client Delivery
- Triggered when score ≥ 80
- Claude Agent 9 assembles full intelligence dossier
- Delivers via email, WhatsApp, and Custom Portal
- 24h SLA tracking for client acknowledgment

---

### Phase 7: Reporting + Custom Client Portal

#### [NEW] WF-16: Monthly Collision Report
- CRON: 1st of month, 09:00 GST
- Aggregates registry data by category
- Detects saturation (blocked/total > 30%)
- Posts to Slack #new-clients

#### [NEW] Custom React Client Portal
- Custom web app from scratch, built likely in React/Next.js.
- Reads/writes to the Google Sheets backend via API or Google Sheets SDK.
- Features Kanban view: New → Delivered → Client_Working → Converted/Lost.
- Human approval interfaces for QA review messages.
- Lead dossier display.

---

## Verification Plan

### Automated Tests (n8n workflow execution)

1. **WF-10 Registry Check** — Test with:
   - New email (expect Pass)
   - Permanently blocked email (expect Permanent_Block)
   - Same-category cooling (expect Block)
   - Expired cooling (expect Pass)
   
2. **WF-12 Score Update** — Test with:
   - Email open event (+2 intent)
   - Reply event with delta
   - Score crossing 80 threshold (should trigger WF-09)

3. **WF-07 QA Loop** — Test with:
   - High-quality message (expect Auto_Approve)
   - Medium message (expect Human_Review)
   - Compliance failure (expect Regenerate)

4. **WF-14 Unsubscribe** — Time the end-to-end flow, verify < 5 minutes

### Manual Verification

1. **End-to-end smoke test:** Submit a Tally.so form → verify client created → add test prospect → verify research → verify copy generated → verify QA → verify scheduled send → simulate reply → verify classification → verify score update → verify dossier delivery

2. **Custom Portal:** Log in as test client → verify lead kanban shows delivered leads → verify human approval buttons work

3. **Slack alerts:** Verify correct channels receive correct alert types with proper formatting

> [!NOTE]
> I recommend the user manually verify each phase before moving to the next, since this is a production system handling real prospect outreach.
