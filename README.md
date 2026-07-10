# LeadSync AI — Smart CRM CSV Importer

LeadSync AI is an AI-powered CSV lead importer that enables users to upload lead spreadsheets in arbitrary layouts and formats, map the columns dynamically to a structured CRM lead schema using OpenAI, and output verified lead details.

---

## 🚀 Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend (API)**: Next.js API Routes (Serverless backend handlers)
- **AI Engine**: OpenAI API (`gpt-4o-mini`)
- **JSON Parsing**: PapaParse (Client-side)

---

## 📁 Folder Structure

```
ai-csv-importer/
├── public/                 # Static assets
├── src/
│   ├── app/                # Next.js App Router root
│   │   ├── api/
│   │   │   ├── health/
│   │   │   │   └── route.ts  # Health check endpoint
│   │   │   └── import/
│   │   │       └── route.ts  # Importer API endpoint (AI + Fallback)
│   │   ├── globals.css     # Global stylesheets and system font fallbacks
│   │   ├── layout.tsx      # App wrapper layout
│   │   └── page.tsx        # Dashboard interface (Upload / Preview / Map)
│   ├── components/         # Reusable React components
│   │   ├── CsvUpload.tsx       # Drag-and-drop CSV parser
│   │   ├── CsvPreviewTable.tsx # Sticky preview list
│   │   └── ImportResults.tsx   # Success stats and skipped logs tabs
│   ├── types/
│   │   └── crm.ts          # TypeScript schemas and CRM type definitions
│   └── utils/              # Helper functions
├── .env.example            # Environment template file
├── next.config.ts          # Next.js bundler config
├── tailwind.config.ts      # Tailwind CSS styling config
└── tsconfig.json           # TypeScript compilation config
```

---

## 📋 CRM Schema & Validation Rules

The AI CSV Importer maps raw CSV headers and cells into the following fixed CRM fields:

| Field Name | Type | Description / Rules |
| :--- | :--- | :--- |
| `created_at` | Date/String | Must be parseable by JavaScript's `new Date()` |
| `name` | String | Lead's full name |
| `email` | String | Principal email address (1st email parsed) |
| `country_code` | String | Mobile country code (e.g., `+91`, `+1`) |
| `mobile_without_country_code` | String | Clean mobile number without country prefix |
| `company` | String | Company or workplace name |
| `city` | String | City name |
| `state` | String | State/Province name |
| `country` | String | Country name |
| `lead_owner` | String | Associated CRM Lead Owner |
| `crm_status` | Enum | Must be exactly one of: `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE` |
| `crm_note` | String | Notes. Extra emails/numbers must be appended here. |
| `data_source` | Enum | Must be one of: `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots` (Leave blank if unsure) |
| `possession_time` | String | Possession timeline details |
| `description` | String | General description |

### 🛑 Parsing & Validation Constraints:
1. **Required Fields**: Skip any record that has **neither** an email nor a mobile number (row is moved to the "Skipped" list with a reason). A row with *only* a phone number is kept.
2. **Duplication/Extras**: If multiple emails or phone numbers exist in a row, map the first one to the respective column, and append additional ones to `crm_note`.
3. **Data Source Mapping**: If the data or property description contains matching project keywords (e.g. "Meridian Tower" or "Eden Park"), map it to the respective `data_source` enum value. Otherwise, leave it blank.

---

## ⚙️ Smart Heuristic Fallback (Known Limitations/Features)
In case the OpenAI API returns a `429 Quota Exceeded` error (e.g., if the user's API key lacks credit balance), **LeadSync AI** will automatically trigger its built-in **Local Heuristic Mapping Fallback**. 
This fallback uses advanced rule-based matching to:
- Scan columns for email strings, numeric mobile digit sequences, and name headers.
- Extract `data_source` values based on keyword occurrences.
- Parse custom date formats (like `05/03/2026` or `2026-05-01`).
This allows you to test the entire application workflow successfully even without active OpenAI credits!

---

## 🛠️ Setup Instructions

### 1. Prerequisites
Ensure you have **Node.js** (v18.x or higher) and **npm** (v9.x or higher) installed.

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables Configuration
Copy the `.env.example` template to a new `.env` file:
```bash
cp .env.example .env
```
Open `.env` and enter your OpenAI API key:
```env
OPENAI_API_KEY=your_actual_openai_key_here
```

### 4. Running the Development Server
Start the Next.js local development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 How to Test

### 1. Verification of Backend Health
Send a GET request to `http://localhost:3000/api/health` to confirm server startup.

### 2. Testing Edge Cases (test-edge-cases.csv)
You can upload the provided `test-edge-cases.csv` file located in the project root:

**Input CSV Data:**
```csv
Name,Email,Phone,City,Signup Date,Property
Amit Kumar,amit@test.com,9876500001,Chennai,2026-05-01,Meridian Tower 2BHK ready to move
Priya Sharma,,9876500002,Hyderabad,2026-05-02,Random unmatched location
Ravi Gupta,ravi@test.com,,Kolkata,05/03/2026,Eden Park villa
```

**Expected Mapped JSON Output:**
```json
{
  "success": true,
  "imported": [
    {
      "created_at": "2026-05-01T00:00:00.000Z",
      "name": "Amit Kumar",
      "email": "amit@test.com",
      "country_code": "+91",
      "mobile_without_country_code": "9876500001",
      "company": "",
      "city": "Chennai",
      "crm_status": "GOOD_LEAD_FOLLOW_UP",
      "crm_note": "Meridian Tower 2BHK ready to move;",
      "data_source": "meridian_tower",
      ...
    },
    {
      "created_at": "2026-05-02T00:00:00.000Z",
      "name": "Priya Sharma",
      "email": "",
      "country_code": "+91",
      "mobile_without_country_code": "9876500002",
      "company": "",
      "city": "Hyderabad",
      "crm_status": "GOOD_LEAD_FOLLOW_UP",
      "crm_note": "Random unmatched location;",
      "data_source": "",
      ...
    },
    {
      "created_at": "2026-05-02T18:30:00.000Z",
      "name": "Ravi Gupta",
      "email": "ravi@test.com",
      "country_code": "+91",
      "mobile_without_country_code": "",
      "company": "",
      "city": "Kolkata",
      "crm_status": "GOOD_LEAD_FOLLOW_UP",
      "crm_note": "Eden Park villa;",
      "data_source": "eden_park",
      ...
    }
  ]
}
```
Notice that:
- **Priya Sharma** is imported successfully even without an email because her phone number is present. Her `data_source` maps to `""` (blank) as no property matches allowed sources.
- **Ravi Gupta**'s date `05/03/2026` is parsed correctly as an ISO string.
- **Amit Kumar** and **Ravi Gupta** correctly map data sources based on the property description.
