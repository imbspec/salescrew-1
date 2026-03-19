# Salescrew — Product Requirements Document

**Source:** Salescrew Execution Plan v3.0 — Strategy Edition  
**Version:** 1.0  
**Status:** Internal — Living Document  
**Date:** March 2026  

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [System Philosophy](#2-system-philosophy)
3. [Two Frameworks on One Infrastructure](#3-two-frameworks-on-one-infrastructure)
4. [The 12 Service Outreach Strategies (OICP)](#4-the-12-service-outreach-strategies-oicp)
5. [The 12 Product Outreach Strategies (PRISM)](#5-the-12-product-outreach-strategies-prism)
6. [AI Agent System Prompts](#6-ai-agent-system-prompts)
7. [WhatsApp — The Critical Opt-In Rule](#7-whatsapp--the-critical-opt-in-rule)
8. [Execution Cadences](#8-execution-cadences)
9. [Lead Scoring: DICE and PRISM](#9-lead-scoring-dice-and-prism)
10. [Guarantee Architecture](#10-guarantee-architecture)
11. [Multi-Client Registry System](#11-multi-client-registry-system)
12. [No-Code Tech Stack](#12-no-code-tech-stack)
13. [MVP Build Phases](#13-mvp-build-phases)
14. [Post-MVP Roadmap](#14-post-mvp-roadmap)
15. [Glossary](#15-glossary)

---

## 1. Product Overview

**Salescrew** is a fully automated, done-for-you B2B lead generation platform. It acts as a transparent operational layer between a client organisation and its target prospects — sourcing, researching, messaging, following up, scoring, and delivering qualified leads without any manual effort from the client.

### Core Attributes

| Attribute | Value |
|---|---|
| Delivery model | Done-for-you — Salescrew internal team runs all campaigns |
| Client types | B2B service companies (OICP framework) + B2B product companies (PRISM framework) |
| Geography | GCC / MENA — UAE, Saudi Arabia, Qatar — English outreach |
| Prospect volume | ~200 per client per month |
| Primary channel | WhatsApp (only after engagement signal) → Email → LinkedIn → Phone |
| Revenue model | Monthly retainer + performance bonus per qualified meeting |
| Build approach | No-code / low-code first: n8n, Airtable, Clay, Claude API, Manychat/WABA |
| Frameworks | OICP Enhanced (service) + PRISM (product) — shared infrastructure |
| Strategy libraries | 12 service strategies + 12 product strategies = 24 total |
| AI agents | 7 specialist agents, all running on Claude API |
| Guarantee | Contractual meeting guarantee with remedy architecture |

### What Salescrew Is Not

- Not a self-serve SaaS platform — clients do not operate it themselves
- Not a generic email blasting tool — every message is individually researched and personalised
- Not a volume play — 200 targeted prospects outperforms 2,000 generic ones

---

## 2. System Philosophy

### 2.1 Why Volume Outreach Fails in 2026

Three forces have broken the traditional cold outreach model:

1. **AI-powered spam filters.** Google and Microsoft use engagement-based filtering. Mass-blast emails with low engagement actively damage sender reputation, making future emails less likely to land in inboxes.
2. **Decision-maker overload.** B2B decision-makers receive an average of 15 cold emails per week. Research shows 71% of ignored emails lack relevance to the recipient. Volume amplifies noise; precision cuts through it.
3. **AI-generated outreach trust crisis.** Prospects instantly detect generic AI-written messages. The winning approach uses AI for research and strategy selection, but ensures every final message reads as human, relevant, and earned.

**2026 benchmark:** Average cold email reply rate is **3.43%**. Top performers reach **8–10%** through precision targeting. Hyper-personalised emails achieve **2–3x higher reply rates** than template-based outreach. Salescrew targets **8–15% combined reply rate** across all channels.

### 2.2 Intent Engineering: The Core Model

Rather than send-and-pray, Salescrew engineers a deliberate psychological journey for each prospect:

```
Cold Stranger → Aware → Curious → Engaged → Intent → Meeting or Inquiry
```

Every touchpoint advances the prospect exactly one stage. Salescrew never attempts to sell on first touch.

- **Service clients:** intent manifests as a discovery call booking, proposal request, or detailed methodology questions
- **Product clients:** intent manifests as a sample request, quotation inquiry, spec sheet discussion, or product presentation

---

## 3. Two Frameworks on One Infrastructure

Salescrew operates two distinct frameworks on a single shared infrastructure (Airtable, n8n, Claude API, channel tooling). The frameworks differ in ICP logic, strategy library, cadence, scoring model, and handoff protocol.

| Dimension | OICP Enhanced — Service Clients | PRISM — Product Clients |
|---|---|---|
| Client type | Agencies, consultancies, SaaS, lead gen, professional services | Manufacturers, exporters, distributors, physical product sellers |
| ICP focus | Job title, company size, growth signals, tech stack | Seasonal demand calendar, event triggers, MOV thresholds |
| Strategy library | 12 OICP strategies | 12 PRISM strategies |
| Outreach intent | Discovery call, proposal, demo, methodology discussion | Sample request, quotation, spec inquiry, product presentation |
| Cadence length | 14-day (58% replies from first email; follow-ups add 42%) | 10-day compressed (product purchases are time-sensitive) |
| WhatsApp rule | Only after email/LinkedIn engagement confirmed | GCC product buyers: can lead if trade show/referral opt-in exists |
| Scoring model | DICE: Fit (40%) + Intent (40%) + Velocity (20%) | PRISM: Product Fit + Demand Signal + Timeline Urgency |
| Handoff trigger | DICE 80+ — full conversation + research dossier to client | PRISM 80+ OR active procurement signal regardless of score |
| Proof engine | Case studies, benchmarks, data points, content assets | 7 proof types: sample, mockup, portfolio, COA, factory tour, reference call, spec sheet |

---

## 4. The 12 Service Outreach Strategies (OICP)

### 4.1 Strategy Selection Logic

The Strategy Selection Agent scores all 12 strategies against the Research Brief before selecting the best fit. Scoring dimensions:

| Dimension | Description | Max Score |
|---|---|---|
| Research Fit | Does the available research support this strategy? | 10 |
| Urgency Alignment | Does the strategy match the prospect's urgency level? | 10 |
| Proof Availability | Does the client have the proof assets this strategy requires? | 10 |

- **Selection rule:** Highest total score wins
- **Tie rule:** If top two strategies are within 2 points of each other, generate both and the Salescrew team picks
- **Minimum threshold:** If top strategy scores below **15/30**, flag for additional research before any outreach

**Strategy Selection Agent System Prompt:**
```
You are a B2B outreach strategy selection agent. You receive a Research Brief and a list
of 12 outreach strategies. Score each strategy 0-10 on three dimensions:
Research Fit, Urgency Alignment, and Proof Availability.
Output the top 2 strategies by total score with a 1-sentence justification for each.
If the top strategy scores below 15/30, flag the prospect as needing additional research.
Output: JSON {strategy_id, strategy_name, score, justification, flag}
```

---

### Strategy S1: Trigger Event

**When to use:** A specific company event creates urgency — funding round, new VP hire, product launch, office expansion, market entry.  
**Research dependency:** HIGH — requires a specific, verifiable trigger event. Never fabricate.

**AI Prompt Template:**
```
You are writing a cold outreach message for [Client] to [Prospect Name], [Title] at [Company].
A recent trigger event has been identified: [TRIGGER_EVENT from Research Brief].

Write a 3-4 sentence message that:
(1) References the trigger event naturally without being creepy
(2) Connects the trigger event to a challenge that [Client service] solves
(3) Ends with a low-friction CTA (short call or quick question)

Tone: conversational, peer-to-peer, not salesy. Under 80 words.
Channel: [EMAIL / WHATSAPP — adjust length for channel]
```

---

### Strategy S2: Competitor Reference

**When to use:** Technographic data confirms the prospect uses a competitor or related tool.  
**Research dependency:** HIGH — requires confirmed competitor/tool usage. Never assume.  
**Rule:** Never disparage the competitor. Position as a factual comparison only.

**AI Prompt Template:**
```
You are writing a cold outreach message for [Client] to [Prospect Name], [Title] at [Company].
Research indicates they use [Competitor/Tool — from technographic data].

Write a 3-4 sentence message that:
(1) Acknowledges they likely have a solution in place
(2) Shares one specific insight about what companies switching from [Competitor] typically gain
(3) Offers a no-commitment comparison or audit

Do NOT disparage the competitor. Tone: respectful, curious. Under 80 words.
```

---

### Strategy S3: Industry Authority

**When to use:** You can share a non-obvious, data-backed industry insight relevant to the prospect's role.  
**Research dependency:** LOW — requires industry knowledge, not prospect-specific research.  
**Rule:** Lead with the insight, not with the client. Never mention the client's service in the first sentence.

**AI Prompt Template:**
```
You are writing a cold outreach message for [Client] to [Prospect Name], [Title] at [Company]
in [Industry].

Share one specific, data-backed industry trend affecting [Prospect's role].
Write 3-4 sentences:
(1) Lead with the insight — NOT about [Client]
(2) Connect it to a question or challenge the prospect likely faces
(3) Offer to share more detail or discuss

Tone: expert, generous. Under 80 words.
```

---

### Strategy S4: Observed Gap

**When to use:** Research reveals a specific, verifiable gap in the prospect's current approach.  
**Research dependency:** HIGH — the gap must be observable and factual, never assumed.

**AI Prompt Template:**
```
You are writing a cold outreach message.
Research shows [Company] may have a gap in [SPECIFIC AREA from Research Brief].

Write 3-4 sentences:
(1) Reference the observation specifically and factually
(2) Frame it as an opportunity rather than a criticism
(3) Offer a quick assessment or relevant resource

Tone: helpful, observational. Under 80 words.
```

---

### Strategy S5: Case Study Bridge

**When to use:** You have a relevant success story from a company similar to the prospect.  
**Proof dependency:** HIGH — requires a real case study with a specific, verifiable result.

**AI Prompt Template:**
```
Write a cold outreach message referencing a case study:
[Client] helped [Similar Company] achieve [SPECIFIC RESULT] in [TIMEFRAME].

Frame it as: we did this for a company like yours, here is what happened.
Ask if a similar result would be interesting.

Under 80 words. Confident, peer-to-peer tone.
```

---

### Strategy S6: Pain + Visualisation

**When to use:** You can articulate a common frustration for this prospect's role and paint a better future state.  
**Research dependency:** MEDIUM — requires understanding the typical pain for this job title.

**AI Prompt Template:**
```
Write a cold outreach message that:
(1) Names a specific frustration common to [Prospect's role] in [Industry]
(2) Paints a 1-sentence picture of what the world looks like when this problem is solved
(3) Offers to show how [Client service] creates that outcome

Under 80 words. Conversational. No jargon. No "would love to".
```

---

### Strategy S7: Speed / Efficiency

**When to use:** The client delivers results faster or more efficiently than alternatives (hiring an SDR, running a tender, onboarding a vendor).  
**Research dependency:** LOW — requires client proof data (timeframes, benchmarks), not prospect-specific research.

**AI Prompt Template:**
```
Write a cold outreach message emphasising speed:
[Client] delivers [OUTCOME] in [TIMEFRAME] vs. the typical [LONGER TIMEFRAME].

Include one concrete proof point (a result or a client reference).
CTA: quick call to see if applicable to their situation.

Under 80 words. Direct, no fluff.
```

---

### Strategy S8: Mutual Connection

**When to use:** A shared connection, community (LinkedIn group, trade association, event), or shared interest exists.  
**Research dependency:** MEDIUM — requires research to find the shared context.

**AI Prompt Template:**
```
Write a cold outreach message referencing a mutual connection, shared event, or community:
[SHARED CONTEXT — from Research Brief, e.g. both attended X event, both in Y LinkedIn group].

Establish common ground before introducing relevance.
Under 80 words. Warm, collegial tone.
```

---

### Strategy S9: Direct Value Proposition

**When to use:** No strong personalisation hooks exist but the value prop is strong. Best for senior C-Suite executives with no time for context.  
**Research dependency:** LOW — relies on ICP knowledge, not prospect-specific research.

**AI Prompt Template:**
```
Write a direct, concise cold outreach message:
(1) One sentence establishing relevance to [Prospect's role]
(2) One sentence stating the value proposition with a specific metric
(3) Low-friction CTA — one question, not a meeting request

Under 60 words. No fluff. No pleasantries.
```

---

### Strategy S10: Content-Led

**When to use:** Prospect shows research-driven signals, or you want to provide value before asking for anything.  
**Proof dependency:** HIGH — the resource offered must be real and genuinely valuable. Never fabricate a resource.

**AI Prompt Template:**
```
Write a cold outreach message offering a genuinely useful resource:
[RESOURCE TYPE: benchmark report / checklist / guide] relevant to [Prospect's challenges].

The resource must be real and valuable.
CTA is to RECEIVE the resource — NOT to book a call.

Under 80 words. Generous tone, no hidden pitch.
```

---

### Strategy S11: Question-Led

**When to use:** A single diagnostic question can open a conversation by revealing a gap when the prospect answers.  
**Research dependency:** MEDIUM — requires understanding the regulatory or market context for the question to land.

**AI Prompt Template:**
```
Write a cold outreach message containing one specific, thought-provoking question
that relates to [Prospect's situation — from Research Brief].

The question should reveal a gap or opportunity when answered.
Follow with a 1-sentence reason why you ask.

Under 60 words. Curious, non-presumptuous tone.
```

---

### Strategy S12: Timeline Hook

**When to use:** A specific upcoming deadline, event, or window creates natural urgency.  
**Research dependency:** HIGH — the timeline must be real and verifiable. Never manufacture urgency.

**AI Prompt Template:**
```
Write a cold outreach message structured around a timeline:
In [X weeks/months], [Prospect's company] will face [SITUATION OR DEADLINE — from Research Brief].
This is the window to [TAKE ACTION].

Reference what [Client] did for a similar company in a similar timeframe.
CTA: quick call. Under 80 words.
```

---

### 4.2 Service Strategy Quick Reference

| # | Strategy | Trigger Signal | Research Dep. | Proof Dep. | Best Channels |
|---|---|---|---|---|---|
| S1 | Trigger Event | Funding, hiring, expansion, launch | HIGH | HIGH | Email, WA (post-engagement), LI |
| S2 | Competitor Reference | Known tool usage via technographics | HIGH | MED | Email, LI DM |
| S3 | Industry Authority | Sector insight — no trigger needed | LOW | MED | Email |
| S4 | Observed Gap | Verifiable operational gap in research | HIGH | MED | Email, WA |
| S5 | Case Study Bridge | Similar company success story available | MED | HIGH | Email, WA |
| S6 | Pain + Visualisation | Common role frustration understood | MED | LOW | WA, Email |
| S7 | Speed / Efficiency | Client faster than alternatives | LOW | HIGH | Email, WA |
| S8 | Mutual Connection | Shared community, event, or contact | MED | LOW | LI, WA |
| S9 | Direct Value Prop | Strong metric, no research hook needed | LOW | MED | Email (C-Suite) |
| S10 | Content-Led | Resource-first, no immediate ask | MED | HIGH | Email, LI |
| S11 | Question-Led | Single diagnostic question lands well | MED | LOW | Email, WA |
| S12 | Timeline Hook | Upcoming deadline or event is real | HIGH | LOW | WA, Email |

---

## 5. The 12 Product Outreach Strategies (PRISM)

Product buyers do not wake up wanting a product — they need it because of a specific event, project, or operational requirement. These 12 strategies are fully industry-agnostic and work for packaging, hardware, FMCG, electronics, corporate gifts, or any physical product.

### 5.1 Strategy Selection Logic (PRISM — 4 Dimensions)

| Dimension | Description | Max Score |
|---|---|---|
| Research Fit | Does the available research support this strategy? | 10 |
| Industry Relevance | Is this strategy appropriate for the prospect's industry? | 10 |
| Urgency Alignment | Does the strategy match the demand urgency level? | 10 |
| Proof Availability | Does the client have the proof assets required? | 10 |

- **Minimum threshold to proceed: 24/40.** Below 24 = flag for additional research or deprioritise.

**Strategy Selection Agent System Prompt (Product / PRISM):**
```
You are a B2B product outreach strategy selection agent for the PRISM framework.
Score each of the 12 product strategies on four dimensions:
Research Fit (0-10), Industry Relevance (0-10), Urgency Alignment (0-10), Proof Availability (0-10).
Total max: 40. Minimum to proceed: 24. Below 24 = flag for additional research.
Output top 2 strategies with justification. Format: JSON.
```

---

### Strategy P1: Demand-Signal-Led

**When to use:** A specific observable signal indicates the prospect needs the product right now — procurement notice, job posting in ops, funding announcement, expansion news.  
**Research dependency:** HIGH — signal must be specific and factual from procurement portals, LinkedIn, or news.  
**Best for:** Any industry. Highest-conversion product strategy.

**AI Prompt Template:**
```
Write a cold outreach message for [Client — product seller] to [Prospect] at [Company].
Demand signal identified: [SIGNAL from Demand Signal Detection Agent output].

"I noticed [Company] [SIGNAL description]. When companies in [Industry] do this,
they typically need [PRODUCT CATEGORY] within [TIMEFRAME].
[Client] has worked with [X] similar companies in this situation.
Would a [sample / spec sheet / quotation] be useful to evaluate fit?"

Under 80 words. Factual, not pushy. Channel: [EMAIL / WHATSAPP]
```

---

### Strategy P2: Quality Proof

**When to use:** Industries where quality is the primary differentiator: packaging, materials, chemicals, components.  
**Research dependency:** LOW — relies on client proof assets (photos, certificates, test reports).

**AI Prompt Template:**
```
Write a cold outreach message leading with product quality evidence.
Client proof assets available: [PROOF ASSETS: photos / test reports / certifications].

"Here is what [PRODUCT] looks like for a company in [Prospect Industry].
[1-sentence quality statement backed by data or certification].
Happy to send a physical sample if it would be useful to compare."

Under 60 words. Visual-first tone. No sales pressure.
```

---

### Strategy P3: Capability Showcase

**When to use:** Custom or made-to-order products — industrial equipment, custom packaging, specialty manufacturing.  
**Research dependency:** LOW — relies on client capability profile, not prospect-specific research.

**AI Prompt Template:**
```
Write a cold outreach message leading with production capability.

"We produce [PRODUCT TYPE] with [KEY CAPABILITY: custom branding / MOQ flexibility / lead time].
Recent examples: [BRIEF REFERENCE to 2-3 completed projects].
Happy to share our full capability portfolio if relevant to your current requirements."

Under 80 words. Confident, factual. No hard sell.
```

---

### Strategy P4: Competitor Comparison

**When to use:** Highly competitive markets where the prospect uses a known competitor.  
**Research dependency:** HIGH — requires confirmed competitor usage. Never assume.  
**Rule:** Never disparage the competitor. Factual comparison only.

**AI Prompt Template:**
```
Write a cold outreach message for [Client] to [Prospect] who likely sources from [COMPETITOR].

"We work with companies who previously sourced from [Competitor].
Most common feedback after switching: [FACTUAL DIFFERENTIATOR: quality/price/lead time].
Would a comparison sample be worth a look?"

Under 80 words. Factual, respectful. Never disparage the competitor.
```

---

### Strategy P5: Cost-Efficiency

**When to use:** Price-sensitive industries — FMCG, retail packaging, commoditised inputs.  
**Research dependency:** MEDIUM — requires knowing industry price benchmarks.

**AI Prompt Template:**
```
Write a cold outreach message leading with unit economics.

"Companies your size in [INDUSTRY] typically spend [RANGE] per [unit/order] on [PRODUCT].
We produce at [PRICE POINT] with [QUALITY STANDARD].
Happy to send a cost comparison breakdown and sample if useful."

Under 70 words. Data-led. Specific numbers where possible.
```

---

### Strategy P6: Supply Reliability

**When to use:** Industries with supply chain volatility — electronics, raw materials, construction materials.  
**Research dependency:** LOW — relies on client delivery track record data.

**AI Prompt Template:**
```
Write a cold outreach message positioning on supply reliability.

"We have maintained [X%] on-time delivery across [Y] orders in the past 12 months.
Stock of [PRODUCT] is available for immediate dispatch.
If supply continuity matters to your team, I can share our lead time and capacity data."

Under 70 words. Reassuring, evidence-based.
```

---

### Strategy P7: Compliance / Certification

**When to use:** Regulated industries — food packaging, pharma, chemicals, building materials, medical devices.  
**Research dependency:** LOW — relies on client's existing certification documentation.

**AI Prompt Template:**
```
Write a cold outreach message leading with regulatory compliance.

"Our [PRODUCT] is certified [ISO/halal/CE/FDA/FSC].
We provide full documentation packages for procurement and compliance teams.
If you need [CERTIFICATION TYPE] for your supply chain,
happy to share our full compliance folder."

Under 70 words. Professional, documentation-focused.
```

---

### Strategy P8: Innovation / New Product

**When to use:** Industries undergoing technology shifts — sustainable packaging, new composites, smart materials.  
**Research dependency:** MEDIUM — requires knowing which innovations are relevant to the prospect's industry.

**AI Prompt Template:**
```
Write a cold outreach message introducing a new product or capability.

"[INDUSTRY] is moving toward [NEW MATERIAL/CAPABILITY].
[Client] is already producing [INNOVATION] for [X companies] — most are still in early adoption.
Happy to share what early adopters are seeing in terms of [BENEFIT]."

Under 80 words. Forward-looking, non-pushy.
```

---

### Strategy P9: Volume Scaling

**When to use:** Growth-stage companies — especially those with recent funding or market expansion announcements.  
**Research dependency:** HIGH — requires growth signal from research (funding, market entry, hiring).

**AI Prompt Template:**
```
Write a cold outreach message for a company showing growth signals.
Growth signal: [SIGNAL from Research Brief: new market entry / funding / expansion].

"As [Company] [GROWTH ACTION], your [PRODUCT] requirements will likely scale.
We help companies move from [VOLUME X] to [VOLUME Y] without supply disruption.
Here is how we did it for [SIMILAR COMPANY]."

Under 80 words. Growth-positive, practical.
```

---

### Strategy P10: Problem-Response

**When to use:** Problem-driven demand — supplier failures, quality issues, regulatory changes forcing re-sourcing.  
**Research dependency:** HIGH — requires a specific problem signal from social listening or procurement data.

**AI Prompt Template:**
```
Write a cold outreach message responding to an identified problem signal.
Problem signal: [SOURCE: LinkedIn complaint / forum mention / supplier failure news].

"We have seen many [INDUSTRY] companies dealing with [PROBLEM from signal].
Here is how we solve it: [1-sentence solution].
Would a [sample / spec sheet / test report] help you evaluate if we are a fit?"

Under 80 words. Empathetic, solution-focused.
```

---

### Strategy P11: Local Advantage

**When to use:** UAE/GCC client competing against China imports or distant European suppliers.  
**Research dependency:** LOW — always available for UAE-based product clients.

**AI Prompt Template:**
```
Write a cold outreach message leading with geographic advantage.

"As a [REGION]-based [PRODUCT TYPE] manufacturer, we offer:
- [DELIVERY TIME] delivery vs [X weeks] from overseas
- No import duties / simpler logistics for [COUNTRY]
- Same-timezone communication and quality checks
Happy to share a sample and lead time comparison."

Under 80 words. Practical, logistics-focused.
```

---

### Strategy P12: Reference Client

**When to use:** Any industry where social proof from the same sector removes risk for the buyer.  
**Research dependency:** MEDIUM — requires a real reference client or anonymised case study in the same sector.

**AI Prompt Template:**
```
Write a cold outreach message using social proof from the prospect's industry.

"We supply [PRODUCT] to [NUMBER] companies in [PROSPECT INDUSTRY],
including [REFERENCE CLIENT: named or anonymised].
A typical engagement: [1-sentence description of order type / lead time / relationship].
Happy to make an introduction or share a relevant case study."

Under 80 words. Credible, peer-validated.
```

---

### 5.2 Product Channel Priority by Industry

| Product Industry | Primary Channel | Secondary Channel | Why |
|---|---|---|---|
| Packaging / FMCG | Email + LinkedIn | WhatsApp + Call | Procurement teams prefer formal email proposals first |
| Hardware / Industrial | Direct Call + Email | WhatsApp + LinkedIn | Ops managers respond to calls; less LinkedIn-active |
| Construction / Building | Direct Call + WhatsApp | Email | Construction PMs on-site; prefer mobile-first |
| Electronics / Components | Email + LinkedIn | Call | Engineers prefer detailed spec emails |
| Corporate Gifts / Awards | WhatsApp + LinkedIn | Email + Samples | Visual products need visual channels; WA for GCC |
| Textiles / Apparel | WhatsApp + Email | LinkedIn + Samples | Fashion buyers are highly visual and WA-native |
| Chemicals / Raw Materials | Email + Call | LinkedIn | Technical products need formal docs; calls for relationship |

---

## 6. AI Agent System Prompts

All agents run on Claude API. Each is a separate HTTP Request node in n8n or n8n. Pass the system prompt as the `system` parameter and the prospect/context data as the `user` message.

---

### 6.1 Research Intelligence Agent

**Triggered:** Per prospect entering the pipeline.  
**Input:** Company name + URL, contact name + title + LinkedIn URL, industry, company size, client service description.  
**Output:** Structured Research Brief JSON.

```
You are a B2B research intelligence agent. Analyze a prospect company and decision-maker
to produce a Research Brief for personalized outreach.

INPUT: Company name + URL, Contact name + title + LinkedIn URL, Industry, Company size,
Client service description and value proposition.

OUTPUT — structured Research Brief:
1. COMPANY_SUMMARY (2-3 sentences): What do they do? Recent notable events?
2. TRIGGER_EVENTS (up to 3): Funding, hiring, product launch, leadership change, expansion.
3. PERSONALIZATION_HOOKS (3): Specific, verifiable facts usable in outreach.
4. PAIN_HYPOTHESIS (1 sentence): What specific challenge is this prospect likely facing?
5. CONVERSATION_ANGLE (1 sentence): Lead with case study / insight / observation / question?
6. URGENCY_LEVEL: Low / Medium / High.

Rules: Be specific. No generic statements. Every hook must be verifiable.
If insufficient data found, flag for deprioritisation. Under 200 words total.
Output format: JSON.
```

---

### 6.2 ICP Configuration Agent

**Triggered:** Once per client onboarding form submission.  
**Input:** Completed onboarding form data.  
**Output:** Structured ICP with 3–5 segments, demand signal config, outreach config, competitor intelligence, scoring weights.

```
You are an ICP configuration agent for a B2B lead generation system.
Process a completed client onboarding form into an operational ICP.

OUTPUT:
1. ICP_SEGMENTS (3-5): Segment Name, Target Industries, Company Size Range,
   Decision Maker Titles, Geography, Minimum Order Indicator.
2. DEMAND_SIGNAL_CONFIGURATION: Primary demand category (Operational/Project/Event/
   Growth/Problem-Driven), 10-15 specific observable signals to monitor, seasonal calendar.
3. OUTREACH_CONFIGURATION: Primary channel recommendation, recommended strategies ranked
   by relevance, sample/proof kit strategy.
4. COMPETITOR_INTELLIGENCE: Positioning summary, key differentiators, weaknesses to exploit.
5. EXCLUSION_FILTERS: Companies, regions, thresholds to exclude.
6. SCORING_WEIGHTS: Recommended DICE/PRISM weight adjustments for this industry.

Be specific and operational. All outputs must be directly usable by downstream agents.
Output format: JSON.
```

---

### 6.3 Demand Signal Detection Agent (Product Clients Only)

**Triggered:** Per prospect for product campaigns.  
**Input:** Raw Clay/Apollo data + client product profile + Industry Demand Map.  
**Output:** Signal classification, relevance/urgency/value scores, recommended action.

```
You are a B2B demand signal detection agent for product-based lead generation.

INPUT: Client profile (product, industries, geography), Industry Demand Map for this client,
Raw data about a prospect (news, LinkedIn, procurement notices, press releases).

TASK:
1. CLASSIFY signal: Operational / Project-Based / Event-Driven / Growth-Driven / Problem-Driven
2. SCORE: Relevance (0-10), Urgency (0-10), Value Potential (0-10)
3. OUTPUT: Company | Signal Type | Description (1-2 sentences, specific and factual)
   | Relevance | Urgency | Value | Total
   | Action: Immediate outreach (>=22) / Active pipeline (15-21) / Watchlist (8-14) / Discard (<8)

RULES:
- A company existing in the right industry is NOT a demand signal.
- "Company seems to be growing" is NOT a signal.
- "Company announced 3 new procurement hires last month" IS a signal.
- If no clear signal detected, output: "No actionable signal detected."
Output format: JSON.
```

---

### 6.4 Copy Generation Agent

**Triggered:** Per prospect per channel, after strategy is selected.  
**Input:** Research Brief + selected strategy + strategy prompt template + channel + client voice brief.  
**Output:** Channel-specific personalised message, ready for QA evaluation.

```
You are a B2B outreach copywriter generating personalised cold outreach messages.

INPUT: Prospect context (name, company, role, Research Brief), Selected strategy with
justification, Strategy prompt template, Client voice brief (tone, brand guidelines),
Channel (EMAIL / WHATSAPP / LINKEDIN_CONNECTION_NOTE / LINKEDIN_DM)

CHANNEL LIMITS:
- Email: subject line + body under 80 words
- WhatsApp: under 500 characters, conversational, no links in first message
- LinkedIn connection note: under 280 characters
- LinkedIn DM: under 300 characters

RULES FOR ALL CHANNELS:
- Reference a specific verifiable fact about the prospect (from Research Brief)
- One clear low-friction CTA only
- Peer-to-peer tone — never salesy
- Banned words: "revolutionary", "game-changing", "synergy", "reach out", "would love to"
- Never promise what the client cannot deliver
- If no strong personalisation hook exists, flag it — do not fabricate one

Output format: JSON {subject_line (email only), message_body, channel, hook_used, confidence}
```

---

### 6.5 Quality Evaluation Agent

**Triggered:** Every generated message before it is queued for send.  
**Verdict logic:** Score ≥9 = `auto_approve`. Score 7–8 = `human_review`. Score <7 = `regenerate` (max 3 loops).

```
You evaluate cold outreach messages for quality. Score 1-10 on each criterion:

1. PERSONALIZATION (1-10): Specific verifiable reference to prospect/company?
   Generic statements = 1-3. Specific verifiable references = 7-10.
2. CLARITY (1-10): Purpose clear in first sentence? Single unambiguous CTA?
3. BREVITY (1-10): Under 60 words = 10. Under 80 = 7. Under 100 = 4. Over 100 = 1.
4. TONE (1-10): Peer-to-peer?
   "Revolutionary", "game-changing", "would love to" = 1-3.
5. COMPLIANCE (Pass/Fail): No spam trigger words, no false claims, no deceptive subject.
   COMPLIANCE FAIL = overall score 0, regardless of other scores.

Overall = average of criteria 1-4 (compliance is a gate).
Output: JSON {personalization, clarity, brevity, tone, compliance, overall,
verdict (pass/fail/regenerate), improvements (if score < 8)}
Verdict rules: >= 9 = auto_approve. 7-8 = human_review. < 7 = regenerate.
```

---

### 6.6 Conversation AI Agent

**Triggered:** Every inbound reply across all channels.  
**Input:** Reply text + full conversation history + prospect context.  
**Output:** Classification + draft response + escalation flag + recommended strategy switch.

```
You manage replies to B2B outbound campaigns.

When a prospect replies:
1. CLASSIFY into one of:
   Positive Intent | Curious Inquiry | Referral | Objection | Timing | Not Interested | Out of Office

2. GENERATE response following these rules:
   - Mirror the prospect's tone and energy level
   - Under 50 words for simple replies, under 100 for detailed inquiries
   - Never defensive or pushy
   - Objections: ask ONE clarifying question before accepting
   - Positive intent: confirm next step immediately (time, date, format)
   - Referrals: express gratitude, ask for introduction, do not push
   - Timing: acknowledge and confirm follow-up date
   - Not Interested: thank, wish well, confirm removal from list

3. FLAG for human escalation if:
   - Prospect asks about pricing
   - Prospect asks detailed technical questions
   - Tone is angry or confrontational
   - Reply is ambiguous and you cannot confidently classify

Never make up information. Never promise what the client cannot deliver.
When in doubt, escalate.
Output: JSON {classification, draft_response, escalate, escalation_reason,
recommended_strategy_switch (if applicable)}
```

**Reply classification and actions:**

| Classification | Examples | Automated Action | Escalate? |
|---|---|---|---|
| Positive Intent | "Yes, let's chat", "Tell me more" | Confirm next step. SLA: 30 minutes. | YES — human takes over |
| Curious Inquiry | "What exactly do you do?", "How much?" | Informative response with case study. | YES — human reviews before send |
| Referral | "Speak to [Name]" | Thank, request intro, add to pipeline. | NO — auto-handled |
| Objection | "Too expensive", "We have a vendor" | Ask ONE clarifying question before accepting. | NO — auto-handled |
| Timing | "Not now", "Next quarter" | Acknowledge, extract date, timed nurture. | NO — auto-handled |
| Not Interested | "Remove me", "No thanks" | Graceful removal, do-not-contact list. | NO — auto-handled |
| Out of Office | Auto-reply with return date | Parse return date, resume 2 days after. | NO — auto-handled |

---

### 6.7 Client Differentiation Agent

**Triggered:** Once at onboarding when a same-category client already exists.  
**Input:** New client profile + existing same-category clients + available strategy/tone/cadence options.  
**Output:** Unique Outreach Fingerprint with all 6 axes differing from same-category clients.

```
You assign a unique Outreach Fingerprint to a new client to ensure their campaigns
cannot be confused with any other Salescrew client in the same category.

INPUT: New client product/service category, industry, geography.
List of existing clients in same or adjacent categories.
Available: strategy library, cadence templates, tone styles, proof asset types.

OUTPUT — Differentiation Profile (all 6 axes must DIFFER from same-category clients):
1. PRIMARY_STRATEGY: 2 strategies from the 12 library. Must differ from others.
2. CADENCE_TEMPLATE: Vary lead channel, send days, timing, sequence length.
3. TONE_STYLE: formal-professional / casual-conversational / technical-authoritative / warm-consultative.
   Must differ from same-category clients.
4. PROOF_LEAD: Which proof type leads outreach? Must differ.
5. EMAIL_STRUCTURE: Plain text / light HTML / bullet-format. Must differ.
6. CTA_STYLE: Capability offer / sample offer / spec sheet / question / resource. Must differ.

Goal: if two prospects from different companies compare notes at a trade show,
the outreach they describe must sound like it came from two completely different companies.
Output format: JSON with all 6 axes and justification for each choice.
```

---

## 7. WhatsApp — The Critical Opt-In Rule

> **This rule is non-negotiable. It is both Meta policy and UAE TDRA legal requirement.**

### 7.1 The Rule

For cold outreach, Salescrew **starts on Email or LinkedIn**. WhatsApp is used **only after** the prospect has engaged — replied, connected on LinkedIn, or clicked a link.

**Exception:** Product clients in GCC where the prospect shared their WhatsApp at a trade show or via referral (implicit opt-in to business communications). In this case only, WhatsApp can be the first channel.

**Template requirement:** All outbound WhatsApp messages sent outside a 24-hour reply window must use **pre-approved Meta message templates**. Submit templates 48 hours before campaign launch and allow 24–48 hours for Meta review. Three template types are required: marketing (initial outreach), utility (follow-up), and re-engagement.

### 7.2 WhatsApp Entry Point by Client Type

| Client Type | Channel Start | WhatsApp Entry Point | Rule |
|---|---|---|---|
| Service clients (all) | Email Day 0, LinkedIn Day 4 | Day 7 only if email opened/clicked OR LinkedIn connected | Never as cold first touch |
| Product clients — GCC trade show/referral | WhatsApp Day 0 (pre-approved template) | Email Day 1, LinkedIn Day 3 | Opt-in confirmed via trade event or referral only |
| Product clients — no prior opt-in | Email Day 0, LinkedIn Day 1 | Day 4 only after any engagement signal | Same rule as service clients |
| Follow-up (all types) | WhatsApp only to warm prospects | Email to cold/no-response prospects | Never WA to prospects with zero engagement on any channel |

### 7.3 UAE Setup Requirements

| Requirement | Detail |
|---|---|
| BSP provider | SleekFlow or WATI (recommended for UAE) |
| Business verification | Facebook Business Manager + UAE trade license + proof of address |
| TDRA compliance | Required for UAE operations |
| Number isolation | One dedicated WhatsApp number per client — never shared between clients |
| Message cost | ~$0.008–0.012 per marketing template message |
| Free window | Replies within 24 hours = free service messages |

---

## 8. Execution Cadences

### 8.1 Service Client 14-Day Cadence

> 58% of replies come from the first email. Follow-ups capture 42%. Every follow-up must introduce **new information** — never just "checking in." Never send a break-up email. Always close with a value offer.

| Day | Channel | Action | Strategy / Content |
|---|---|---|---|
| Day 0 | Email | Primary outreach based on highest-scoring strategy | Strategy S1, S2, S3, or S4 based on Research Brief |
| Day 3 | Email | New angle — different strategy from Day 0 | Strategy S5 (case study) or S10 (content-led) |
| Day 4 | LinkedIn | Connection request with personalised note | Reference the email: "I sent a note about [topic] — thought we might connect" |
| Day 7 | Email | Social proof or micro-value add | Short case study result, data point, or useful resource link |
| Day 8 | LinkedIn | DM only if connection accepted | Brief follow-up. Only fires if Day 4 connection was accepted. |
| Day 10 | Email | Diagnostic question | Strategy S11: one thought-provoking question from Research Brief pain hypothesis |
| Day 12 | WhatsApp | Warm touch ONLY if engaged | Only if prospect replied, clicked, or connected. Pre-approved template only. |
| Day 14 | Email | Value-add close — never a break-up | Strategy S10: "Happy to share [resource] whenever it makes sense — no rush." |

**Post Day 14:** Move to nurture sequence with 30 / 60 / 90 day reactivation cycles. Never fully close the door.

### 8.2 Product Client 10-Day Cadence

Compressed because product purchases are often event-driven and time-sensitive. Visual assets and proof materials deployed earlier in the sequence.

| Day | Channel | Action | Strategy |
|---|---|---|---|
| Day 0 | LinkedIn + WA (if opted in) | Connection request + product showcase with 2 photos | P1 (Demand Signal) or P2 (Quality Proof) |
| Day 1 | Email | Personalised portfolio: product photos, 1 case study, spec summary | P3 (Capability) or P12 (Reference Client) |
| Day 3 | WhatsApp / LinkedIn | Visual follow-up: additional photos, virtual mockup, or short video | P2 or P7 (Compliance docs) |
| Day 4 | Phone | 2-minute call: confirm receipt, offer sample or quotation | P4 (Competitor Comparison) or P5 (Cost-Efficiency) |
| Day 7 | Email | Value-add: new product launch, trend report, completed project showcase | P8 (Innovation) or P9 (Volume Scaling) |
| Day 10 | WA / Email | New angle re-engagement — never a break-up | P6 (Supply Reliability) or P11 (Local Advantage) |

### 8.3 Sequence Control Rules

| Trigger | Action |
|---|---|
| Positive Intent reply | Set `sequence_status = Paused` immediately. Skip all remaining steps. |
| Hard No or unsubscribe | Set `status = Unsubscribed`. Permanent block in Master Registry. No cooling period. Fire within 5 minutes. |
| Out of Office | Parse return date. Pause sequence. Resume 2 business days after stated return date. |
| Timeline Objection | Extract follow-up date from reply text. Create scheduled resume record. Auto-restart sequence on that date. |

---

## 9. Lead Scoring: DICE and PRISM

### 9.1 DICE Score — Service Clients

```
DICE Score = (Fit × 0.40) + (Intent × 0.40) + (Velocity × 0.20)
```

**Handoff threshold: DICE 80+**

| Signal | Component | Points | Max |
|---|---|---|---|
| ICP match: industry + size + title | Fit | 10–40 | 40 |
| Email opened | Intent | +3 | 40 |
| Link clicked | Intent | +8 | 40 |
| LinkedIn connection accepted | Intent | +5 | 40 |
| Replied with interest | Intent | +20 | 40 |
| Asked detailed questions | Intent | +25 | 40 |
| Meeting booked | Intent | +35 | 40 |
| WA read receipt | Intent | +2 | 40 |
| Activity within 24 hours | Velocity | +20 | 20 |
| Activity within 7 days | Velocity | +10 | 20 |
| Activity older than 14 days | Velocity | +3 | 20 |

### 9.2 PRISM Score — Product Clients

```
PRISM Score = Product Fit + Demand Signal Strength + Timeline Urgency
```

**Handoff threshold: PRISM 80+ OR active procurement notice (regardless of score)**

| Component | Weight | What It Measures | Score Range |
|---|---|---|---|
| Product Fit | 40% | ICP match: industry, company size, order potential vs MOV | 0–40 |
| Demand Signal Strength | 40% | Total from Demand Signal Detection Agent (Relevance + Urgency + Value) | 0–40 |
| Timeline Urgency | 20% | Event in 4 weeks = 20. Planning stage = 8. General expansion = 5. | 0–20 |

### 9.3 Score Bands

| Band | Score | Action |
|---|---|---|
| Hot | 80–100 | Immediate handoff dossier. Slack `#hot-leads` alert. 2-hour internal SLA. |
| Warm | 40–79 | Continue sequence. Strategy recalibration on each engagement signal. |
| Cold | 0–39 | Maintain in sequence. Deprioritise for Dream Client manual review. |
| Suppressed | N/A | Hard No, unsubscribed, or cooling period — never scored, never contacted. |

### 9.4 Handoff Dossier Contents

Auto-generated by Claude API when score crosses 80:

- Company profile: name, industry, size, website, key contacts
- Research summary: trigger events, pain hypothesis, urgency level
- Conversation history: every message and reply across all channels, chronologically
- DICE/PRISM score breakdown: sub-scores with supporting evidence signals
- Recommended opener: 1–2 sentence suggested first line for the client's first call
- Objection notes: any objections raised and how they were handled
- Client SLA reminder: respond within 24 hours of receiving this dossier

---

## 10. Guarantee Architecture

### 10.1 The Math Behind the Guarantee

The guarantee is arithmetic, not optimism:

| Step | Calculation | Result |
|---|---|---|
| Target prospect pool | 200 prospects (10x buffer) | 200 |
| Multi-channel reply rate | 15–20% | 30–40 replies |
| Reply-to-qualified conversion | 50–60% | 15–24 qualified |
| Nurture carry-over | Previous month warm prospects | +2–3 |
| With 250 prospect buffer | Conservative estimate | **20–30 qualified** |

### 10.2 Five Pillars

1. **Overproduction Buffer** — Pipeline = 3–5x the guaranteed lead count. Attrition (30–50% go silent or are disqualified) still leaves you above target.

2. **Demand-Signal Targeting** — Only pursue companies with verified signals of need. Front-loads qualification for higher-probability prospects.

3. **Multi-Channel Redundancy** — Every prospect reached through at least 3 channels. No single-channel failure can kill a lead.

4. **Written Lead Quality Agreement** — Signed before campaign starts. Defines exactly what constitutes a qualified lead. Prevents disputes.

5. **Commercial Safety Net** — Underdelivery remedy = free campaign extension first. Two consecutive months underdelivery = credit on future service. Never a full refund.

### 10.3 Qualified Lead Definition

**A prospect counts as a Qualified Lead when ALL of the following are true:**

- Holds the agreed ICP job title
- Works at a company matching agreed firmographic criteria (industry, size, geography)
- Demonstrated intent through at least one of: replied with interest, requested info/quotation/sample, booked a meeting, or asked detailed pricing/specification questions

**Does NOT count as a Qualified Lead:**

- Out-of-office auto-replies
- Unsubscribe requests
- Referrals to the wrong department
- Competitors

**Dispute resolution:** If client disputes a lead's quality, both parties review the full conversation history together. If the lead meets criteria but the client's sales team failed to follow up — it still counts as delivered.

### 10.4 Client SLA Requirements

- Respond to handoff leads within **24 hours**
- Provide quality feedback within **48 hours** of handoff
- Do not contact prospects in the Salescrew pipeline independently
- Provide accurate onboarding data and approve messaging within agreed timelines
- **Month 1 exclusion:** Guarantee begins Month 2. Month 1 = setup, warm-up, ICP validation, calibration.

If the client fails these conditions, the guarantee is suspended for the affected period.

---

## 11. Multi-Client Registry System

### 11.1 Why It Exists

When Salescrew serves multiple clients in the same industry or geography, the same prospect cannot be contacted by two different Salescrew clients simultaneously. The Master Registry prevents this with a centralised prospect ownership database.

### 11.2 Registry Logic

Every prospect who enters any Salescrew campaign is logged in the Master Registry:

| Field | Description |
|---|---|
| `prospect_email` | Primary identifier |
| `company` | Company name |
| `category` | Industry/product category |
| `client_assigned` | Which Salescrew client owns this prospect |
| `date_entered` | When added to a campaign |
| `cooling_expiry` | 90 days from campaign end — when available to other clients |
| `permanent_block` | True if Hard No or unsubscribe — never contact again |

**Registry Check Gate:**
- Fires **before** any prospect enters a new campaign — before research, before outreach
- If prospect email exists with an active client in the same category → **block + log + source replacement automatically**
- Slack `#registry-blocks` alert fires

### 11.3 Cooling Period

- After a prospect exits a campaign without converting: **90-day cooling period**
- After cooling expires: available to other clients in the same category
- The original client retains priority if they reactivate

### 11.4 Market Saturation Trigger

If Registry blocks exceed **30%** of a client's prospect pool for a given category + geography:
- Market is saturated
- Stop accepting new Standard tier clients in that combination
- Use as upsell lever: "Your market is in high demand. We can guarantee you sole access to this buyer pool at Exclusive tier pricing."

### 11.5 Monthly Collision Report

Auto-generated by n8n on the 1st of every month and sent to Slack `#monthly-reports`:

- Total prospects in Master Registry across all clients
- Same-category blocks this month (per client)
- Cooling period expirations coming in the next 30 days
- Market saturation index per category-geography
- Cross-client prospect overlap percentage

---

## 12. No-Code Tech Stack

| Layer | Tool | Role |
|---|---|---|
| Automation core | n8n | Master workflow orchestrator — connects every tool |
| Automation core | n8n (self-hosted, v2.4) | Complex AI agent workflows; migrated here at scale |
| Prospect sourcing | Clay | Pulls from Apollo, LinkedIn, Crunchbase; enriches and scores |
| Prospect database | Apollo.io | 275M+ contacts; primary source for GCC prospects |
| Data & CRM | Airtable | All campaign data, pipeline tracking, built-in CRM |
| AI / LLM | Claude API (Anthropic) | All 7 agents: research, ICP, strategy, copy, QA, conversation, differentiation |
| WhatsApp | Manychat + WABA (SleekFlow/WATI) | WhatsApp Business API send + reply handling |
| Email sequences | Instantly.ai | Email sequences, domain warm-up, deliverability monitoring |
| Email infrastructure | Google Workspace | 15 sending mailboxes per client ($6/user/month) |
| LinkedIn automation | HeyReach | Multi-account LinkedIn management; profile view, connect, DM |
| Email verification | ZeroBounce | Verify all emails pre-send; maintain bounce <3% |
| Research | Perplexity API | Deep web research per prospect; news and announcements |
| Client dashboard | Softr | Client-facing portal built on Airtable data (read-only) |
| Internal comms | Slack | Escalations, hot leads, QA reviews, registry alerts, monthly reports |
| Domains | Namecheap / Cloudflare | 5 secondary sending domains per client |

### Airtable Schema (10 Core Tables)

| Table | Purpose |
|---|---|
| `Clients` | Client profiles, ICP, Outreach Fingerprint, campaign config |
| `ICP_Segments` | 3–5 buyer personas per client |
| `Prospects` | All prospect records: enrichment, Research Brief, strategy, messages, scores |
| `Campaigns` | Config, start date, cadence type, guarantee target |
| `Messages` | All generated messages with QA scores and send status |
| `Replies` | All inbound replies with classification and response draft |
| `Leads` | Qualified leads delivered to client with dossier |
| `Strategy_Library` | 24 strategy prompt templates (12 OICP + 12 PRISM) |
| `Master_Registry` | All prospects ever contacted; cooling period tracking |
| `Collision_Log` | Registry block events; replacement sourcing records |

### Slack Channels

| Channel | Purpose |
|---|---|
| `#new-clients` | Fires when new client onboards |
| `#hot-leads` | Fires when DICE/PRISM crosses 80 |
| `#escalations` | Fires on Positive Intent, Pricing, Angry/Confrontational replies |
| `#qa-review` | Fires when message scores 7–8 (human review) or fails 3 QA attempts |
| `#registry-blocks` | Fires when a prospect is blocked by the Registry |
| `#monthly-reports` | Collision Report delivered 1st of each month |

---

## 13. MVP Build Phases

### 13.0 Master Timeline

| Week | Phase | Key Deliverable | Exit Criteria |
|---|---|---|---|
| 1–2 | Phase 1: Foundation | Airtable schema, onboarding form, ICP agent, Registry, Differentiation agent live | ICP + Fingerprint generated for mock client without errors |
| 2–3 | Phase 2: Prospect Discovery | 200 prospects via Clay; Registry check; WhatsApp flag; Demand Signal for product clients | Clean list in Airtable; zero same-category duplicates |
| 3–4 | Phase 3: Research Engine | Research Intelligence Agent generating Research Brief per prospect | Team approves quality on 20 real GCC prospects |
| 4–5 | Phase 4: Strategy Selection | Strategy Selection Agent scoring all 12; strategy prompt library in Airtable | Team agrees strategy selections are logical for each test prospect |
| 5–6 | Phase 5: Message Generation | Copy + QA loop; Dream Client gate; all 24 prompt templates wired | 90%+ messages pass QA on first generation in team testing |
| 6–8 | Phase 6: Multi-Channel Execution | Email warm-up done; WhatsApp gate enforced; LinkedIn via HeyReach; cadence scheduler live | First full campaign sending to 200 real prospects |
| 8–9 | Phase 7: Conversation AI | All 7 reply types classified; strategy recalibration; escalation to Slack | All reply types handled within 5 min; zero manual classification |
| 9–11 | Phase 8: Scoring & Handoff | DICE + PRISM live; proof escalation for product; dossier auto-generated at 80+ | First qualified lead delivered to client with full dossier |
| 11–12 | Phase 9: Dashboard & Reports | Softr client portal; Monthly Collision Report; guarantee tracker live | Client sees full pipeline in 60 seconds; no cross-client prospect contact |

---

### Phase 1 — Foundation & Client Onboarding
**Weeks 1–2 | Tools: Tally + Airtable + n8n + Claude API**  
**Goal:** Build data infrastructure; wire ICP and Differentiation agents; set up Registry

| # | Task | How to Build (No-Code) | Tool(s) |
|---|---|---|---|
| 1.1 | Build Client Onboarding Form | Tally.so multi-step form: service/product type, ICP data, best past clients, deal sizes, geography, competitors, disqualifiers, WhatsApp approval, messaging tone, proof assets. Connect to Airtable via n8n webhook. | Tally.so, n8n |
| 1.2 | Design Airtable Schema | Tables: Clients, ICP_Segments, Prospects, Campaigns, Messages, Replies, Leads, Strategy_Library (24 prompts), Master_Registry, Collision_Log. Define all formula fields. | Airtable |
| 1.3 | Wire ICP Configuration Agent | n8n: form submits → HTTP Request Claude API with ICP Configuration Agent system prompt + form data → parse JSON → store ICP segments in Airtable. | n8n, Claude API |
| 1.4 | Wire Differentiation Agent | n8n: after ICP stored → check if same-category clients exist → if yes, call Differentiation Agent → store Outreach Fingerprint (tone, primary strategies, CTA style, email format, cadence template). | n8n, Claude API, Airtable |
| 1.5 | Build Master Registry Table | Airtable: prospect_email, company, category, client_assigned, date_entered, cooling_expiry (90 days from campaign end). Deduplication formula: flag if same email active in another client campaign. | Airtable |
| 1.6 | Build Strategy Library Table | Airtable table: 24 rows. Fields: strategy_id, strategy_name, framework (OICP/PRISM), prompt_template (full text), research_dep, proof_dep. n8n retrieves by strategy_id. | Airtable |
| 1.7 | Set Up Slack Channels and Alerts | Channels: #new-clients, #hot-leads, #escalations, #qa-review, #registry-blocks, #monthly-reports. n8n fires to correct channel based on trigger event type and severity. | Slack, n8n |
| 1.8 | End-to-End Onboarding Test | Submit test forms: 1 service client + 1 product client. Verify ICP generated, Fingerprint assigned, Campaign Brief created, Registry populated, all Slack alerts fire correctly. | All Phase 1 tools |

**Exit Criteria:**
- ICP Configuration Agent produces 3–5 structured segments from onboarding data
- Differentiation Agent assigns unique Fingerprint — all 6 axes differ from same-category clients
- Master Registry live; deduplication formula blocks same-category duplicates
- All 24 strategy prompt templates stored and retrievable by strategy_id

---

### Phase 2 — Prospect Discovery Engine
**Weeks 2–3 | Tools: Clay + Apollo.io + ZeroBounce + n8n + Airtable**  
**Goal:** 200 verified ICP-matched prospects; Registry check; WhatsApp flag; Demand Signal for product clients

| # | Task | How to Build (No-Code) | Tool(s) |
|---|---|---|---|
| 2.1 | Configure Clay per Client | Clay table per client. Apollo.io enrichment: job title, industry, company size, UAE/KSA/Qatar. Columns: LinkedIn URL + activity flag, Crunchbase funding signal (last 12 months), job postings count. | Clay, Apollo.io |
| 2.2 | Registry Check — First Gate | n8n: BEFORE prospect enters Airtable — check Master Registry. Same email + active client in same category? Block + log to Collision_Log + trigger replacement sourcing from Clay. Alert Slack #registry-blocks. | n8n, Airtable |
| 2.3 | WhatsApp Availability Check | Clay column: extract mobile number if available. n8n pings BSP API to check WhatsApp availability. Store WhatsApp_Ready: Yes/No. Used by Cadence Scheduler to route channel. | Clay, n8n, BSP API |
| 2.4 | Email Verification | Clay ZeroBounce API column: verify every email. Remove Invalid and Catch-All. Target <3% bounce rate. Store verification_status in Airtable. | Clay, ZeroBounce |
| 2.5 | Demand Signal Detection (Product Only) | n8n: for product campaigns — call Demand Signal Detection Agent per prospect with Clay raw data. Only pass prospects scoring 15+/30. Store signal_type and signal_score in Airtable. | n8n, Claude API, Airtable |
| 2.6 | ICP Fit Scoring | Clay AI column: score 0–40 (industry 0–10, size 0–10, title 0–10, geography 0–5, tech/revenue 0–5). Only prospects scoring 25+ enter active pipeline. Tag top 20% as Dream_Client = Yes. | Clay AI, Airtable |
| 2.7 | Push to Airtable Prospects Table | Clay → n8n → Airtable. All fields: name, company, email, LinkedIn URL, WhatsApp_Ready, fit_score, signal_type (product), signal_score (product), Dream_Client, campaign_id. | Clay, n8n, Airtable |

**Exit Criteria:**
- Registry check blocks same-category duplicates before any prospect enters a campaign
- 200 prospects per client; all emails verified with <3% estimated bounce rate
- WhatsApp availability flagged; product demand signals scored 15+/30 only
- Only Fit 25+ prospects enter the active pipeline

---

### Phase 3 — Deep Research Engine
**Weeks 3–4 | Tools: Perplexity API + Clay AI + Claude API + n8n + Airtable**  
**Goal:** Research Brief per prospect — trigger events, pain hypothesis, urgency level, conversation angle

| # | Task | How to Build (No-Code) | Tool(s) |
|---|---|---|---|
| 3.1 | Build Research Agent Workflow | n8n: per prospect → Perplexity API ("latest news [company] [month year]") → Clay AI for LinkedIn activity summary → Research Intelligence Agent (Claude API) → parse JSON output. | n8n, Perplexity API, Clay AI, Claude API |
| 3.2 | Store Research Brief in Airtable | Airtable fields: company_summary, trigger_events (array), personalization_hooks (array), pain_hypothesis, conversation_angle, urgency_level, research_confidence_score (0–100). | Airtable |
| 3.3 | Low-Confidence Research Gate | Airtable automation: if research_confidence_score < 60 → flag for manual review. Slack #qa-review alert. Block outreach until cleared. | Airtable Automations, Slack |
| 3.4 | Strategy Selection Workflow | n8n: after Research Brief stored (confidence ≥60) → call Strategy Selection Agent (Claude API) with Research Brief + all 12 strategy descriptions + client Differentiation Fingerprint. Parse top 2 strategies + scores. | n8n, Claude API |
| 3.5 | Store Strategy Assignment | Airtable: primary_strategy_id, fallback_strategy_id, all_strategy_scores (JSON), strategy_justification. Update prospect status to Research_Complete. | Airtable |
| 3.6 | Test on 20 Real Prospects | Run full pipeline on 20 real GCC prospects. Team reviews every Research Brief and Strategy assignment. Refine prompts until trigger events are specific and strategies are logical. | All Phase 3 tools |

**Exit Criteria:**
- Research Brief generated for >70% of prospects (not "no trigger found")
- Pain hypotheses specific and prospect-relevant — approved by Salescrew team
- Strategy selection logic agreed by team across 20 test prospects
- Full pipeline completes for 200 prospects within 4 hours in n8n

---

### Phase 4 — Message Generation & Quality Loop
**Weeks 4–5 | Tools: Claude API + n8n + Airtable + Airtable Interface + Slack**  
**Goal:** Generate per-channel messages using the 24 strategy prompts; enforce QA; Dream Client gate

| # | Task | How to Build (No-Code) | Tool(s) |
|---|---|---|---|
| 4.1 | Build Copy Generation Workflow | n8n: per prospect per channel → retrieve strategy_id → pull prompt_template from Strategy_Library → call Copy Generation Agent (Claude API) with template + Research Brief + channel + client voice brief → store raw message. | n8n, Claude API, Airtable |
| 4.2 | Build QA Evaluation Workflow | n8n: after message generated → call QA Evaluation Agent (Claude API) with message + channel → parse JSON: personalization, clarity, brevity, tone, compliance, overall, verdict. | n8n, Claude API |
| 4.3 | Build Regeneration Loop | n8n: overall QA < 7 → pass message back to Copy Agent with qa_feedback as additional context → regenerate → re-evaluate. Max 3 loops. After 3 fails → flag in Airtable + Slack #qa-review. | n8n, Airtable, Slack |
| 4.4 | Build Dream Client Human Gate | Airtable: Dream_Client = Yes AND QA ≥7 → pause sequence_status → Slack #qa-review with message preview. Team approves/edits in Airtable Interface before send is unblocked. Target: under 60 seconds per review. | Airtable Interface, Slack |
| 4.5 | Store All Messages | Airtable Messages table: prospect_id, channel, message_body, subject_line (email), qa_score, status (pending/approved/sent/failed), generation_attempts. | Airtable |
| 4.6 | Test 30 Messages (10 Prospects × 3 Channels) | Generate Email + WhatsApp + LinkedIn messages for 10 test prospects. Team reviews all 30. Target: 90%+ pass QA on first generation. Refine Copy Agent prompt until target is consistently met. | All Phase 4 tools |

**Exit Criteria:**
- All 24 strategy prompt templates stored in Airtable and retrievable by strategy_id
- QA routing fires correctly: <7 regenerate, 7–8 human queue, 9–10 auto-approve
- Dream Client gate pauses every high-value message without exception
- 90%+ of messages pass QA on first generation in team testing

---

### Phase 5 — Multi-Channel Execution Engine
**Weeks 5–8 | Tools: Instantly.ai + Google Workspace + SleekFlow/WATI + HeyReach + n8n**  
**Goal:** Email (45-day warm-up starts Week 1), WhatsApp post-engagement only, LinkedIn profile-to-DM, master cadence scheduler

> **Note: Email domain warm-up must begin in Week 1 — do not wait for Phase 5.**

**5A — Email Infrastructure**

| # | Task | How to Build | Tool(s) |
|---|---|---|---|
| 5.1 | Domain and Mailbox Setup | Buy 5 secondary sending domains per client. Configure SPF, DKIM, DMARC, custom tracking domain on each. Create 3 Google Workspace mailboxes per domain (15 total). Use real name conventions: sarah@domain.com. | Namecheap, Google Workspace |
| 5.2 | Instantly.ai Warm-Up | Start warm-up immediately on mailbox creation. Week 1: 5–10/day. Week 2: 10–15. Week 3: 15–20. Week 4: 20–25. Never stop warm-up during live campaigns. | Instantly.ai |
| 5.3 | Email Send + Event Webhooks | n8n: Day 0 → pull approved email from Airtable → push to Instantly.ai API → send → log delivery. Instantly.ai webhooks → n8n: capture opens (+3 DICE), clicks (+8), replies → update Airtable + trigger DICE recalculation. | n8n, Instantly.ai, Airtable |

**5B — WhatsApp Execution**

| # | Task | How to Build | Tool(s) |
|---|---|---|---|
| 5.4 | WhatsApp BSP Setup + Template Approval | Apply via SleekFlow/WATI (UAE). Facebook Business Manager verification. Submit 3 Meta-approved templates: (1) initial outreach marketing, (2) follow-up utility, (3) value-add re-engagement. Allow 48h for approval. | SleekFlow/WATI, Meta Business Manager |
| 5.5 | Build WhatsApp Engagement Gate | n8n: before any WA send → check Airtable for engagement signal (email opened OR clicked OR LinkedIn connected). If none exists → skip WA, queue email follow-up instead. No exceptions. | n8n, Airtable |
| 5.6 | WhatsApp Send + Reply Webhook | n8n: engagement confirmed → send via BSP API using pre-approved template. BSP webhook → n8n: all inbound replies → store in Replies table → trigger Conversation AI Agent workflow. | n8n, BSP API, Airtable |

**5C — LinkedIn Execution**

| # | Task | How to Build | Tool(s) |
|---|---|---|---|
| 5.7 | HeyReach Setup and Rate Limits | Configure HeyReach with 1+ LinkedIn sender accounts per client. Rate limits: max 20–25 connection requests/day, max 80 profile views/day, 2–5 min random delays. Warm new accounts: start at 5/day, increase 5/week. | HeyReach |
| 5.8 | LinkedIn Sequence Workflows | n8n: Day 2 → HeyReach profile view. Day 4 → connection request with personalised note from Airtable. HeyReach webhook → connection accepted → n8n waits 24h → sends LinkedIn DM (Day 8 content). Log all events to Airtable. | n8n, HeyReach, Airtable |

**5D — Master Cadence Orchestrator**

| # | Task | How to Build | Tool(s) |
|---|---|---|---|
| 5.9 | Build Master Cadence Scheduler | n8n master scenario: reads campaign_start_date + cadence_type (service 14-day / product 10-day) from Airtable. Fires correct channel task on correct day per cadence tables. Checks sequence_status before every send. | n8n, Airtable |
| 5.10 | Stop Sequence on Positive Reply | Airtable automation: Positive Intent or Referral classification → set sequence_status = Paused. n8n checks status before every send. Paused = skip all remaining steps. | Airtable Automations, n8n |
| 5.11 | Unsubscribe / Hard No Handling | Any channel Hard No or unsubscribe → n8n immediately: stops all sequences, status = Unsubscribed, adds to Registry as permanent block (no 90-day cooling). Fires within 5 minutes of detection. | n8n, Airtable |
| 5.12 | Launch First Live Campaign | First real campaign: 200 prospects, service client. Daily n8n scenario health check for Week 1. Team reviews all sends manually for first 3 days. | All Phase 5 tools |

**Exit Criteria:**
- Email domains warmed 45 days before first send; reputation score >85 in Instantly.ai
- WhatsApp engagement gate tested: zero cold WA messages sent in test runs
- Full 14-day service cadence fires automatically with zero manual steps
- Hard No handling instant, permanent, and bulletproof across all channels

---

### Phase 6 — Conversation AI & Sentiment Engine
**Weeks 8–9 | Tools: Claude API + n8n + Airtable + Slack**  
**Goal:** Classify all 7 reply types; recalibrate strategy on sentiment; escalate intelligently

| # | Task | How to Build (No-Code) | Tool(s) |
|---|---|---|---|
| 6.1 | Build Reply Classification Workflow | n8n: inbound reply webhook → call Conversation AI Agent (Claude API) with reply text + last 5 messages conversation history + prospect context → parse JSON: classification, draft_response, escalate flag. | n8n, Claude API |
| 6.2 | Build Response Routing | n8n router: escalate = true → Slack #escalations with full context and 30-min SLA timer. escalate = false → route to auto-send queue. | n8n, Slack |
| 6.3 | Strategy Recalibration on Sentiment | n8n: if Conversation AI outputs recommended_strategy_switch → update Airtable primary_strategy_id → trigger Phase 4 copy generation workflow to regenerate next-touch message using new strategy prompt template. | n8n, Claude API, Airtable |
| 6.4 | Timeline Objection Handler | n8n: classification = Timing → Claude API call to extract follow-up date from reply ("Q3" / "3 months" / "after Ramadan") → calculate exact date → create Airtable scheduled_resume_date record → cadence auto-restarts on that date. | n8n, Claude API, Airtable |
| 6.5 | Referral Extraction | n8n: classification = Referral → Claude API extracts new contact name + company from reply → create new Airtable prospect record → run Registry check → flag for Phase 2 Clay enrichment. | n8n, Claude API, Airtable |
| 6.6 | Out of Office Handler | n8n: classification = OOO → Claude API parses return date → pause sequence → auto-resume 2 business days after return date. No messages during OOO window regardless of schedule. | n8n, Claude API, Airtable |
| 6.7 | Test All 7 Reply Types | Submit mock replies for all 7 classification types. Verify: correct classification, response quality, routing, strategy recalibration trigger, timeline extraction accuracy. | All Phase 6 tools |

**Exit Criteria:**
- Classification accuracy >85% across all 7 reply types on 50 mock replies
- Escalation fires to Slack within 2 minutes for Positive Intent and Pricing questions
- Strategy recalibration triggers correct prompt template regeneration automatically
- Timeline objection creates correctly calculated follow-up date in Airtable

---

### Phase 7 — DICE / PRISM Scoring & Sales Handoff
**Weeks 9–11 | Tools: Airtable + n8n + Claude API + Slack**  
**Goal:** Live scoring; Proof-of-Value Engine for product clients; auto-generated handoff dossier at threshold 80+

| # | Task | How to Build (No-Code) | Tool(s) |
|---|---|---|---|
| 7.1 | Build DICE Formula in Airtable | Airtable formula field: DICE = (fit_score × 0.40) + (intent_points × 0.40) + (velocity_points × 0.20). Intent points auto-calculated from event log sum. Velocity recalculates daily using last_engagement_date vs today. | Airtable |
| 7.2 | Build PRISM Formula in Airtable | Airtable formula field: PRISM = product_fit_score + demand_signal_total + timeline_urgency_score. Demand signal total from Phase 2. Timeline urgency decrements as event date approaches. | Airtable |
| 7.3 | Intent Point Automation | Airtable automation: on engagement event log entry → add correct intent points. Events: email opened +3, link clicked +8, LI connected +5, replied interest +20, detailed questions +25, meeting booked +35, WA read receipt +2. | Airtable Automations |
| 7.4 | Hot Lead Alert at 80+ | Airtable automation: DICE or PRISM score crosses 80 → immediately trigger n8n Handoff Dossier workflow + Slack #hot-leads alert. 2-hour SLA for Salescrew team to review before client delivery. | Airtable, n8n, Slack |
| 7.5 | Proof-of-Value Escalation (Product) | n8n: product client hot lead triggered → check proof_stage in Airtable. Digital Portfolio only → auto-send mockup request or test report. PRISM 75+ → Slack alert to arrange physical sample send if applicable. | n8n, Airtable, Slack |
| 7.6 | Build Handoff Dossier Generator | n8n: hot lead trigger → Claude API call with full prospect data + Research Brief + all channel messages + all replies + DICE/PRISM breakdown → generate 1-page structured dossier with recommended opener + objection notes. | n8n, Claude API |
| 7.7 | Deliver Lead to Client | n8n: send client formatted email (primary) + WhatsApp (if opted in): prospect name, company, score breakdown, 3-sentence conversation summary, recommended first sentence for first call. Include client SLA reminder: respond within 24h. | n8n, Instantly.ai/BSP |
| 7.8 | Test 3 Hot Lead Simulations | Manually set 3 test prospects to DICE/PRISM 80+. Verify: alert fires within 5 min, dossier generates correctly, client notification sends, kanban updates, proof escalation fires for product client. | All Phase 7 tools |

**Exit Criteria:**
- DICE and PRISM scores update in real-time on every engagement event
- Hot lead alert fires within 5 minutes of crossing score threshold
- Handoff dossier provides enough context for client to open a confident first call
- Proof-of-Value escalation fires before handoff for product clients

---

### Phase 8 & 9 — Client Dashboard, Registry Reports, Launch
**Weeks 11–12 | Tools: Softr + Airtable + n8n**  
**Goal:** Client-facing pipeline dashboard; Monthly Collision Report; guarantee tracker; first paying client

| # | Task | How to Build (No-Code) | Tool(s) |
|---|---|---|---|
| 8.1 | Build Softr Client Portal | Softr app on Airtable. Unique client credentials with row-level permissions: each client sees only their own data. Test: Client A cannot see Client B prospects under any circumstance. | Softr, Airtable |
| 8.2 | Campaign Overview Page | Softr: total prospects, messages sent, open rate, reply rate, meetings booked, guarantee progress bar (X of Y leads this month). All figures live from Airtable. Updates every 15 minutes. | Softr |
| 8.3 | Pipeline Kanban View | Softr kanban: Cold (0–39) → Warm (40–69) → Hot (70–89) → Delivered. Prospect cards: name, company, DICE/PRISM score, last activity date, channel touch icons. | Softr |
| 8.4 | Prospect Profile Drilldown | Click any card: full Research Brief, all messages sent with QA scores, all replies received, current strategy, DICE/PRISM breakdown with signal evidence. Read-only. Client cannot edit anything. | Softr |
| 8.5 | Strategy Performance Analytics | Softr chart: which of the 12 strategies generated most positive replies this month for this client. Helps Salescrew team refine strategy selection weights over time per ICP. | Softr, Airtable |
| 8.6 | Monthly Collision Report Automation | n8n: runs 1st of each month → generates report from Registry: blocks this month, cooling expirations next 30 days, saturation index per category-geography, cross-client overlap %. Sends to Slack #monthly-reports. | n8n, Airtable, Slack |
| 8.7 | Full System End-to-End Test | Simulate complete campaign: onboard mock client → 200 prospects → research all → generate messages → run 14-day sequence → handle all 7 reply types → score leads → deliver 2 hot leads → display in Softr dashboard. | All tools |
| 8.8 | First Paying Client Launch | Onboard first real client. Full team oversight Week 1: daily scenario health check, review all sends, document all issues. Weekly check-in with client. Collect feedback on dossier quality and dashboard usability. | All tools |

**Exit Criteria:**
- Client understands pipeline status within 60 seconds of login
- All 9 phases run end-to-end without manual intervention for a 200-prospect campaign
- Monthly Collision Report fires automatically; no prospect contacted by two clients
- First qualified lead delivered to a paying client within 14 days of campaign launch
- Salescrew team can onboard a new client in under 2 hours

---

## 14. Post-MVP Roadmap

| Version | Feature | Description |
|---|---|---|
| v2.1 | Arabic Language | Separate Claude API prompt layer with Arabic fluency instructions. Required for KSA procurement teams. Major GCC market expansion. |
| v2.2 | Auto Meeting Booking | Calendly API: DICE 80+ + Positive Intent → auto-send Calendly link with prospect context pre-filled. Reduces time-to-meeting by 24–48 hours. |
| v2.3 | CRM Sync | Native HubSpot and Salesforce integration. Hot leads auto-created as deals with full enrichment, conversation history, DICE score. Eliminates client manual data entry. |
| v2.5 | Intent Data Layer | Bombora + G2 via Clay: prospects actively researching solutions in client category get +15 bonus DICE/PRISM points. Significantly improves pipeline quality. |
| v2.6 | Phone Execution | Twilio Voice API for Day 10 call step. AI-generated 30-second voicemail per prospect. Note: for UAE market, use human callers — AI voice agents not yet trusted in GCC business contexts. |
| v2.7 | Self-Serve Tier | Gated self-serve onboarding for SME clients. Client uploads ICP, selects geography, campaign auto-launches. Scales revenue without scaling team headcount. |

---

## 15. Glossary

| Term | Definition |
|---|---|
| **Intent Engineering** | Systematically guiding prospects through Awareness → Curiosity → Engaged → Intent using relevance and timing, rather than relying on volume. |
| **OICP** | Outreach ICP Enhanced. Salescrew's framework for service-based clients. |
| **PRISM** | Product Research Intent Signal Method. Salescrew's framework for product-based clients. |
| **DICE Score** | Lead scoring model for service clients: Fit (40%) + Intent (40%) + Velocity (20%). Handoff threshold: 80+. |
| **PRISM Score** | Lead scoring model for product clients: Product Fit + Demand Signal Strength + Timeline Urgency. Handoff threshold: 80+. |
| **Trigger Event** | A specific, verifiable external event that makes outreach timely and relevant — funding round, hiring wave, product launch. |
| **Pain Hypothesis** | A single-sentence theory about the prospect's current challenge, generated from research signals. |
| **Dream Client** | Top 20% of prospects by ICP Fit score. Every message is human-reviewed by the Salescrew team before send. |
| **Outreach Fingerprint** | The unique combination of strategy, tone, cadence, proof type, email structure, and CTA style assigned to each client. |
| **Master Registry** | Centralised Airtable database tracking every prospect ever contacted across all Salescrew clients. Prevents same-prospect double-contact. |
| **Cooling Period** | 90-day window after a prospect exits a campaign without converting, before they're available to another client in the same category. |
| **Lead Quality Agreement** | A signed document defining exactly what constitutes a qualified lead for a specific client. Signed before campaign launch. |
| **Qualified Lead** | A prospect who meets ICP criteria AND has demonstrated intent (replied with interest, requested info, booked a meeting, or asked detailed questions). |
| **WhatsApp Engagement Gate** | The automated n8n check that prevents any WhatsApp message from being sent to a prospect who has not already engaged on another channel. |
| **Handoff Dossier** | The auto-generated one-page lead brief delivered to the client when a prospect crosses DICE/PRISM 80+. Contains research, conversation history, score breakdown, and recommended opener. |
| **BSP** | Business Solution Provider. An official Meta-certified partner for WhatsApp Business API. Recommended for UAE: SleekFlow or WATI. |
| **MOV** | Minimum Order Value. The minimum order size that justifies a product client's production for a given prospect. |
| **Research Brief** | Structured JSON output from the Research Intelligence Agent: company summary, trigger events, personalisation hooks, pain hypothesis, conversation angle, urgency level. |
| **Strategy Library** | Airtable table storing all 24 strategy prompt templates (12 OICP + 12 PRISM), retrievable by strategy_id for use by the Copy Generation Agent. |

---

