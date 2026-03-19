# Salescrew — Scoring System
**Implementation Spec v1.0 | March 2026**

Two parallel scoring models run depending on the client's service type. Both share the same recalculation engine (WF-12) and handoff threshold (≥ 80). This document defines the exact implementation — every event, every formula, every trigger, and every SLA.

---

## 1. Which Model Applies

```
Clients.service_type = "Service"  →  DICE scoring (OICP framework)
Clients.service_type = "Product"  →  PRISM scoring (PRISM framework)
```

Set once at client onboarding (WF-02). Never changes mid-campaign.

---

## 2. DICE Score — Service Clients (OICP)

**Formula:**
```
DICE = (fit_score × 0.40) + (intent_score × 0.40) + (velocity_score × 0.20)

Max possible: 100
Handoff threshold: ≥ 80
```

### Component Definitions

| Component | Weight | Range | Source |
|---|---|---|---|
| `fit_score` | 40% | 0–25 | Set by Clay at intake; never changes during sequence |
| `intent_score` | 40% | 0–40 | Incremented by engagement events (see Section 3) |
| `velocity_score` | 20% | 0–20 | Calculated from recency of engagement (see below) |

### fit_score Calculation (Clay → Intake, WF-01)
```
Set once. Not recalculated.

fit_score = SUM of matched signals:
  industry match (ICP segment)     → +10
  title match (ICP segment)        → +8
  company size in range            → +5
  geography match                  → +2

Max: 25
```

### intent_score — Event Delta Map (see full table in Section 3)
```
Starts at 0. Increments on each engagement event. Max cap: 40.
If accumulated > 40, clamped to 40.
```

### velocity_score Calculation
```
days_since_last_engagement = (TODAY - last_engaged_at) in calendar days

velocity_score:
  0–2 days  → 20
  3–5 days  → 15
  6–9 days  → 10
  10–14 days → 5
  > 14 days → 0

Recalculated on every WF-12 call AND on every WF-11 scheduler tick for ACTIVE prospects.
```

### DICE Recalculation (Code Node in WF-12)
```javascript
function calcDice(prospect) {
  const fit      = Math.min(prospect.fit_score, 25);
  const intent   = Math.min(prospect.intent_score, 40);
  const velocity = calcVelocity(prospect.last_engaged_at);
  return Math.round(((fit * 0.40) + (intent * 0.40) + (velocity * 0.20)) * 10) / 10;
}

function calcVelocity(lastEngagedAt) {
  const days = Math.floor((Date.now() - new Date(lastEngagedAt)) / 86400000);
  if (days <= 2)  return 20;
  if (days <= 5)  return 15;
  if (days <= 9)  return 10;
  if (days <= 14) return 5;
  return 0;
}
```

---

## 3. PRISM Score — Product Clients

**Formula:**
```
PRISM = (company_fit × 0.25) + (signal_score × 0.35) + (outreach_engaged × 0.20) + (procurement_match × 0.20)

Max possible: 100
Handoff threshold: ≥ 80
```

### Component Definitions

| Component | Weight | Range | Source |
|---|---|---|---|
| `company_fit` | 25% | 0–25 | Set at intake (Clay + ICP match); never changes |
| `signal_score` | 35% | 0–35 | Set by Agent 3 (Demand Signal); updated if signals refresh |
| `outreach_engaged` | 20% | 0–20 | Incremented by engagement events |
| `procurement_match` | 20% | 0–20 | Set by Agent 3; updated if signals refresh |

### company_fit Calculation (Clay → Intake)
```
Same logic as DICE fit_score. Max 25.
industry + title + size + geography signals.
```

### signal_score and procurement_match
```
Set by Agent 3 JSON output.
Range enforced: signal_score 0–35, procurement_match 0–20.
Updated if a Signal Refresh event fires (re-run of WF-03 on updated Clay data).
```

### outreach_engaged — Event Delta Map (see Section 4)
```
Starts at 0. Increments on engagement events. Max cap: 20.
```

### PRISM Recalculation
```javascript
function calcPrism(prospect) {
  const companyFit        = Math.min(prospect.company_fit, 25);
  const signal            = Math.min(prospect.signal_score, 35);
  const outreachEngaged   = Math.min(prospect.outreach_engaged, 20);
  const procurement       = Math.min(prospect.procurement_match, 20);
  return Math.round(
    ((companyFit * 0.25) + (signal * 0.35) + (outreachEngaged * 0.20) + (procurement * 0.20)) * 10
  ) / 10;
}
```

