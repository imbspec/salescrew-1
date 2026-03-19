# Salescrew — Workflow Orchestration
**n8n Implementation Layer v1.0 | March 2026**

Every automation scenario in the Salescrew system is documented here with its trigger, every n8n node in order, conditional branches, error paths, and final Airtable state change. Build directly from this document.

Node type legend:
- `[WEBHOOK]` — HTTP webhook receiver
- `[CRON]` — scheduled trigger
- `[HTTP]` — outbound API call
- `[IF]` — conditional branch
- `[SET]` — set variables / transform data
- `[AT]` — Airtable read or write
- `[SLACK]` — Slack message
- `[CODE]` — JavaScript code node
- `[MERGE]` — merge branches
- `[WAIT]` — wait / delay node
- `[ERROR]` — error handler node

---

## Index

| # | Workflow | Trigger Type |
|---|---|---|
| WF-01 | New Prospect Intake + Registry Check | Webhook (Clay) |
| WF-02 | ICP Configuration (Onboarding) | Manual / Webhook (Softr) |
| WF-03 | Demand Signal Detection | Webhook (Clay) |
| WF-04 | Research Intelligence | Webhook (internal) |
| WF-05 | Strategy Selection | Webhook (internal) |
| WF-06 | Copy Generation | Webhook (internal) |
| WF-07 | QA Evaluation | Webhook (internal) |
| WF-08 | Conversation AI (Reply Handler) | Webhook (Instantly / WA / LinkedIn) |
| WF-09 | Handoff Dossier + Client Delivery | Webhook (internal) |
| WF-10 | Registry Check Gate | Webhook (internal) |
| WF-11 | Cadence Scheduler | Cron (every 15 min) |
| WF-12 | DICE / PRISM Score Updater | Webhook (engagement events) |
| WF-13 | QA Regeneration Loop | Webhook (internal) |
| WF-14 | Unsubscribe Handler | Webhook (Instantly / WA) |
| WF-15 | Slack Alerting Router | Webhook (internal) |
| WF-16 | Monthly Collision Report | Cron (1st of month, 09:00 GST) |

---

## WF-01 — New Prospect Intake + Registry Check

**Trigger:** `[WEBHOOK]` POST from Clay when a new prospect batch is ready
**Trigger URL:** `/webhook/clay-prospect-intake`

**Scenario:** Clay delivers a new prospect record. System validates it, checks the registry, creates the Airtable Prospect record, and routes to the first processing step.

---

```
1.  [WEBHOOK]  Receive Clay POST
      Payload: full prospect object (name, email, company, title, LinkedIn, fit_score, Clay signals)

2.  [SET]  Normalize and map Clay fields to Salescrew schema
      Extract: full_name, email, company_name, company_domain, title, industry,
               linkedin_url, fit_score, email_status, phone, seniority_level

3.  [IF]  email_status = "Invalid"?
      YES → [AT] Log to Rejected_Intake table (reason = "Invalid email from Clay")
            → STOP
      NO  → continue

4.  [HTTP]  POST to WF-10 (Registry Check Gate)
      Body: { email, company_name, industry_category, client_id, campaign_id }
      Timeout: 10s

5.  [IF]  WF-10 response.result = "Block" OR "Permanent_Block"?
      YES → [AT] Create Prospects record
                  Fields: sequence_status = "BLOCKED", registry_status = "Blocked",
                          block_reason = WF-10 response.block_reason
            → [AT] Create Collision_Log record
            → [HTTP]  POST to WF-15 (Slack: #registry-blocks)
            → STOP
      NO  → continue

6.  [AT]  Create Prospects record
      Fields: sequence_status = "ENRICHED", registry_status = "Passed",
              all normalized Clay fields, campaign_id, client_id

7.  [AT]  Create Master_Registry record
      Fields: email, company_name, client_id, cooling_expiry = NOW + 90 days,
              permanent_block = false

8.  [IF]  fit_score < 25?
      YES → [AT] Update Prospects: sequence_status = "BLOCKED", block_reason = "fit_score < 25"
            → STOP
      NO  → continue

9.  [HTTP]  POST to WF-04 (Research Intelligence)
      Body: { prospect_id, client_id }

10. [AT]  Update Prospects: sequence_status = "RESEARCH_PENDING"

    [ERROR]  Any node fails →
      [AT] Create Error_Log: workflow = "WF-01", payload = raw Clay data, error = message
      [SLACK] #system-errors: "WF-01 failed for {{email}} — manual check needed"
```

---

## WF-02 — ICP Configuration (Client Onboarding)

**Trigger:** `[WEBHOOK]` POST from Softr onboarding form submission, OR manual trigger from n8n UI
**Trigger URL:** `/webhook/client-onboarding`

**Scenario:** New client completes onboarding form. System uses Agent 1 to generate ICP segments, Agent 2 to assign outreach fingerprint, and writes all config to Airtable.

---

