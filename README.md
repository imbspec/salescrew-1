# Salescrew AI — Multi-Agent Outreach System

> AI-powered B2B sales outreach platform with autonomous research, personalized copywriting, quality assurance, and intelligent lead scoring.

## Architecture Overview

```
CSV/API → WF-01 Intake → WF-02 ICP Fit → WF-03 Research → WF-04 LinkedIn
                                              ↓
                                    WF-05 Copy + QA → Instantly / HeyReach / BSP
                                              ↓
                                    WF-06 Reply Handler ←── Inbound Replies
                                              ↓
                                    WF-07 DICE/PRISM Scoring → Hot Lead Alerts
```

## Project Structure

```
salescrew-intro/
├── AgentSpec.md                        # Full agent specification
├── SystemArchitecture.md               # Technical architecture
├── WorkflowContracts.md                # Detailed workflow I/O contracts
├── n8n-workflows/
│   ├── WF-01_prospect_intake_registry.json   # Prospect intake + deduplication
│   ├── WF-02_client_onboarding_icp.json      # Client onboarding + ICP scoring
│   ├── WF-03_company_research_agentic.json   # Perplexity + Claude research
│   ├── WF-04_linkedin_scraping.json          # HeyReach profile scraping
│   ├── WF-05_cold_outreach_generation.json   # Copy generation + QA agent
│   ├── WF-06_reply_handler_conversation.json # (legacy PoC) inbound reply classification
│   ├── WF-07_lead_scoring_dice.json          # (legacy PoC) engagement scoring
│   ├── WF-08_conversation_ai_reply_handler.json      # Agent 8 reply handling (Replies tab + unsubscribe routing)
│   ├── WF-09_handoff_dossier_client_delivery.json    # Agent 9 dossier + Leads tab write + Slack alert
│   ├── WF-11_cadence_scheduler.json                  # Cron cadence scheduler (PoC send simulation)
│   ├── WF-13_qa_regeneration_loop.json               # QA regeneration loop (calls WF-05 PoC)
│   └── WF-16_monthly_collision_report.json           # Monthly collision report (Slack + Monthly_Reports)
├── monitoring-app/
│   ├── server.js                         # Lightweight dashboard (reads Google Sheets)
│   ├── package.json
│   └── .env.example
├── supabase/
│   └── schema.sql                      # PostgreSQL schema (6 tables)
└── README.md
```

## Quick Start

### 1. Prerequisites
- [n8n](https://n8n.io) (self-hosted or cloud) — v1.20+
- [Supabase](https://supabase.com) project (optional for v1 — Google Sheets works as primary store)
- API keys: Claude (Anthropic), Perplexity, HeyReach, Instantly, Slack

### 2. Import n8n Workflows
1. Open your n8n instance
2. Go to **Settings → Import Workflow**
3. Import each JSON file from `n8n-workflows/` in order (WF-01 through WF-07)
4. Configure credentials:
   - **HTTP Header Auth** for Claude API (`x-api-key` header)
   - **HTTP Header Auth** for Perplexity API
   - **Google Sheets OAuth2** for spreadsheet access
   - **Slack OAuth2** for alert channels
   - **HTTP Header Auth** for HeyReach API

### 3. Environment Variables
Set these in your n8n instance:

| Variable | Description |
|----------|-------------|
| `CLAUDE_API_KEY` | Anthropic API key |
| `PERPLEXITY_API_KEY` | Perplexity API key |
| `GSHEET_SPREADSHEET_ID` | Google Sheets spreadsheet ID |
| `HEYREACH_API_URL` | HeyReach API base URL |
| `INSTANTLY_API_KEY` | Instantly API key |

### 4. Set Up Google Sheets
Create a spreadsheet with these tabs:
- **Clients** — client profiles and ICP definitions
- **Prospects** — all prospect data, research, scoring
- **Messages** — outbound/inbound message log
- **Campaigns** — campaign tracking
- **Error_Log** — error audit trail

### 5. Set Up Supabase (Optional)
```bash
# Apply the schema to your Supabase project
psql "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres" < supabase/schema.sql
```

## Workflow Summary

| WF | Name | Trigger | Key Integrations |
|----|------|---------|-----------------|
| 01 | Prospect Intake | Webhook | Google Sheets, CSV parse |
| 02 | Client Onboarding | Webhook | Claude (ICP scoring), Google Sheets |
| 03 | Company Research | Webhook | Perplexity, Claude, Slack |
| 04 | LinkedIn Scraping | Webhook | HeyReach, Google Sheets |
| 05 | Outreach Generation | Webhook | Claude ×2 (copy + QA), Slack |
| 06 | Reply Handler | Webhook | Claude (conversation), Slack |
| 07 | Lead Scoring | Webhook | Google Sheets, Slack |

## Scoring Models

### DICE (Service Clients)
- **D**emand fit (company match)
- **I**ntent signals (engagement)
- **C**ontact title match
- **E**ngagement velocity

### PRISM (Product Clients)
- **P**roduct-market fit
- **R**ecency signals
- **I**ntent level
- **S**ocial proof
- **M**arket timing

**Handoff threshold: DICE/PRISM ≥ 80**

## Claude Agent Roles

| Agent | Used In | Purpose |
|-------|---------|---------|
| ICP Scorer | WF-02 | Score prospect fit against client ICP |
| Research Intelligence | WF-03 | Generate structured Research Briefs |
| Copy Generation | WF-05 | Write personalized outreach per channel |
| QA Evaluation | WF-05 | Score/approve/reject generated copy |
| Conversation AI | WF-06 | Classify replies and draft responses |

## Status

This is a **proof-of-concept** implementation. For production use:
- [ ] Migrate from Google Sheets to Supabase
- [ ] Add proper credential management
- [ ] Implement rate limiting for API calls
- [ ] Set up monitoring and alerting
- [x] Add WF-08 / WF-09 / WF-11 / WF-13 / WF-16 workflow exports (Google Sheets-backed PoC)
- [x] Add simple monitoring dashboard (`monitoring-app/`)
