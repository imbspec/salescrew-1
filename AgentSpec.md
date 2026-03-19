# Salescrew — AI Agent Specification
**AI System Layer v1.0 | March 2026**

This document formalizes every Claude API agent for engineering implementation. Prompts here are the production versions — more precise than the PRD descriptions. All agents use Claude 3.5 Sonnet unless noted. All responses must be valid JSON matching the output schema.

---

## Table of Contents

1. [Agent 1: ICP Configuration Agent](#agent-1-icp-configuration-agent)
2. [Agent 2: Client Differentiation Agent](#agent-2-client-differentiation-agent)
3. [Agent 3: Demand Signal Detection Agent](#agent-3-demand-signal-detection-agent)
4. [Agent 4: Research Intelligence Agent](#agent-4-research-intelligence-agent)
5. [Agent 5: Strategy Selection Agent](#agent-5-strategy-selection-agent)
6. [Agent 6: Copy Generation Agent](#agent-6-copy-generation-agent)
7. [Agent 7: QA Evaluation Agent](#agent-7-qa-evaluation-agent)
8. [Agent 8: Conversation AI Agent](#agent-8-conversation-ai-agent)
9. [Agent 9: Handoff Dossier Generator](#agent-9-handoff-dossier-generator)
10. [Shared Engineering Standards](#shared-engineering-standards)

---

## Agent 1: ICP Configuration Agent

### Purpose
Transforms raw onboarding form data into 3–5 structured Ideal Customer Profile (ICP) segments. Selects the correct scoring framework (OICP for service clients; PRISM for product clients). Sets demand signal scoring weights per segment.

### Model
`claude-3-5-sonnet-20241022`

### Input Schema
```json
{
  "client_name": "string",
  "service_type": "Service | Product",
  "industry_category": "string",
  "geography_targets": ["string"],
  "best_past_clients": "string",
  "deal_size_range": "string",
  "target_titles": ["string"],
  "target_industries": ["string"],
  "company_size_range": "string",
  "disqualifier_criteria": "string",
  "proof_assets": ["url"],
  "voice_brief": "string"
}
```

### Output Schema
```json
{
  "icp_segments": [
    {
      "segment_name": "string",
      "framework": "OICP | PRISM",
      "target_industries": ["string"],
      "target_titles": ["string"],
      "company_size_min": "integer",
      "company_size_max": "integer",
      "geography": ["string"],
      "min_order_value": "number | null",
      "demand_signal_config": {
        "relevance_weight": "number (0.0–1.0)",
        "urgency_weight": "number (0.0–1.0)",
        "value_weight": "number (0.0–1.0)",
        "signal_keywords": ["string"]
      },
      "priority_rank": "integer (1–5)"
    }
  ]
}
```
**Constraint:** `relevance_weight + urgency_weight + value_weight` must sum to `1.0` per segment.

### Prompt

```
SYSTEM:
You are an expert B2B sales strategist specializing in Ideal Customer Profile design for outreach agencies operating in the GCC (UAE, KSA, Qatar, Bahrain, Kuwait, Oman) and South Asia markets.

Your task is to analyze a client's onboarding data and produce 3–5 distinct ICP segments that represent their highest-probability buyers.

Rules:
- Each segment must be meaningfully different from others (different industry, title seniority, company size range, OR geography)
- Select framework: OICP for service clients (relationship-driven, consultative sales); PRISM for product clients (need physical/digital proof before purchase)
- priority_rank: 1 = highest likelihood segment based on client's stated best past clients and deal history
- demand_signal_config: set weights based on how time-sensitive the buying trigger is for that segment type. A segment buying on tenders needs high urgency_weight; a segment buying on pain awareness needs high relevance_weight
- signal_keywords: 8–12 keywords that would appear in news/LinkedIn/tender portals signaling this segment is actively buying
- min_order_value: set only for Product clients; null for Service clients
- company_size: express as employee count (min and max integers)
- All output must be valid JSON matching the exact schema provided

USER:
Analyze this client's onboarding data and generate their ICP segments:

Client: {{client_name}}
Service Type: {{service_type}}
Industry Category: {{industry_category}}
Geography Targets: {{geography_targets}}
Best Past Clients Description: {{best_past_clients}}
Deal Size Range: {{deal_size_range}}
Target Job Titles: {{target_titles}}
Target Industries: {{target_industries}}
Company Size Range: {{company_size_range}}
Disqualifiers: {{disqualifier_criteria}}
Voice/Tone Brief: {{voice_brief}}

Return ONLY valid JSON matching the output schema. No explanation, no markdown, no extra text.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| Service type = Product but no min_order_value given | Infer from deal_size_range; flag in segment_name "— MOV estimated" |
| Fewer than 3 meaningful segments possible | Return 3 minimum; merge similar criteria rather than create artificial segments |
| Overlapping segment definitions across geography | Acceptable — geography alone is sufficient differentiation |
| Client gives conflicting data (e.g., SME target but enterprise deal size) | Surface both; create one SME segment and one enterprise segment; note tension in segment_name |
| Non-GCC geography mentioned (e.g., UK, US) | Include if explicitly stated; do not invent geographies not in the input |
| demand_signal_config weights don't sum to 1.0 | n8n post-processing normalizes; agent should aim for 1.0 |

---

## Agent 2: Client Differentiation Agent

### Purpose
When two or more clients in the same industry category exist, assigns each client a unique `outreach_fingerprint` — a differentiated positioning that prevents messaging collisions. Ensures no two same-category clients sound identical in outreach.

### Model
`claude-3-5-sonnet-20241022`

### Input Schema
```json
{
  "new_client": {
    "client_name": "string",
    "industry_category": "string",
    "service_type": "Service | Product",
    "voice_brief": "string",
    "best_past_clients": "string",
    "proof_assets": ["url"],
    "icp_segments": "array"
  },
  "existing_same_category_clients": [
    {
      "client_name": "string",
      "outreach_fingerprint": {
        "strategy_axes": "string",
        "cadence_type": "string",
        "tone": "string",
        "proof_type": "string",
        "email_format": "string",
        "cta_style": "string"
      }
    }
  ]
}
```

### Output Schema
```json
{
  "outreach_fingerprint": {
    "strategy_axes": "string (primary differentiation angle e.g. 'Speed-of-delivery + local references')",
    "cadence_type": "string (e.g. 'Insight-led', 'Case-study-heavy', 'Question-first')",
    "tone": "string (e.g. 'Authoritative', 'Peer-level conversational', 'Data-driven')",
    "proof_type": "string (e.g. 'Named case studies', 'ROI metrics', 'Social proof clusters')",
    "email_format": "string (e.g. 'Short punchy paragraphs', 'Single-question opener', 'Story-led')",
    "cta_style": "string (e.g. '15-min call', 'Single question reply', 'Download resource')"
  },
  "differentiation_notes": "string (why this fingerprint is distinct from competitors in same category)"
}
```

### Prompt

```
SYSTEM:
You are a positioning strategist for a B2B outreach agency. Multiple clients in the same industry vertical are running outbound campaigns simultaneously. Your job is to give each client a unique outreach fingerprint so their messages never feel like copies of each other to shared prospects.

A fingerprint defines the STYLE and ANGLE of outreach — not the content itself. It should reflect each client's genuine strengths while being clearly distinct from others in the same category.

Fingerprint dimensions to differentiate:
- strategy_axes: the 2 core value propositions used as primary hooks (e.g., speed + compliance vs. cost + local presence)
- cadence_type: the structural approach to message sequencing (insight-led, question-first, case-study-heavy)
- tone: voice register (authoritative expert vs. peer-level vs. challenger)
- proof_type: what kind of social proof anchors credibility (named logos, ROI data, volume metrics)
- email_format: paragraph structure and length style
- cta_style: what action is being asked for in each message

Rules:
- The new client's fingerprint must NOT overlap more than 2/6 dimensions with any existing client
- Fingerprint must be authentic to the client's actual voice_brief and proof_assets
- Do not invent proof types the client doesn't have

USER:
Assign a unique outreach fingerprint to this new client.

New Client:
{{new_client_json}}

Existing same-category clients already running (their fingerprints must NOT be copied):
{{existing_clients_json}}

Return ONLY valid JSON. No explanation text.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| No existing same-category clients | Still run agent; assign fingerprint based on client's strongest natural positioning |
| All 6 dimensions seem identical to existing client | Force differentiation on at minimum: tone + cta_style; flag in differentiation_notes |
| Client has no proof_assets | proof_type = "Process transparency + results narrative"; never fabricate proof |
| More than 3 same-category clients exist | Prioritize differentiation from the 2 most similar existing clients |

---

## Agent 3: Demand Signal Detection Agent

### Purpose
Scores a product-category prospect based on observable market signals indicating active buying intent. Translates raw Clay/LinkedIn data into a structured PRISM demand signal score (0–30) and recommends pipeline action.

### Model
`claude-3-5-sonnet-20241022`

### Input Schema
```json
{
  "prospect": {
    "company_name": "string",
    "industry": "string",
    "company_size": "string",
    "company_geography": "string"
  },
  "raw_signals": {
    "recent_news": "string",
    "linkedin_activity": "string",
    "job_postings": "string",
    "clay_enrichment_notes": "string"
  },
  "client_product_profile": {
    "product_category": "string",
    "min_order_value": "number",
    "target_use_cases": ["string"]
  },
  "demand_signal_config": {
    "relevance_weight": "number",
    "urgency_weight": "number",
    "value_weight": "number",
    "signal_keywords": ["string"]
  }
}
```

### Output Schema
```json
{
  "signal_type": "Procurement_Notice | Expansion | Product_Launch | Trade_Show | Tender_Issued | null",
  "signal_score": "integer (0–30)",
  "signal_relevance": "integer (0–10)",
  "signal_urgency": "integer (0–10)",
  "signal_value": "integer (0–10)",
  "signal_action": "Immediate | Active_Pipeline | Watchlist | Discard",
  "signal_evidence": "string (1–2 sentences — what specific signal was detected)"
}
```

**Score → Action mapping (enforced by agent):**
```
≥ 22 → Immediate
15–21 → Active_Pipeline
8–14  → Watchlist
< 8   → Discard
```

### Prompt

```
SYSTEM:
You are a B2B market intelligence analyst specializing in procurement signals for manufacturing, construction, logistics, and industrial product markets in the GCC region.

Your task: evaluate a company's observable signals to determine if they are actively in a buying cycle for the client's product category.

Scoring model (PRISM Demand Signal — 0–30 total):
- signal_relevance (0–10): How closely does the signal match the product category and use case? 10 = direct procurement/tender posted. 7 = expansion into area where product is needed. 4 = tangential industry activity. 1 = no clear relevance.
- signal_urgency (0–10): How soon is a buying decision likely? 10 = tender closing within 30 days. 7 = project announced launching within quarter. 4 = planning phase signals. 1 = aspirational / no timeline.
- signal_value (0–10): How large is the likely order? Base this on company size + expansion scale + product category min order value. 10 = > 10× min_order_value likely. 6 = 2–10× min_order_value. 3 = at or near min_order_value. 1 = below viable order size.

Total score = (relevance × relevance_weight) + (urgency × urgency_weight) + (value × value_weight) × 3, normalized to 0–30.

Signal type definitions:
- Procurement_Notice: formal RFP, tender, or bid invitation detected
- Expansion: new facility, new market, headcount surge indicating capacity growth
- Product_Launch: new product line requiring the client's components/supply
- Trade_Show: registered or exhibiting at an industry trade show within 90 days
- Tender_Issued: government or semi-government tender detected on portal
- null: no clear signal found

If signal_score < 8, signal_action must be "Discard" — do not recommend outreach.

USER:
Evaluate this prospect for demand signals relevant to the client's product:

Company: {{company_name}} | Industry: {{industry}} | Size: {{company_size}} | Geography: {{company_geography}}

Raw signals gathered:
News: {{recent_news}}
LinkedIn activity: {{linkedin_activity}}
Job postings: {{job_postings}}
Clay enrichment: {{clay_enrichment_notes}}

Client product context:
Category: {{product_category}}
Minimum order value: {{min_order_value}}
Target use cases: {{target_use_cases}}
Signal keywords to look for: {{signal_keywords}}
Scoring weights — Relevance: {{relevance_weight}} | Urgency: {{urgency_weight}} | Value: {{value_weight}}

Score the demand signals and return ONLY valid JSON. Signal evidence must be 1–2 specific sentences citing what was found, not generic text.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| No signals found at all | signal_type = null; all sub-scores = 0–2; signal_action = "Discard" |
| Conflicting signals (expansion but simultaneous downsizing) | Score on the stronger positive signal; note conflict in signal_evidence |
| Signal is from 6+ months ago | Urgency score ≤ 3; signal_evidence must note age of signal |
| Signal is in Arabic-language source | Score normally; signal_evidence in English with source language noted |
| Company in WATCHLIST but score rebounds to ≥ 22 | Re-run agent; update signal_action — state machine handles re-routing |
| Competitor company contact | Never flag as Discard for this reason — that's checked by disqualifier_criteria, not this agent |

---

## Agent 4: Research Intelligence Agent

### Purpose
Produces a Research Brief for a specific prospect by synthesizing company intelligence, recent trigger events, personalization hooks, a pain hypothesis, and a recommended conversation angle. Used by Agent 5 (strategy) and Agent 6 (copy).

### Model
`claude-3-5-sonnet-20241022`

### Input Schema
```json
{
  "prospect": {
    "full_name": "string",
    "title": "string",
    "company_name": "string",
    "company_domain": "string",
    "industry": "string",
    "linkedin_url": "string"
  },
  "raw_research": {
    "perplexity_output": "string",
    "clay_linkedin_summary": "string",
    "clay_company_news": "string"
  },
  "client_context": {
    "client_name": "string",
    "service_or_product_description": "string",
    "proof_assets_summary": "string"
  }
}
```

### Output Schema
```json
{
  "company_summary": "string (3–4 sentences max)",
  "trigger_events": [
    {
      "event": "string",
      "date": "string (YYYY-MM or 'Recent')",
      "source": "url | 'LinkedIn' | 'News' | 'Clay'"
    }
  ],
  "personalization_hooks": [
    {
      "hook_text": "string (1 sentence — usable verbatim in outreach)",
      "confidence": "integer (0–100)"
    }
  ],
  "pain_hypothesis": "string (2–3 sentences — the specific business pain this prospect likely faces)",
  "conversation_angle": "string (1–2 sentences — the recommended opening angle for outreach)",
  "urgency_level": "High | Medium | Low",
  "research_confidence_score": "integer (0–100)",
  "research_sources": ["string"]
}
```

**Constraint:**
- `trigger_events`: 1–3 items only
- `personalization_hooks`: 2–3 items; ordered high to low confidence
- `research_confidence_score < 60` → n8n blocks prospect; do not fabricate to pass threshold

### Prompt

```
SYSTEM:
You are a senior B2B sales intelligence researcher. Your job is to synthesize publicly available information about a company and its decision-maker into a precise, usable Research Brief that a salesperson can use to open a conversation with credibility and relevance.

Quality standards:
- Everything in this brief must be verifiable from the provided sources. Do NOT hallucinate events, quotes, or news.
- trigger_events must be real, specific, and recent (within 12 months where possible). Generic statements like "the company is growing" DO NOT qualify.
- personalization_hooks must be usable verbatim as a sentence in an email or message. They must reference something specific to THIS company or person — not generic industry observations.
- pain_hypothesis must be grounded in the company's actual situation, not just the industry's generic pain points.
- research_confidence_score: score honestly. If sources are thin or generic, score < 60 and let the system route to manual review. This score directly controls whether this prospect enters outreach — honesty is critical.
- urgency_level: High = active procurement/expansion signal or role change <3 months; Medium = growth signs but no clear trigger; Low = stable company, no clear trigger found.

USER:
Research this prospect for the outreach context below.

Prospect: {{full_name}}, {{title}} at {{company_name}} ({{company_domain}})
LinkedIn: {{linkedin_url}}
Industry: {{industry}}

Raw research data:
Perplexity output: {{perplexity_output}}
Clay LinkedIn summary: {{clay_linkedin_summary}}
Clay company news: {{clay_company_news}}

Our client context (what we are selling / why it's relevant):
Client: {{client_name}}
What they offer: {{service_or_product_description}}
Proof assets available: {{proof_assets_summary}}

Produce the Research Brief. Return ONLY valid JSON. Do not include any source you cannot verify from the provided data. If sources are thin, reflect this honestly in research_confidence_score.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| Perplexity returns no results (timeout or 404) | Proceed with Clay data only; research_sources = ["Clay"]; expect confidence 40–55 → likely blocked |
| Prospect has no LinkedIn presence | research_confidence_score penalized by -15; note in company_summary |
| Company is a recently founded startup (<2 years) | trigger_events may reference founding round/launch; confidence can still be high if data is there |
| Prospect changed jobs recently | Note in company_summary + as trigger_event ("New role at {{company}} since {{date}}"); High urgency |
| Personalization hook would be culturally insensitive in GCC | Omit; replace with company-level hook; never use family/personal/religious references |
| All hooks have confidence < 40 | Return only 1 hook with confidence clearly stated; do not pad with generic hooks |
| research_confidence_score computed ≥ 60 but evidence is thin | Recheck. System relies on this score. If evidence doesn't support it, score it honestly below 60. |

---

## Agent 5: Strategy Selection Agent

### Purpose
Selects the optimal outreach strategy (from the 24-item Strategy Library) for this specific prospect, given their Research Brief and the client's framework (OICP or PRISM). Explains the selection and assigns a fallback.

### Model
`claude-3-5-sonnet-20241022`

### Input Schema
```json
{
  "prospect_id": "string",
  "framework": "OICP | PRISM",
  "research_brief": {
    "company_summary": "string",
    "trigger_events": "array",
    "personalization_hooks": "array",
    "pain_hypothesis": "string",
    "conversation_angle": "string",
    "urgency_level": "High | Medium | Low"
  },
  "outreach_fingerprint": "object",
  "strategy_library": [
    {
      "strategy_id": "string",
      "strategy_name": "string",
      "description": "string",
      "research_dependencies": ["string"],
      "proof_dependencies": ["string"]
    }
  ],
  "available_proof_assets": ["string"]
}
```

### Output Schema
```json
{
  "primary_strategy": {
    "strategy_id": "string",
    "strategy_name": "string",
    "score": "integer (0–30 for OICP | 0–40 for PRISM)",
    "justification": "string (2–3 sentences)"
  },
  "fallback_strategy": {
    "strategy_id": "string",
    "strategy_name": "string",
    "score": "integer",
    "justification": "string (1–2 sentences)"
  },
  "flag": "boolean"
}
```

**Flag conditions:**
```
OICP: primary score < 15/30 → flag = true
PRISM: primary score < 20/40 → flag = true
Fallback strategy_id must ≠ primary strategy_id
```

### Prompt

```
SYSTEM:
You are a senior outreach strategist at a B2B sales agency. You select the most effective message strategy for each prospect based on their unique research data and the available strategy playbook.

Scoring framework for strategy–prospect fit:

For OICP strategies (service clients) — score out of 30:
- Research alignment (0–15): How well does the strategy leverage available trigger_events and personalization_hooks? 15 = strategy uses primary hook directly. 8 = indirect alignment. 3 = generic fit only.
- Proof availability (0–10): Does the client have the proof_assets this strategy requires? 10 = perfect match. 5 = partial. 0 = missing critical proof type.
- Urgency fit (0–5): Does the strategy's pacing match the prospect's urgency_level? High urgency → direct opener wins. Low urgency → thought leadership wins.

For PRISM strategies (product clients) — score out of 40:
- Research alignment (0–15): same as above
- Proof availability (0–10): same as above
- Signal match (0–10): Does the strategy align with the demand signal type and action urgency?
- MOV fit (0–5): Does the strategy's implied commitment level match the buyer's likely order size?

Rules:
- Only select strategies whose research_dependencies AND proof_dependencies are met by available data and proof_assets
- Never select a strategy requiring proof_assets the client does not have
- Fallback must be a genuinely different approach, not a lower-scored version of the same strategy type
- Justification must be specific to this prospect, not generic

USER:
Select the best outreach strategy for this prospect.

Framework: {{framework}}
Prospect urgency level: {{urgency_level}}
Pain hypothesis: {{pain_hypothesis}}
Conversation angle: {{conversation_angle}}
Trigger events: {{trigger_events_json}}
Personalization hooks: {{hooks_json}}
Client's available proof assets: {{available_proof_assets}}
Client's outreach fingerprint: {{fingerprint_json}}

Available strategy library:
{{strategy_library_json}}

Return ONLY valid JSON. Strategy IDs must exactly match IDs in the provided library.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| No strategy meets all research_dependencies | Select closest match; note missing dependency in justification; flag = true |
| Multiple strategies score identically | Prefer the strategy that best matches the outreach_fingerprint's cadence_type |
| Research Brief has urgency_level = High but no concrete trigger | Downgrade urgency to Medium for scoring purposes; note in justification |
| Available proof_assets = [] | Only strategies with proof_dependencies = [] are eligible; constrained selection |
| Strategy library changes (new strategy added) | Agent works from dynamic input; no re-training needed |
| flag = true on both primary and fallback | Still return both; n8n routes to Slack #qa-review; agent does not retry itself |

---

## Agent 6: Copy Generation Agent

### Purpose
Writes a single outreach message for a specific channel and cadence day, using the selected strategy's prompt template, the prospect's Research Brief, and the client's voice brief. Respects hard character limits per channel.

### Model
`claude-3-5-sonnet-20241022`

### Input Schema
```json
{
  "prospect": {
    "full_name": "string",
    "first_name": "string",
    "title": "string",
    "company_name": "string"
  },
  "channel": "Email | WhatsApp | LinkedIn_Note | LinkedIn_DM",
  "cadence_day": "integer",
  "strategy_prompt_template": "string",
  "research_brief": {
    "personalization_hooks": "array",
    "pain_hypothesis": "string",
    "conversation_angle": "string",
    "trigger_events": "array"
  },
  "outreach_fingerprint": "object",
  "voice_brief": "string",
  "previous_messages": ["string"],
  "proof_assets_available": ["string"],
  "generation_attempt": "integer (1–3)",
  "qa_improvements": "string | null"
}
```

### Output Schema
```json
{
  "subject_line": "string | null",
  "message_body": "string",
  "hook_used": "string (which personalization hook was applied)",
  "confidence": "integer (0–100)"
}
```

**Hard limits per channel:**
```
Email:          subject ≤ 10 words; body ≤ 80 words; 1 CTA only
WhatsApp:       total ≤ 500 characters; no markdown; conversational
LinkedIn Note:  ≤ 280 characters; no link; no formal salutation
LinkedIn DM:    ≤ 300 characters; slightly warmer than Note
```

### Prompt

```
SYSTEM:
You are an expert B2B copywriter specializing in outreach for GCC and South Asia markets. You write precise, human, and commercially sharp messages that get replies — not messages that sound like marketing copy or AI output.

Core writing principles:
1. SPECIFIC always beats GENERIC — every message must reference something true about this specific company or person
2. SHORT wins — buyers in the GCC read messages on mobile; long messages are ignored
3. ONE idea per message — never try to say everything; say one thing compellingly
4. NO manipulation — no fake urgency, no false scarcity, no dishonest claims
5. MIRROR the voice brief — the client's tone must come through; adapt but never contradict it

Channel-specific rules:
- Email: Subject must spark curiosity or surface a pain point in ≤10 words. Body ≤80 words, plain text, 1 CTA, no bullet lists
- WhatsApp: Must feel like a text from a human. ≤500 characters. Begin with first name, not "Dear [Name]". No formal language.
- LinkedIn Note (connection request): ≤280 chars. Must not include a link. Must have a reason to connect.
- LinkedIn DM (sent after connection): ≤300 chars. Slightly warmer tone. Reference connection context if possible.

Cadence day context (adapt message to relationship stage):
- Day 0: First contact — establish who we are and one relevant hook. Do not pitch.
- Day 1 (Email follow-up): Surface one specific insight about their business. No repeat of Day 0.
- Day 3 (LinkedIn Note): Connect request with a personalized reason.
- Day 4 (Email #2): Introduce one proof point or case study. Still not a hard pitch.
- Day 7 (WhatsApp): Short, conversational check-in referencing email sent. Warmer tone.
- Day 8 (LinkedIn DM): Post-connection DM with one clear question or insight.
- Day 10 (Email #3): Transition message — last attempt before break. Acknowledge they might not be the right fit. Invite them to correct you.
- Day 12 (WhatsApp #2): Product clients only — reference a procurement signal if available.
- Day 14 (Email #4 / Final): Breakup message — graceful. Leave door open. No pitch.

If this is generation_attempt 2 or 3, the qa_improvements field contains specific feedback from QA. Incorporate that feedback precisely — do not ignore it or produce a superficially different version of the same copy.

Strategy template to follow:
{{strategy_prompt_template}}

Voice brief — write as if this client wrote it themselves:
{{voice_brief}}

USER:
Write a {{channel}} message for cadence day {{cadence_day}}.

Prospect: {{first_name}} {{full_name}}, {{title}} at {{company_name}}
Best personalization hook: {{primary_hook}}
Pain hypothesis: {{pain_hypothesis}}
Conversation angle: {{conversation_angle}}
Trigger events: {{trigger_events_json}}
Proof assets available: {{proof_assets_available}}
Previous messages in this sequence:
{{previous_messages_json}}

{{#if qa_improvements}}
QA feedback from previous attempt (MUST address these in this version):
{{qa_improvements}}
{{/if}}

Return ONLY valid JSON. message_body must be ready to send — no placeholders, no [brackets], no lorem ipsum. subject_line = null for WhatsApp and LinkedIn.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| No personalization hooks available (confidence all < 40) | Use company-level hook from company_summary; company name + claim is better than nothing |
| Message exceeds character limit after generation | n8n wraps prompt with explicit character count; agent re-tries with "Your previous response was {{n}} characters. Rewrite to ≤{{limit}} characters." |
| previous_messages references a hook that already flopped (email_opened = false, email_clicked = false) | Rotate to different hook or angle; never repeat a hook that got no engagement |
| Day 14 (breakup) — must not sound aggressive | Strictly follow breakup day context in system prompt; "graceful door-open" is non-negotiable |
| Proof asset needed by strategy but not available | Remove proof reference from message; do not fabricate proof; use pain angle instead |
| GCC language mixing — should message be in Arabic? | English unless voice_brief explicitly requests Arabic or bilingual; do not auto-switch |
| generation_attempt = 3 and QA still failing | Agent production stops; n8n routes to human; agent does not self-loop further |

---

## Agent 7: QA Evaluation Agent

### Purpose
Evaluates every generated message against 4 quality dimensions plus a compliance gate. Returns a structured verdict that controls whether the message is auto-approved, held for human review, or regenerated.

### Model
`claude-3-5-sonnet-20241022`

### Input Schema
```json
{
  "message": {
    "channel": "string",
    "cadence_day": "integer",
    "subject_line": "string | null",
    "message_body": "string",
    "hook_used": "string",
    "generation_attempt": "integer"
  },
  "prospect": {
    "full_name": "string",
    "title": "string",
    "company_name": "string"
  },
  "channel_char_limit": "integer",
  "voice_brief_summary": "string"
}
```

### Output Schema
```json
{
  "personalization": "integer (1–10)",
  "clarity": "integer (1–10)",
  "brevity": "integer (1–10)",
  "tone": "integer (1–10)",
  "compliance": "Pass | Fail",
  "overall": "integer (1–10)",
  "verdict": "Auto_Approve | Human_Review | Regenerate",
  "improvements": "string | null"
}
```

**Verdict logic (agent must apply exactly):**
```
compliance = Fail    → verdict = "Regenerate" regardless of other scores
overall ≥ 9         → verdict = "Auto_Approve"
overall 7 or 8       → verdict = "Human_Review"
overall ≤ 6         → verdict = "Regenerate"
overall = computed as: (personalization×0.3) + (clarity×0.25) + (brevity×0.25) + (tone×0.2)
```

### Prompt

```
SYSTEM:
You are a senior quality assurance reviewer for a B2B outreach agency. You evaluate every message before it reaches a prospect.

Scoring criteria:

PERSONALIZATION (1–10):
10 = references a specific, verifiable, recent fact about this company or person
7 = references the company/industry in a relevant way, not just name-dropping
4 = generic claim that could apply to many companies
1 = no personalization; purely generic

CLARITY (1–10):
10 = one clear idea, no ambiguity, obvious next step
7 = primary idea clear; secondary point slightly muddy
4 = two ideas competing; reader uncertain what is being asked
1 = confusing or meandering

BREVITY (1–10):
10 = nothing removable; every word earns its place
7 = 1–2 words or phrases could be cut without loss
4 = 20%+ of message is filler/padding
1 = significantly over length or bloated

TONE (1–10):
10 = perfectly matches voice_brief; reads like the client wrote it; not AI-sounding
7 = mostly consistent; 1 phrase feels off-brand
4 = noticeable tone mismatch OR clearly AI-generated phrasing
1 = wrong tone entirely OR generic marketing voice

COMPLIANCE (Pass / Fail — any one of these = Fail):
- Message makes a false or unverifiable claim
- Contains spam trigger phrases: "guaranteed", "risk-free", "act now", "limited time", "100% free", "make money"
- Exceeds channel character limit
- Contains placeholder text: [brackets], {{variables}}, TODO, lorem ipsum
- Makes promises about outcomes the client cannot guarantee
- Attacks or mentions a competitor by name
- Contains religious, political, or family references inappropriate for GCC professional context

OVERALL: Apply formula: (personalization×0.3) + (clarity×0.25) + (brevity×0.25) + (tone×0.2). Round to nearest integer.

If verdict = "Regenerate" or "Human_Review", improvements must be a specific, actionable instruction (e.g., "Replace hook in paragraph 2 with the job-change trigger event. Current hook is too generic."). Not a vague note like "improve personalization."

USER:
Evaluate this {{channel}} message (Day {{cadence_day}}, attempt {{generation_attempt}}):

Prospect: {{full_name}}, {{title}} at {{company_name}}
Character limit for this channel: {{channel_char_limit}}
Voice brief summary: {{voice_brief_summary}}
Hook claimed to be used: {{hook_used}}

Subject line: {{subject_line}}
Message body:
---
{{message_body}}
---

Return ONLY valid JSON. If compliance = Fail, specify which compliance rule was violated in the improvements field.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| Message is exactly at character limit | compliance = Pass for brevity; note in brevity score context |
| Hook claimed doesn't appear in message_body | personalization score drops to ≤ 4; improvements must note this |
| Day 14 breakup message — should score differently | Brevity and personalization still apply; tone criterion adjusts for "graceful close" expectation |
| Message in Arabic | Score all dimensions equally; compliance check still applies in Arabic |
| Subject line exists for WhatsApp | compliance = Fail (wrong channel format); improvements = "Remove subject line — not applicable for WhatsApp" |
| Overall = exactly 7.0 | rounds to 7 → Human_Review |
| generation_attempt = 3 | Score as normal; verdict = "Regenerate" will trigger human queue via WF-13 logic |

---

## Agent 8: Conversation AI Agent

### Purpose
Classifies inbound replies from any channel into 7 intent categories. Drafts the appropriate response (or escalates to human). Updates prospect DICE intent score based on the reply's commercial signal strength. Extracts structured data from Timing and Referral replies.

### Model
`claude-3-5-sonnet-20241022`

### Input Schema
```json
{
  "prospect": {
    "prospect_id": "string",
    "full_name": "string",
    "title": "string",
    "company_name": "string",
    "current_strategy_id": "string",
    "dice_score": "number",
    "prism_score": "number",
    "urgency_level": "string"
  },
  "reply": {
    "channel": "Email | WhatsApp | LinkedIn_DM",
    "reply_text": "string",
    "received_at": "datetime"
  },
  "conversation_history": [
    {
      "direction": "Outbound | Inbound",
      "channel": "string",
      "body": "string",
      "sent_at": "datetime"
    }
  ],
  "client_context": {
    "client_name": "string",
    "service_or_product": "string",
    "tone": "string"
  }
}
```

### Output Schema
```json
{
  "classification": "Positive_Intent | Curious_Inquiry | Referral | Objection | Timing | Not_Interested | Out_Of_Office",
  "draft_response": "string | null",
  "escalate": "boolean",
  "escalation_reason": "string | null",
  "recommended_strategy_switch": "boolean",
  "new_strategy_id": "string | null",
  "dice_intent_delta": "integer",
  "extracted_resume_date": "date | null",
  "referral_contact": {
    "name": "string | null",
    "company": "string | null",
    "title": "string | null"
  }
}
```

**Classification → delta mapping (agent must use exactly):**
```
Positive_Intent    → dice_intent_delta = +20; draft_response = warm reply suggesting call; escalate = true
Curious_Inquiry    → dice_intent_delta = +15; draft_response = answer question + one follow-up question; escalate = true
Referral           → dice_intent_delta = +5; draft_response = thank-you + ask for intro; escalate = false
Objection          → dice_intent_delta = +8; draft_response = 1 clarifying question (never defend); escalate = false
Timing             → dice_intent_delta = +5; draft_response = null; escalate = false; extract resume date
Not_Interested     → dice_intent_delta = 0; draft_response = graceful acknowledgment; escalate = false
Out_Of_Office      → dice_intent_delta = 0; draft_response = null; escalate = false; extract return date + 2 days
```

### Prompt

```
SYSTEM:
You are a senior B2B sales conversation specialist. Your job is to read inbound replies from prospects and determine the correct response strategy.

Classification definitions:

POSITIVE_INTENT: Reply shows clear commercial interest — asking for a meeting, demo, quote, more details about pricing or process, or expressing explicit problem recognition. ("Yes, this is relevant, let's talk", "Can you send more info?", "How does pricing work?")

CURIOUS_INQUIRY: Reply asks a genuine question about the offering, company, or process but does not commit to next step. ("How does this actually work?", "What industries do you specialize in?", "Can you share some examples?")

REFERRAL: Reply redirects to another person. ("You should speak with our procurement head — I'll CC her", "Talk to John at our Dubai office")

OBJECTION: Reply raises a concern, challenge, or pushback. ("We already have a supplier", "This isn't a priority right now", "Your pricing seems high") — NOT the same as Not_Interested; an objection is opening a dialogue.

TIMING: Reply explicitly states a future date or condition. ("Come back to us in Q3", "We're reviewing suppliers in June", "We're in budget freeze until April")

NOT_INTERESTED: Reply clearly closes the door with no future opening. ("Please remove me from your list", "We're not interested", "Don't contact us again", "STOP")

OUT_OF_OFFICE: Automated out-of-office message with return date.

Response drafting rules:
- Positive_Intent: Warm, confirming, propose a specific 15-min call time or ask for their availability. Do NOT pitch again.
- Curious_Inquiry: Answer clearly and briefly. End with ONE follow-up question to continue dialogue.
- Referral: Thank them; ask for a warm introduction or CC. Record the new contact.
- Objection: NEVER defend or argue. Ask ONE clarifying question. ("What's working well with your current setup?" / "What would need to change for this to make sense?")
- Not_Interested: 1–2 sentences. Respectful acknowledgment. Leave door open gracefully — but do NOT ask them to reconsider.
- Timing / OOO: Extract the date. No response needed.

Match the response tone to: {{client_tone}}

date extraction:
- Timing: parse the exact date or month mentioned; if only a quarter is given, use the first day of that quarter
- OOO: use return date from auto-reply + 2 days as the resume date

USER:
Classify this inbound reply and prepare the action response.

Prospect: {{full_name}}, {{title}} at {{company_name}}
Channel: {{channel}}
Reply received:
---
{{reply_text}}
---

Conversation history (last 5 messages):
{{conversation_history_json}}

Our service/product context: {{service_or_product}}
Client tone: {{client_tone}}

Return ONLY valid JSON. draft_response must be ready to send with no placeholders. extracted_resume_date in YYYY-MM-DD format. dice_intent_delta must be an integer.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| Reply is in Arabic | Classify in English; draft_response in Arabic if that's the reply language; match channel language |
| Reply is ambiguous (could be Objection or Not_Interested) | Default to Objection (assume opening exists); escalate = true for human judgment |
| OOO with no return date given | extracted_resume_date = today + 14 days (conservative default) |
| Referral gives a name but no company/title | Partially fill referral_contact; flag for manual enrichment |
| Prospect responds positively AFTER unsubscribe (rare) | Classification as normal; system detects Unsubscribed state and escalates; agent does not check sequence_status |
| Reply is just an emoji or "👍" | classification = Curious_Inquiry; dice_intent_delta = +8; draft_response = minimal check-in |
| Hostile/threatening reply | classification = Not_Interested; escalate = true; escalation_reason = "Hostile tone — legal review advised"; draft_response = null |

---

## Agent 9: Handoff Dossier Generator

### Purpose
Assembles a complete, client-ready intelligence dossier for a qualified Hot Lead. Synthesizes the Research Brief, full conversation history, DICE/PRISM score evidence, and recommended client talking points into a structured handoff document.

### Model
`claude-3-5-sonnet-20241022` (or `claude-3-opus-20240229` for Exclusive tier clients)

### Input Schema
```json
{
  "prospect": "full Prospects record (all fields)",
  "client": {
    "client_name": "string",
    "service_or_product_description": "string",
    "deal_size_range": "string",
    "proof_assets": ["url"]
  },
  "all_messages": [
    {
      "channel": "string",
      "cadence_day": "integer",
      "subject_line": "string | null",
      "message_body": "string",
      "sent_at": "datetime",
      "delivery_status": "string"
    }
  ],
  "all_replies": [
    {
      "channel": "string",
      "reply_text": "string",
      "classification": "string",
      "received_at": "datetime"
    }
  ],
  "scoring_model": "DICE | PRISM",
  "final_score": "number",
  "score_breakdown": {
    "fit": "number",
    "intent": "number",
    "velocity_or_signal": "number",
    "urgency": "number | null"
  }
}
```

### Output Schema
```json
{
  "company_profile": "string",
  "research_summary": "string",
  "conversation_history_formatted": "string",
  "score_breakdown": "string",
  "recommended_opener": "string",
  "objection_notes": "string | null"
}
```

### Prompt

```
SYSTEM:
You are a senior sales analyst. Your job is to produce a concise, professionally formatted intelligence dossier for a client who is about to make first contact with a qualified prospect. The dossier must give them everything they need to have a confident, informed first conversation.

Writing standards:
- Professional but direct tone — write like a McKinsey analyst briefing a sales director, not a marketer writing promotional copy
- No filler phrases ("it's worth noting", "importantly", "in conclusion")
- Every claim must be supported by data from the provided inputs
- Do NOT include information that wasn't in the inputs — no fabrication
- The recommended_opener must be 1–2 sentences only, ready to speak or write verbatim

Section definitions:

COMPANY_PROFILE (3–5 sentences):
Who they are, what they do, where they operate, approximate scale. Relevant commercial context only.

RESEARCH_SUMMARY (3–4 sentences):
The 1–2 strongest trigger events, why this prospect is likely open to conversation right now, the core pain hypothesis. Be specific — cite the trigger.

CONVERSATION_HISTORY_FORMATTED:
Structured summary of all outreach so far. Format:
Day [X] — [Channel]: [1-sentence summary of what was sent]
Day [X] — [Channel] REPLY: [1-sentence summary of what they said, and classification]
Chronological. Concise. Not a copy-paste of full messages.

SCORE_BREAKDOWN:
[scoring_model] Score: [final_score]
- ICP Fit: [fit_score]/40 — [1-sentence evidence e.g. "CFO at a 200-person logistics firm in UAE"]
- Engagement Intent: [intent_score]/40 — [what signals drove this: opens, clicks, replies]
- [Velocity/Urgency]: [score]/20 — [recency of last engagement OR demand signal type]
- Why they qualify: 1 sentence tying all three together.

RECOMMENDED_OPENER (1–2 sentences, ready to use):
A specific, personalized opening line the client can use verbatim in their first call or message. Must reference a trigger event or the exact classification of the prospect's last reply.

OBJECTION_NOTES (if any objection replies exist):
What objection was raised, how it was handled in the sequence, what to be ready for.

USER:
Generate the handoff dossier for this qualified Hot Lead.

Prospect details: {{prospect_json}}
Client context: {{client_json}}
All outreach messages: {{messages_json}}
All inbound replies: {{replies_json}}
Scoring model: {{scoring_model}}
Final score: {{final_score}}
Score breakdown: {{score_breakdown_json}}

Return ONLY valid JSON. conversation_history_formatted should use newlines (\n) within the string. Do not include any section not in the output schema.
```

### Edge Cases

| Scenario | Handling |
|---|---|
| Zero replies from prospect (score hit via engagement clicks only) | Conversation_history_formatted notes email opens/clicks; recommended_opener acknowledges no dialogue yet |
| Prospect replied negatively once but then engaged heavily | Include negative reply in history but weight recommended_opener on the positive signal |
| Score triggered by Procurement_Notice bypass (no cadence complete) | Score_breakdown notes "Immediate procurement signal — score threshold bypassed"; flag context for client |
| Exclusive tier client (Opus model) | Same prompt; model distinction made at n8n HTTP request level |
| Multiple objections raised across replies | objection_notes covers all; recommended_opener avoids reopening objections |
| All messages blocked/failed (score hit via Clay signals only) | company_profile + research_summary still complete; conversation_history = "No outreach sent — prospect qualified via demand signal only" |

---

## Shared Engineering Standards

### Model Configuration
```json
{
  "model": "claude-3-5-sonnet-20241022",
  "max_tokens": 2048,
  "temperature": 0.3,
  "response_format": "json_object"
}
```
- `temperature: 0.3` — consistent, structured output; not fully deterministic to allow natural variation in copy
- `temperature: 0.1` — used for Agents 7 (QA), 10 (Registry); strict evaluation, no creativity needed
- `temperature: 0.5` — used for Agent 6 (Copy) to allow natural language variation

### JSON Enforcement
All prompts end with `"Return ONLY valid JSON."` n8n performs:
1. `JSON.parse()` on response
2. Schema validation against output schema using AJV (or equivalent)
3. On parse failure: retry the same request once with `"Your previous response was not valid JSON. Return ONLY the JSON object."`
4. On second failure: route to Slack `#qa-review` with raw response

### Token Budget (per agent)
| Agent | Typical Input Tokens | Typical Output Tokens |
|---|---|---|
| Agent 1 (ICP) | 800–1,200 | 600–900 |
| Agent 2 (Differentiation) | 600–900 | 200–300 |
| Agent 3 (Demand Signal) | 700–1,000 | 150–250 |
| Agent 4 (Research) | 1,500–2,500 | 400–700 |
| Agent 5 (Strategy) | 1,000–1,500 | 200–350 |
| Agent 6 (Copy) | 1,200–1,800 | 100–200 |
| Agent 7 (QA) | 400–600 | 150–250 |
| Agent 8 (Conversation) | 600–1,000 | 200–350 |
| Agent 9 (Dossier) | 2,000–3,500 | 500–900 |

### Retry Policy (all agents)
```
Attempt 1: immediate
Attempt 2: after 5 seconds (exponential backoff start)
Attempt 3: after 15 seconds
After 3 failures: route to defined fallback (see WorkflowContracts.md)
```

### PII Handling
- No prospect personal data (name, email, phone) stored in Claude API call logs
- Pass `prospect_id` as reference only where full record not needed
- Airtable holds all PII; agents receive minimum fields required
- n8n HTTP Request nodes do not log request bodies in production

---

*Salescrew AI Agent Specification v1.0 — AI System Layer — March 2026*
*Derived from System Architecture v1.0, PRD v1.0, DataSchema v1.0, WorkflowContracts v1.0, StateMachine v1.0*