```
1.  [WEBHOOK]  Receive Softr onboarding form POST
      Payload: client_name, service_type, industry_category, geography_targets,
               best_past_clients, deal_size_range, target_titles, target_industries,
               company_size_range, disqualifier_criteria, proof_assets[], voice_brief

2.  [AT]  Create Clients record
      Fields: all onboarding fields, status = "Onboarding", created_at = NOW

3.  [HTTP]  POST to Claude API — Agent 1 (ICP Configuration)
      Body: full onboarding data as per AgentSpec input schema
      Timeout: 45s

4.  [CODE]  Parse Claude JSON response; validate ICP segment array
      If JSON.parse fails → retry once with correction prompt

5.  [AT]  Create ICP_Segments records (one per segment in Claude response)
      Fields: segment_name, framework, target_industries, target_titles,
              company_size_min, company_size_max, geography, demand_signal_config,
              priority_rank, client_id

6.  [AT]  Search Clients table for existing clients with same industry_category

7.  [IF]  existing_same_category_clients found?
      YES → [HTTP]  POST to Claude API — Agent 2 (Client Differentiation)
                    Body: { new_client, existing_same_category_clients[] }
                    Timeout: 30s
            → [CODE]  Parse response; validate fingerprint schema
            NO → [SET]  Build default fingerprint from voice_brief strength alone
                        (still call Agent 2 with empty existing_clients array)

8.  [AT]  Update Clients record
      Fields: outreach_fingerprint = Agent 2 JSON, status = "Active"

9.  [AT]  Create Campaigns record
      Fields: campaign_name = "{client_name} — Campaign 1", status = "DRAFT",
              client_id, start_date = TODAY + 3 days (3-day QA buffer)

10. [SLACK]  #new-clients: "✅ {{client_name}} onboarding complete.
              {{n}} ICP segments created. Campaign starts {{start_date}}."

    [ERROR]  Claude API failure →
      [AT] Update Clients: status = "Onboarding_Error"
      [SLACK] #system-errors: "WF-02 failed for {{client_name}}"
```

---

## WF-03 — Demand Signal Detection

**Trigger:** `[WEBHOOK]` POST from Clay when prospect signals update, or from WF-01 for product-category clients
**Trigger URL:** `/webhook/demand-signal`

**Scenario:** For product-category clients only. Evaluates raw signals on a prospect to produce a PRISM demand signal score and decide pipeline action.

---

```
1.  [WEBHOOK]  Receive signal update POST
      Payload: { prospect_id, client_id, raw_signals: { recent_news, linkedin_activity,
                 job_postings, clay_enrichment_notes } }

2.  [AT]  Fetch Clients record → client_product_profile
3.  [AT]  Fetch ICP_Segments record → demand_signal_config for this prospect's segment

4.  [IF]  client.service_type = "Service"?
      YES → STOP (signal scoring only for Product clients)

5.  [HTTP]  POST to Claude API — Agent 3 (Demand Signal Detection)
      Body: { prospect, raw_signals, client_product_profile, demand_signal_config }
      Timeout: 30s

6.  [CODE]  Parse Claude JSON; validate signal_score (0–30), signal_action enum

7.  [AT]  Update Prospects record
      Fields: signal_type, signal_score, signal_action, signal_evidence

8.  [IF]  signal_action = "Discard"?
      YES → [AT] Update Prospects: sequence_status = "BLOCKED", block_reason = "Signal: Discard"
            → STOP

9.  [IF]  signal_action = "Immediate"?
      YES → [AT] Update Prospects: urgency_level = "High"
            → [HTTP] POST to WF-04 immediately (skip normal queue)

10. [IF]  signal_action = "Watchlist"?
      YES → [AT] Update Prospects: sequence_status = "ENRICHED" (hold position)
               (WF-11 will not pick up ENRICHED; pending manual or signal update)
            → STOP

    signal_action = "Active_Pipeline" → [HTTP] POST to WF-04 normally

    [ERROR]  Claude timeout →
      [AT] signal_action = "Watchlist" (conservative fallback)
      [SLACK] #system-errors: "WF-03 timeout for {{prospect_id}}"
```

---

## WF-04 — Research Intelligence Agent

**Trigger:** `[WEBHOOK]` POST from WF-01 or WF-03
**Trigger URL:** `/webhook/research-intelligence`

**Scenario:** Calls Perplexity for company/person intelligence, combines with Clay data, runs Agent 4 to produce the Research Brief, then chains into WF-05.

---

