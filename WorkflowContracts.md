# Salescrew — API / Workflow Contract Document
**Engineering Layer v1.0 | March 2026**

Every agent and n8n automation is defined here as a typed contract. n8n is the runtime for all workflows; Claude API is invoked by HTTP Request nodes. Airtable is the shared state store.

---

## Table of Contents

**Claude API Agents**
1. [WF-01: ICP Configuration Agent](#wf-01-icp-configuration-agent)
2. [WF-02: Client Differentiation Agent](#wf-02-client-differentiation-agent)
3. [WF-03: Demand Signal Detection Agent](#wf-03-demand-signal-detection-agent)
4. [WF-04: Research Intelligence Agent](#wf-04-research-intelligence-agent)
5. [WF-05: Strategy Selection Agent](#wf-05-strategy-selection-agent)
6. [WF-06: Copy Generation Agent](#wf-06-copy-generation-agent)
7. [WF-07: QA Evaluation Agent](#wf-07-qa-evaluation-agent)
8. [WF-08: Conversation AI Agent](#wf-08-conversation-ai-agent)
9. [WF-09: Handoff Dossier Generator](#wf-09-handoff-dossier-generator)

**n8n System Workflows**
10. [WF-10: Registry Check Gate](#wf-10-registry-check-gate)
11. [WF-11: Cadence Scheduler](#wf-11-cadence-scheduler)
12. [WF-12: DICE / PRISM Score Updater](#wf-12-dice--prism-score-updater)
13. [WF-13: QA Regeneration Loop](#wf-13-qa-regeneration-loop)
14. [WF-14: Unsubscribe / Hard-No Handler](#wf-14-unsubscribe--hard-no-handler)
15. [WF-15: Slack Alerting Router](#wf-15-slack-alerting-router)
16. [WF-16: Monthly Collision Report](#wf-16-monthly-collision-report)

---

## WF-01: ICP Configuration Agent

```
Name:     ICP Configuration Agent
Agent:    Claude API
Runtime:  n8n HTTP Request node
```

### Trigger
```
Event:    Tally.so form submission webhook → n8n
Once per client onboarding
```

### Input
```json
{
  "client_id": "string",
  "form_data": {
    "client_name": "string",
    "service_type": "Service | Product",
    "industry_category": "string",
    "geography_targets": ["string"],
    "best_past_clients": "string",
    "deal_size_range": "string",
    "competitor_list": ["string"],
    "disqualifier_criteria": "string",
    "target_titles": ["string"],
    "target_industries": ["string"],
    "voice_brief": "string",
    "proof_assets": ["url"]
  }
}
```

### Output
```json
{
  "icp_segments": [
    {
      "segment_name": "string",
      "framework": "OICP | PRISM",
      "target_industries": ["string"],
      "target_titles": ["string"],
      "company_size_min": "number",
      "company_size_max": "number",
      "geography": ["string"],
      "min_order_value": "number | null",
      "demand_signal_config": {
        "relevance_weight": "number",
        "urgency_weight": "number",
        "value_weight": "number",
        "signal_keywords": ["string"]
      },
      "priority_rank": "number (1–5)"
    }
  ],
  "outreach_fingerprint_draft": "object"
}
```

### Writes To
| Table | Fields Written |
|---|---|
| `Clients` | `industry_category`, `geography_targets`, `voice_brief`, `competitor_list`, `disqualifier_criteria`, `deal_size_range`, `proof_assets` |
| `ICP_Segments` | All fields — 3–5 new records |

### Failure Handling
| Failure | Action |
|---|---|
| Tally webhook malformed | n8n: 400 response; Slack `#new-clients` alert |
| Claude API timeout / error | Retry ×2 (exponential backoff 5s, 15s) |
| Output JSON invalid / unparseable | Retry ×1 with stricter prompt; if still invalid → Slack `#new-clients` + manual queue |
| Less than 3 segments returned | Flag in Airtable `notes`; alert Slack `#new-clients` |

---

## WF-02: Client Differentiation Agent

```
Name:     Client Differentiation Agent
Agent:    Claude API
Runtime:  n8n HTTP Request node
```

### Trigger
```
Event:    WF-01 complete AND same-category client already exists in Clients table
Condition: Airtable lookup finds ≥1 Clients record with matching industry_category
```

### Input
```json
{
  "new_client": {
    "client_id": "string",
    "industry_category": "string",
    "icp_segments": "array",
    "voice_brief": "string",
    "proof_assets": ["url"]
  },
  "existing_same_category_clients": [
    {
      "client_id": "string",
      "outreach_fingerprint": "object"
    }
  ]
}
```

### Output
```json
{
  "outreach_fingerprint": {
    "strategy_axes": "string",
    "cadence_type": "string",
    "tone": "string",
    "proof_type": "string",
    "email_format": "string",
    "cta_style": "string"
  },
  "differentiation_notes": "string"
}
```

### Writes To
| Table | Fields Written |
|---|---|
| `Clients` | `outreach_fingerprint` |

### Failure Handling
| Failure | Action |
|---|---|
| No same-category client found | Skip WF-02; assign default fingerprint template |
| Claude API error | Retry ×2; if fails → assign default fingerprint + Slack `#new-clients` alert |
| Output fingerprint duplicates existing client | Flag in Airtable `notes`; manual differentiation review |

---

## WF-03: Demand Signal Detection Agent

```
Name:     Demand Signal Detection Agent
Agent:    Claude API
Runtime:  n8n HTTP Request node
Scope:    Product clients ONLY
```

### Trigger
```
Event:    New prospect added to Clay table for a Product campaign
          n8n detects Campaigns.service_type = "Product"
```

### Input
```json
{
  "prospect_id": "string",
  "client_product_profile": {
    "product_category": "string",
    "min_order_value": "number",
    "target_industries": ["string"]
  },
  "clay_raw_data": {
    "company_name": "string",
    "industry": "string",
    "company_size": "string",
    "recent_news": "string",
    "linkedin_activity": "string"
  },
  "demand_signal_config": "object"
}
```

### Output
```json
{
  "signal_type": "Procurement_Notice | Expansion | Product_Launch | Trade_Show | Tender_Issued | null",
  "signal_score": "number (0–30)",
  "signal_relevance": "number (0–10)",
  "signal_urgency": "number (0–10)",
  "signal_value": "number (0–10)",
  "signal_action": "Immediate | Active_Pipeline | Watchlist | Discard",
  "signal_evidence": "string"
}
```

**Score → Action mapping:**
```
≥ 22 → Immediate outreach
15–21 → Active_Pipeline
8–14  → Watchlist
< 8   → Discard (prospect removed from pipeline)
```

### Writes To
| Table | Fields Written |
|---|---|
| `Prospects` | `signal_type`, `signal_score`, `signal_relevance`, `signal_urgency`, `signal_value`, `signal_action` |

### Failure Handling
| Failure | Action |
|---|---|
| Claude API error | Retry ×2; if fails → default `signal_action = "Watchlist"`, flag in `notes` |
| Output missing required fields | Retry ×1; if still invalid → `signal_action = "Watchlist"` |
| `signal_action = "Discard"` | n8n: set `Prospects.sequence_status = "Blocked"`; stop pipeline |

---

## WF-04: Research Intelligence Agent

```
Name:     Research Intelligence Agent
Agent:    Claude API
Runtime:  n8n HTTP Request node
```

### Trigger
```
Event:    Prospect passes Registry Check (WF-10) AND ICP fit_score ≥ 25
          AND (service campaign OR signal_action ≠ "Discard")
          Prospects.sequence_status set to "Research_Pending"
```

### Input
```json
{
  "prospect_id": "string",
  "company_name": "string",
  "company_domain": "string",
  "contact": {
    "full_name": "string",
    "title": "string",
    "linkedin_url": "string"
  },
  "industry": "string",
  "client_service_description": "string",
  "perplexity_output": "string",
  "clay_linkedin_summary": "string"
}
```

### Output
```json
{
  "company_summary": "string",
  "trigger_events": [
    { "event": "string", "date": "string", "source": "url" }
  ],
  "personalization_hooks": [
    { "hook_text": "string", "confidence": "number (0–100)" }
  ],
  "pain_hypothesis": "string",
  "conversation_angle": "string",
  "urgency_level": "High | Medium | Low",
  "research_confidence_score": "number (0–100)",
  "research_sources": ["url"]
}
```

### Writes To
| Table | Fields Written |
|---|---|
| `Prospects` | `company_summary`, `trigger_events`, `personalization_hooks`, `pain_hypothesis`, `conversation_angle`, `urgency_level`, `research_confidence_score`, `research_sources`, `research_completed_at` |

### Failure Handling
| Failure | Action |
|---|---|
| Claude API error | Retry ×2 (backoff 5s, 20s) |
| `research_confidence_score < 60` | Set `Prospects.sequence_status = "Blocked"`; Slack `#qa-review`; human must manually review |
| Perplexity API unavailable | Proceed with Clay data only; note in `research_sources`; reduced confidence expected |
| Output JSON invalid | Retry ×1 with structured output prompt; if still invalid → Slack `#qa-review` + manual queue |

**Retries:** 2
**Fallback:** Manual research queue (Slack `#qa-review`)

---

## WF-05: Strategy Selection Agent

```
Name:     Strategy Selection Agent
Agent:    Claude API
Runtime:  n8n HTTP Request node
```

### Trigger
```
Event:    Airtable automation: Prospects.research_confidence_score ≥ 60
          → fires n8n webhook
```

### Input
```json
{
  "prospect_id": "string",
  "research_brief": {
    "company_summary": "string",
    "trigger_events": "array",
    "personalization_hooks": "array",
    "pain_hypothesis": "string",
    "conversation_angle": "string",
    "urgency_level": "string"
  },
  "framework": "OICP | PRISM",
  "strategy_library": [
    {
      "strategy_id": "string",
      "strategy_name": "string",
      "description": "string",
      "research_dependencies": ["string"],
      "proof_dependencies": ["string"]
    }
  ],
  "outreach_fingerprint": "object"
}
```

### Output
```json
{
  "primary_strategy": {
    "strategy_id": "string",
    "strategy_name": "string",
    "score": "number (0–30 OICP | 0–40 PRISM)",
    "justification": "string"
  },
  "fallback_strategy": {
    "strategy_id": "string",
    "strategy_name": "string",
    "score": "number",
    "justification": "string"
  },
  "flag": "boolean"
}
```

**Flag logic:**
```
OICP: top score < 15/30 → flag = true
PRISM: top score < 24/40 → flag = true
```

### Writes To
| Table | Fields Written |
|---|---|
| `Prospects` | `primary_strategy_id`, `primary_strategy_score`, `fallback_strategy_id`, `fallback_strategy_score`, `strategy_justification`, `strategy_flag`, `strategy_assigned_at` |

### Failure Handling
| Failure | Action |
|---|---|
| Claude API error | Retry ×2; if fails → Slack `#qa-review` + hold prospect |
| `flag = true` | Add `notes` to Airtable; Slack `#qa-review`; deprioritise but do not discard |
| Strategy ID returned not in Strategy_Library | Reject output; retry ×1; if still invalid → Slack alert + manual assignment |

**Retries:** 2
**Fallback:** Manual strategy assignment via Slack `#qa-review`

---

## WF-06: Copy Generation Agent

```
Name:     Copy Generation Agent
Agent:    Claude API
Runtime:  n8n HTTP Request node (one call per channel)
```

### Trigger
```
Event:    Strategy assigned to prospect (Prospects.strategy_assigned_at set)
          — fires once per channel per cadence day
          Also re-triggered by: WF-08 strategy switch recommendation
```

### Input
```json
{
  "prospect_id": "string",
  "channel": "Email | WhatsApp | LinkedIn_Note | LinkedIn_DM",
  "cadence_day": "number",
  "research_brief": "object",
  "strategy_prompt_template": "string",
  "outreach_fingerprint": "object",
  "voice_brief": "string",
  "prospect_context": {
    "full_name": "string",
    "title": "string",
    "company_name": "string",
    "personalization_hooks": "array"
  },
  "previous_messages": ["string"],
  "generation_attempt": "number (1–3)"
}
```

**Channel constraints enforced in prompt:**
```
Email:          subject ≤ 10 words; body ≤ 80 words
WhatsApp:       ≤ 500 characters; conversational tone
LinkedIn Note:  ≤ 280 characters
LinkedIn DM:    ≤ 300 characters
```

### Output
```json
{
  "subject_line": "string | null",
  "message_body": "string",
  "channel": "string",
  "hook_used": "string",
  "confidence": "number (0–100)"
}
```

### Writes To
| Table | Fields Written |
|---|---|
| `Messages` | `prospect_id`, `campaign_id`, `strategy_id`, `channel`, `cadence_day`, `subject_line`, `message_body`, `hook_used`, `generation_attempts`, `status = "QA_Pending"`, `created_at` |

### Failure Handling
| Failure | Action |
|---|---|
| Claude API error | Retry ×2; if fails → Slack `#qa-review` + `status = "Failed"` |
| Character limit exceeded | Re-prompt with explicit constraint; counts as same attempt |
| QA score < 7 (from WF-07) | WF-13 loops back to WF-06 with QA feedback; max 3 total attempts |
| 3 attempts all fail QA | `Status = "Failed"`; Slack `#qa-review` for human rewrite |

**Retries:** 2 (API errors) + 3 QA loops (via WF-13)
**Fallback:** Human rewrite queue via Slack `#qa-review`

---

## WF-07: QA Evaluation Agent

```
Name:     QA Evaluation Agent
Agent:    Claude API
Runtime:  n8n HTTP Request node
```

### Trigger
```
Event:    New Messages record created with status = "QA_Pending"
          Fires immediately after every WF-06 invocation
```

### Input
```json
{
  "message_id": "string",
  "message_body": "string",
  "subject_line": "string | null",
  "channel": "string",
  "prospect_context": {
    "full_name": "string",
    "title": "string",
    "company_name": "string"
  },
  "hook_used": "string",
  "generation_attempt": "number"
}
```

### Output
```json
{
  "personalization": "number (1–10)",
  "clarity": "number (1–10)",
  "brevity": "number (1–10)",
  "tone": "number (1–10)",
  "compliance": "Pass | Fail",
  "overall": "number (1–10)",
  "verdict": "Auto_Approve | Human_Review | Regenerate",
  "improvements": "string"
}
```

**Verdict logic:**
```
compliance = Fail    → Hard block; verdict = "Regenerate"; never send regardless of score
overall ≥ 9          → verdict = "Auto_Approve"
overall 7–8          → verdict = "Human_Review"
overall < 7          → verdict = "Regenerate"
dream_client = true  → override Auto_Approve to "Human_Review" if overall ≤ 9
```

### Writes To
| Table | Fields Written |
|---|---|
| `Messages` | `qa_personalization`, `qa_clarity`, `qa_brevity`, `qa_tone`, `qa_compliance`, `qa_overall`, `qa_verdict`, `qa_improvements`, `qa_evaluated_at`, `status` |

### Failure Handling
| Failure | Action |
|---|---|
| Claude API error | Retry ×2; if fails → `verdict = "Human_Review"`; Slack `#qa-review` |
| `compliance = Fail` | Block send; route to WF-13 regeneration loop immediately |
| `verdict = "Regenerate"` | Fire WF-13 (increment attempt counter) |
| `verdict = "Human_Review"` | Slack `#qa-review`; hold for human approval |

**Retries:** 2 (API errors)

---

## WF-08: Conversation AI Agent

```
Name:     Conversation AI Agent
Agent:    Claude API
Runtime:  n8n HTTP Request node
```

### Trigger
```
Event:    Inbound reply webhook received from any channel:
          Instantly.ai reply → n8n
          BSP API (WhatsApp) reply event → n8n
          HeyReach LinkedIn reply → n8n
```

### Input
```json
{
  "prospect_id": "string",
  "reply_text": "string",
  "channel": "Email | WhatsApp | LinkedIn_DM",
  "received_at": "datetime",
  "conversation_history": [
    {
      "direction": "Outbound | Inbound",
      "channel": "string",
      "body": "string",
      "sent_at": "datetime"
    }
  ],
  "prospect_context": {
    "full_name": "string",
    "company_name": "string",
    "current_strategy_id": "string",
    "dice_score": "number",
    "prism_score": "number"
  }
}
```

**conversation_history:** last 5 messages (outbound + inbound), chronological

### Output
```json
{
  "classification": "Positive_Intent | Curious_Inquiry | Referral | Objection | Timing | Not_Interested | Out_Of_Office",
  "draft_response": "string | null",
  "escalate": "boolean",
  "escalation_reason": "string | null",
  "recommended_strategy_switch": "boolean",
  "new_strategy_id": "string | null",
  "dice_intent_delta": "number",
  "extracted_resume_date": "date | null",
  "referral_contact": {
    "name": "string | null",
    "company": "string | null"
  }
}
```

**Classification → action mapping:**
```
Positive_Intent   → escalate: true → pause sequence → Slack #escalations (30-min SLA)
Curious_Inquiry   → escalate: true → draft_response → Slack #escalations (human approves)
Referral          → escalate: false → auto-send thank you → create new Prospect record
Objection         → escalate: false → auto-send 1 clarifying question
Timing            → escalate: false → extract date → schedule resume → pause sequence
Not_Interested    → escalate: false → graceful removal → fire WF-14
Out_Of_Office     → escalate: false → parse return date → auto-resume in +2 days
```

### Writes To
| Table | Fields Written |
|---|---|
| `Replies` | `classification`, `draft_response`, `escalate`, `escalation_reason`, `recommended_strategy_switch`, `new_strategy_id`, `dice_intent_delta`, `extracted_resume_date`, `classified_at` |
| `Prospects` | `sequence_status` (Paused/Unsubscribed), `scheduled_resume_date`, `dice_intent` (+= delta) |

### Failure Handling
| Failure | Action |
|---|---|
| Claude API error | Retry ×2; if fails → `escalate: true`; Slack `#escalations` with raw reply text |
| Classification ambiguous / null | Default to `escalate: true`; Slack `#escalations` for human classification |
| `Not_Interested` classified | Immediately fire WF-14 (< 5 minutes SLA) |
| Referral extracted but no contact details | Create partial Prospect record; flag for manual enrichment |

**Retries:** 2
**Fallback:** Escalate to human + raw reply text to Slack `#escalations`

---

## WF-09: Handoff Dossier Generator

```
Name:     Handoff Dossier Generator
Agent:    Claude API
Runtime:  n8n HTTP Request node
```

### Trigger
```
Event:    Airtable formula: DICE ≥ 80 OR PRISM ≥ 80
          Airtable automation fires n8n webhook with prospect_id
          Special rule: Procurement notice → bypasses score threshold
```

### Input
```json
{
  "prospect_id": "string",
  "client_id": "string",
  "prospect": "full Prospects record",
  "all_messages": "Messages[] — all sent messages, chronological",
  "all_replies": "Replies[] — all inbound replies, chronological",
  "research_brief": "object",
  "client_profile": {
    "client_name": "string",
    "service_type": "string",
    "deal_size_range": "string",
    "proof_assets": ["url"]
  },
  "dice_score": "number",
  "prism_score": "number"
}
```

### Output
```json
{
  "company_profile": "string",
  "research_summary": "string",
  "conversation_history_formatted": "string",
  "score_breakdown": "string",
  "recommended_opener": "string (1–2 sentences)",
  "objection_notes": "string",
  "client_sla": "string"
}
```

### Writes To
| Table | Fields Written |
|---|---|
| `Leads` | All dossier fields; `delivered_to_client`, `delivered_at`, `client_sla_deadline`, `softr_status = "Delivered"` |
| `Prospects` | `handoff_triggered = true`, `handoff_triggered_at`, `lead_id` |

### Delivers To
```
1. Client email (via Instantly.ai) — primary
2. Client WhatsApp (via BSP) — if Clients.wa_opted_in = true
3. Softr kanban → "Delivered" status (auto via Airtable)
4. Slack #hot-leads — internal alert
```

### Failure Handling
| Failure | Action |
|---|---|
| Claude API error | Retry ×2; if fails → send raw data snapshot to client email + Slack `#hot-leads` |
| Email delivery failure (Instantly) | Retry ×3; fallback → send via team Gmail; log in `Leads.delivery_channels` |
| WhatsApp delivery failure (BSP) | Skip WA; email is primary; log failure |
| Score drops below 80 before dossier sent | Proceed anyway — score was valid at trigger point |

**Retries:** 2 (Claude); 3 (email delivery)
**Fallback:** Raw data email + Slack `#hot-leads` manual handoff

---

## WF-10: Registry Check Gate

```
Name:     Registry Check Gate
Type:     n8n automation (no Claude API)
Runtime:  n8n
```

### Trigger
```
Event:    New prospect data arrives from Clay webhook
          Fires BEFORE any prospect enters Airtable Prospects table
```

### Input
```json
{
  "prospect_email": "string",
  "company_name": "string",
  "requesting_client_id": "string",
  "campaign_id": "string",
  "industry_category": "string"
}
```

### Logic
```
1. Lookup prospect_email in Master_Registry
2. Not found → PASS → proceed to enrichment
3. Found + permanent_block = true → PERMANENT BLOCK (no exception)
4. Found + same category + cooling_expiry > NOW → BLOCK
5. Found + cooling_expiry ≤ NOW → PASS (cooling expired)
```

### Output
```json
{
  "result": "Pass | Block | Permanent_Block",
  "block_reason": "string | null",
  "registry_entry_id": "string | null",
  "owner_client_id": "string | null"
}
```

### Writes To (on BLOCK)
| Table | Action |
|---|---|
| `Collision_Log` | New record with block details |
| `Master_Registry` | No change — owner remains |

### On PASS: Writes To
| Table | Action |
|---|---|
| `Master_Registry` | New record: `prospect_email`, `client_id`, `campaign_id`, `date_entered`, `cooling_expiry = NOW + 90 days` |
| `Prospects` | New record created with `registry_status = "Clear"` |

### Failure Handling
| Failure | Action |
|---|---|
| Airtable API error | Retry ×3; if still fails → BLOCK by default (fail-safe); Slack `#registry-blocks` |
| Lookup timeout | Same as above — block by default |
| Replacement sourcing (after block) | n8n triggers Clay to source 1 replacement prospect from same ICP filter |

**SLA:** < 30 seconds per prospect check

---

## WF-11: Cadence Scheduler

```
Name:     Cadence Scheduler
Type:     n8n scheduled workflow
Runtime:  n8n (cron trigger — runs every 15 minutes)
```

### Trigger
```
Event:    n8n cron: every 15 minutes
          Checks for prospects where:
          - sequence_status = "Active"
          - campaign_start_date + current_cadence_day = TODAY (or overdue)
          - No send already logged for this cadence_day + channel
```

### Input (per qualifying prospect)
```json
{
  "prospect_id": "string",
  "campaign_id": "string",
  "cadence_type": "Service_14Day | Product_10Day",
  "current_cadence_day": "number",
  "channels_for_day": ["Email", "LinkedIn_Note", "WhatsApp", "LinkedIn_DM"],
  "engagement_flags": {
    "email_opened": "boolean",
    "email_clicked": "boolean",
    "linkedin_connected": "boolean"
  }
}
```

**WhatsApp send gate (checked inline):**
```
WA allowed only if: email_opened = true OR email_clicked = true OR linkedin_connected = true
Exception: Product client + GCC trade show referral (wa_ready = true, implicit opt-in)
```

### Output
```
For each qualifying prospect × channel:
  → Dispatch send to appropriate channel tool:
     Email → POST to Instantly.ai API
     LinkedIn Note / DM → POST to HeyReach API
     WhatsApp → POST to BSP API (SleekFlow / WATI)
  → Update Prospects.current_cadence_day
```

### Writes To
| Table | Fields Written |
|---|---|
| `Messages` | `status = "Sent"`, `sent_at`, channel-specific send reference ID |
| `Prospects` | `current_cadence_day + 1`, `last_engagement_at` |

### Failure Handling
| Failure | Action |
|---|---|
| Channel API error (Instantly / HeyReach / BSP) | Retry ×3 (5-min intervals); if still fails → `Messages.delivery_status = "Failed"`; Slack `#qa-review` |
| WA gate fails check | Skip WA; log in `Messages.status = "Blocked"`; queue email instead |
| Prospect paused mid-send | Skip; log; do not mark cadence day as complete |
| All channels fail for a prospect | Escalate: Slack `#qa-review` with prospect_id |

---

## WF-12: DICE / PRISM Score Updater

```
Name:     DICE / PRISM Score Updater
Type:     n8n event-driven workflow (no Claude API)
Runtime:  n8n
```

### Trigger
```
Event:    Any engagement webhook received:
          - Instantly.ai open/click webhook
          - HeyReach connection-accepted webhook
          - BSP WhatsApp read receipt / reply webhook
          - Manual DICE delta (e.g. meeting booked — sent from team)
```

### Input
```json
{
  "prospect_id": "string",
  "event_type": "email_open | email_click | linkedin_connected | wa_read | replied_interest | detailed_questions | meeting_booked",
  "event_timestamp": "datetime"
}
```

**Intent delta table:**
```
email_open          → +3  dice_intent
email_click         → +8  dice_intent
linkedin_connected  → +5  dice_intent
wa_read             → +2  dice_intent
replied_interest    → +20 dice_intent
detailed_questions  → +25 dice_intent
meeting_booked      → +35 dice_intent
```

**Velocity recalculation:**
```
event within 24h of now  → dice_velocity = 20
event within 7 days      → dice_velocity = 10
event within 14 days     → dice_velocity = 3
older than 14 days       → dice_velocity = 0
```

### Output
```
Updated Prospects record; Airtable formula recalculates dice_score / prism_score automatically
If new score ≥ 80 → Airtable automation fires WF-09 webhook
```

### Writes To
| Table | Fields Written |
|---|---|
| `Prospects` | Relevant engagement flags, `dice_intent` (+=delta), `dice_velocity`, `last_engagement_at` |

### Failure Handling
| Failure | Action |
|---|---|
| Airtable write error | Retry ×3; if still fails → log to n8n execution log; Slack `#qa-review` |
| Duplicate webhook received | n8n idempotency check on `event_type + event_timestamp`; ignore duplicate |
| Webhook from unknown prospect | Log and discard; no action |

---

## WF-13: QA Regeneration Loop

```
Name:     QA Regeneration Loop
Type:     n8n sub-workflow (orchestrates WF-06 + WF-07)
Runtime:  n8n
```

### Trigger
```
Event:    WF-07 returns verdict = "Regenerate"
          AND Messages.generation_attempts < 3
```

### Input
```json
{
  "message_id": "string",
  "prospect_id": "string",
  "channel": "string",
  "cadence_day": "number",
  "generation_attempt": "number (current)",
  "qa_improvements": "string"
}
```

### Logic
```
attempt < 3:
  → Append qa_improvements to WF-06 input
  → Call WF-06 (increment generation_attempt)
  → Call WF-07 on new output
  → Loop

attempt = 3 AND verdict still = "Regenerate":
  → Messages.status = "Failed"
  → Slack #qa-review: "3 QA fails — manual rewrite needed"
  → Stop loop
```

### Failure Handling
| Failure | Action |
|---|---|
| WF-06 or WF-07 API error during loop | Treat as failed attempt; increment counter; if at limit → fail |
| Loop never terminates | n8n max-execution guard: abort after 10 minutes; Slack `#qa-review` |

---

## WF-14: Unsubscribe / Hard-No Handler

```
Name:     Unsubscribe / Hard-No Handler
Type:     n8n event-driven workflow
Runtime:  n8n
SLA:      < 5 minutes from trigger to completion
```

### Trigger
```
Event:    WF-08 returns classification = "Not_Interested"
          OR direct unsubscribe link click (Instantly.ai webhook)
          OR BSP opt-out keyword received ("STOP", "Remove me", equivalent in Arabic)
```

### Input
```json
{
  "prospect_id": "string",
  "prospect_email": "string",
  "whatsapp_number": "string | null",
  "trigger_channel": "Email | WhatsApp | LinkedIn_DM",
  "trigger_timestamp": "datetime"
}
```

### Logic
```
1. Instantly.ai: unsubscribe prospect from ALL sequences
2. HeyReach: cancel all queued LinkedIn actions for prospect
3. BSP: add number to opt-out list
4. Airtable Prospects: sequence_status = "Unsubscribed"
5. Airtable Master_Registry: permanent_block = true, permanent_block_reason = "Unsubscribe"
6. Log to Collision_Log (block_type = "Permanent_Block")
```

### Writes To
| Table | Fields Written |
|---|---|
| `Prospects` | `sequence_status = "Unsubscribed"` |
| `Master_Registry` | `permanent_block = true`, `permanent_block_reason`, `permanent_block_at` |
| `Collision_Log` | New record |

### Failure Handling
| Failure | Action |
|---|---|
| Any channel unsub API fails | Retry ×5 (aggressive — compliance critical); manual follow-up if still fails |
| Airtable write fails | Retry ×5; Slack `#registry-blocks` for manual block if needed |
| Partial completion (some channels done) | Log which channels completed; retry remaining; never proceed without full block |

---

## WF-15: Slack Alerting Router

```
Name:     Slack Alerting Router
Type:     n8n sub-workflow (called by all other workflows)
Runtime:  n8n
```

### Trigger
```
Event:    Any workflow calls this sub-workflow with alert payload
```

### Input
```json
{
  "channel": "#new-clients | #hot-leads | #escalations | #qa-review | #registry-blocks | #monthly-reports",
  "alert_type": "string",
  "prospect_id": "string | null",
  "client_id": "string | null",
  "message": "string",
  "urgency": "High | Medium | Low",
  "airtable_record_url": "string | null"
}
```

### Output
```
Slack message posted to correct channel with:
  - Formatted context block
  - Direct Airtable record link
  - Required action / SLA reminder
```

**Channel SLAs:**
```
#escalations     → 30-minute response SLA
#hot-leads       → 2-hour internal review SLA
#qa-review       → Review before next send window
#registry-blocks → Informational (replacement auto-sourced)
#new-clients     → Informational
#monthly-reports → Informational
```

### Failure Handling
| Failure | Action |
|---|---|
| Slack API error | Retry ×3; if fails → write alert to Airtable `notes` on relevant record |

---

## WF-16: Monthly Collision Report

```
Name:     Monthly Collision Report
Type:     n8n scheduled workflow
Runtime:  n8n (cron: 1st of each month, 09:00 GST)
```

### Trigger
```
Event:    n8n cron: 1st of month @ 09:00 Asia/Dubai
```

### Input
```
Airtable queries:
  - Collision_Log records from past 30 days
  - Master_Registry cooling_expiry records due next 30 days
  - Prospects count by client_id and campaign_id
  - Permanent blocks count by category
```

### Output (posted to Slack `#monthly-reports`)
```
- Total prospects across all active clients
- Same-category blocks this month (count + list)
- Cooling expirations in next 30 days (opportunities to re-assign)
- Market saturation index per category + geography
- Cross-client overlap percentage
```

### Failure Handling
| Failure | Action |
|---|---|
| Airtable query error | Retry ×3; if fails → send error notification to `#monthly-reports` |
| Report generation fails | Log n8n execution error; manual trigger available via n8n UI |

---

## Summary Table

| ID | Workflow | Type | Trigger | Retries | Fallback |
|---|---|---|---|---|---|
| WF-01 | ICP Configuration Agent | Claude API | Tally webhook | 2 | Slack `#new-clients` + manual |
| WF-02 | Client Differentiation Agent | Claude API | WF-01 complete + same category | 2 | Default fingerprint + Slack alert |
| WF-03 | Demand Signal Detection Agent | Claude API | New product prospect | 2 | Watchlist default + flag |
| WF-04 | Research Intelligence Agent | Claude API | Registry pass + fit ≥ 25 | 2 | Slack `#qa-review` + manual queue |
| WF-05 | Strategy Selection Agent | Claude API | Research confidence ≥ 60 | 2 | Slack `#qa-review` + manual |
| WF-06 | Copy Generation Agent | Claude API | Strategy assigned / cadence day | 2 + 3 QA loops | Human rewrite queue |
| WF-07 | QA Evaluation Agent | Claude API | Message created (QA_Pending) | 2 | Human review default |
| WF-08 | Conversation AI Agent | Claude API | Inbound reply webhook | 2 | Escalate + raw text to Slack |
| WF-09 | Handoff Dossier Generator | Claude API | Score ≥ 80 | 2 | Raw data email + #hot-leads |
| WF-10 | Registry Check Gate | n8n logic | New prospect from Clay | 3 | Block by default (fail-safe) |
| WF-11 | Cadence Scheduler | n8n cron | Every 15 minutes | 3 (per channel) | Slack `#qa-review` |
| WF-12 | DICE / PRISM Score Updater | n8n event | Engagement webhook | 3 | Log + Slack |
| WF-13 | QA Regeneration Loop | n8n sub-wf | QA verdict = Regenerate | 3 total attempts | Fail + Slack `#qa-review` |
| WF-14 | Unsubscribe / Hard-No Handler | n8n event | Not_Interested / opt-out | 5 (compliance) | Manual block + Slack |
| WF-15 | Slack Alerting Router | n8n sub-wf | Any workflow alert | 3 | Airtable notes fallback |
| WF-16 | Monthly Collision Report | n8n cron | 1st of month 09:00 GST | 3 | Error notice to Slack |

---

*Salescrew Workflow Contract Document v1.0 — Engineering Layer — March 2026*
*Derived from System Architecture v1.0 and PRD v1.0*