---

## 4. Event → Score Mapping

### DICE (Service / OICP) — intent_score deltas

| Event | Trigger Source | `intent_score` Delta | Notes |
|---|---|---|---|
| Email opened | Instantly webhook | +2 | Capped at 3 opens max (+6 total cap from opens) |
| Email link clicked | Instantly webhook | +5 | Per unique link click |
| LinkedIn Note accepted (connection) | Ops marks accepted / LI webhook | +8 | One-time |
| LinkedIn DM replied | WF-08 classification | +10 | One-time |
| WA message read (blue ticks) | WA webhook | +3 | |
| WA reply received | WF-08 | +15 (base) + WF-08 delta | WF-08 returns a delta (0–15) based on classification |
| Email replied: Interested | WF-08 classification | +20 | |
| Email replied: Asking for more info | WF-08 classification | +15 | |
| Email replied: Timing / Referral | WF-08 classification | +10 | |
| Email replied: OOO | WF-08 classification | +0 | No intent signal |
| Email replied: Not Interested | WF-08 classification | +0 | Triggers unsubscribe flow |

### PRISM (Product) — outreach_engaged deltas

| Event | Trigger Source | `outreach_engaged` Delta | Notes |
|---|---|---|---|
| Email opened | Instantly webhook | +2 | |
| Email link clicked | Instantly webhook | +4 | |
| WA delivered | WA webhook | +1 | |
| WA read (blue ticks) | WA webhook | +3 | |
| WA replied | WF-08 | +8 (base) + delta | |
| LinkedIn connection accepted | Ops / LI | +5 | |
| LinkedIn DM replied | WF-08 | +8 | |
| Email replied: Interested | WF-08 | +15 | |
| Email replied: Info request | WF-08 | +10 | |

### velocity_score is common to DICE only.
PRISM does not use velocity. Recency is implicitly captured in outreach_engaged decay (signal_score from Agent 3 can be refreshed if signals go cold).

---

## 5. Recalculation Triggers

WF-12 fires on **every** engagement event. Score is recalculated from scratch each time (not delta-applied to stored total) to avoid drift.

| Recalculation Trigger | Fired By |
|---|---|
| Email opened | Instantly webhook → `/webhook/score-update` |
| Email clicked | Instantly webhook |
| Email bounced | Instantly webhook (no score change; flags email as invalid) |
| WA delivered | WA Business API webhook |
| WA read | WA Business API webhook |
| Reply received (any channel) | WF-08 after classification → posts to WF-12 with delta |
| LinkedIn connection accepted | Manual ops action in Softr → Softr triggers webhook |
| Signal Refresh (Product only) | Re-run of WF-03; updates signal_score + procurement_match → recalculates |
| Scheduler tick (DICE only) | WF-11 every 15 min → recalculates velocity_score for all ACTIVE prospects |

**Scheduler velocity recalc rule:**
```
WF-11 polls all ACTIVE prospects.
For each: calcDice(prospect) → if new score ≥ 80 AND handoff_triggered = false → trigger WF-09.
Prevents missed handoffs due to velocity decay bringing score below threshold, or velocity improvement pushing it above.
```

---

## 6. Handoff Trigger Rules

```
Handoff fires when BOTH:
  1. new_score ≥ 80  (DICE or PRISM, depending on model)
  2. Prospects.handoff_triggered = false (first-time only)

Action:
  atomic update: Prospects.handoff_triggered = true
  POST to WF-09 (Handoff Dossier)
```

**Guard against double-trigger:**
```
Before calling WF-09, WF-12 performs:
  [AT] Update Prospects WHERE id = prospect_id AND handoff_triggered = false
       SET handoff_triggered = true
       RETURNING id

If RETURNING id = null → another process already set it → abort WF-09 call.
(Airtable does not support atomic compare-and-swap natively;
 use n8n pessimistic lock: check → update → verify in sequence within same execution)
```

**Inbound reply during active sequence:**
```
Inbound reply of classification "Interested" or "Question" does NOT auto-trigger handoff.
Score delta is applied → if score crosses 80 → handoff triggers via WF-12 normal flow.
This keeps score as the single gate (not classification labels).
```