```
1.  [WEBHOOK]  Receive { prospect_id, client_id }

2.  [AT]  Fetch Prospects record (all fields)
3.  [AT]  Fetch Clients record → service_or_product_description, proof_assets_summary

4.  [HTTP]  POST to Perplexity API
      Query: "{{company_name}} recent news 2025 2026 expansion hiring procurement"
      Timeout: 15s; retry once on failure

5.  [HTTP]  GET LinkedIn company data via Clay API (if linkedin_url present)
      Timeout: 10s

6.  [SET]  Assemble raw_research object:
      { perplexity_output: step4.result,
        clay_linkedin_summary: step5.result OR "Not available",
        clay_company_news: Prospects.clay_company_news }

7.  [HTTP]  POST to Claude API — Agent 4 (Research Intelligence)
      Body: { prospect, raw_research, client_context }
      Timeout: 45s

8.  [CODE]  Parse Claude JSON; validate research_confidence_score (integer 0–100)

9.  [IF]  research_confidence_score < 60?
      YES → [AT] Update Prospects: sequence_status = "BLOCKED",
                  block_reason = "Research confidence < 60"
            → [SLACK] #qa-review: "⚠️ {{prospect_name}} at {{company}} blocked —
                       low research confidence ({{score}})"
            → STOP

10. [AT]  Update Prospects record
      Fields: company_summary, trigger_events (JSON), personalization_hooks (JSON),
              pain_hypothesis, conversation_angle, urgency_level, research_confidence_score,
              research_sources (JSON), sequence_status = "RESEARCHED"

11. [HTTP]  POST to WF-05 (Strategy Selection)
      Body: { prospect_id, client_id }

    [ERROR]  Attempt 2 on any step failure → if still failing:
      [AT] Update Prospects: sequence_status = "BLOCKED",
                              block_reason = "WF-04 failed after 2 attempts"
      [SLACK] #system-errors: "WF-04 failed: {{prospect_id}}"
```

---

## WF-05 — Strategy Selection Agent

**Trigger:** `[WEBHOOK]` POST from WF-04
**Trigger URL:** `/webhook/strategy-selection`

**Scenario:** Loads the Strategy Library, research brief, and fingerprint. Calls Agent 5 to select the best strategy. Writes result and chains to WF-06.

---

```
1.  [WEBHOOK]  Receive { prospect_id, client_id }

2.  [AT]  Fetch Prospects record → research brief fields, framework (from ICP segment)
3.  [AT]  Fetch Clients record → outreach_fingerprint, proof_assets
4.  [AT]  Fetch Strategy_Library records (filtered by framework = OICP or PRISM)
          → array of { strategy_id, strategy_name, description,
                       research_dependencies, proof_dependencies }

5.  [SET]  Build Agent 5 input:
      { prospect_id, framework, research_brief, outreach_fingerprint,
        strategy_library, available_proof_assets }

6.  [HTTP]  POST to Claude API — Agent 5 (Strategy Selection)
      Timeout: 30s

7.  [CODE]  Parse Claude JSON; validate strategy_ids exist in fetched library

8.  [IF]  flag = true?
      YES → [SLACK] #qa-review: "⚑ Strategy flag: {{prospect_name}} —
                    primary score low. Verify strategy fit."
            (continue — does NOT block)

9.  [AT]  Update Prospects record
      Fields: primary_strategy_id, fallback_strategy_id,
              strategy_score, sequence_status = "STRATEGY_SELECTED"

10. [HTTP]  POST to WF-06 (Copy Generation) for Day 0, primary channel
      Body: { prospect_id, client_id, cadence_day = 0, channel = "Email",
              generation_attempt = 1, qa_improvements = null }

    [ERROR]  Claude failure × 2 →
      [AT] Update Prospects: sequence_status = "BLOCKED"
      [SLACK] #system-errors: "WF-05 failed: {{prospect_id}}"
```

---

## WF-06 — Copy Generation Agent

**Trigger:** `[WEBHOOK]` POST from WF-05, WF-11, or WF-13
**Trigger URL:** `/webhook/copy-generation`

**Scenario:** Generates a single message for a specific channel and cadence day. Creates a Messages record and triggers QA.

---

```
1.  [WEBHOOK]  Receive { prospect_id, client_id, cadence_day, channel,
                          generation_attempt, qa_improvements }

2.  [AT]  Fetch Prospects record → all research brief fields, current strategy
3.  [AT]  Fetch Clients record → voice_brief, proof_assets, outreach_fingerprint
4.  [AT]  Fetch Strategy_Library (primary_strategy_id) → strategy_prompt_template
5.  [AT]  Fetch Messages records for this prospect → previous_messages (body array)

6.  [SET]  Map channel to char_limit:
      Email → 80 words, WhatsApp → 500 chars, LinkedIn_Note → 280 chars, LinkedIn_DM → 300 chars

7.  [SET]  Build Agent 6 input:
      { prospect, channel, cadence_day, strategy_prompt_template, research_brief,
        outreach_fingerprint, voice_brief, previous_messages, proof_assets_available,
        generation_attempt, qa_improvements }

8.  [HTTP]  POST to Claude API — Agent 6 (Copy Generation)
      Temperature: 0.5; Timeout: 45s

9.  [CODE]  Parse Claude JSON; check subject_line and message_body present

10. [IF]  message_body.length > char_limit?
      YES → [HTTP]  Re-call Claude API with correction prompt:
                    "Rewrite in ≤{{char_limit}} characters. Current: {{n}} chars."
            (single retry only; if still over: route to human)

11. [AT]  Create Messages record
      Fields: prospect_id, client_id, cadence_day, channel, subject_line,
              message_body, hook_used, generation_attempt,
              status = "QA_PENDING"

12. [HTTP]  POST to WF-07 (QA Evaluation)
      Body: { message_id, prospect_id, client_id }

    [ERROR]  Claude failure × 2 →
      [AT] Update Messages: status = "FAILED"
      [SLACK] #qa-review: "WF-06 copy gen failed Day {{cadence_day}} / {{channel}}"
```

