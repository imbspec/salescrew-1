-- ============================================================================
-- SALESCREW AI — Supabase Schema Definition
-- Version: 1.0 (PoC)
-- Description: Core tables for the Salescrew multi-agent outreach system
--
-- NOTE: This schema mirrors the Google Sheets data model described in
-- WorkflowContracts.md. For v1, Google Sheets is the primary store.
-- This Supabase schema is for future migration when volume exceeds
-- Sheets API limits (~5 QPS).
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- Fuzzy text search

-- ============================================================================
-- 1. CLIENTS TABLE
-- Corresponds to: Sheets → Clients tab
-- ============================================================================
CREATE TABLE IF NOT EXISTS clients (
  client_id         TEXT PRIMARY KEY DEFAULT 'C-' || extract(epoch from now())::int || '-' || substr(md5(random()::text), 1, 5),
  client_name       TEXT NOT NULL,
  service_type      TEXT NOT NULL CHECK (service_type IN ('Service', 'Product')),
  industry_category TEXT NOT NULL,
  tier              TEXT NOT NULL DEFAULT 'Standard' CHECK (tier IN ('Standard', 'Exclusive')),
  geography_targets TEXT[] DEFAULT '{}',
  best_past_clients TEXT DEFAULT '',
  deal_size_range   TEXT DEFAULT '',
  target_titles     TEXT[] DEFAULT '{}',
  target_industries TEXT[] DEFAULT '{}',
  company_size_range TEXT DEFAULT '',
  disqualifier_criteria TEXT DEFAULT '',
  proof_assets      TEXT[] DEFAULT '{}',
  voice_brief       TEXT DEFAULT '',
  competitor_list   TEXT[] DEFAULT '{}',
  outreach_fingerprint JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_service_type ON clients(service_type);
CREATE INDEX idx_clients_tier ON clients(tier);

-- ============================================================================
-- 2. PROSPECTS TABLE
-- Corresponds to: Sheets → Prospects tab
-- ============================================================================
CREATE TABLE IF NOT EXISTS prospects (
  prospect_id       TEXT PRIMARY KEY DEFAULT 'P-' || extract(epoch from now())::int || '-' || substr(md5(random()::text), 1, 5),
  client_id         TEXT NOT NULL REFERENCES clients(client_id),
  full_name         TEXT NOT NULL,
  title             TEXT DEFAULT '',
  company_name      TEXT NOT NULL,
  company_domain    TEXT DEFAULT '',
  email             TEXT DEFAULT '',
  phone             TEXT DEFAULT '',
  linkedin_url      TEXT DEFAULT '',
  industry          TEXT DEFAULT '',
  geography         TEXT DEFAULT '',
  company_size      TEXT DEFAULT '',
  source            TEXT DEFAULT 'CSV' CHECK (source IN ('CSV', 'API', 'Manual', 'LinkedIn', 'Enriched')),

  -- Fit scoring
  fit_score         INTEGER DEFAULT 0 CHECK (fit_score >= 0 AND fit_score <= 100),
  fit_breakdown     JSONB DEFAULT '{}',  -- {title_match, industry_match, geo_match, size_match}
  signal_action     TEXT CHECK (signal_action IN ('Proceed', 'Enrich', 'Discard')),

  -- Research brief (populated by WF-03)
  company_summary       TEXT DEFAULT '',
  trigger_events        JSONB DEFAULT '[]',
  personalization_hooks JSONB DEFAULT '[]',
  pain_hypothesis       TEXT DEFAULT '',
  conversation_angle    TEXT DEFAULT '',
  urgency_level         TEXT DEFAULT 'Low' CHECK (urgency_level IN ('High', 'Medium', 'Low')),
  research_confidence_score INTEGER DEFAULT 0,
  research_sources      JSONB DEFAULT '[]',
  research_completed_at TIMESTAMPTZ,

  -- LinkedIn profile data (populated by WF-04)
  linkedin_headline     TEXT DEFAULT '',
  linkedin_location     TEXT DEFAULT '',
  linkedin_connections  INTEGER DEFAULT 0,
  linkedin_about        TEXT DEFAULT '',
  linkedin_experience   JSONB DEFAULT '[]',
  linkedin_recent_posts JSONB DEFAULT '[]',
  linkedin_skills       JSONB DEFAULT '[]',
  linkedin_scraped_at   TIMESTAMPTZ,
  connection_status     TEXT DEFAULT 'Not_Connected',

  -- DICE scoring (Service clients — WF-07)
  dice_company_fit   INTEGER DEFAULT 0,
  dice_title_match   INTEGER DEFAULT 0,
  dice_intent        INTEGER DEFAULT 0,
  dice_velocity      INTEGER DEFAULT 0,
  dice_score         INTEGER DEFAULT 0 CHECK (dice_score >= 0 AND dice_score <= 100),

  -- PRISM scoring (Product clients — WF-07)
  prism_market_timing INTEGER DEFAULT 0,
  prism_social_proof  INTEGER DEFAULT 0,
  prism_score         INTEGER DEFAULT 0 CHECK (prism_score >= 0 AND prism_score <= 100),

  -- Engagement flags
  email_opened      BOOLEAN DEFAULT FALSE,
  email_clicked     BOOLEAN DEFAULT FALSE,
  linkedin_connected BOOLEAN DEFAULT FALSE,
  wa_read           BOOLEAN DEFAULT FALSE,
  replied_positive  BOOLEAN DEFAULT FALSE,
  meeting_booked    BOOLEAN DEFAULT FALSE,

  -- Sequence state
  sequence_status   TEXT DEFAULT 'New' CHECK (sequence_status IN (
    'New', 'Research_Pending', 'Strategy_Pending', 'Outreach_Ready',
    'In_Sequence', 'Replied', 'Meeting_Set', 'Handed_Off',
    'Unsubscribed', 'Blocked', 'Failed'
  )),
  blocked_reason    TEXT DEFAULT '',
  last_engagement_at TIMESTAMPTZ,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_prospects_client ON prospects(client_id);
CREATE INDEX idx_prospects_status ON prospects(sequence_status);
CREATE INDEX idx_prospects_dice ON prospects(dice_score DESC);
CREATE INDEX idx_prospects_prism ON prospects(prism_score DESC);
CREATE INDEX idx_prospects_email ON prospects(email);
CREATE INDEX idx_prospects_company ON prospects USING gin (company_name gin_trgm_ops);

-- ============================================================================
-- 3. CAMPAIGNS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS campaigns (
  campaign_id       TEXT PRIMARY KEY DEFAULT 'CAMP-' || extract(epoch from now())::int || '-' || substr(md5(random()::text), 1, 5),
  client_id         TEXT NOT NULL REFERENCES clients(client_id),
  campaign_name     TEXT NOT NULL,
  channel           TEXT NOT NULL CHECK (channel IN ('Email', 'WhatsApp', 'LinkedIn_Note', 'LinkedIn_DM', 'Multi')),
  status            TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Active', 'Paused', 'Complete')),
  cadence_days      INTEGER[] DEFAULT '{1, 3, 7, 14, 21}',
  strategy_id       TEXT DEFAULT '',
  instantly_campaign_id TEXT DEFAULT '',
  heyreach_campaign_id  TEXT DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_campaigns_client ON campaigns(client_id);
CREATE INDEX idx_campaigns_status ON campaigns(status);

-- ============================================================================
-- 4. MESSAGES TABLE
-- Corresponds to: Sheets → Messages tab
-- ============================================================================
CREATE TABLE IF NOT EXISTS messages (
  message_id        TEXT PRIMARY KEY DEFAULT 'MSG-' || extract(epoch from now())::int || '-' || substr(md5(random()::text), 1, 5),
  prospect_id       TEXT NOT NULL REFERENCES prospects(prospect_id),
  campaign_id       TEXT DEFAULT '' REFERENCES campaigns(campaign_id),
  strategy_id       TEXT DEFAULT '',
  channel           TEXT NOT NULL CHECK (channel IN ('Email', 'WhatsApp', 'LinkedIn_Note', 'LinkedIn_DM')),
  cadence_day       INTEGER DEFAULT 1,
  direction         TEXT NOT NULL DEFAULT 'Outbound' CHECK (direction IN ('Outbound', 'Inbound')),

  -- Content
  subject_line      TEXT,
  message_body      TEXT NOT NULL DEFAULT '',
  hook_used         TEXT DEFAULT '',

  -- QA scoring (populated by WF-05 QA Agent)
  qa_personalization INTEGER,
  qa_clarity         INTEGER,
  qa_brevity         INTEGER,
  qa_tone            INTEGER,
  qa_compliance      TEXT CHECK (qa_compliance IN ('Pass', 'Fail')),
  qa_overall         INTEGER,
  qa_verdict         TEXT CHECK (qa_verdict IN ('Auto_Approve', 'Human_Review', 'Regenerate')),
  qa_improvements    TEXT DEFAULT '',
  qa_evaluated_at    TIMESTAMPTZ,

  -- Reply handling (populated by WF-06)
  reply_classification TEXT CHECK (reply_classification IN (
    'Interested', 'Not_Interested', 'Detailed_Questions',
    'Meeting_Request', 'Auto_Reply', 'OOO', 'Unclear'
  )),
  reply_sentiment    TEXT CHECK (reply_sentiment IN ('Positive', 'Neutral', 'Negative')),

  -- Generation tracking
  generation_attempts INTEGER DEFAULT 1,
  status             TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN (
    'Draft', 'QA_Pending', 'Approved', 'Human_Review',
    'Regenerate', 'Sent', 'Delivered', 'Opened', 'Clicked',
    'Replied', 'Bounced', 'Failed', 'Received'
  )),

  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_prospect ON messages(prospect_id);
CREATE INDEX idx_messages_campaign ON messages(campaign_id);
CREATE INDEX idx_messages_status ON messages(status);
CREATE INDEX idx_messages_channel ON messages(channel);

-- ============================================================================
-- 5. ERROR LOG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS error_log (
  id                BIGSERIAL PRIMARY KEY,
  workflow          TEXT NOT NULL,
  error_message     TEXT NOT NULL,
  prospect_id       TEXT DEFAULT '',
  client_id         TEXT DEFAULT '',
  context           JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_errors_workflow ON error_log(workflow);
CREATE INDEX idx_errors_time ON error_log(created_at DESC);

-- ============================================================================
-- 6. ENGAGEMENT EVENTS TABLE (WF-07 audit trail)
-- ============================================================================
CREATE TABLE IF NOT EXISTS engagement_events (
  id                BIGSERIAL PRIMARY KEY,
  prospect_id       TEXT NOT NULL REFERENCES prospects(prospect_id),
  event_type        TEXT NOT NULL CHECK (event_type IN (
    'email_open', 'email_click', 'linkedin_connected',
    'wa_read', 'replied_interest', 'detailed_questions', 'meeting_booked'
  )),
  dice_intent_delta INTEGER NOT NULL DEFAULT 0,
  dice_velocity     INTEGER NOT NULL DEFAULT 0,
  event_timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  dedupe_key        TEXT UNIQUE  -- prospect_id + event_type + timestamp for idempotency
);

CREATE INDEX idx_events_prospect ON engagement_events(prospect_id);
CREATE INDEX idx_events_type ON engagement_events(event_type);
CREATE INDEX idx_events_time ON engagement_events(event_timestamp DESC);

-- ============================================================================
-- AUTO-UPDATE TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_clients_modtime
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_prospects_modtime
  BEFORE UPDATE ON prospects
  FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_campaigns_modtime
  BEFORE UPDATE ON campaigns
  FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_messages_modtime
  BEFORE UPDATE ON messages
  FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- ============================================================================
-- ROW LEVEL SECURITY (enable when ready)
-- ============================================================================
-- ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE prospects ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE error_log ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE engagement_events ENABLE ROW LEVEL SECURITY;