---

## 7. What Data Goes to the Client (Dossier Contents)

When WF-09 fires, Agent 9 assembles the dossier. These are the exact fields included:

### Section A — Company Profile
```
company_name, company_domain, industry, company_size,
company_summary (from Agent 4 research brief),
trigger_events (JSON list from research: expansion, hiring, news)
```

### Section B — Contact Profile
```
full_name, title, seniority_level, linkedin_url,
personalization_hooks (from Agent 4),
pain_hypothesis, conversation_angle
```

### Section C — Score Breakdown
```
Model: DICE or PRISM
Final score: e.g. 84.2 / 100

DICE breakdown:
  Fit Score:      {{fit_score}} / 25  ({{fit_score × 0.40}} pts)
  Intent Score:   {{intent_score}} / 40  ({{intent_score × 0.40}} pts)
  Velocity Score: {{velocity_score}} / 20  ({{velocity_score × 0.20}} pts)

PRISM breakdown:
  Company Fit:        {{company_fit}} / 25  ({{company_fit × 0.25}} pts)
  Signal Score:       {{signal_score}} / 35  ({{signal_score × 0.35}} pts)
  Outreach Engaged:   {{outreach_engaged}} / 20  ({{outreach_engaged × 0.20}} pts)
  Procurement Match:  {{procurement_match}} / 20  ({{procurement_match × 0.20}} pts)

Key engagement events: [list of events that drove intent/outreach deltas]
```

### Section D — Conversation History
```
Full thread of sent messages (all channels, all days) + all inbound replies.
Formatted as:
  [Day N | Channel | Sent At] Message body
  [Reply | Channel | Received At] Reply text
  [Classification: X | Delta: +Y]
```

### Section E — Recommended Opener
```
Agent 9 output: suggested opening line for the client's first sales call.
Objection notes: pre-loaded rebuttals if prospect raised timing or pricing concerns in replies.
Next best action: call / meeting / demo.
```

### Delivery Format
```
Email:   HTML formatted dossier (SendGrid template)
Portal:  Softr "Hot Leads" view — all above fields in structured record
WA:      Plain-text notification only (no full dossier; links to portal)
```

---

## 8. SLA Rules

### 8.1 Score Recalculation SLA
```
Event received → WF-12 score update → Airtable written: < 20 seconds
```

### 8.2 Handoff Trigger SLA
```
Score crosses 80 → WF-09 triggered → Leads record created: < 2 minutes
Score crosses 80 → Dossier email delivered to client: < 5 minutes
```

### 8.3 Client Acknowledgement SLA
```
After dossier delivered, client has 24 hours to acknowledge receipt.
WF-11 monitors Leads.client_acknowledged field.
At 24h: if client_acknowledged = false →
  [SLACK] #hot-leads: ⚠️ 24h SLA breached for {{client_name}} — {{company_name}} lead unacknowledged
```

### 8.4 Score Staleness Guard
```
If last_engaged_at > 30 days AND sequence_status = "ACTIVE":
  velocity_score → 0 (already by formula)
  If DICE total drops below 40 → [SLACK] #qa-review: "Cold prospect: {{prospect_name}} — consider dropping"
  No auto-action; human decision.
```

### 8.5 WF-12 Failure SLA
```
On any WF-12 failure:
  Retry × 2 with 10s delay.
  If still failing: preserve last known score. Do NOT write a failed/corrupt value.
  [SLACK] #system-errors immediately.
  Manual review within 1 business hour.
```

---

## 9. Score Audit Trail

Every recalculation is logged:

```
Airtable — Score_Events table (append-only):
  prospect_id
  event_type
  channel
  delta_applied       (intent/outreach delta for this event)
  score_before
  score_after
  component_breakdown (JSON: {fit, intent, velocity} or {company_fit, signal, outreach, procurement})
  recalculated_at
  triggered_by        (WF-12, WF-11)
```

This table is never edited — only appended. Full audit available for any prospect at any time via Softr. Client-facing score in dossier matches the latest Score_Events record exactly.

---

*Salescrew Scoring System v1.0 — Implementation Spec — March 2026*
*Derived from AgentSpec v1.0, WorkflowOrchestration WF-12, DataSchema v1.0*