---

## WF-07 — QA Evaluation Agent

**Trigger:** `[WEBHOOK]` POST from WF-06 or WF-13
**Trigger URL:** `/webhook/qa-evaluation`

**Scenario:** Evaluates a generated message. Routes to auto-approve, human review, or regeneration. Updates the Messages record.

---

```
1.  [WEBHOOK]  Receive { message_id, prospect_id, client_id }

2.  [AT]  Fetch Messages record → channel, cadence_day, subject_line, message_body,
                                    hook_used, generation_attempt
3.  [AT]  Fetch Prospects record → full_name, title, company_name
4.  [AT]  Fetch Clients record → voice_brief (truncate to 200 chars for token budget)
5.  [SET]  Map channel to char_limit

6.  [HTTP]  POST to Claude API — Agent 7 (QA Evaluation)
      Temperature: 0.1; Timeout: 30s

7.  [CODE]  Parse Claude JSON; apply verdict formula if needed
      Verify: compliance ∈ {"Pass","Fail"};
              verdict ∈ {"Auto_Approve","Human_Review","Regenerate"}

8.  [AT]  Update Messages record
      Fields: personalization, clarity, brevity, tone, qa_compliance,
              overall, qa_verdict, qa_improvements (if present)

9.  [IF]  compliance = "Fail"?
      YES → [AT] Update Messages: status = "BLOCKED"
            → STOP (compliance fail = hard block, no retry)

10. [IF]  verdict = "Auto_Approve"?
      YES → [AT] Update Messages: status = "APPROVED",
                  approved_by = "Auto", approved_at = NOW
            → [HTTP] Internal signal: WF-11 picks up on next scheduler tick
            → STOP

11. [IF]  verdict = "Human_Review"?
      YES → [AT] Update Messages: status = "HUMAN_REVIEW"
            → [SLACK] #qa-review: "👀 Human review needed — Day {{cadence_day}}
                       {{channel}} for {{company_name}}. Score: {{overall}}/10.
                       Message_id: {{message_id}}"
            → STOP (WF resumes when human approves via Softr)

12. [IF]  verdict = "Regenerate"?
      YES → [HTTP] POST to WF-13 (QA Regeneration Loop)
                   Body: { message_id, prospect_id, client_id }
            → STOP

    [ERROR]  Claude failure →
      [AT] Update Messages: status = "HUMAN_REVIEW"
      [SLACK] #qa-review: "WF-07 QA agent failed — defaulting to human review"
```

---

## WF-08 — Conversation AI Agent (Reply Handler)

**Trigger:** `[WEBHOOK]` POST from Instantly reply webhook, WA Business API, or LinkedIn webhook
**Trigger URL:** `/webhook/inbound-reply`

**Scenario:** An inbound reply is received. System classifies it, updates the prospect state machine, drafts a response if needed, and escalates when required.

---

```
1.  [WEBHOOK]  Receive inbound reply
      Payload: { channel, reply_text, sender_email OR sender_phone,
                  thread_id, received_at }

2.  [AT]  Look up Prospects by email / phone → fetch full record
          (fall through: if not found → [SLACK] #qa-review "Unknown sender reply")

3.  [AT]  Fetch all Messages for this prospect → conversation_history (last 5)
4.  [AT]  Fetch Clients record → client_name, service_or_product, tone

5.  [SET]  Build Agent 8 input object

6.  [HTTP]  POST to Claude API — Agent 8 (Conversation AI)
      Timeout: 30s; retry once

7.  [CODE]  Parse Claude JSON; validate classification enum, delta integer

8.  [AT]  Create Replies record
      Fields: prospect_id, channel, reply_text, received_at,
              classification, dice_intent_delta, draft_response, escalate,
              extracted_resume_date, referral_contact (JSON)
              response_status = "PENDING"

9.  [HTTP]  POST to WF-12 (DICE/PRISM Score Updater)
      Body: { prospect_id, delta: dice_intent_delta, event: "Reply",
               engagement_channel: channel }

10. [IF]  classification = "Not_Interested"?
      YES → [HTTP] POST to WF-14 (Unsubscribe Handler)
            → STOP

11. [IF]  classification = "Out_Of_Office"?
      YES → [AT] Update Prospects: sequence_status = "PAUSED",
                  scheduled_resume_date = extracted_resume_date
            → [AT] Update Replies: response_status = "NO_RESPONSE_NEEDED"
            → STOP

12. [IF]  classification = "Timing"?
      YES → [AT] Update Prospects: sequence_status = "PAUSED",
                  scheduled_resume_date = extracted_resume_date
            → [AT] Update Replies: response_status = "NO_RESPONSE_NEEDED"
            → STOP

13. [IF]  escalate = true?
      YES → [AT] Update Prospects: sequence_status = "PAUSED"
            → [SLACK] #escalations: "🔥 {{classification}} reply from
               {{full_name}} at {{company_name}} ({{channel}}).
               Draft ready for approval. Prospect paused.
               Draft: {{draft_response}}"
               [Include Approve / Rewrite buttons via Slack Block Kit]
            → [AT] Update Replies: response_status = "HUMAN_APPROVED" (pending button)
            → STOP (resumes when human clicks Approve in Slack)

14. [IF]  escalate = false AND draft_response ≠ null?
      YES → Send via channel:
              Email    → [HTTP] POST to Instantly API
              WhatsApp → [HTTP] POST to WA Business API
              LinkedIn → [HTTP] POST to LinkedIn API (or manual queue if no API)
            → [AT] Update Replies: response_status = "AUTO_SENT"
            → [AT] Update Replies: responded_at = NOW

15. [IF]  classification = "Referral"?
      YES → [AT] Create new Prospects record stub with referral_contact data,
                  sequence_status = "NEW", source = "Referral"
            (This triggers WF-01 for the new prospect)

    [ERROR]  Agent 8 failure × 2 →
      [AT] Update Replies: response_status = "ESCALATED"
      [SLACK] #escalations: "❗ WF-08 failed — raw reply forwarded:
              {{reply_text}} from {{full_name}}"
```

