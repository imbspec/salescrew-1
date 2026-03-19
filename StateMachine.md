# Salescrew — State Machine Document
**Engineering Layer v1.0 | March 2026**

This document is the authoritative definition of system behavior. Every state, every transition, and every condition that governs them is specified here. n8n evaluates these conditions; Airtable fields hold the current state.

---

## Table of Contents

1. [State Machines Overview](#state-machines-overview)
2. [SM-01: Prospect Lifecycle](#sm-01-prospect-lifecycle)
3. [SM-02: Message Lifecycle](#sm-02-message-lifecycle)
4. [SM-03: Reply Lifecycle](#sm-03-reply-lifecycle)
5. [SM-04: Lead Lifecycle](#sm-04-lead-lifecycle)
6. [SM-05: Campaign Lifecycle](#sm-05-campaign-lifecycle)
7. [SM-06: Registry Entry Lifecycle](#sm-06-registry-entry-lifecycle)
8. [Global Transition Rules](#global-transition-rules)
9. [Full Transition Table](#full-transition-table)

---

## State Machines Overview

| Machine | Airtable Field | Table |
|---|---|---|
| SM-01 Prospect Lifecycle | `Prospects.sequence_status` | Prospects |
| SM-02 Message Lifecycle | `Messages.status` | Messages |
| SM-03 Reply Lifecycle | `Replies.response_status` | Replies |
| SM-04 Lead Lifecycle | `Leads.softr_status` | Leads |
| SM-05 Campaign Lifecycle | `Campaigns.status` | Campaigns |
| SM-06 Registry Entry Lifecycle | `Master_Registry.permanent_block` + `cooling_expiry` | Master_Registry |

Secondary state fields that interact with the above:
- `Prospects.registry_status` — collision gate result
- `Prospects.lead_band` — computed (DICE/PRISM score band)
- `Prospects.proof_stage` — product clients only
- `Messages.qa_verdict` — QA gate result

---

## SM-01: Prospect Lifecycle

**Field:** `Prospects.sequence_status`

### States

```
NEW                  Prospect data received from Clay; not yet checked or enriched
REGISTRY_PENDING     Registry check triggered; awaiting Master_Registry lookup result
BLOCKED              Permanently unable to enter pipeline (registry block / disqualified)
ENRICHED             Passed registry; email verified; fit_score computed by Clay
RESEARCH_PENDING     Queued for WF-04 (Research Intelligence Agent)
RESEARCHED           Research brief complete; confidence_score ≥ 60
STRATEGY_PENDING     Queued for WF-05 (Strategy Selection Agent)
STRATEGY_SELECTED    Primary + fallback strategy assigned
COPY_PENDING         Queued for WF-06 (Copy Generation Agent) for Day 0
PENDING              All pre-send steps complete; awaiting cadence Day 0 send
ACTIVE               In active cadence; messages being sent per schedule
PAUSED               Cadence paused (timing reply, OOO, or client request)
COMPLETED            Cadence fully run; no reply converting to qualified
UNSUBSCRIBED         Hard opt-out; permanent — no further contact ever
QUALIFIED            Score ≥ 80 (DICE or PRISM); handed off to client as Hot Lead
```

### Diagram

```
                          ┌─────────────────────────────────────────────────┐
                          │                                                   │
     Clay webhook         ▼                                                   │
   ──────────────► NEW ──► REGISTRY_PENDING ──────────────────────► BLOCKED  │
                              │          │                          (terminal) │
                          BLOCKED      PASS                                   │
                          (terminal)    │                                      │
                              ▼         ▼                                      │
                         Master_  ENRICHED ◄── fit_score < 25 ──────────────┤
                         Registry          ──────────────────────────────────►BLOCKED
                                    │
                                    ▼
                          RESEARCH_PENDING
                                    │
                        confidence ≥ 60     confidence < 60
                                    │              │
                                    ▼              ▼
                              RESEARCHED       BLOCKED
                                    │          (manual queue)
                                    ▼
                          STRATEGY_PENDING
                                    │
                                    ▼
                          STRATEGY_SELECTED
                                    │
                                    ▼
                           COPY_PENDING
                                    │
                                    ▼
                              PENDING ──────────────────────────────────────────┐
                                    │                                            │
                              Day 0 sent                                         │
                                    ▼                                            │
                               ACTIVE ─────────────────────────────────────────┐│
                               /    \                                           ││
                    score ≥ 80/      \timing / OOO                              ││
                              /        \                                        ││
                    QUALIFIED    PAUSED ──────────────────► ACTIVE             ││
                    (terminal)     │         resume date                       ││
                                   │         reached                           ││
                              Not_Interested                                   ││
                              / unsubscribe                                    ││
                                   │                                           ││
                             UNSUBSCRIBED                 cadence              ││
                             (terminal)                   complete ────────────┘│
                                                                 COMPLETED ──────┘
                                                                 (terminal)
```

### Transitions

---

#### `NEW → REGISTRY_PENDING`
```
Condition:  Prospect data received from Clay via webhook
Action:     n8n triggers WF-10 (Registry Check Gate)
Side-effect: None yet — no Airtable record created
```

#### `REGISTRY_PENDING → BLOCKED`
```
Condition:  WF-10 returns result = "Block" OR "Permanent_Block"
Action:     Prospects record created with sequence_status = "BLOCKED"
            Collision_Log record created
            Clay replacement prospect auto-sourced (WF-10 side-effect)
Side-effect: Slack #registry-blocks alert
```

#### `REGISTRY_PENDING → ENRICHED`
```
Condition:  WF-10 returns result = "Pass"
            AND email_status = "Valid" (ZeroBounce)
            AND fit_score computed by Clay
Action:     Prospects record created with sequence_status = "ENRICHED"
            Master_Registry entry created
Side-effect: None
```

#### `ENRICHED → BLOCKED`
```
Condition:  fit_score < 25
            OR email_status IN ("Invalid", "Unknown") after manual check
            OR title/industry matches disqualifier_criteria
Action:     sequence_status = "BLOCKED"; notes updated
Side-effect: None
```

#### `ENRICHED → RESEARCH_PENDING`
```
Condition:  fit_score ≥ 25
            AND email_status IN ("Valid", "Risky")
            AND (service campaign OR signal_action ≠ "Discard")
Action:     sequence_status = "RESEARCH_PENDING"; triggers WF-04
Side-effect: None
```

#### `RESEARCH_PENDING → RESEARCHED`
```
Condition:  WF-04 completes successfully
            AND research_confidence_score ≥ 60
Action:     Research Brief fields written; sequence_status = "RESEARCHED"
            Triggers WF-05
Side-effect: None
```

#### `RESEARCH_PENDING → BLOCKED`
```
Condition:  WF-04 fails after 2 retries
            OR research_confidence_score < 60
Action:     sequence_status = "BLOCKED"; Slack #qa-review
Side-effect: Manual review queue
```

#### `RESEARCHED → STRATEGY_PENDING`
```
Condition:  Triggered automatically after RESEARCHED state set
Action:     sequence_status = "STRATEGY_PENDING"; triggers WF-05
Side-effect: None
```

#### `STRATEGY_PENDING → STRATEGY_SELECTED`
```
Condition:  WF-05 returns valid primary + fallback strategy IDs
Action:     strategy fields written; sequence_status = "STRATEGY_SELECTED"
            Triggers WF-06 for Day 0 copy generation
Side-effect: None
```

#### `STRATEGY_SELECTED → COPY_PENDING`
```
Condition:  WF-05 complete; triggers WF-06 for each Day 0 channel
Action:     sequence_status = "COPY_PENDING"
Side-effect: Messages records created with status = "QA_Pending"
```

#### `COPY_PENDING → PENDING`
```
Condition:  All Day 0 messages pass QA (status = "Approved" or "Auto_Approved")
            OR human-approved override
Action:     sequence_status = "PENDING"; current_cadence_day = 0
Side-effect: None — WF-11 scheduler will pick up
```

#### `PENDING → ACTIVE`
```
Condition:  WF-11 sends Day 0 message
            campaign_start_date = TODAY
Action:     sequence_status = "ACTIVE"; current_cadence_day = 1
Side-effect: Messages.status → "Sent"; last_engagement_at updated
```

#### `ACTIVE → ACTIVE` (cadence progression)
```
Condition:  current_cadence_day < max_day (14 for service; 10 for product)
            AND sequence_status = "ACTIVE"
            AND scheduled send time reached
Action:     WF-11 sends next channel for current day
            current_cadence_day incremented after all channels for day sent
Side-effect: Messages records created and sent
```

#### `ACTIVE → QUALIFIED`
```
Condition:  dice_score ≥ 80 (service) OR prism_score ≥ 80 (product)
            OR signal_type = "Procurement_Notice" (product, bypasses score)
Action:     sequence_status = "QUALIFIED"; handoff_triggered = true
            Triggers WF-09 (Handoff Dossier Generator)
Side-effect: Leads record created; Slack #hot-leads; client notified
```

#### `ACTIVE → PAUSED`
```
Condition:  WF-08 returns classification IN ("Timing", "Out_Of_Office")
Action:     sequence_status = "PAUSED"
            scheduled_resume_date set (from extracted_resume_date or +2 days for OOO)
Side-effect: WF-11 will skip; no further sends until resume
```

#### `PAUSED → ACTIVE`
```
Condition:  scheduled_resume_date = TODAY (checked by WF-11 every 15 min)
Action:     sequence_status = "ACTIVE"
Side-effect: WF-11 resumes next cadence day
```

#### `ACTIVE → UNSUBSCRIBED`
```
Condition:  WF-08 returns classification = "Not_Interested"
            OR unsubscribe link clicked (Instantly webhook)
            OR opt-out keyword received via WhatsApp
Action:     sequence_status = "UNSUBSCRIBED"
            ALL channel sequences cancelled immediately
            Master_Registry permanent_block = true
Side-effect: WF-14 fires (< 5 min SLA)
```

#### `ACTIVE → COMPLETED` / `PAUSED → COMPLETED`
```
Condition:  current_cadence_day = max_day + 1 (end of cadence)
            AND no qualifying reply received
            AND sequence_status ≠ "QUALIFIED" AND ≠ "UNSUBSCRIBED"
Action:     sequence_status = "COMPLETED"
Side-effect: None — prospect archived
```

---

## SM-02: Message Lifecycle

**Field:** `Messages.status`

### States

```
DRAFT           Message record created; copy being generated (WF-06 in progress)
QA_PENDING      Copy generated; queued for WF-07 evaluation
HUMAN_REVIEW    QA verdict = "Human_Review"; waiting for team approval
APPROVED        Passed QA or human-approved; ready to send
SENT            Successfully delivered to channel API
FAILED          3 QA loops failed OR channel API hard failure
BLOCKED         Compliance fail (qa_compliance = Fail) OR WA gate blocked
```

### Diagram

```
WF-06 starts
     │
     ▼
  DRAFT ──► QA_PENDING ──► HUMAN_REVIEW ──► APPROVED ──► SENT
                │    ▲          │                              (terminal)
          qa_verdict=  │    approved_by=Human                      
          "Regenerate" │                                      
                │    │    qa_verdict=                         
                ▼    └─── "Auto_Approve"                      
             (loop WF-13, max 3 attempts)                     
                │                                             
          attempt 3                                           
          still fails                                         
                │                                             
                ▼                                             
             FAILED ◄── compliance Fail (immediate)          
             (terminal)                                       
                                                              
  QA_PENDING ──► BLOCKED (wa_gate_fail OR compliance=Fail)   
  (terminal)                                                  
```

### Transitions

#### `DRAFT → QA_PENDING`
```
Condition:  WF-06 completes; message_body written to Messages record
Action:     status = "QA_PENDING"; triggers WF-07
```

#### `QA_PENDING → HUMAN_REVIEW`
```
Condition:  WF-07 verdict = "Human_Review"
            OR dream_client = true AND overall ≤ 9
Action:     status = "HUMAN_REVIEW"; Slack #qa-review notification
```

#### `QA_PENDING → DRAFT` (loop)
```
Condition:  WF-07 verdict = "Regenerate"
            AND generation_attempts < 3
Action:     status = "DRAFT"; WF-13 fires WF-06 with qa_improvements appended
```

#### `QA_PENDING → BLOCKED`
```
Condition:  WF-07 qa_compliance = "Fail" (hard gate — immediate)
            OR WA gate check fails (prospect has not opened/clicked any email)
Action:     status = "BLOCKED"
Side-effect: None — cadence continues; channel skipped
```

#### `QA_PENDING → APPROVED` (auto)
```
Condition:  WF-07 verdict = "Auto_Approve"
            AND qa_compliance = "Pass"
Action:     status = "APPROVED"; approved_by = "Auto"; approved_at = NOW
```

#### `HUMAN_REVIEW → APPROVED`
```
Condition:  Team member clicks approve in Softr or Airtable interface
Action:     status = "APPROVED"; approved_by = "Human"; human_reviewer = name
```

#### `HUMAN_REVIEW → DRAFT` (human requests rewrite)
```
Condition:  Team member clicks "Rewrite" (treated as another generation attempt)
            AND generation_attempts < 3
Action:     status = "DRAFT"; triggers WF-06 with human notes
```

#### `APPROVED → SENT`
```
Condition:  WF-11 scheduler picks up message; channel API responds 200
Action:     status = "SENT"; sent_at = NOW; channel message ID saved
Side-effect: Prospect.last_engagement_at updated; DICE/PRISM recalculation not triggered (send ≠ engagement)
```

#### `APPROVED → FAILED`
```
Condition:  Channel API returns hard error after 3 retries
Action:     status = "FAILED"; delivery_status = "Bounced" or "Unknown"
Side-effect: Slack #qa-review
```

#### `DRAFT → FAILED` (QA loop exhausted)
```
Condition:  generation_attempts = 3 AND WF-07 verdict still = "Regenerate"
Action:     status = "FAILED"
Side-effect: Slack #qa-review — manual rewrite required
```

---

## SM-03: Reply Lifecycle

**Field:** `Replies.response_status`

### States

```
PENDING              Inbound reply received; WF-08 not yet run
AUTO_SENT            WF-08 drafted response; auto-sent without human
HUMAN_APPROVED       WF-08 escalated; human approved draft and sent
SENT                 Response sent (either auto or human-approved)
ESCALATED            WF-08 escalated; human handling directly (no auto draft)
NO_RESPONSE_NEEDED   OOO / Not_Interested / Referral acknowledged — no follow-up reply
```

### Transitions

#### `PENDING → PENDING` (WF-08 running)
```
Condition:  WF-08 in progress (< 60 seconds typical)
```

#### `PENDING → AUTO_SENT`
```
Condition:  WF-08 classification IN ("Objection", "Referral")
            AND escalate = false
            AND draft_response generated
Action:     response_status = "AUTO_SENT"; response sent via original channel
Side-effect: Prospects.dice_intent += dice_intent_delta
```

#### `PENDING → HUMAN_APPROVED`
```
Condition:  WF-08 classification IN ("Positive_Intent", "Curious_Inquiry")
            escalate = true
            Team approves draft_response via Slack/Softr
Action:     response_status = "HUMAN_APPROVED" → then "SENT"
Side-effect: Slack #escalations (30-min SLA); Prospects.sequence_status = "PAUSED"
```

#### `PENDING → ESCALATED`
```
Condition:  WF-08 fails after 2 retries
            OR WF-08 cannot produce draft (ambiguous / hostile reply)
Action:     response_status = "ESCALATED"; raw reply text posted to #escalations
Side-effect: Human handles fully outside system
```

#### `PENDING → NO_RESPONSE_NEEDED`
```
Condition:  WF-08 classification IN ("Not_Interested", "Out_Of_Office", "Timing")
            (system takes action on Prospect record; no reply message sent)
Action:     response_status = "NO_RESPONSE_NEEDED"
Side-effect:
  Not_Interested → fires WF-14
  Timing         → Prospects.scheduled_resume_date set; sequence PAUSED
  Out_Of_Office  → Prospects.scheduled_resume_date = reply_date + 2 days; sequence PAUSED
```

#### `AUTO_SENT / HUMAN_APPROVED → SENT`
```
Condition:  Channel API confirms delivery
Action:     response_status = "SENT"; responded_at = NOW
```

---

## SM-04: Lead Lifecycle

**Field:** `Leads.softr_status`

### States

```
HOT              Dossier generated; being packaged for delivery
DELIVERED        Dossier sent to client (email + WA + Softr)
CLIENT_WORKING   Client has acknowledged and is actively pursuing
CONVERTED        Client confirms meeting booked / proposal sent / deal closed
LOST             Prospect went cold or chose competitor after handoff
```

### Diagram

```
Score ≥ 80 triggers WF-09
         │
         ▼
        HOT ──► DELIVERED ──► CLIENT_WORKING ──► CONVERTED (terminal)
                    │                  │
               24h SLA                 └──────────────────► LOST (terminal)
               check
```

### Transitions

#### `HOT → DELIVERED`
```
Condition:  WF-09 complete; dossier sent to all delivery channels
            (email + optional WA + Softr kanban update)
Action:     softr_status = "DELIVERED"
            delivered_at = NOW; client_sla_deadline = NOW + 24h
Side-effect: Slack #hot-leads (internal); WF-15 client notification
```

#### `DELIVERED → CLIENT_WORKING`
```
Condition:  client_acknowledged = true
            (client clicks acknowledgement in Softr or emails back)
Action:     softr_status = "CLIENT_WORKING"; client_acknowledged_at = NOW
Side-effect: 24h SLA clock stops
```

#### `DELIVERED → CLIENT_WORKING` (SLA breach)
```
Condition:  client_sla_deadline passed AND client_acknowledged = false
Action:     softr_status = "CLIENT_WORKING" (auto-advance)
Side-effect: Slack #hot-leads — "Client has not acknowledged dossier in 24h"
```

#### `CLIENT_WORKING → CONVERTED`
```
Condition:  client_outcome set to "Meeting_Booked" OR "Proposal_Sent" OR "Closed_Won"
            (client updates via Softr portal)
Action:     softr_status = "CONVERTED"; outcome_updated_at = NOW
Side-effect: Counts toward guarantee target (Clients.guarantee_target)
```

#### `CLIENT_WORKING → LOST`
```
Condition:  client_outcome set to "Closed_Lost"
            OR no update for 30 days after CLIENT_WORKING
Action:     softr_status = "LOST"
Side-effect: None — noted for case study / PRISM weight adjustment
```

---

## SM-05: Campaign Lifecycle

**Field:** `Campaigns.status`

### States

```
DRAFT        Campaign configured; no prospects loaded yet
ACTIVE       Prospects entering pipeline; cadence running
PAUSED       Temporarily halted (client request or capacity)
COMPLETED    All prospects exhausted OR guarantee target met
```

### Transitions

#### `DRAFT → ACTIVE`
```
Condition:  First prospect passes registry check for this campaign
            AND campaign_start_date = TODAY or in the past
Action:     status = "ACTIVE"
Side-effect: WF-11 begins checking for sendable prospects in this campaign
```

#### `ACTIVE → PAUSED`
```
Condition:  Manual trigger by team (client request / holiday / capacity)
            OR Clients.status set to "Paused"
Action:     status = "PAUSED"
Side-effect: WF-11 skips all prospects in this campaign while PAUSED
             All active prospect sequences: sequence_status → "PAUSED"
```

#### `PAUSED → ACTIVE`
```
Condition:  Manual resume by team
            OR Clients.status returns to "Active"
Action:     status = "ACTIVE"
Side-effect: WF-11 resumes; prospect sequences resume from where they paused
```

#### `ACTIVE → COMPLETED`
```
Condition:  All prospect cadences finished (COMPLETED / QUALIFIED / UNSUBSCRIBED)
            AND no new prospects available from Clay for this campaign
            OR delivered_hot_leads ≥ guarantee_hot_leads
Action:     status = "COMPLETED"
Side-effect: Slack #new-clients — "Campaign completed" notification
```

---

## SM-06: Registry Entry Lifecycle

**Fields:** `Master_Registry.permanent_block` (boolean) + `cooling_expiry` (date)

### States

```
ACTIVE_CLAIMED      Prospect owned by a client; cooling period running
COOLING_EXPIRED     90-day cooling window passed; available to same-category clients
PERMANENT_BLOCK     Hard no / unsubscribe — no contact ever, by anyone
```

### Transitions

#### `(new) → ACTIVE_CLAIMED`
```
Condition:  Prospect passes WF-10 registry check
Action:     New Master_Registry record; cooling_expiry = NOW + 90 days
            permanent_block = false
```

#### `ACTIVE_CLAIMED → COOLING_EXPIRED`
```
Condition:  cooling_expiry ≤ NOW (checked by WF-10 on each new prospect lookup)
Action:     No field change; WF-10 logic treats this as "Pass" for a different client
Side-effect: Next client in same category can claim prospect; new ACTIVE_CLAIMED record
```

#### `ACTIVE_CLAIMED → PERMANENT_BLOCK`
```
Condition:  WF-14 fires (Not_Interested / unsubscribe / opt-out)
            OR manual team action (legal request / harassment claim)
Action:     permanent_block = true
            permanent_block_reason = "Unsubscribe" | "Hard_No" | "Legal_Request"
            permanent_block_at = NOW
Side-effect: All active sequences for this email cancelled across ALL clients
             Collision_Log entry created
```

#### `COOLING_EXPIRED → PERMANENT_BLOCK`
```
Condition:  Same as above (even expired prospects can opt out permanently)
```

---

## Global Transition Rules

These rules apply across ALL state machines and override local conditions:

### Rule 1: Permanent Block Supremacy
```
IF Master_Registry.permanent_block = true
THEN: No prospect workflow may advance past REGISTRY_PENDING
      Any active sequence must immediately → UNSUBSCRIBED
      No exceptions — no manual override possible in n8n
```

### Rule 2: QA Compliance Hard Gate
```
IF Messages.qa_compliance = "Fail"
THEN: Messages.status → BLOCKED immediately
      Message NEVER sent regardless of any other state
      Does NOT block other messages in same cadence day
```

### Rule 3: WA Gate
```
IF channel = "WhatsApp"
AND (Prospects.email_opened = false AND Prospects.email_clicked = false AND Prospects.linkedin_connected = false)
AND client.category ≠ "Product_GCC_Trade"
THEN: Messages.status → BLOCKED (wa_gate_fail)
      WA message not sent; cadence continues via other channels
```

### Rule 4: QUALIFIED is Terminal
```
IF Prospects.sequence_status = "QUALIFIED"
THEN: No further cadence messages sent
      sequence_status cannot revert to ACTIVE
      Only Leads state machine continues (SM-04)
```

### Rule 5: UNSUBSCRIBED is Terminal
```
IF Prospects.sequence_status = "UNSUBSCRIBED"
THEN: No workflow may alter this state
      No further messages of any kind (< 5 min SLA to cancel all queued sends)
      Master_Registry permanent_block = true fires simultaneously
```

### Rule 6: Score Recalculation Timing
```
DICE/PRISM score is recalculated by WF-12 on EVERY engagement event
Score threshold check (≥ 80) runs AFTER each recalculation
WF-09 fires immediately if threshold crossed — does not wait for cadence day
```

### Rule 7: Campaign PAUSED propagation
```
IF Campaigns.status = "PAUSED"
THEN: ALL Prospects in this campaign where sequence_status = "ACTIVE" → "PAUSED"
      scheduled_resume_date = NULL (resume triggered by Campaign PAUSED → ACTIVE)
```

---

## Full Transition Table

### SM-01: Prospect Sequence Status

| From | To | Condition | Trigger | Side-Effect |
|---|---|---|---|---|
| _(new)_ | NEW | Clay webhook received | Automatic | — |
| NEW | REGISTRY_PENDING | Always | WF-10 dispatch | — |
| REGISTRY_PENDING | BLOCKED | WF-10 returns Block/Perm_Block | WF-10 | Collision_Log; Slack #registry-blocks |
| REGISTRY_PENDING | ENRICHED | WF-10 returns Pass + email valid + fit_score set | WF-10 | Master_Registry entry created |
| ENRICHED | BLOCKED | fit_score < 25 OR email invalid OR disqualified | Automatic | — |
| ENRICHED | RESEARCH_PENDING | fit_score ≥ 25 AND email valid AND signal ≠ Discard | Automatic | WF-04 triggered |
| RESEARCH_PENDING | RESEARCHED | research_confidence_score ≥ 60 | WF-04 | WF-05 triggered |
| RESEARCH_PENDING | BLOCKED | confidence < 60 OR WF-04 fails × 2 | WF-04 | Slack #qa-review |
| RESEARCHED | STRATEGY_PENDING | Automatic after RESEARCHED | Automatic | WF-05 triggered |
| STRATEGY_PENDING | STRATEGY_SELECTED | WF-05 returns valid strategies | WF-05 | WF-06 triggered for Day 0 |
| STRATEGY_SELECTED | COPY_PENDING | WF-06 dispatched | Automatic | Messages records created |
| COPY_PENDING | PENDING | All Day 0 messages Approved | WF-07/human | WF-11 will pick up |
| PENDING | ACTIVE | WF-11 sends Day 0 message | WF-11 (cron) | current_cadence_day = 1 |
| ACTIVE | ACTIVE | Cadence day < max AND send time reached | WF-11 | Messages sent |
| ACTIVE | QUALIFIED | dice_score ≥ 80 OR prism_score ≥ 80 OR procurement notice | WF-12 | WF-09 triggered; Leads record |
| ACTIVE | PAUSED | WF-08: Timing OR Out_Of_Office | WF-08 | scheduled_resume_date set |
| ACTIVE | UNSUBSCRIBED | WF-08: Not_Interested OR opt-out webhook | WF-08/webhook | WF-14 (< 5 min SLA) |
| ACTIVE | COMPLETED | cadence_day = max+1 AND not qualified | WF-11 | — |
| PAUSED | ACTIVE | scheduled_resume_date reached | WF-11 | resumes cadence |
| PAUSED | UNSUBSCRIBED | Opt-out received while paused | Webhook | WF-14 |
| PAUSED | COMPLETED | cadence_day = max+1 | WF-11 | — |

### SM-02: Message Status

| From | To | Condition | Trigger |
|---|---|---|---|
| _(new)_ | DRAFT | WF-06 running | WF-06 |
| DRAFT | QA_PENDING | WF-06 complete | WF-06 |
| QA_PENDING | APPROVED | verdict = Auto_Approve AND compliance = Pass | WF-07 |
| QA_PENDING | HUMAN_REVIEW | verdict = Human_Review | WF-07 |
| QA_PENDING | DRAFT | verdict = Regenerate AND attempts < 3 | WF-13 |
| QA_PENDING | BLOCKED | compliance = Fail OR wa_gate_fail | WF-07 / WF-11 |
| QA_PENDING | FAILED | attempts = 3 AND still Regenerate | WF-13 |
| HUMAN_REVIEW | APPROVED | Human approves | Manual |
| HUMAN_REVIEW | DRAFT | Human requests rewrite | Manual |
| APPROVED | SENT | Channel API 200 | WF-11 |
| APPROVED | FAILED | Channel API hard failure × 3 | WF-11 |

### SM-03: Reply Response Status

| From | To | Condition | Trigger |
|---|---|---|---|
| _(new)_ | PENDING | Inbound reply webhook | Webhook |
| PENDING | AUTO_SENT | classification = Objection/Referral; escalate = false | WF-08 |
| PENDING | HUMAN_APPROVED → SENT | classification = Positive_Intent/Curious_Inquiry | WF-08 + human |
| PENDING | ESCALATED | WF-08 fails × 2 OR ambiguous | WF-08 |
| PENDING | NO_RESPONSE_NEEDED | Not_Interested / OOO / Timing | WF-08 |
| AUTO_SENT | SENT | Delivery confirmed | Channel API |

### SM-04: Lead Status

| From | To | Condition | Trigger |
|---|---|---|---|
| _(new)_ | HOT | WF-09 complete | WF-09 |
| HOT | DELIVERED | All channels delivered | WF-09 |
| DELIVERED | CLIENT_WORKING | client_acknowledged = true OR 24h passed | Softr/auto |
| CLIENT_WORKING | CONVERTED | client_outcome = Meeting/Proposal/Won | Client (Softr) |
| CLIENT_WORKING | LOST | client_outcome = Closed_Lost OR 30 days idle | Client/auto |

### SM-05: Campaign Status

| From | To | Condition | Trigger |
|---|---|---|---|
| DRAFT | ACTIVE | First prospect passes registry AND start_date ≤ TODAY | WF-10 |
| ACTIVE | PAUSED | Manual team action OR client paused | Manual |
| PAUSED | ACTIVE | Manual resume | Manual |
| ACTIVE | COMPLETED | All prospects done OR hot_leads ≥ guarantee | Automatic |

---

*Salescrew State Machine Document v1.0 — Engineering Layer — March 2026*
*Derived from System Architecture v1.0, PRD v1.0, DataSchema v1.0, and WorkflowContracts v1.0*
