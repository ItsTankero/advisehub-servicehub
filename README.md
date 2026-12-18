# AdviseHub: University Academic Advising & Support Request ServiceHub

**Course:** CSE5531 / CSE362c — Web Design Concepts (Fall 2026)  
**Institution:** Department of Computer Systems Engineering, MSA University  
**Instructor:** Dr. Ahmed Ayoub  

## Team Roster (Lecture Group B)
* **Student 1 (Team Leader):** Baraa Hesham — ID: `241715` — Email: `baraa.hesham@msa.edu.eg`
* **Student 2:** Abdelrahman Atef — ID: `240062` — Email: `abdelrahman.atef@msa.edu.eg`

---

## 1. One-Page Project Scope (Milestone M0)

**Service Domain:** Academic Advising & Student Support ServiceHub.  
**Problem Statement:** Students during registration and add/drop weeks rely on scattered emails and paper petitions for course overloads, prerequisite waivers, schedule conflicts, and graduation audits, causing duplicate submissions and zero visibility into decision progress.  
**Service Provided:** AdviseHub provides a centralized, persistent full-stack web application supporting three complete cross-layer user journeys:

1. **J1 Browse or Discover:** Students and advisors browse, search (by keyword, 6-digit MSA Student ID, or course code), filter (by category, urgency, and status), and inspect advising requests in a responsive, accessible interface (`GET /api/requests` and `GET /api/requests/:id`).
2. **J2 Create or Submit:** Students submit a labeled advising request form (`studentId`, `studentName`, `studentEmail`, `courseCode`, `category`, `urgency`, `description`). The Express server validates all fields, checks business rules against duplicate active requests in the same category, and persists the record in SQLite (`POST /api/requests`).
3. **J3 Review or Update:** Authorized academic advisors (using token `MSA-ADV-2026`) triage urgency, assign an advisor name, record official resolution notes, progress status (`Open` → `In Review` → `Resolved`), or delete obsolete test records (`PATCH /api/requests/:id` and `DELETE /api/requests/:id`).

---

## 2. Quick Setup & Reproducible Run Instructions

### Prerequisites
* **Node.js** (v18+ or v20/v22 LTS recommended) and **npm**

### Install & Run Locally
```bash
# 1. Install dependencies
npm install

# 2. Start the server (automatically creates & seeds data/advisehub.db)
npm start
```
Open **`http://localhost:3000`** in your browser.

### Run Automated Quality, Business-Rule & Security Tests
```bash
npm test
```

---

## 3. Repository Structure
```text
advisehub-servicehub/
├── package.json
├── README.md
├── data/
│   ├── schema.sql           # SQLite table schema & constraints
│   └── seed.sql             # Reproducible initial MSA advising records
├── server/
│   ├── server.js            # Server entry point
│   ├── app.js               # Express routes, HTTP status codes & auth middleware
│   ├── db.js                # SQLite connection & parameterized query helpers
│   └── validators.js        # Server-side input validation, XSS sanitization & business rules
├── public/
│   ├── index.html           # Semantic HTML5 with labeled forms & ARIA live regions
│   ├── css/
│   │   └── styles.css       # Responsive layout (375px mobile to 1440px desktop)
│   └── js/
│       ├── main.js          # App bootstrap
│       ├── state.js         # Explicit client application state & derived counters
│       ├── api.js           # Modular fetch wrapper for REST endpoints
│       ├── ui.js            # Deterministic DOM rendering from state
│       └── events.js        # Event listeners linking UI -> API -> State -> Render
├── tests/
│   └── api.test.js          # Positive, Negative, Business-Rule & Security test suite
└── evidence/
    └── diagnosis_cases.md   # M2 Defect Fix & M4 Insufficient-Evidence Diagnosis documentation
```
Reviewed by Abdelrahman Atef (240062) — evidence and submission package verified.