---

## WF-09 — Handoff Dossier + Client Delivery

**Trigger:** `[WEBHOOK]` POST from WF-12 when score ≥ 80 threshold triggers
**Trigger URL:** `/webhook/handoff-dossier`

**Scenario:** A prospect has just been qualified. System assembles the full dossier via Agent 9, writes it to the Leads table, delivers to the client via email, WhatsApp, and Softr, and fires the Slack internal alert.

---

```
1.  [WEBHOOK]  Receive { prospect_id, client_id }

2.  [AT]  Fetch Prospects record (all fields)
3.  [AT]  Fetch all Messages for this prospect (all fields)
4.  [AT]  Fetch all Replies for this prospect (all fields)
5.  [AT]  Fetch Clients record → all fields including contact_email, wa_number
6.  [SET]  Determine scoring_model → DICE for Service, PRISM for Product

7.  [HTTP]  POST to Claude API — Agent 9 (Handoff Dossier Generator)
      Model: claude-3-5-sonnet if Standard/Growth tier;
             claude-3-opus  if Exclusive tier
      Timeout: 60s

8.  [CODE]  Parse Claude JSON; validate all 5 sections present

9.  [AT]  Create Leads record
      Fields: prospect_id, client_id, company_profile, research_summary,
              conversation_history_formatted, score_breakdown,
              recommended_opener, objection_notes,
              softr_status = "HOT", delivered_at = null,
              client_sla_deadline = NOW + 24h

10. [AT]  Update Prospects: sequence_status = "QUALIFIED", handoff_triggered = true

11. [HTTP]  POST Dossier email via SendGrid / Instantly transactional
      To: client.contact_email
      Subject: "Hot Lead: {{company_name}} — {{full_name}}, {{title}}"
      Body: formatted dossier (HTML template from Leads record fields)

12. [IF]  client.wa_number present?
      YES → [HTTP] POST to WA Business API
                   Body: "🔥 New Hot Lead ready: {{full_name}} at {{company_name}}.
                          Score: {{final_score}}. Full dossier sent to your email
                          and available in your SalesCrew portal."

13. [AT]  Update Leads record: softr_status = "DELIVERED", delivered_at = NOW

14. [SLACK]  #hot-leads: "🔥 Hot Lead delivered to {{client_name}}:
              {{full_name}}, {{title}} at {{company_name}}.
              Score: {{final_score}}. SLA: 24h acknowledgement window."

    [ERROR]  Claude failure →
      [SLACK] #hot-leads ESCALATION: "⚠️ WF-09 dossier generation failed for
              {{prospect_id}}. Score threshold crossed — manual dossier needed."
      [AT] Leads record created as stub with softr_status = "HOT"
```

---

## WF-10 — Registry Check Gate

**Trigger:** `[WEBHOOK]` POST from WF-01 (new prospect intake)
**Trigger URL:** `/webhook/registry-check`

**Scenario:** Checks the Master_Registry to determine if a prospect's email is blocked, cooling-locked by another client, or clear to enter the pipeline.

---

