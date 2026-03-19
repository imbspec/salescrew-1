# Salescrew — Data Schema
**Engineering Layer v1.0 | Derived from System Architecture v1.0**

This document defines the complete data model for the Salescrew platform. All tables live in **Airtable** as the central data store. n8n reads and writes every table; Softr reads (read-only) for the client portal.

---

## Table of Contents

1. [Entity Relationship Overview](#entity-relationship-overview)
2. [Table: Clients](#1-clients)
3. [Table: ICP_Segments](#2-icp_segments)
4. [Table: Campaigns](#3-campaigns)
5. [Table: Prospects](#4-prospects)
6. [Table: Messages](#5-messages)
7. [Table: Replies](#6-replies)
8. [Table: Leads](#7-leads)
9. [Table: Strategy_Library](#8-strategy_library)
10. [Table: Master_Registry](#9-master_registry)
11. [Table: Collision_Log](#10-collision_log)
12. [Enum Reference](#enum-reference)
13. [Relationship Map](#relationship-map)
14. [Computed Fields Reference](#computed-fields-reference)

---

## Entity Relationship Overview

```
Clients ──────────────────────────────────────────────┐
   │                                                   │
   ├──► ICP_Segments (3–5 per client)                  │
   │                                                   │
   └──► Campaigns ──────────────────────────────────► Prospects
                                                         │
                            ┌────────────────────────────┤
                            │           │                 │
                         Messages    Replies            Leads
                                                         │
                                                         ▼
                                              Master_Registry
                                                    │
                                               Collision_Log

Strategy_Library (standalone — referenced by Prospects.primary_strategy_id)
```

**Primary keys:** All tables use Airtable's auto-generated `id` (Record ID) as primary key unless stated otherwise. `Master_Registry` uses `prospect_email` as its natural primary key.

---

## 1. Clients

Stores one record per client (brand/company paying for Salescrew). Created by Agent 1 (ICP Configuration Agent) on form submission.

```
Clients {
  id:                     string,          // Airtable Record ID (auto)
  client_name:            string,          // Company / brand name
  contact_name:           string,          // Primary point of contact
  contact_email:          string,          // Client's email
  contact_whatsapp:       string,          // E.164 format: +971XXXXXXXXX
  service_type:           enum,            // "Service" | "Product"
  tier:                   enum,            // "Standard" | "Exclusive"
  industry_category:      string,          // e.g. "B2B SaaS", "Steel Components"
  geography_targets:      string[],        // Array: ["UAE", "KSA", "Qatar"]
  onboarding_date:        date,            // ISO 8601
  status:                 enum,            // "Active" | "Paused" | "Churned"
  wa_opted_in:            boolean,         // Client consents to receive WA notifications
  softr_portal_access:    boolean,         // Portal credentials issued
  guarantee_target:       number,          // Qualified leads guaranteed (integer)
  guarantee_deadline:     date,            // ISO 8601
  outreach_fingerprint:   object,          // JSON — set by Agent 2 (Differentiation):
                                           //   { strategy_axes, cadence_type, tone,
                                           //     proof_type, email_format, cta_style }
  voice_brief:            text,            // Long-form: tone, language style, banned words
  competitor_list:        string[],        // Array of competitor names / domains
  disqualifier_criteria:  text,            // Industries / titles / sizes to exclude
  deal_size_range:        string,          // e.g. "AED 50K–500K"
  best_past_clients:      text,            // Free text from onboarding form
  proof_assets:           string[],        // URLs to case studies, testimonials, portfolios
  created_at:             datetime,        // Auto: record creation timestamp
  updated_at:             datetime         // Auto: last modified timestamp
}
```

**Relationships:**
- `Clients` → `ICP_Segments` (1:many) via `ICP_Segments.client_id`
- `Clients` → `Campaigns` (1:many) via `Campaigns.client_id`

---

## 2. ICP_Segments

Stores 3–5 Ideal Customer Profile segments per client. Created by Agent 1 output; each segment is a distinct Airtable record.

```
ICP_Segments {
  id:                     string,          // Airtable Record ID
  client_id:              string,          // Foreign key → Clients.id
  segment_name:           string,          // e.g. "Mid-Market CFO — UAE"
  framework:              enum,            // "OICP" | "PRISM"
  target_industries:      string[],        // Array: ["Logistics", "Real Estate"]
  target_titles:          string[],        // Array: ["CFO", "VP Finance", "Head of Ops"]
  company_size_min:       number,          // Employees or revenue floor
  company_size_max:       number,          // Employees or revenue ceiling
  geography:              string[],        // Array: ["UAE", "Bahrain"]
  min_order_value:        number,          // Product clients: MOV in AED
  demand_signal_config:   object,          // JSON — scoring weights for Agent 3:
                                           //   { relevance_weight, urgency_weight,
                                           //     value_weight, signal_keywords[] }
  fit_score_weight_adj:   object,          // JSON — ICP fit scoring adjustments:
                                           //   { industry_weight, title_weight,
                                           //     geography_weight, size_weight }
  priority_rank:          number,          // 1–5 (1 = highest priority segment)
  active:                 boolean,         // Soft delete / pause per segment
  created_at:             datetime
}
```

**Relationships:**
- `ICP_Segments.client_id` → `Clients.id`
- Referenced by `Campaigns.icp_segment_id`

---

## 3. Campaigns

One campaign = one client × one ICP segment × one time period. Multiple campaigns can run in parallel per client.

```
Campaigns {
  id:                     string,          // Airtable Record ID
  client_id:              string,          // Foreign key → Clients.id
  icp_segment_id:         string,          // Foreign key → ICP_Segments.id
  campaign_name:          string,          // e.g. "UAE CFO Q1 2026"
  cadence_type:           enum,            // "Service_14Day" | "Product_10Day"
  framework:              enum,            // "OICP" | "PRISM"
  campaign_start_date:    date,            // ISO 8601 — cadence Day 0 trigger date
  campaign_end_date:      date,            // ISO 8601 — expected close
  status:                 enum,            // "Draft" | "Active" | "Paused" | "Completed"
  prospect_target_count:  number,          // Total prospects sourced for this campaign
  territory:              string[],        // Array: geography filter applied
  clay_table_id:          string,          // Reference to Clay table/view for this campaign
  instantly_campaign_id:  string,          // Instantly.ai campaign ID (email sequences)
  heyreach_campaign_id:   string,          // HeyReach campaign ID (LinkedIn)
  bsp_wa_number:          string,          // WhatsApp Business number (E.164) for this client
  guarantee_hot_leads:    number,          // Hot leads committed for this campaign
  delivered_hot_leads:    number,          // Computed: count of Leads delivered
  created_at:             datetime,
  updated_at:             datetime
}
```

**Relationships:**
- `Campaigns.client_id` → `Clients.id`
- `Campaigns.icp_segment_id` → `ICP_Segments.id`
- `Campaigns` → `Prospects` (1:many) via `Prospects.campaign_id`

---

## 4. Prospects

The core operational table. One record per prospect per campaign. All agent outputs, engagement signals, and scores live here.

```
Prospects {
  // ─── IDENTITY ───────────────────────────────────────────────
  id:                        string,       // Airtable Record ID
  campaign_id:               string,       // Foreign key → Campaigns.id
  client_id:                 string,       // Foreign key → Clients.id (denormalised)
  first_name:                string,
  last_name:                 string,
  full_name:                 string,       // Computed: first_name + last_name
  title:                     string,       // Job title
  email:                     string,       // Primary email — validated by ZeroBounce
  email_verified:            boolean,      // ZeroBounce result
  email_status:              enum,         // "Valid" | "Risky" | "Invalid" | "Unknown"
  phone:                     string,       // E.164 format
  linkedin_url:              string,       // Full profile URL
  whatsapp_number:           string,       // E.164 — if available from Clay
  whatsapp_ready:            boolean,      // BSP API availability check result

  // ─── COMPANY ────────────────────────────────────────────────
  company_name:              string,
  company_domain:            string,       // e.g. "acme.com"
  company_size:              string,       // e.g. "51–200" (LinkedIn range)
  company_industry:          string,
  company_geography:         string,       // Country / city
  company_revenue_est:       string,       // Clay-enriched, string range

  // ─── SOURCING ────────────────────────────────────────────────
  source:                    enum,         // "Apollo" | "LinkedIn" | "Crunchbase" | "Referral" | "Manual"
  clay_row_id:               string,       // Clay row reference
  sourced_at:                datetime,

  // ─── QUALIFICATION ──────────────────────────────────────────
  fit_score:                 number,       // 0–40 from Clay AI column
  dream_client:              boolean,      // Top 20% by fit_score in campaign
  registry_status:           enum,         // "Clear" | "Blocked" | "Cooling" | "Permanent_Block"

  // ─── DEMAND SIGNAL [Product campaigns only] ─────────────────
  signal_type:               enum,         // "Procurement_Notice" | "Expansion" | "Product_Launch"
                                           //   | "Trade_Show" | "Tender_Issued" | null
  signal_score:              number,       // 0–30 (Agent 3 output); null for service campaigns
  signal_relevance:          number,       // 0–10 component
  signal_urgency:            number,       // 0–10 component
  signal_value:              number,       // 0–10 component
  signal_action:             enum,         // "Immediate" | "Active_Pipeline" | "Watchlist"
                                           //   | "Discard" | null

  // ─── RESEARCH BRIEF [Agent 4 output] ────────────────────────
  company_summary:           text,
  trigger_events:            object,       // JSON array: [{event, date, source}] max 3
  personalization_hooks:     object,       // JSON array: [{hook_text, confidence}] max 3
  pain_hypothesis:           text,
  conversation_angle:        text,
  urgency_level:             enum,         // "High" | "Medium" | "Low"
  research_confidence_score: number,       // 0–100; < 60 = blocked
  research_sources:          string[],     // URLs used: Perplexity, LinkedIn, etc.
  research_completed_at:     datetime,

  // ─── STRATEGY [Agent 5 output] ──────────────────────────────
  primary_strategy_id:       string,       // Foreign key → Strategy_Library.id
  primary_strategy_score:    number,       // 0–30 (OICP) or 0–40 (PRISM)
  fallback_strategy_id:      string,       // Foreign key → Strategy_Library.id
  fallback_strategy_score:   number,
  strategy_justification:    text,         // Agent 5 reasoning
  strategy_flag:             boolean,      // true = needs more research
  strategy_assigned_at:      datetime,

  // ─── ENGAGEMENT SIGNALS ─────────────────────────────────────
  email_opened:              boolean,      // Any email opened
  email_clicked:             boolean,      // Any link clicked
  email_open_count:          number,       // Total open events
  email_click_count:         number,       // Total click events
  linkedin_viewed:           boolean,      // Profile view sent
  linkedin_connected:        boolean,      // Connection accepted
  linkedin_dm_sent:          boolean,      // Day 8 DM sent
  wa_sent:                   boolean,      // At least 1 WA sent
  wa_read:                   boolean,      // Read receipt received
  wa_replied:                boolean,      // Any WA reply received
  last_engagement_at:        datetime,     // Most recent event timestamp

  // ─── DICE SCORE [Service clients] ───────────────────────────
  dice_fit:                  number,       // 0–40 (= fit_score from Clay)
  dice_intent:               number,       // 0–40 (accumulated signal points)
  dice_velocity:             number,       // 0–20 (recency of last engagement)
  dice_score:                number,       // Computed: (fit×0.4) + (intent×0.4) + (velocity×0.2)
                                           // Airtable formula field
  // ─── PRISM SCORE [Product clients] ─────────────────────────
  prism_product_fit:         number,       // 0–40
  prism_demand_signal:       number,       // 0–40 (= signal_score from Agent 3)
  prism_timeline_urgency:    number,       // 0–20
  prism_score:               number,       // Computed: (fit×0.4)+(signal×0.4)+(urgency×0.2)
                                           // Airtable formula field

  // ─── LEAD BAND ──────────────────────────────────────────────
  lead_band:                 enum,         // "Hot" | "Warm" | "Cold" | "Suppressed"
                                           // Computed from DICE/PRISM score

  // ─── SEQUENCE STATUS ────────────────────────────────────────
  sequence_status:           enum,         // "Pending" | "Active" | "Paused"
                                           //   | "Completed" | "Unsubscribed" | "Blocked"
  current_cadence_day:       number,       // 0–14 (service) or 0–10 (product)
  campaign_start_date:       date,         // When Day 0 was/will be sent
  scheduled_resume_date:     date,         // Set on Timing classification
  proof_stage:               enum,         // Product only: "Digital_Only" | "Physical_Sample"
                                           //   | "Sample_Sent" | null

  // ─── HANDOFF ────────────────────────────────────────────────
  handoff_triggered:         boolean,
  handoff_triggered_at:      datetime,
  lead_id:                   string,       // Foreign key → Leads.id (once handed off)

  // ─── META ────────────────────────────────────────────────────
  created_at:                datetime,
  updated_at:                datetime,
  notes:                     text          // Internal team notes
}
```

**Relationships:**
- `Prospects.campaign_id` → `Campaigns.id`
- `Prospects.client_id` → `Clients.id`
- `Prospects.primary_strategy_id` → `Strategy_Library.id`
- `Prospects.fallback_strategy_id` → `Strategy_Library.id`
- `Prospects.lead_id` → `Leads.id`
- `Prospects` → `Messages` (1:many) via `Messages.prospect_id`
- `Prospects` → `Replies` (1:many) via `Replies.prospect_id`

---

## 5. Messages

One record per message per prospect per channel. QA scores and send status tracked per record.

```
Messages {
  id:                     string,          // Airtable Record ID
  prospect_id:            string,          // Foreign key → Prospects.id
  campaign_id:            string,          // Foreign key → Campaigns.id (denormalised)
  client_id:              string,          // Foreign key → Clients.id (denormalised)
  strategy_id:            string,          // Foreign key → Strategy_Library.id
  channel:                enum,            // "Email" | "WhatsApp" | "LinkedIn_Note"
                                           //   | "LinkedIn_DM"
  cadence_day:            number,          // Day in cadence: 0, 1, 3, 4, 7, 8, 10, 12, 14
  subject_line:           string,          // Email only; null for WA/LI
  message_body:           text,            // Full message content
  hook_used:              string,          // Which personalization hook was applied
  generation_attempts:    number,          // 1–3 (QA loop counter)

  // ─── QA SCORES [Agent 7 output] ─────────────────────────────
  qa_personalization:     number,          // 1–10
  qa_clarity:             number,          // 1–10
  qa_brevity:             number,          // 1–10
  qa_tone:                number,          // 1–10
  qa_compliance:          enum,            // "Pass" | "Fail" (gate — blocks send if Fail)
  qa_overall:             number,          // 1–10
  qa_verdict:             enum,            // "Auto_Approve" | "Human_Review" | "Regenerate"
  qa_improvements:        text,            // Agent 7 feedback (used in regeneration loop)
  qa_evaluated_at:        datetime,

  // ─── APPROVAL ───────────────────────────────────────────────
  status:                 enum,            // "Draft" | "QA_Pending" | "Human_Review"
                                           //   | "Approved" | "Sent" | "Failed" | "Blocked"
  approved_by:            enum,            // "Auto" | "Human"
  approved_at:            datetime,
  human_reviewer:         string,          // Team member name (if human-approved)

  // ─── SEND DATA ───────────────────────────────────────────────
  sent_at:                datetime,
  instantly_message_id:   string,          // Instantly.ai send reference (email)
  heyreach_action_id:     string,          // HeyReach action reference (LinkedIn)
  bsp_message_id:         string,          // BSP API message ID (WhatsApp)
  delivery_status:        enum,            // "Pending" | "Delivered" | "Bounced"
                                           //   | "Spam" | "Unknown"

  // ─── META ────────────────────────────────────────────────────
  created_at:             datetime,
  updated_at:             datetime
}
```

**Relationships:**
- `Messages.prospect_id` → `Prospects.id`
- `Messages.campaign_id` → `Campaigns.id`
- `Messages.strategy_id` → `Strategy_Library.id`

---

## 6. Replies

One record per inbound reply from any channel. Agent 8 (Conversation AI) writes the classification and draft response.

```
Replies {
  id:                          string,     // Airtable Record ID
  prospect_id:                 string,     // Foreign key → Prospects.id
  campaign_id:                 string,     // Foreign key → Campaigns.id (denormalised)
  client_id:                   string,     // Foreign key → Clients.id (denormalised)
  in_reply_to_message_id:      string,     // Foreign key → Messages.id (which msg triggered reply)
  channel:                     enum,       // "Email" | "WhatsApp" | "LinkedIn_DM"
  received_at:                 datetime,
  reply_text:                  text,       // Raw inbound reply content

  // ─── CONVERSATION AI OUTPUT [Agent 8] ───────────────────────
  classification:              enum,       // "Positive_Intent" | "Curious_Inquiry" | "Referral"
                                           //   | "Objection" | "Timing" | "Not_Interested"
                                           //   | "Out_Of_Office"
  draft_response:              text,       // Agent 8 suggested reply
  escalate:                    boolean,    // true = human must handle
  escalation_reason:           text,       // Why escalation triggered
  recommended_strategy_switch: boolean,   // true = change primary_strategy_id
  new_strategy_id:             string,     // Foreign key → Strategy_Library.id (if switch)
  dice_intent_delta:           number,     // Points added to Prospects.dice_intent
  classified_at:               datetime,

  // ─── TIMING OBJECTION ────────────────────────────────────────
  extracted_resume_date:       date,       // Parsed from reply (Timing classification)

  // ─── REFERRAL ────────────────────────────────────────────────
  referral_contact_name:       string,     // Extracted new contact name
  referral_company:            string,     // Extracted company
  referral_prospect_id:        string,     // → new Prospects.id once created

  // ─── RESPONSE HANDLING ──────────────────────────────────────
  response_status:             enum,       // "Pending" | "Auto_Sent" | "Human_Approved"
                                           //   | "Sent" | "Escalated" | "No_Response_Needed"
  responded_at:                datetime,
  responded_by:                enum,       // "Auto" | "Human"
  slack_alert_sent:            boolean,
  slack_alert_channel:         string,     // e.g. "#escalations"
  slack_alert_at:              datetime,

  // ─── META ────────────────────────────────────────────────────
  created_at:                  datetime,
  updated_at:                  datetime
}
```

**Relationships:**
- `Replies.prospect_id` → `Prospects.id`
- `Replies.in_reply_to_message_id` → `Messages.id`
- `Replies.new_strategy_id` → `Strategy_Library.id`

---

## 7. Leads

Created when a prospect's DICE or PRISM score crosses 80. Contains the full Handoff Dossier (Agent 9 output) and delivery tracking.

```
Leads {
  id:                     string,          // Airtable Record ID
  prospect_id:            string,          // Foreign key → Prospects.id
  campaign_id:            string,          // Foreign key → Campaigns.id (denormalised)
  client_id:              string,          // Foreign key → Clients.id (denormalised)

  // ─── SCORE AT HANDOFF ────────────────────────────────────────
  scoring_model:          enum,            // "DICE" | "PRISM"
  final_score:            number,          // DICE or PRISM score at trigger
  dice_fit:               number,          // Snapshot at handoff
  dice_intent:            number,          // Snapshot at handoff
  dice_velocity:          number,          // Snapshot at handoff
  prism_product_fit:      number,          // Snapshot at handoff
  prism_demand_signal:    number,          // Snapshot at handoff
  prism_timeline_urgency: number,          // Snapshot at handoff

  // ─── HANDOFF DOSSIER [Agent 9 output] ───────────────────────
  company_profile:        text,            // Company overview + key contacts
  research_summary:       text,            // Trigger events + research highlights
  conversation_history:   text,            // All messages + replies, chronological
  score_breakdown:        text,            // DICE/PRISM evidence with signals
  recommended_opener:     text,            // 1–2 sentence opener for first call
  objection_notes:        text,            // Known objections from reply classification
  dossier_generated_at:   datetime,

  // ─── PROOF OF VALUE [Product only] ──────────────────────────
  pov_triggered:          boolean,
  pov_type:               enum,            // "Digital_Portfolio" | "Physical_Sample" | null
  pov_status:             enum,            // "Not_Required" | "Auto_Requested" | "Sent" | null
  pov_sent_at:            datetime,

  // ─── DELIVERY ────────────────────────────────────────────────
  delivered_to_client:    boolean,
  delivered_at:           datetime,
  delivery_channels:      enum[],          // Array: ["Email", "WhatsApp", "Softr"]
  client_sla_deadline:    datetime,        // delivered_at + 24 hours
  client_acknowledged:    boolean,
  client_acknowledged_at: datetime,

  // ─── PIPELINE STATUS ─────────────────────────────────────────
  softr_status:           enum,            // "Hot" | "Delivered" | "Client_Working"
                                           //   | "Converted" | "Lost"
  client_outcome:         enum,            // "Meeting_Booked" | "Proposal_Sent"
                                           //   | "Closed_Won" | "Closed_Lost" | "No_Update"
  outcome_updated_at:     datetime,

  // ─── META ────────────────────────────────────────────────────
  created_at:             datetime,
  updated_at:             datetime
}
```

**Relationships:**
- `Leads.prospect_id` → `Prospects.id`
- `Leads.campaign_id` → `Campaigns.id`

---

## 8. Strategy_Library

24 static rows (12 OICP + 12 PRISM strategies). Rarely updated; seed data. Referenced by agents for prompt template retrieval.

```
Strategy_Library {
  id:                     string,          // Airtable Record ID
  strategy_id:            string,          // e.g. "S1", "S12", "P1", "P12" (unique, human-readable)
  strategy_name:          string,          // e.g. "Pain Amplification", "Social Proof Stack"
  framework:              enum,            // "OICP" | "PRISM"
  strategy_index:         number,          // 1–12 within framework
  description:            text,            // Short description for Agent 5 (strategy selection)
  prompt_template:        text,            // Full prompt template passed to Agent 6 (Copy Generation)
  research_dependencies:  string[],        // Which Research Brief fields must be populated:
                                           //   e.g. ["trigger_events", "pain_hypothesis"]
  proof_dependencies:     string[],        // Required proof assets:
                                           //   e.g. ["case_study", "testimonial", "roi_data"]
  applicable_channels:    enum[],          // ["Email", "WhatsApp", "LinkedIn_Note", "LinkedIn_DM"]
  cadence_days:           number[],        // Recommended cadence days: e.g. [0, 7, 14]
  active:                 boolean,         // Soft delete
  created_at:             datetime,
  updated_at:             datetime
}
```

**Relationships:**
- Referenced by `Prospects.primary_strategy_id` and `Prospects.fallback_strategy_id`
- Referenced by `Messages.strategy_id`
- Referenced by `Replies.new_strategy_id`

---

## 9. Master_Registry

Global deduplication table. Prevents the same prospect from being contacted by two clients in the same category simultaneously. Primary key is `prospect_email`.

```
Master_Registry {
  id:                     string,          // Airtable Record ID
  prospect_email:         string,          // PRIMARY KEY — unique index enforced
  prospect_name:          string,
  company_name:           string,
  company_domain:         string,
  category:               string,          // Client's industry_category at time of entry
  client_id:              string,          // Foreign key → Clients.id (current owner)
  campaign_id:            string,          // Foreign key → Campaigns.id (campaign that claimed)
  date_entered:           datetime,        // When prospect first assigned to a client
  cooling_expiry:         datetime,        // date_entered + 90 days
                                           // After this: available to new client in same category
  permanent_block:        boolean,         // true = Hard No / Unsubscribe — never contact again
  permanent_block_reason: enum,            // "Hard_No" | "Unsubscribe" | "Legal_Request" | null
  permanent_block_at:     datetime,
  last_updated:           datetime
}
```

**Relationships:**
- `Master_Registry.client_id` → `Clients.id`
- `Master_Registry.campaign_id` → `Campaigns.id`
- `Master_Registry` → `Collision_Log` (1:many) via `Collision_Log.registry_entry_id`

**Constraints:**
- `prospect_email` must be unique
- `permanent_block = true` overrides all cooling logic — no exceptions
- n8n checks this table BEFORE any prospect enters Airtable

---

## 10. Collision_Log

Audit log of every registry block event. One record per block occurrence.

```
Collision_Log {
  id:                     string,          // Airtable Record ID
  registry_entry_id:      string,          // Foreign key → Master_Registry.id
  prospect_email:         string,          // Denormalised for fast lookup
  prospect_name:          string,          // Denormalised
  company_name:           string,          // Denormalised
  blocked_client_id:      string,          // Foreign key → Clients.id (client who was blocked)
  blocked_campaign_id:    string,          // Foreign key → Campaigns.id
  owner_client_id:        string,          // Foreign key → Clients.id (the client who owns the prospect)
  block_type:             enum,            // "Same_Category_Active" | "Cooling_Period"
                                           //   | "Permanent_Block"
  block_reason:           text,            // Human-readable explanation
  blocked_at:             datetime,
  replacement_sourced:    boolean,         // Did Clay source a replacement prospect?
  replacement_prospect_id: string,         // Foreign key → Prospects.id (if sourced)
  slack_alerted:          boolean,
  slack_alert_at:         datetime,
  resolved:               boolean,         // Manually resolved by team
  resolved_at:            datetime,
  notes:                  text
}
```

**Relationships:**
- `Collision_Log.registry_entry_id` → `Master_Registry.id`
- `Collision_Log.blocked_client_id` → `Clients.id`
- `Collision_Log.owner_client_id` → `Clients.id`
- `Collision_Log.replacement_prospect_id` → `Prospects.id`

---

## Enum Reference

| Table | Field | Values |
|---|---|---|
| Clients | `service_type` | `"Service"` `"Product"` |
| Clients | `tier` | `"Standard"` `"Exclusive"` |
| Clients | `status` | `"Active"` `"Paused"` `"Churned"` |
| Campaigns | `cadence_type` | `"Service_14Day"` `"Product_10Day"` |
| Campaigns | `framework` | `"OICP"` `"PRISM"` |
| Campaigns | `status` | `"Draft"` `"Active"` `"Paused"` `"Completed"` |
| Prospects | `email_status` | `"Valid"` `"Risky"` `"Invalid"` `"Unknown"` |
| Prospects | `source` | `"Apollo"` `"LinkedIn"` `"Crunchbase"` `"Referral"` `"Manual"` |
| Prospects | `registry_status` | `"Clear"` `"Blocked"` `"Cooling"` `"Permanent_Block"` |
| Prospects | `signal_type` | `"Procurement_Notice"` `"Expansion"` `"Product_Launch"` `"Trade_Show"` `"Tender_Issued"` `null` |
| Prospects | `signal_action` | `"Immediate"` `"Active_Pipeline"` `"Watchlist"` `"Discard"` `null` |
| Prospects | `urgency_level` | `"High"` `"Medium"` `"Low"` |
| Prospects | `lead_band` | `"Hot"` `"Warm"` `"Cold"` `"Suppressed"` |
| Prospects | `sequence_status` | `"Pending"` `"Active"` `"Paused"` `"Completed"` `"Unsubscribed"` `"Blocked"` |
| Prospects | `proof_stage` | `"Digital_Only"` `"Physical_Sample"` `"Sample_Sent"` `null` |
| ICP_Segments | `framework` | `"OICP"` `"PRISM"` |
| Messages | `channel` | `"Email"` `"WhatsApp"` `"LinkedIn_Note"` `"LinkedIn_DM"` |
| Messages | `qa_compliance` | `"Pass"` `"Fail"` |
| Messages | `qa_verdict` | `"Auto_Approve"` `"Human_Review"` `"Regenerate"` |
| Messages | `status` | `"Draft"` `"QA_Pending"` `"Human_Review"` `"Approved"` `"Sent"` `"Failed"` `"Blocked"` |
| Messages | `approved_by` | `"Auto"` `"Human"` |
| Messages | `delivery_status` | `"Pending"` `"Delivered"` `"Bounced"` `"Spam"` `"Unknown"` |
| Replies | `channel` | `"Email"` `"WhatsApp"` `"LinkedIn_DM"` |
| Replies | `classification` | `"Positive_Intent"` `"Curious_Inquiry"` `"Referral"` `"Objection"` `"Timing"` `"Not_Interested"` `"Out_Of_Office"` |
| Replies | `response_status` | `"Pending"` `"Auto_Sent"` `"Human_Approved"` `"Sent"` `"Escalated"` `"No_Response_Needed"` |
| Replies | `responded_by` | `"Auto"` `"Human"` |
| Leads | `scoring_model` | `"DICE"` `"PRISM"` |
| Leads | `pov_type` | `"Digital_Portfolio"` `"Physical_Sample"` `null` |
| Leads | `pov_status` | `"Not_Required"` `"Auto_Requested"` `"Sent"` `null` |
| Leads | `softr_status` | `"Hot"` `"Delivered"` `"Client_Working"` `"Converted"` `"Lost"` |
| Leads | `client_outcome` | `"Meeting_Booked"` `"Proposal_Sent"` `"Closed_Won"` `"Closed_Lost"` `"No_Update"` |
| Strategy_Library | `framework` | `"OICP"` `"PRISM"` |
| Master_Registry | `permanent_block_reason` | `"Hard_No"` `"Unsubscribe"` `"Legal_Request"` `null` |
| Collision_Log | `block_type` | `"Same_Category_Active"` `"Cooling_Period"` `"Permanent_Block"` |

---

## Relationship Map

```
Clients ─────────────────────────────────────────────────────────────────────────
  │ 1:many                                                                         
  ├──► ICP_Segments (client_id)                                                    
  ├──► Campaigns (client_id)                                                       
  └──► Master_Registry (client_id — current owner)                                 
  
Campaigns ───────────────────────────────────────────────────────────────────────
  │ 1:many
  ├──► Prospects (campaign_id)
  ├──► Master_Registry (campaign_id)
  └──► Collision_Log (blocked_campaign_id)
  
Prospects ───────────────────────────────────────────────────────────────────────
  │ 1:many
  ├──► Messages (prospect_id)
  ├──► Replies (prospect_id)
  └──► 1:1
       └──► Leads (prospect_id)
  │ many:1
  ├──► Strategy_Library (primary_strategy_id)
  └──► Strategy_Library (fallback_strategy_id)
  
Messages ────────────────────────────────────────────────────────────────────────
  │ many:1
  └──► Strategy_Library (strategy_id)
  │ 1:many
  └──► Replies (in_reply_to_message_id)
  
Replies ─────────────────────────────────────────────────────────────────────────
  │ many:1
  └──► Strategy_Library (new_strategy_id — optional)
  
Master_Registry ─────────────────────────────────────────────────────────────────
  │ 1:many
  └──► Collision_Log (registry_entry_id)
```

---

## Computed Fields Reference

These are Airtable **formula fields** — calculated automatically, not written by n8n.

| Table | Field | Formula Logic |
|---|---|---|
| Prospects | `full_name` | `{first_name} & " " & {last_name}` |
| Prospects | `dice_score` | `({dice_fit} * 0.4) + ({dice_intent} * 0.4) + ({dice_velocity} * 0.2)` |
| Prospects | `prism_score` | `({prism_product_fit} * 0.4) + ({prism_demand_signal} * 0.4) + ({prism_timeline_urgency} * 0.2)` |
| Prospects | `lead_band` | `IF(score >= 80, "Hot", IF(score >= 40, "Warm", IF(sequence_status = "Unsubscribed", "Suppressed", "Cold")))` |
| Prospects | `dice_velocity` | `IF(last_engagement < 1 day, 20, IF(last_engagement < 7 days, 10, IF(last_engagement < 14 days, 3, 0)))` |
| Campaigns | `delivered_hot_leads` | `COUNTIF(Leads, campaign_id = this.id)` |
| Leads | `client_sla_deadline` | `{delivered_at} + 24 hours` |
| Master_Registry | `cooling_expiry` | `DATEADD({date_entered}, 90, 'days')` |

---

*Salescrew Data Schema v1.0 — Engineering Layer — March 2026*
*Derived from System Architecture v1.0 and PRD v1.0*
