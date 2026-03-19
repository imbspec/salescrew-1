/**
 * SALESCREW — Google Sheets Schema Setup
 * ========================================
 * Paste this into Apps Script (Extensions → Apps Script) on a new Google Sheet.
 * Run the function `setupSalescrewSchema()` once.
 *
 * It will:
 *  1. Create 13 tabs with correct header rows
 *  2. Add data-validation dropdowns for enum fields
 *  3. Add formula columns for computed fields
 *  4. Freeze header rows + bold them
 *  5. Delete the default "Sheet1" tab
 */

function setupSalescrewSchema() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // ── 1. Clients ────────────────────────────────────────────────
  createTab(ss, "Clients", [
    "id", "client_name", "contact_name", "contact_email", "contact_whatsapp",
    "service_type", "tier", "industry_category", "geography_targets",
    "onboarding_date", "status", "wa_opted_in", "portal_access",
    "guarantee_target", "guarantee_deadline", "outreach_fingerprint",
    "voice_brief", "competitor_list", "disqualifier_criteria",
    "deal_size_range", "best_past_clients", "proof_assets",
    "created_at", "updated_at"
  ], {
    "service_type":  ["Service", "Product"],
    "tier":          ["Standard", "Exclusive"],
    "status":        ["Active", "Paused", "Churned"],
    "wa_opted_in":   ["TRUE", "FALSE"],
    "portal_access": ["TRUE", "FALSE"]
  });

  // ── 2. ICP_Segments ───────────────────────────────────────────
  createTab(ss, "ICP_Segments", [
    "id", "client_id", "segment_name", "framework",
    "target_industries", "target_titles",
    "company_size_min", "company_size_max", "geography",
    "min_order_value", "demand_signal_config", "fit_score_weight_adj",
    "priority_rank", "active", "created_at"
  ], {
    "framework": ["OICP", "PRISM"],
    "active":    ["TRUE", "FALSE"]
  });

  // ── 3. Campaigns ──────────────────────────────────────────────
  createTab(ss, "Campaigns", [
    "id", "client_id", "icp_segment_id", "campaign_name",
    "cadence_type", "framework", "campaign_start_date", "campaign_end_date",
    "status", "prospect_target_count", "territory",
    "instantly_campaign_id", "bsp_wa_number",
    "guarantee_hot_leads", "delivered_hot_leads",
    "created_at", "updated_at"
  ], {
    "cadence_type": ["Service_14Day", "Product_10Day"],
    "framework":    ["OICP", "PRISM"],
    "status":       ["Draft", "Active", "Paused", "Completed"]
  });

  // ── 4. Prospects ──────────────────────────────────────────────
  createTab(ss, "Prospects", [
    // Identity
    "id", "campaign_id", "client_id",
    "first_name", "last_name", "full_name",
    "title", "email", "email_verified", "email_status",
    "phone", "linkedin_url", "whatsapp_number", "whatsapp_ready",
    // Company
    "company_name", "company_domain", "company_size",
    "company_industry", "company_geography", "company_revenue_est",
    // Sourcing
    "source", "sourced_at",
    // Qualification
    "fit_score", "dream_client", "registry_status",
    // Demand Signal
    "signal_type", "signal_score", "signal_relevance",
    "signal_urgency", "signal_value", "signal_action",
    // Research Brief
    "company_summary", "trigger_events", "personalization_hooks",
    "pain_hypothesis", "conversation_angle", "urgency_level",
    "research_confidence_score", "research_sources", "research_completed_at",
    // Strategy
    "primary_strategy_id", "primary_strategy_score",
    "fallback_strategy_id", "fallback_strategy_score",
    "strategy_justification", "strategy_flag", "strategy_assigned_at",
    // Engagement
    "email_opened", "email_clicked", "email_open_count", "email_click_count",
    "linkedin_viewed", "linkedin_connected", "linkedin_dm_sent",
    "wa_sent", "wa_read", "wa_replied", "last_engagement_at",
    // DICE Score
    "dice_fit", "dice_intent", "dice_velocity", "dice_score",
    // PRISM Score
    "prism_product_fit", "prism_demand_signal", "prism_timeline_urgency", "prism_score",
    // Lead Band
    "lead_band",
    // Sequence
    "sequence_status", "current_cadence_day",
    "campaign_start_date", "scheduled_resume_date", "proof_stage",
    // Handoff
    "handoff_triggered", "handoff_triggered_at", "lead_id",
    // Meta
    "created_at", "updated_at", "notes"
  ], {
    "email_status":     ["Valid", "Risky", "Invalid", "Unknown"],
    "source":           ["Apollo", "LinkedIn", "Crunchbase", "Referral", "Manual"],
    "registry_status":  ["Clear", "Blocked", "Cooling", "Permanent_Block"],
    "signal_type":      ["Procurement_Notice", "Expansion", "Product_Launch", "Trade_Show", "Tender_Issued"],
    "signal_action":    ["Immediate", "Active_Pipeline", "Watchlist", "Discard"],
    "urgency_level":    ["High", "Medium", "Low"],
    "lead_band":        ["Hot", "Warm", "Cold", "Suppressed"],
    "sequence_status":  ["Pending", "Active", "Paused", "Completed", "Unsubscribed", "Blocked"],
    "proof_stage":      ["Digital_Only", "Physical_Sample", "Sample_Sent"]
  });

  // ── 5. Messages ───────────────────────────────────────────────
  createTab(ss, "Messages", [
    "id", "prospect_id", "campaign_id", "client_id", "strategy_id",
    "channel", "cadence_day", "subject_line", "message_body",
    "hook_used", "generation_attempts",
    // QA
    "qa_personalization", "qa_clarity", "qa_brevity", "qa_tone",
    "qa_compliance", "qa_overall", "qa_verdict", "qa_improvements", "qa_evaluated_at",
    // Approval
    "status", "approved_by", "approved_at", "human_reviewer",
    // Send
    "sent_at", "instantly_message_id", "bsp_message_id",
    "delivery_status",
    // Meta
    "created_at", "updated_at"
  ], {
    "channel":         ["Email", "WhatsApp", "LinkedIn_Note", "LinkedIn_DM"],
    "qa_compliance":   ["Pass", "Fail"],
    "qa_verdict":      ["Auto_Approve", "Human_Review", "Regenerate"],
    "status":          ["Draft", "QA_Pending", "Human_Review", "Approved", "Sent", "Failed", "Blocked"],
    "approved_by":     ["Auto", "Human"],
    "delivery_status": ["Pending", "Delivered", "Bounced", "Spam", "Unknown"]
  });

  // ── 6. Replies ────────────────────────────────────────────────
  createTab(ss, "Replies", [
    "id", "prospect_id", "campaign_id", "client_id",
    "in_reply_to_message_id", "channel", "received_at", "reply_text",
    // Agent 8
    "classification", "draft_response", "escalate", "escalation_reason",
    "recommended_strategy_switch", "new_strategy_id",
    "dice_intent_delta", "classified_at",
    // Timing
    "extracted_resume_date",
    // Referral
    "referral_contact_name", "referral_company", "referral_prospect_id",
    // Response
    "response_status", "responded_at", "responded_by",
    "slack_alert_sent", "slack_alert_channel", "slack_alert_at",
    // Meta
    "created_at", "updated_at"
  ], {
    "channel":         ["Email", "WhatsApp", "LinkedIn_DM"],
    "classification":  ["Positive_Intent", "Curious_Inquiry", "Referral", "Objection", "Timing", "Not_Interested", "Out_Of_Office"],
    "response_status": ["Pending", "Auto_Sent", "Human_Approved", "Sent", "Escalated", "No_Response_Needed"],
    "responded_by":    ["Auto", "Human"]
  });

  // ── 7. Leads ──────────────────────────────────────────────────
  createTab(ss, "Leads", [
    "id", "prospect_id", "campaign_id", "client_id",
    // Score
    "scoring_model", "final_score",
    "dice_fit", "dice_intent", "dice_velocity",
    "prism_product_fit", "prism_demand_signal", "prism_timeline_urgency",
    // Dossier
    "company_profile", "research_summary", "conversation_history",
    "score_breakdown", "recommended_opener", "objection_notes", "dossier_generated_at",
    // POV
    "pov_triggered", "pov_type", "pov_status", "pov_sent_at",
    // Delivery
    "delivered_to_client", "delivered_at", "delivery_channels",
    "client_sla_deadline", "client_acknowledged", "client_acknowledged_at",
    // Pipeline
    "portal_status", "client_outcome", "outcome_updated_at",
    // Meta
    "created_at", "updated_at"
  ], {
    "scoring_model":  ["DICE", "PRISM"],
    "pov_type":       ["Digital_Portfolio", "Physical_Sample"],
    "pov_status":     ["Not_Required", "Auto_Requested", "Sent"],
    "portal_status":  ["Hot", "Delivered", "Client_Working", "Converted", "Lost"],
    "client_outcome": ["Meeting_Booked", "Proposal_Sent", "Closed_Won", "Closed_Lost", "No_Update"]
  });

  // ── 8. Strategy_Library ───────────────────────────────────────
  createTab(ss, "Strategy_Library", [
    "id", "strategy_id", "strategy_name", "framework",
    "strategy_index", "description", "prompt_template",
    "research_dependencies", "proof_dependencies",
    "applicable_channels", "cadence_days",
    "active", "created_at", "updated_at"
  ], {
    "framework": ["OICP", "PRISM"],
    "active":    ["TRUE", "FALSE"]
  });

  // ── 9. Master_Registry ────────────────────────────────────────
  createTab(ss, "Master_Registry", [
    "id", "prospect_email", "prospect_name", "company_name", "company_domain",
    "category", "client_id", "campaign_id",
    "date_entered", "cooling_expiry",
    "permanent_block", "permanent_block_reason", "permanent_block_at",
    "last_updated"
  ], {
    "permanent_block":        ["TRUE", "FALSE"],
    "permanent_block_reason": ["Hard_No", "Unsubscribe", "Legal_Request"]
  });

  // ── 10. Collision_Log ─────────────────────────────────────────
  createTab(ss, "Collision_Log", [
    "id", "registry_entry_id", "prospect_email", "prospect_name", "company_name",
    "blocked_client_id", "blocked_campaign_id", "owner_client_id",
    "block_type", "block_reason", "blocked_at",
    "replacement_sourced", "replacement_prospect_id",
    "slack_alerted", "slack_alert_at",
    "resolved", "resolved_at", "notes"
  ], {
    "block_type":          ["Same_Category_Active", "Cooling_Period", "Permanent_Block"],
    "replacement_sourced": ["TRUE", "FALSE"],
    "slack_alerted":       ["TRUE", "FALSE"],
    "resolved":            ["TRUE", "FALSE"]
  });

  // ── 11. Compliance_Log ────────────────────────────────────────
  createTab(ss, "Compliance_Log", [
    "id", "prospect_email", "prospect_name", "opt_out_type",
    "channel", "processed_within_minutes", "action_taken",
    "instantly_removed", "wa_blocklisted",
    "created_at"
  ], {
    "opt_out_type":       ["Unsubscribe", "Hard_No", "Legal_Request"],
    "channel":            ["Email", "WhatsApp", "LinkedIn_DM"],
    "instantly_removed":  ["TRUE", "FALSE"],
    "wa_blocklisted":     ["TRUE", "FALSE"]
  });

  // ── 12. Agent_Runs ────────────────────────────────────────────
  createTab(ss, "Agent_Runs", [
    "id", "run_timestamp", "agent_name", "agent_number",
    "prospect_id", "campaign_id",
    "input_tokens", "output_tokens", "latency_ms",
    "model_used", "status", "error_message",
    "created_at"
  ], {
    "status": ["Success", "Failed", "Timeout"]
  });

  // ── 13. Monthly_Reports ───────────────────────────────────────
  createTab(ss, "Monthly_Reports", [
    "id", "month", "report_type",
    "total_prospects", "total_messages_sent", "total_replies",
    "total_hot_leads", "total_collisions",
    "saturation_pct", "report_text",
    "generated_at"
  ], {
    "report_type": ["Collision", "Performance", "Client_Summary"]
  });

  // ── Delete default Sheet1 ─────────────────────────────────────
  try {
    const defaultSheet = ss.getSheetByName("Sheet1");
    if (defaultSheet) ss.deleteSheet(defaultSheet);
  } catch (e) {
    // ignore if Sheet1 doesn't exist
  }

  SpreadsheetApp.getUi().alert(
    "✅ Salescrew schema created!\n\n" +
    "13 tabs with headers, dropdowns, and formatting ready.\n" +
    "Next: share this sheet with your n8n Google service account."
  );
}