```
1.  [WEBHOOK]  Receive { email, company_name, industry_category, client_id, campaign_id }

2.  [AT]  Search Master_Registry WHERE email = incoming email

3.  [IF]  record found AND permanent_block = true?
      YES → Return { result: "Permanent_Block", block_reason: record.permanent_block_reason }
            → STOP

4.  [IF]  record found AND permanent_block = false AND cooling_expiry > TODAY?
      YES (still in cooling for another client):
            [IF]  that record's client_id = current client_id?
                  YES → Return { result: "Pass" }  (same client re-running same prospect — allowed)
                  NO  → [AT]  Check industry_category of that client
                         IF  same industry_category → Return { result: "Block",
                                                         block_reason: "Active cooling — same category" }
                         ELSE → Return { result: "Pass" } (different industry = allowed)

5.  [IF]  record found AND cooling_expiry ≤ TODAY?
      YES → Return { result: "Pass" } (cooling expired — available)

6.  [IF]  no record found?
      YES → Return { result: "Pass" }

    Response always includes: { result, block_reason (if blocked) }
    WF-01 handles Airtable writes based on this response (not WF-10's job)

    [ERROR]  Airtable lookup fails →
      Return { result: "Block", block_reason: "Registry check error — conservative block" }
      [SLACK] #system-errors: "WF-10 Airtable lookup error for {{email}}"
```

---

## WF-11 — Cadence Scheduler

**Trigger:** `[CRON]` every 15 minutes, 08:00–20:00 GST Mon–Sat
**No webhook required**

**Scenario:** The heartbeat of the system. Every 15 minutes, checks for prospects due for a send today and dispatches the correct message to the correct channel.

---

```
1.  [CRON]  Fire every 15 min (08:00–20:00 GST Mon–Sat)

2.  [AT]  Fetch all Prospects WHERE:
          sequence_status = "ACTIVE"
          AND campaign_id IN (SELECT id FROM Campaigns WHERE status = "ACTIVE")
          AND scheduled_next_send_date ≤ TODAY
          AND current_cadence_day ≤ max_cadence_day

3.  [IF]  result count = 0? → STOP (nothing to send)

4.  Loop for each eligible prospect:

    4a. [AT]  Fetch Campaigns record → cadence_map
               (cadence_map: { day: N, channels: ["Email","WhatsApp","LinkedIn_Note"] })

    4b. [SET]  Resolve today's channels from cadence_map[current_cadence_day]

    4c. For each channel in today's channels:

        4c-i.  [AT]  Check for APPROVED Message record matching:
                     prospect_id + cadence_day + channel
               (Messages should already exist from WF-06 pre-generation)

        4c-ii. [IF]  Message found with status = "APPROVED"?
               YES → Send via channel:
                        Email    → [HTTP] POST to Instantly v2 API
                                   { from_email, to_email, subject, body, thread_id }
                        WhatsApp → check WA gate (see Rule 3 in StateMachine)
                                   WA gate PASS → [HTTP] POST to WA Business API
                                   WA gate FAIL → [AT] Update Message: status = "BLOCKED"
                        LinkedIn → [HTTP] POST to LinkedIn API if available
                                   OR → create task in Softr for manual send
                     → [AT] Update Messages: status = "SENT", sent_at = NOW
               NO  → [IF]  Message status = "HUMAN_REVIEW"?
                           YES → skip; human not yet approved — do nothing
                           NO  → [HTTP] POST to WF-06 to generate message now
                                  (late generation — should be rare)

    4d. [IF]  All channels for today complete?
        YES → [AT] Update Prospects:
                     current_cadence_day = current_cadence_day + 1
                     scheduled_next_send_date = cadence_map[next_day].scheduled_date
                     last_engaged_at = NOW

    4e. [IF]  current_cadence_day > max_cadence_day?
        YES → [AT] Update Prospects: sequence_status = "COMPLETED"

5.  [AT]  Check Prospects WHERE sequence_status = "PAUSED"
          AND scheduled_resume_date ≤ TODAY
    → [AT] Update those Prospects: sequence_status = "ACTIVE"

6.  [AT]  Check Leads WHERE softr_status = "DELIVERED"
          AND client_sla_deadline < NOW
          AND client_acknowledged = false
    → [AT] Update Leads: softr_status = "CLIENT_WORKING"
    → [SLACK] #hot-leads: "⚠️ 24h SLA breached — {{client_name}} hasn't acknowledged
               {{full_name}} at {{company_name}}"

    [ERROR]  Instantly API failure → retry 3× → [AT] Messages.delivery_status = "Bounced"
             [SLACK] #system-errors: "Send failure: {{message_id}}"
```

---

## WF-12 — DICE / PRISM Score Updater

**Trigger:** `[WEBHOOK]` POST from Instantly engagement webhook, WA delivery webhook, or WF-08 after reply
**Trigger URL:** `/webhook/score-update`

**Scenario:** Every engagement event (open, click, reply) updates the prospect's score. Checks if the qualification threshold is crossed and triggers WF-09 if so.

---

