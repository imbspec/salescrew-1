# Salescrew — System Architecture

**Version:** 1.0  
**Date:** March 2026  
**Source:** Salescrew PRD v1.0  

---

## Table of Contents

1. [End-to-End Flow Overview](#1-end-to-end-flow-overview)
2. [Tool Interaction Map](#2-tool-interaction-map)
3. [Agent Orchestration](#3-agent-orchestration)
4. [Event Triggers Reference](#4-event-triggers-reference)
5. [Data Flow — Airtable Schema](#5-data-flow--airtable-schema)
6. [Channel Execution Architecture](#6-channel-execution-architecture)
7. [Scoring & Handoff Architecture](#7-scoring--handoff-architecture)
8. [Registry & Compliance Layer](#8-registry--compliance-layer)
9. [Slack Alerting Architecture](#9-slack-alerting-architecture)

---

## 1. End-to-End Flow Overview

### 1.1 Master Pipeline Sequence

```
CLIENT ONBOARDS
     │
     ▼
[Tally.so Form] ──────────────────────────────────────────────────────────────┐
     │                                                                         │
     ▼                                                                         │
[ICP Configuration Agent (Claude)] ──► Airtable: Clients + ICP_Segments       │
     │                                                                         │
     ▼                                                                         │
[Differentiation Agent (Claude)] ──────► Airtable: Outreach Fingerprint        │
     │                                                                         ▼
     ▼                                                                   Slack #new-clients
─────────────────────────────────────────────────────────────────────────────────────────
PROSPECT DISCOVERY
     │
     ▼
[Clay + Apollo.io] ──► Pull 200+ ICP-matched prospects (title, industry, size, GCC geo)
     │
     ▼
[ZeroBounce] ──► Email verification (< 3% bounce)
     │
     ▼
[Registry Check Gate — n8n] ──► Master_Registry lookup
     │            │
 BLOCKED          CLEAR
     │            │
     ▼            ▼
Collision_Log    Continue
+ Replacement    │
Sourced          ▼
           [WhatsApp Availability Check — BSP API] ──► WhatsApp_Ready: Yes/No
                 │
                 ▼ (Product Clients Only)
           [Demand Signal Detection Agent (Claude)] ──► Signal score ≥ 15 to proceed
                 │
                 ▼
           [ICP Fit Scoring — Clay AI] ──► Fit Score 0–40. Only ≥ 25 enter pipeline.
                 │                          Top 20% tagged Dream_Client = Yes
                 ▼
           Airtable: Prospects table populated
─────────────────────────────────────────────────────────────────────────────────────────
DEEP RESEARCH
     │
     ▼
[Perplexity API] ──► Latest news + announcements per prospect
     │
     ▼
[Clay AI] ──► LinkedIn activity summary
     │
     ▼
[Research Intelligence Agent (Claude)] ──► Research Brief JSON:
     │                                    • Company summary
     │                                    • Trigger events (up to 3)
     │                                    • Personalization hooks (3)
     │                                    • Pain hypothesis
     │                                    • Conversation angle
     │                                    • Urgency level
     │
     ├── confidence_score < 60 ──► Flag for manual review ──► Slack #qa-review
     │                                                          Block outreach
     │
     └── confidence_score ≥ 60 ──► Continue
                 │
                 ▼
           Airtable: Research Brief stored
─────────────────────────────────────────────────────────────────────────────────────────
STRATEGY SELECTION
     │
     ▼
[Strategy Selection Agent (Claude)] ──► Scores all 12 OICP or 12 PRISM strategies:
     │                                  • Research Fit (0–10)
     │                                  • Urgency Alignment (0–10)
     │                                  • Proof Availability (0–10)
     │                                  • Industry Relevance (0–10, PRISM only)
     │
     ├── Top strategy < 15/30 (OICP) or < 24/40 (PRISM) ──► Flag: needs more research
     │
     └── Top 2 strategies selected ──► stored in Airtable
                 │
                 ▼
           Airtable: primary_strategy_id + fallback_strategy_id assigned
─────────────────────────────────────────────────────────────────────────────────────────
MESSAGE GENERATION & QA
     │
     ▼
[Copy Generation Agent (Claude)] ──► Per prospect × per channel:
     │                              • Email (subject + body ≤ 80 words)
     │                              • WhatsApp (≤ 500 chars, conversational)
     │                              • LinkedIn connection note (≤ 280 chars)
     │                              • LinkedIn DM (≤ 300 chars)
     │
     ▼
[QA Evaluation Agent (Claude)] ──► Score on:
     │                             • Personalization (1–10)
     │                             • Clarity (1–10)
     │                             • Brevity (1–10)
     │                             • Tone (1–10)
     │                             • Compliance (Pass/Fail — gate)
     │
     ├── Score ≥ 9 ──────────────────────────► Auto-Approve → Queue for Send
     │
     ├── Score 7–8 ──────────────────────────► Slack #qa-review → Human Review
     │                        │
     │                Dream_Client = Yes? ──► Mandatory human gate (Airtable Interface)
     │
     └── Score < 7 ──────────────────────────► Regenerate (max 3 loops)
                     After 3 fails → Slack #qa-review + flag in Airtable
─────────────────────────────────────────────────────────────────────────────────────────
MULTI-CHANNEL SEND (CADENCE SCHEDULER — n8n)
     │
     ▼
SERVICE CLIENT — 14-DAY CADENCE:
  Day 0  → Email (primary strategy: S1/S2/S3/S4)
  Day 3  → Email (new angle: S5/S10)
  Day 4  → LinkedIn connection request (personalised note)
  Day 7  → Email (social proof / micro-value)
  Day 8  → LinkedIn DM (only if Day 4 connection accepted)
  Day 10 → Email (diagnostic question: S11)
  Day 12 → WhatsApp (ONLY if engaged: email opened/clicked OR LI connected)
  Day 14 → Email (value-add close: S10)
  Day 14+ → Nurture (30/60/90-day reactivation)

PRODUCT CLIENT — 10-DAY CADENCE:
  Day 0  → LinkedIn + WhatsApp (if opted in): showcase + P1/P2
  Day 1  → Email: portfolio + case study (P3/P12)
  Day 3  → WhatsApp/LinkedIn: visual follow-up (P2/P7)
  Day 4  → Phone: 2-min call (P4/P5) [v2.6 feature]
  Day 7  → Email: new product / trend (P8/P9)
  Day 10 → WA/Email: re-engagement (P6/P11)
─────────────────────────────────────────────────────────────────────────────────────────
REPLY HANDLING
     │
     ▼
[Inbound Reply — any channel]
     │
     ▼
[Conversation AI Agent (Claude)] ──► Classifies into 7 types:
     │
     ├── Positive Intent ──► Pause sequence | Draft confirm-next-step | Escalate: YES
     │                                                              → Slack #escalations
     ├── Curious Inquiry ──► Informative response + case study | Human review: YES
     │                                                          → Slack #escalations
     ├── Referral ──────────► Thank + request intro | New prospect record | Auto-handled
     │
     ├── Objection ──────────► 1 clarifying question | Auto-handled
     │
     ├── Timing ─────────────► Extract date | Pause + schedule resume | Auto-handled
     │
     ├── Not Interested ─────► Graceful removal | Permanent Registry block | Auto-handled
     │
     └── Out of Office ──────► Parse return date | Pause | Auto-resume +2 days | Auto-handled
                │
                └── Strategy Recalibration (if agent recommends switch)
                    → Update primary_strategy_id in Airtable
                    → Trigger Copy Generation Agent with new strategy template
─────────────────────────────────────────────────────────────────────────────────────────
LEAD SCORING
     │
     ▼
SERVICE (DICE):  DICE = (Fit × 0.40) + (Intent × 0.40) + (Velocity × 0.20)
PRODUCT (PRISM): PRISM = Product Fit + Demand Signal Strength + Timeline Urgency

Score Bands:
  80–100 → HOT: Immediate handoff | Slack #hot-leads | 2-hour internal SLA
  40–79  → WARM: Continue sequence | Recalibrate strategy on each signal
  0–39   → COLD: Maintain in sequence | Deprioritise
  N/A    → SUPPRESSED: Hard No / Unsubscribed — never scored, never contacted
─────────────────────────────────────────────────────────────────────────────────────────
HANDOFF
     │
     ▼
Score crosses 80 → [Handoff Dossier Generator (Claude)] produces:
     │            • Company profile + key contacts
     │            • Research summary + trigger events
     │            • Full conversation history (all channels, chronological)
     │            • DICE/PRISM breakdown with evidence signals
     │            • Recommended opener (1–2 sentences)
     │            • Objection notes
     │            • Client SLA reminder (respond within 24h)
     │
     ├── Product Client: Proof-of-Value Escalation fires first
     │   • Digital portfolio only → auto-request mockup / test report
     │   • PRISM ≥ 75 → Slack alert: arrange physical sample
     │
     └── Client Notification sent via:
         • Email (primary) — Instantly.ai
         • WhatsApp (if opted in) — BSP
         • Lead appears in Softr Client Portal (Kanban: "Delivered")
─────────────────────────────────────────────────────────────────────────────────────────
CLIENT DASHBOARD (Softr)
     │
     ▼
  Campaign Overview → prospects / messages / open rate / reply rate / guarantee progress
  Pipeline Kanban → Cold → Warm → Hot → Delivered
  Prospect Drilldown → Research Brief + messages + replies + DICE/PRISM breakdown
  Strategy Analytics → which strategies generated most positive replies
```

---

## 2. Tool Interaction Map

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          SALESCREW TOOL ECOSYSTEM                           │
└─────────────────────────────────────────────────────────────────────────────┘

INTAKE & CONFIGURATION
  Tally.so ──────────────────────────────────────────────────────► n8n
  (Client onboarding form)                                              │
                                                                        │
ORCHESTRATION LAYER                                                     │
  n8n ◄──────────────────────────────────────────────────────────┘
  (Master workflow orchestrator — central hub for ALL tool connections)
     │
     ├──────────────────────────────────────────────────────────────────────┐
     │                                                                      │
     ▼                                                                      ▼
  PROSPECT SOURCING                                              AI / LLM LAYER
  ┌──────────────────────────────────────────┐          ┌────────────────────────────────┐
  │  Clay                                    │          │  Claude API (Anthropic)         │
  │  • Pulls from Apollo.io (275M contacts)  │◄────────►│  • Research Intelligence Agent │
  │  • Pulls from LinkedIn (via enrichment)  │          │  • ICP Configuration Agent     │
  │  • Pulls from Crunchbase (funding)       │          │  • Demand Signal Agent         │
  │  • AI column for ICP Fit scoring (0-40)  │          │  • Strategy Selection Agent    │
  │  • AI column for LinkedIn activity       │          │  • Copy Generation Agent       │
  │  • ZeroBounce column (email verification)│          │  • QA Evaluation Agent         │
  └──────────────────────────────────────────┘          │  • Conversation AI Agent       │
           │                                            │  • Differentiation Agent       │
           ▼                                            │  • Handoff Dossier Generator   │
  Apollo.io (primary contact DB)                        └────────────────────────────────┘
  ZeroBounce (email verification)                                      │
  Perplexity API (deep research per prospect)                          │
                                                                       │
  DATA & CRM LAYER                                                     │
  ┌──────────────────────────────────────────┐                         │
  │  Airtable (central data store)           │◄────────────────────────┘
  │  10 core tables:                         │
  │  • Clients + ICP_Segments                │◄──────── n8n reads/writes all data
  │  • Prospects (all campaign data)         │
  │  • Campaigns                             │
  │  • Messages (QA scores, status)          │
  │  • Replies (classifications, drafts)     │
  │  • Leads (qualified, with dossier)       │
  │  • Strategy_Library (24 prompt templates)│
  │  • Master_Registry (global dedup)        │
  │  • Collision_Log (registry blocks)       │
  └──────────────────────────────────────────┘
           │
           ▼
  CHANNEL EXECUTION LAYER
  ┌──────────────────────────┐  ┌───────────────────┐  ┌───────────────────┐
  │  EMAIL                   │  │  WHATSAPP         │  │  LINKEDIN         │
  │  Instantly.ai            │  │  Manychat + WABA  │  │  HeyReach         │
  │  • Sequences             │  │  SleekFlow / WATI │  │  • Multi-account  │
  │  • Domain warm-up        │  │  • BSP API        │  │  • Profile views  │
  │  • Deliverability mon.   │  │  • Meta-approved  │  │  • Connect reqs   │
  │  • Open/click webhooks   │  │    templates      │  │  • DMs            │
  │  Google Workspace        │  │  • Reply webhooks │  │  • Webhooks       │
  │  • 15 mailboxes/client   │  │  • 24hr free win. │  │  • Rate limits    │
  │  Namecheap/Cloudflare    │  └───────────────────┘  └───────────────────┘
  │  • 5 domains/client      │           │                       │
  │  • SPF/DKIM/DMARC        │           └──────────┬────────────┘
  └──────────────────────────┘                      │
           │                                         ▼
           └──────────────────────────► All events webhook back to n8n
                                        → Update Airtable (opens, clicks, replies)
                                        → Trigger DICE/PRISM recalculation
                                        → Trigger Conversation AI Agent if reply

  CLIENT-FACING LAYER
  ┌──────────────────────────────────────────┐
  │  Softr (Client Portal)                   │
  │  • Built on Airtable data                │
  │  • Row-level permissions per client      │
  │  • Campaign overview + guarantee tracker │
  │  • Pipeline kanban (Cold/Warm/Hot/Done)  │
  │  • Prospect drilldown (full history)     │
  │  • Strategy performance analytics        │
  └──────────────────────────────────────────┘

  INTERNAL COMMS
  ┌──────────────────────────────────────────┐
  │  Slack                                   │
  │  #new-clients      #hot-leads            │
  │  #escalations      #qa-review            │
  │  #registry-blocks  #monthly-reports      │
  └──────────────────────────────────────────┘
```

### Tool Interaction Summary Table

| From | To | Trigger | Data Transferred |
|---|---|---|---|
| Tally.so | n8n | Form submission webhook | Full onboarding form data |
| n8n | Claude API | Per prospect / per event | System prompts + context data |
| n8n | Clay | Per campaign | ICP filters for prospect sourcing |
| Clay | Apollo.io | Per enrichment column | Contact + firmographic data |
| Clay | ZeroBounce | Per email | Email validity status |
| Clay | Perplexity API | Per prospect | Company news + announcements |
| n8n | Airtable | Every pipeline step | All structured data (read/write) |
| n8n | Instantly.ai | Day 0/3/7/10/14 | Approved email message + metadata |
| Instantly.ai | n8n | Open / click / reply webhook | Engagement events for DICE scoring |
| n8n | BSP API (SleekFlow/WATI) | Post-engagement signal | Pre-approved WA template + prospect data |
| BSP | n8n | Inbound WA reply | Reply text for Conversation AI |
| n8n | HeyReach | Day 2/4/8 | Profile view / connect note / DM |
| HeyReach | n8n | Connection accepted webhook | Trigger Day 8 LinkedIn DM send |
| Airtable | Softr | Live sync (15-min refresh) | All pipeline data (read-only for client) |
| n8n | Slack | Every alert event | Context-rich notification to correct channel |

---

## 3. Agent Orchestration

All 7 agents run on **Claude API**. Each agent is a separate **HTTP Request node** in n8n. The system prompt is passed as `system`; prospect/context data as the `user` message.

### 3.1 Agent Map

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CLAUDE API — 7 SPECIALIST AGENTS                    │
└─────────────────────────────────────────────────────────────────────────────┘

Agent 1: ICP Configuration Agent
  Trigger: Once per client onboarding form submission
  Input:   Full Tally.so onboarding form data
  Output:  Structured ICP JSON — 3–5 segments, demand signal config,
           outreach config, competitor intelligence, exclusion filters,
           scoring weight adjustments
  Stores:  → Airtable: Clients table + ICP_Segments table

Agent 2: Client Differentiation Agent
  Trigger: After ICP stored, if same-category client already exists
  Input:   New client profile + existing same-category clients + available options
  Output:  Unique Outreach Fingerprint (all 6 axes: strategy, cadence, tone,
           proof type, email structure, CTA style) — all differ from same-category
  Stores:  → Airtable: Clients table (Outreach Fingerprint field)

Agent 3: Demand Signal Detection Agent  [Product Clients Only]
  Trigger: Per prospect for product campaigns during Prospect Discovery
  Input:   Client product profile + Industry Demand Map + raw Clay/Apollo data
  Output:  Signal classification + relevance/urgency/value scores + action:
           Immediate outreach (≥22) / Active pipeline (15–21) / Watchlist (8–14)
           / Discard (<8)
  Stores:  → Airtable: Prospects table (signal_type, signal_score)

Agent 4: Research Intelligence Agent
  Trigger: Per prospect entering active pipeline (after Registry + ICP fit check)
  Input:   Company name + URL, contact details, industry, client service desc.
           + Perplexity API output + Clay LinkedIn activity summary
  Output:  Research Brief JSON — company_summary, trigger_events (3),
           personalization_hooks (3), pain_hypothesis, conversation_angle,
           urgency_level, research_confidence_score
  Stores:  → Airtable: Prospects table (Research Brief fields)

Agent 5: Strategy Selection Agent
  Trigger: After Research Brief stored with confidence ≥ 60
  Input:   Research Brief + all 12 strategy descriptions (from Strategy_Library)
           + client Outreach Fingerprint
  Output:  Top 2 strategies with scores + justification. JSON:
           {strategy_id, strategy_name, score, justification, flag}
           Flag = "needs more research" if top score < 15/30 (OICP) or < 24/40 (PRISM)
  Stores:  → Airtable: Prospects table (primary_strategy_id, fallback_strategy_id)

Agent 6: Copy Generation Agent
  Trigger: Per prospect × per channel, after strategy assigned
  Input:   Research Brief + prospect context + selected strategy prompt template
           (pulled from Strategy_Library by strategy_id) + client voice brief + channel
  Output:  Channel-specific message JSON:
           {subject_line (email only), message_body, channel, hook_used, confidence}
  Stores:  → Airtable: Messages table (pending QA evaluation)

  → Immediately triggers Agent 7 (QA Evaluation) on every generated message

Agent 7: QA Evaluation Agent
  Trigger: Every generated message before send
  Input:   message_body + channel + prospect context
  Output:  JSON {personalization, clarity, brevity, tone, compliance, overall,
           verdict, improvements}
  Verdict Logic:
    ≥ 9  → auto_approve → queue for send
    7–8  → human_review → Slack #qa-review
    < 7  → regenerate → back to Agent 6 (max 3 loops)
           After 3 fails → flag in Airtable + Slack #qa-review
  Stores:  → Airtable: Messages table (qa_score, status, generation_attempts)

Agent 8: Conversation AI Agent
  Trigger: Every inbound reply across all channels (webhook → n8n)
  Input:   Reply text + last 5 messages conversation history + prospect context
  Output:  JSON {classification, draft_response, escalate, escalation_reason,
           recommended_strategy_switch}
  7 Classifications:
    Positive Intent  → escalate: true → Slack #escalations (30-min SLA)
    Curious Inquiry  → human review before send → Slack #escalations
    Referral         → auto-handled + new prospect record
    Objection        → auto-handled (1 clarifying question)
    Timing           → date extraction → schedule resume (calls Agent 8 sub-flow)
    Not Interested   → graceful removal + permanent Registry block
    Out of Office    → parse return date + pause + auto-resume +2 days
  Stores:  → Airtable: Replies table (classification, draft_response, escalate flag)

Agent 9: Handoff Dossier Generator
  Trigger: DICE or PRISM score crosses 80 (Airtable automation → n8n)
  Input:   Full prospect record + all messages + all replies + DICE/PRISM scores
           + Research Brief + client profile
  Output:  One-page structured dossier:
           • Company profile + contacts
           • Research summary + trigger events
           • Conversation history (chronological, all channels)
           • DICE/PRISM score breakdown with signal evidence
           • Recommended opener (1–2 sentences)
           • Objection notes
           • Client SLA reminder (respond within 24h)
  Delivers: → Client email (Instantly.ai) + WhatsApp (BSP, if opted in)
            → Airtable: Leads table (new qualified lead record)
            → Slack: #hot-leads
```

### 3.2 Agent Dependency Chain

```
ONBOARDING
  Tally.so Form
       │
       ▼
  [Agent 1: ICP Config] ──► [Agent 2: Differentiation] ──► Outreach Fingerprint stored

PROSPECT PIPELINE (per prospect)
  Clay + Apollo data
       │
       ├── Registry Check (not an agent — n8n automation)
       │
       ├── [Agent 3: Demand Signal] ─────────────────────────── Product only
       │
       ▼
  [Agent 4: Research Intelligence] ─── confidence < 60 → human review / block
       │
       ▼
  [Agent 5: Strategy Selection] ─────── score < threshold → flag / deprioritise
       │
       ▼
  [Agent 6: Copy Generation] (per channel)
       │
       ▼
  [Agent 7: QA Evaluation] ──── < 7: loop back to Agent 6 (max 3x)
       │                  ──── 7-8: human review
       │                  ──── ≥ 9: auto-approve
       │
       ▼
  SEND (via channel tools)
       │
       ▼ (on reply)
  [Agent 8: Conversation AI] ──── escalate: → human + Slack
       │                     ──── strategy switch: → re-trigger Agent 6
       │                     ──── timing: → scheduled resume
       │
       ▼ (score hits 80)
  [Agent 9: Handoff Dossier] ──► Client notification + Softr "Delivered"
```

---

## 4. Event Triggers Reference

### 4.1 System-Level Triggers

| Event | Trigger Source | Action | Agents Involved |
|---|---|---|---|
| Client form submitted | Tally.so webhook → n8n | ICP + Differentiation config | Agent 1, Agent 2 |
| Same-category client detected at onboarding | n8n Airtable lookup | Differentiation Agent fires | Agent 2 |
| New prospect enters system | Clay → n8n | Registry check gate fires | None (n8n logic) |
| Registry block detected | n8n | Log to Collision_Log + replacement sourcing + Slack | None |
| Product prospect added | n8n | Demand Signal Detection | Agent 3 |
| ICP fit score ≥ 25 | Clay AI column | Prospect enters active pipeline | None (threshold gate) |
| ICP fit score = top 20% | Clay AI column | Dream_Client flag set | None |
| Research Brief stored | Airtable | Strategy Selection fires | Agent 5 |
| Research confidence < 60 | Airtable automation | Block + Slack #qa-review | None |
| Strategy assigned | Airtable | Copy generation triggers per channel | Agent 6 |
| Message generated | n8n | QA Evaluation fires | Agent 7 |
| QA score < 7 | n8n | Regeneration loop (max 3x) | Agent 6, Agent 7 |
| QA score 7–8 | n8n | Slack #qa-review (human review) | None |
| QA score ≥ 9 | n8n | Auto-approve + queue for send | None |
| Dream_Client + QA ≥ 7 | Airtable automation | Pause → Airtable Interface human gate | None |
| Campaign start date reached | n8n (scheduled) | Cadence Scheduler fires Day 0 | None |
| Cadence day fires | n8n | Channel send + DICE update | Agent 6 (if new message needed) |
| Email opened | Instantly.ai webhook → n8n | +3 DICE intent points | None |
| Email link clicked | Instantly.ai webhook → n8n | +8 DICE intent points | None |
| LinkedIn connected | HeyReach webhook → n8n | +5 DICE intent points + LI DM queued | None |
| WhatsApp read receipt | BSP webhook → n8n | +2 DICE intent points | None |
| Any inbound reply | Channel webhook → n8n | Conversation AI fires | Agent 8 |
| Positive Intent classified | Agent 8 output | Pause sequence + Slack #escalations | None |
| Referral classified | Agent 8 output | New prospect record + Registry check | None |
| Timing objection classified | Agent 8 output | Date extraction + schedule resume | Agent 8 sub-call |
| Not Interested / unsubscribe | Agent 8 output | Permanent Registry block (< 5 minutes) | None |
| OOO classified | Agent 8 output | Pause + auto-resume +2 days | Agent 8 (date parse) |
| Replied with interest | Agent 8 classification | +20 DICE intent points | None |
| Detailed questions asked | Agent 8 classification | +25 DICE intent points | None |
| Meeting booked | External → Manual update | +35 DICE intent points | None |
| DICE/PRISM crosses 80 | Airtable formula → automation | Handoff Dossier + Slack #hot-leads | Agent 9 |
| Product client: PRISM ≥ 75 | Airtable automation | Proof-of-Value escalation + Slack | None |
| Hard No (any channel) | Agent 8 / n8n | All sequences stopped + permanent block | None |
| 1st of each month | n8n scheduled | Monthly Collision Report → Slack | None |

### 4.2 The Full Prospect Lifecycle

```
Prospect Added to Clay
        │
        ▼
Registry Check ──── BLOCKED ──► Collision_Log + Replacement Sourced
        │
       CLEAR
        │
        ▼
[Product only] Demand Signal Detection ──── < 15 → Discard
        │
       PASS
        │
        ▼
ICP Fit Scoring ──── < 25 → Deprioritise / Exclude
        │
       ≥ 25
        │
        ▼
Prospect Enters Airtable (status: Research_Pending)
        │
        ▼
Research Agent ──── confidence < 60 → Human Review Gate
        │
       ≥ 60
        │
        ▼
Strategy Selection ──── score < threshold → Flag for Research
        │
       SELECTED
        │
        ▼
Copy Generation (per channel)
        │
        ▼
QA Evaluation ──── < 7: Regenerate (3x max) → Fail → Human Queue
        │     ──── 7–8: Human Review Queue
        │     ──── ≥ 9: Auto-Approve
        │
[Dream Client gate if Dream_Client = Yes AND score ≥ 7]
        │
       APPROVED
        │
        ▼
SEND Day 0 Email
        │
        ├── No response → Cadence continues (Day 3, 4, 7, 8, 10, 12, 14)
        │
        └── REPLY RECEIVED
                │
                ▼
        Conversation AI Agent
                │
                ├── Positive Intent → PAUSE + Escalate → Human takes over
                │         │
                │         └── DICE spikes: meeting booked (+35) → score crosses 80
                │
                ├── Objection → 1 clarifying Q → continue
                │
                ├── Timing → schedule resume date → cadence restarts
                │
                ├── Not Interested → PERMANENT STOP
                │
                └── Strategy Switch recommended → new message generated
                        │
         ┌──────────────┘
         ▼
DICE/PRISM Score Updates on Every Event
         │
         ├── 0–39: COLD → maintain in sequence
         ├── 40–79: WARM → continue + recalibrate
         └── 80+: HOT → Handoff Dossier → Client delivered
                          → Lead appears in Softr: "Delivered"
```

---

## 5. Data Flow — Airtable Schema

```
┌───────────────┐         ┌───────────────────┐
│   Clients     │────────►│  ICP_Segments      │
│               │         │  (3-5 per client)  │
│ • ICP config  │         └───────────────────┘
│ • Fingerprint │
│ • Campaign cfg│
└──────┬────────┘
       │
       ▼
┌───────────────┐         ┌───────────────────┐
│   Campaigns   │────────►│     Prospects      │
│               │         │                   │
│ • Start date  │         │ • Enrichment data │
│ • Cadence type│         │ • Research Brief  │
│ • Guarantee % │         │ • Strategy assign │
└───────────────┘         │ • DICE/PRISM score│
                          │ • sequence_status │
                          │ • Dream_Client    │
                          └────────┬──────────┘
                                   │
                    ┌──────────────┼──────────────┐
                    ▼              ▼               ▼
             ┌──────────┐  ┌──────────┐  ┌──────────────┐
             │ Messages │  │  Replies │  │    Leads      │
             │          │  │          │  │               │
             │ • Body   │  │ • Text   │  │ • Dossier     │
             │ • Channel│  │• Classif.│  │ • Score break │
             │ • QA score│ │• Draft   │  │ • Delivered at│
             │ • Status │  │• Escalate│  └──────────────┘
             └──────────┘  └──────────┘

             ┌────────────────────┐         ┌──────────────┐
             │  Strategy_Library  │         │Master_Registry│
             │  (24 rows)         │         │               │
             │  • strategy_id     │         │ • email (PK) │
             │  • prompt_template │         │ • client owner│
             │  • OICP / PRISM    │         │ • cooling date│
             │  • research_dep    │         │ • perm_block  │
             └────────────────────┘         └───────────────┘
                                                   │
                                            ┌──────────────┐
                                            │ Collision_Log │
                                            │ (block events)│
                                            └──────────────┘
```

---

## 6. Channel Execution Architecture

### 6.1 WhatsApp Engagement Gate (Non-Negotiable)

```
Before ANY WhatsApp send:
       │
       ▼
n8n checks Airtable:
  email_opened = Yes?   OR
  email_clicked = Yes?  OR
  linkedin_connected = Yes?
       │
      YES → Allow WA send (pre-approved Meta template only)
       │
       NO  → Skip WA → Queue email follow-up instead
```

**Exception:** Product clients in GCC where prospect shared WhatsApp at a trade show or via referral → WhatsApp can be Day 0 first touch (implicit opt-in).

### 6.2 Email Infrastructure

```
Per Client:
  5 secondary sending domains (Namecheap + Cloudflare)
  Each domain: SPF + DKIM + DMARC + custom tracking domain
  3 Google Workspace mailboxes per domain = 15 mailboxes/client
  Real name conventions: firstname@domain.com

Warm-Up (Instantly.ai):
  Week 1: 5–10 sends/day
  Week 2: 10–15/day
  Week 3: 15–20/day
  Week 4: 20–25/day
  Never stop warm-up during live campaigns
  Reputation score target: > 85 before first real campaign send
```

### 6.3 LinkedIn Rate Limits (HeyReach)

```
Max 20–25 connection requests/day
Max 80 profile views/day
2–5 min random delays between actions
New account warm-up: start 5/day, +5 every week
```

---

## 7. Scoring & Handoff Architecture

### 7.1 DICE Score (Service Clients)

```
DICE = (Fit × 0.40) + (Intent × 0.40) + (Velocity × 0.20)

Fit (0–40):     ICP match — industry + size + title + geography
Intent (0–40):  Email opened +3 | Link clicked +8 | LI connected +5
                Replied interest +20 | Detailed questions +25 | Meeting booked +35
                WA read receipt +2
Velocity (0–20): Activity within 24h = +20 | Within 7d = +10 | Older 14d = +3
```

### 7.2 PRISM Score (Product Clients)

```
PRISM = Product Fit (40%) + Demand Signal Strength (40%) + Timeline Urgency (20%)

Product Fit (0–40):         ICP match — industry + size vs MOV
Demand Signal (0–40):       Relevance + Urgency + Value from Demand Signal Agent
Timeline Urgency (0–20):    Event in 4 weeks = 20 | Planning stage = 8 | General = 5

Special rule: PRISM 80+ OR active procurement notice → Immediate handoff
              (procurement notice bypasses score threshold)
```

### 7.3 Score Flow → Handoff

```
Every engagement event
          │
          ▼
Airtable formula auto-recalculates DICE/PRISM
          │
     Score < 80 → stay in respective band, continue sequence
          │
     Score ≥ 80:
          │
          ▼
Airtable automation → n8n (Handoff Dossier workflow)
          │
          ├── [Product] Proof-of-Value check:
          │     Digital portfolio only → auto-request mockup
          │     PRISM ≥ 75 → Slack: arrange physical sample
          │
          ▼
[Agent 9: Handoff Dossier Generator] (Claude API)
          │
          ▼
Deliver to client:
  • Email (Instantly.ai)
  • WhatsApp (BSP, if opted in)
  • Softr kanban → "Delivered"
  • Slack #hot-leads
  • Airtable Leads table record created
          │
          ▼
Client SLA: respond within 24 hours
```

---

## 8. Registry & Compliance Layer

```
MASTER REGISTRY (Airtable)
Fields: prospect_email | company | category | client_assigned |
        date_entered | cooling_expiry (90 days) | permanent_block

REGISTRY CHECK GATE — fires BEFORE every new prospect enters any campaign:

New prospect email
        │
        ▼
Lookup in Master_Registry:
        │
        ├── Not found → PASS → proceed to enrichment
        │
        ├── Found + permanent_block = true → PERMANENT BLOCK (no exception)
        │
        ├── Found + same category + cooling not expired → BLOCK
        │         → Log Collision_Log → Source replacement → Slack #registry-blocks
        │
        └── Found + cooling expired → PASS (available to a new client in same category)
                 → Original client retains priority if they reactivate

UNSUBSCRIBE / HARD NO — fires within 5 minutes:
        Any channel "remove me" / "not interested"
                │
                ▼
        n8n: ALL sequences stopped immediately
        Airtable: status = Unsubscribed, permanent_block = true in Registry
        No 90-day cooling required — never contact again

MARKET SATURATION TRIGGER:
        Registry blocks > 30% of a client's prospect pool for given category + geo
                │
                ▼
        Stop accepting new Standard tier clients for that combination
        Use as upsell: Exclusive tier = sole access guarantee
```

---

## 9. Slack Alerting Architecture

```
SLACK CHANNEL    │  TRIGGER                              │  SLA
─────────────────┼───────────────────────────────────────┼──────────────
#new-clients     │  New client onboarding complete        │  Informational
#hot-leads       │  DICE/PRISM crosses 80                 │  2-hour internal review
#escalations     │  Positive Intent reply received        │  30-minute response
                 │  Pricing/technical question received   │  30-minute response
                 │  Angry/confrontational reply           │  Immediate
                 │  Ambiguous reply (cannot classify)     │  30-minute response
#qa-review       │  QA score 7–8 (human review needed)   │  Review before send
                 │  QA fails 3 regeneration attempts      │  Manual intervention
                 │  Dream_Client message pending approval │  < 60 seconds per review
                 │  Research confidence < 60              │  Manual research needed
#registry-blocks │  Prospect blocked by Registry          │  Replacement auto-sourced
#monthly-reports │  1st of each month (scheduled)         │  Informational
                 │  • Total prospects across all clients  │
                 │  • Same-category blocks this month     │
                 │  • Cooling expirations next 30 days    │
                 │  • Market saturation index             │
                 │  • Cross-client overlap %              │
```

---

## Architecture Decision Notes

| Decision | Rationale |
|---|---|
| n8n as master orchestrator | Self-hosted (already deployed); code-native when needed; webhook-native; handles complex conditional routing; no per-operation pricing; full data sovereignty |
| Claude for all 7 agents | Unified API; superior instruction-following for structured JSON outputs; consistent across agent types |
| Airtable as central data store | All agents read/write the same source of truth; formula fields enable real-time DICE/PRISM calculation; Softr portal reads directly |
| One WhatsApp number per client | WhatsApp Business policy + ensures no cross-client message leakage |
| 14-day service / 10-day product cadences | Service: relationship-building needs time (58% reply from email 1, 42% from follow-ups). Product: purchase is event-driven; compress to match urgency |
| Max 3 QA regeneration loops | Prevents infinite loops; surfaces systemic prompt issues quickly for human review |
| Permanent block for unsubscribes | Legal compliance (UAE TDRA) + Meta WABA policy; no cooling period — absolute |
| Dream Client human gate | Top 20% prospects warrant zero automation risk; human review ensures highest-value messages are perfect before send |
| 45-day email warm-up | Industry best practice for sender reputation; target > 85 reputation score before live campaign |

---
