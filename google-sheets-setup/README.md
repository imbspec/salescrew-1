# Phase 1: Google Sheets Schema Setup

## Quick Start (5 minutes)

### Step 1 — Create a new Google Sheet
1. Go to [sheets.new](https://sheets.new)
2. Name it **`Salescrew_Production`**

### Step 2 — Open Apps Script
1. Menu → **Extensions** → **Apps Script**
2. Delete any existing code in `Code.gs`
3. Copy the entire contents of [`setup_schema.gs`](./setup_schema.gs) and paste it
4. Click **Save** (Ctrl/Cmd + S)

### Step 3 — Run the setup
1. Click the **Run** button (▶) at the top
2. First time: Google will ask for permissions — click **Review Permissions** → choose your account → **Allow**
3. Wait ~10 seconds. You'll see a popup: **"✅ Salescrew schema created!"**

### Step 4 — Verify
You should now see **13 tabs** at the bottom of the sheet:

| # | Tab Name | Purpose |
|---|----------|---------|
| 1 | Clients | Client records |
| 2 | ICP_Segments | 3-5 ICPs per client |
| 3 | Campaigns | Campaign configurations |
| 4 | Prospects | Core operational table (80+ columns) |
| 5 | Messages | Outreach messages + QA scores |
| 6 | Replies | Inbound replies + Agent 8 classification |
| 7 | Leads | Qualified leads + dossier |
| 8 | Strategy_Library | 24 pre-seeded strategies |
| 9 | Master_Registry | Global dedup registry |
| 10 | Collision_Log | Registry block audit log |
| 11 | Compliance_Log | Unsubscribe/opt-out tracking |
| 12 | Agent_Runs | AI agent execution logs |
| 13 | Monthly_Reports | Monthly reporting data |

Each tab has:
- ✅ Bold header row (frozen)
- ✅ Dropdown validation on all enum columns
- ✅ Appropriate column widths

### Step 5 — Connect to n8n
1. In your Hostinger VPS n8n instance, go to **Credentials** → **Add Credential** → **Google Sheets API**
2. Choose **OAuth2** or **Service Account** (Service Account is recommended for automation)
3. For Service Account:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a project (or use existing)
   - Enable **Google Sheets API** and **Google Drive API**
   - Create a **Service Account** → download the JSON key file
   - Share the Google Sheet with the service account email (e.g. `salescrew@your-project.iam.gserviceaccount.com`) as **Editor**
   - Upload the JSON key in n8n credentials

### Step 6 — Seed Strategy_Library
After running the script, run `seedStrategyLibrary()` from Apps Script separately (see `seed_strategies.gs`) to populate the 24 strategies.

---

## What's Next?
Once you confirm the sheet is set up correctly, we move to **Phase 2: n8n Core Infrastructure Workflows** — starting with WF-10 (Registry Check Gate).