```
1.  [WEBHOOK]  Receive engagement event
      Payload: { prospect_id, event_type, channel, timestamp }
      event_type ∈: "email_opened", "email_clicked", "wa_delivered", "wa_read",
                    "linkedin_accepted", "reply_received", "dice_intent_delta"
      Optional: { delta } for reply events

2.  [AT]  Fetch Prospects record → current dice_score / prism_score, framework (OICP/PRISM)

3.  [SET]  Define engagement delta map:
      OICP (DICE):
        email_opened       → fit_score unchanged; intent += 2
        email_clicked      → intent += 5
        linkedin_accepted  → intent += 8
        reply_received     → intent += delta (from WF-08)
        velocity_touch    = NOW - last_engaged_at in days (recalculate)

      PRISM:
        email_opened     → signal_score unchanged; outreach_engaged += 2
        email_clicked    → outreach_engaged += 5
        wa_read          → outreach_engaged += 3
        reply_received   → outreach_engaged += delta

4.  [CODE]  Recalculate total score:
      DICE: (fit_score * 0.40) + (intent_score * 0.40) + (velocity_score * 0.20)
      PRISM: (company_fit * 0.25) + (signal_score * 0.35) + (outreach_engaged * 0.20)
              + (procurement_match * 0.20)
      Round to 1 decimal place

5.  [AT]  Update Prospects record
      Fields: dice_score OR prism_score = new_total,
              email_opened / email_clicked updated (boolean),
              last_engaged_at = event timestamp

6.  [IF]  new_total ≥ 80?
      YES → [IF]  handoff_triggered = true already?
                  YES → STOP (already qualified, do not re-trigger)
                  NO  → [HTTP] POST to WF-09 (Handoff Dossier)
                              Body: { prospect_id, client_id }
                        → [AT] Update Prospects: handoff_triggered = true
      NO → STOP

    [ERROR]  Score calc error → [SLACK] #system-errors; do not update score (preserve last good value)
```

---

## WF-13 — QA Regeneration Loop

**Trigger:** `[WEBHOOK]` POST from WF-07 when verdict = "Regenerate"
**Trigger URL:** `/webhook/qa-regeneration`

**Scenario:** A message failed QA and needs regen. Routes back to WF-06 with QA feedback, max 3 attempts total. On 3rd failure, escalates to human.

---

```
1.  [WEBHOOK]  Receive { message_id, prospect_id, client_id }

2.  [AT]  Fetch Messages record → generation_attempt, qa_improvements

3.  [IF]  generation_attempt ≥ 3?
      YES → [AT] Update Messages: status = "FAILED"
            → [SLACK] #qa-review: "❌ 3 QA attempts failed — manual rewrite required.
               Message_id: {{message_id}}, Prospect: {{full_name}} at {{company_name}}.
               Last feedback: {{qa_improvements}}"
            → STOP

4.  [SET]  next_attempt = generation_attempt + 1

5.  [AT]  Update Messages: generation_attempt = next_attempt, status = "DRAFT"

6.  [HTTP]  POST to WF-06 (Copy Generation)
      Body: { prospect_id, client_id, cadence_day: message.cadence_day,
              channel: message.channel, generation_attempt: next_attempt,
              qa_improvements: message.qa_improvements }
```

---

## WF-14 — Unsubscribe Handler

**Trigger:** `[WEBHOOK]` POST from Instantly unsubscribe webhook, WA opt-out keyword detection, or WF-08 classification = "Not_Interested"
**Trigger URL:** `/webhook/unsubscribe`

**SLA: < 5 minutes end-to-end**

**Scenario:** A prospect has opted out. All active sends must be cancelled, registry permanently blocked, and compliance record created — in under 5 minutes.

---

```
1.  [WEBHOOK]  Receive unsubscribe event
      Payload: { email OR phone, channel, opt_out_reason, timestamp }

2.  [AT]  Look up Prospects by email / phone → fetch prospect_id, client_id

3.  [AT]  Update Prospects: sequence_status = "UNSUBSCRIBED", unsubscribed_at = NOW,
           unsubscribe_channel = channel

4.  [AT]  Fetch all Messages WHERE prospect_id = this prospect AND status = "APPROVED"
           → [AT] Batch update: status = "BLOCKED" (cancel all queued sends)

5.  [AT]  Find Master_Registry record by email
    → [AT] Update: permanent_block = true, permanent_block_reason = "Unsubscribe",
                    permanent_block_at = NOW

6.  [AT]  Create Compliance_Log record
      Fields: email, prospect_id, opt_out_type = "Unsubscribe", channel,
              timestamp, processed_within = (NOW - timestamp) in seconds

7.  [IF]  channel = "Email" AND Instantly list membership exists?
      YES → [HTTP]  POST to Instantly API: remove from all sequences + add to DNE list

8.  [IF]  channel = "WhatsApp"?
      YES → [HTTP]  POST to WA Business API: block contact

9.  [SLACK]  #unsubscribes: "🚫 {{email}} unsubscribed via {{channel}}.
              Permanent block applied. All sends cancelled."

    [ERROR]  Airtable registry update fails →
      [SLACK] #unsubscribes URGENT: "⚠️ REGISTRY UPDATE FAILED for unsubscribe:
              {{email}}. Manual block required immediately."
```

---

## WF-15 — Slack Alerting Router

**Trigger:** `[WEBHOOK]` POST from any other workflow
**Trigger URL:** `/webhook/slack-alert`

**Scenario:** Centralized Slack alert dispatcher. Routes messages to the correct channel with the correct format and priority emoji.

---