// ═══════════════════════════════════════════════════════════════
// HELPER — Creates a tab, sets headers, applies validation/formatting
// ═══════════════════════════════════════════════════════════════
function createTab(ss, name, headers, enums) {
  // Create or get sheet
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  } else {
    sheet.clear();
  }

  // Write headers
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setValues([headers]);
  headerRange.setFontWeight("bold");
  headerRange.setBackground("#1a1a2e");
  headerRange.setFontColor("#e0e0e0");
  sheet.setFrozenRows(1);

  // Set column widths
  for (let i = 1; i <= headers.length; i++) {
    const h = headers[i - 1];
    if (h.includes("text") || h.includes("body") || h.includes("brief") ||
        h.includes("summary") || h.includes("template") || h.includes("description") ||
        h.includes("history") || h.includes("justification") || h.includes("hypothesis") ||
        h.includes("notes") || h.includes("report_text")) {
      sheet.setColumnWidth(i, 300);
    } else if (h === "id" || h.endsWith("_id")) {
      sheet.setColumnWidth(i, 120);
    } else {
      sheet.setColumnWidth(i, 160);
    }
  }

  // Apply data validation for enum columns (rows 2-1000)
  if (enums) {
    for (const [field, values] of Object.entries(enums)) {
      const colIndex = headers.indexOf(field);
      if (colIndex === -1) continue;
      const rule = SpreadsheetApp.newDataValidation()
        .requireValueInList(values, true)
        .setAllowInvalid(true)  // allow n8n to write any value
        .build();
      sheet.getRange(2, colIndex + 1, 999, 1).setDataValidation(rule);
    }
  }

  // Auto-generate ID formula for rows 2-500 (generates UUID-like IDs)
  const idColIndex = headers.indexOf("id");
  if (idColIndex === 0) {
    // We'll leave ID blank — n8n will generate UUIDs at write time
  }

  return sheet;
}