```
1.  [WEBHOOK]  Receive alert
      Payload: { alert_type, message, metadata }
      alert_type ∈: "registry_block", "hot_lead", "qa_review", "escalation",
                    "system_error", "unsubscribe", "campaign_complete"

2.  [SET]  Route map:
      registry_block    → channel: #registry-blocks,  emoji: 🛡️
      hot_lead          → channel: #hot-leads,         emoji: 🔥
      qa_review         → channel: #qa-review,         emoji: 👀
      escalation        → channel: #escalations,       emoji: 🔥 (urgent)
      system_error      → channel: #system-errors,     emoji: ⚠️
      unsubscribe       → channel: #unsubscribes,       emoji: 🚫
      campaign_complete → channel: #new-clients,        emoji: ✅

3.  [SLACK]  POST formatted message to resolved channel
      Format: "{{emoji}} {{message}}\n{{metadata keys as key: value lines}}"

4.  [IF]  alert_type = "system_error" AND metadata.severity = "Critical"?
      YES → [SLACK]  ALSO post to #urgent (or DM ops lead)

    [ERROR]  Slack POST fails → write to n8n execution log; no retry (alert is secondary)
```

---

## WF-16 — Monthly Collision Report

**Trigger:** `[CRON]` 1st of every month at 09:00 GST
**No webhook required**

**Scenario:** Generates a monthly market saturation report showing registry utilization by category, upcoming cooling expirations, and permanent block counts.

---

```
1.  [CRON]  Fire 1st of month, 09:00 GST

2.  [AT]  Fetch Master_Registry records WHERE:
          created_at >= first day of last month
          AND created_at < first day of this month

3.  [CODE]  Aggregate by industry_category:
      - total_prospects, total_blocked, total_permanent, cooling_count,
        cooling_expiring_next_30d

4.  [AT]  Fetch Clients → build client-category map

5.  [CODE]  Detect saturation: categories where
            (total_blocked / total_prospects) > 0.3 → flag as "High Saturation"

6.  [CODE]  Format report:
      # Monthly Registry Collision Report — {{MONTH YYYY}}

      ## Summary
      Total prospects processed: N
      Registry blocks: N (N%)
      Permanent blocks: N

      ## By Category
      | Category | Total | Blocked | Permanent | Cooling | Saturation |
      | ... |

      ## Cooling Expiring Next 30 Days
      List of categories + count

      ## High Saturation Categories
      List with recommendation (e.g., "Widen geography for Logistics — UAE")

7.  [SLACK]  #new-clients: Post full report as Slack message block

8.  [AT]  Create Monthly_Reports record
      Fields: month, report_text, generated_at = NOW

    [ERROR]  Airtable fetch fails → [SLACK] #system-errors: "WF-16 monthly report failed"
```

---

## Cross-Workflow Data Flow Summary

```
Clay Webhook
    │
    ▼
WF-01 (Intake + Registry)
    │── WF-10 (Registry Check) ──► BLOCKED
    │
    ▼
WF-03 (Demand Signal — Product only)
    │
    ▼
WF-04 (Research)
    │── < 60 confidence ──► BLOCKED
    │
    ▼
WF-05 (Strategy)
    │
    ▼
WF-06 (Copy Gen) ◄─────────────────────── WF-13 (Regen Loop)
    │                                               ▲
    ▼                                               │
WF-07 (QA) ──────────────────────────────── Regenerate verdict
    │── Auto Approve
    │── Human Review (Slack)
    │
    ▼
WF-11 (Cadence Scheduler) [CRON every 15 min]
    │── Send Email → Instantly
    │── Send WA → WA Business API
    │── Send LinkedIn → LinkedIn API / Manual
    │
    ▼ (engagement event hits webhook)
WF-12 (Score Updater)
    │── score ≥ 80
    │
    ▼
WF-09 (Dossier + Delivery)

      ┌────────────────────────┐
      │ Inbound Reply Webhook  │
      └────────────┬───────────┘
                   ▼
             WF-08 (Conversation AI)
              │── Not_Interested → WF-14 (Unsubscribe)
              │── Qualified reply → WF-12 delta
              │── Escalate → WF-15 (Slack)

All alerts → WF-15 (Slack Router)
Monthly    → WF-16 (Collision Report)
```

---

## Timing Reference

| Workflow | SLA / Cadence |
|---|---|
| WF-01 Intake | < 60s from Clay webhook |
| WF-03 Signal | < 45s |
| WF-04 Research | < 90s (Perplexity + Claude) |
| WF-05 Strategy | < 45s |
| WF-06 Copy Gen | < 60s per message |
| WF-07 QA | < 30s |
| WF-08 Reply Handler | < 90s from inbound |
| WF-09 Dossier | < 120s |
| WF-11 Scheduler | Every 15 min; 08:00–20:00 GST Mon–Sat |
| WF-12 Score Update | < 20s from engagement event |
| WF-14 Unsubscribe | **< 5 minutes end-to-end (compliance SLA)** |

---

*Salescrew Workflow Orchestration v1.0 — n8n Implementation Layer — March 2026*
*Derived from WorkflowContracts v1.0, StateMachine v1.0, AgentSpec v1.0*
