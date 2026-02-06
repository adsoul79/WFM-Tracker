# TAWASOL Leave & Workforce Intelligence Tracker
## Project Comprehensive Dossier (2026 Edition)

### 🚀 1. Core Mission
**TAWASOL** is an enterprise-grade workforce management engine designed to transform passive leave tracking into proactive strategic intelligence. It empowers HR and Management to monitor workforce stability, predict burnout, and ensure business continuity through data-driven reporting.

---

### 🏛 2. Architecture & Tech Stack
- **Frontend**: React 18+ with Vite (High Performance).
- **Backend / API**: Next.js App Router & Vercel Serverless Functions.
- **UI Framework**: Material UI (MUI) with custom enterprise "Aura" styling.
- **Data Layer**: 
    - **Production**: Vercel KV (Real-time Cloud Sync).
    - **Local/Dev**: IndexedDB/LocalStorage fallback.
- **Intelligence Engines**:
    - **jsPDF Logic**: High-fidelity custom rendering for executive boards.
    - **Risk Engine**: Proprietary logic for Burnout and Redundancy detection.
- **Integrations**: Microsoft Teams Workflow (Power Automate) Notification Bridge.

---

### 📊 3. Operational Logic & Status Bands
The system uses standardized "Executive Bands" to categorize resource utilization:

| Status | Usage Window | Visual Code | Strategic Meaning |
| :--- | :--- | :--- | :--- |
| **Zero Utilization** | Exactly 0% | Gray | Not using entitlement; potential "Ghost" resource. |
| **Healthy** | 1% - 25% | Green | Optimal status; standard leave rotation. |
| **Moderate** | 25% - 75% | Amber | Active usage; monitoring for capacity shifts. |
| **High Risk** | > 75% | Red | Exhaustion risk; balance nearly depleted. |

---

### 🔥 4. Key Intelligence Features

#### 🛡️ A. Strategic Risk Analysis (PDF Engine)
- **Lone Resource Exposure**: Automated detection of roles with only 1 staff member (Operational Single Point of Failure).
- **Redundancy Gaps**: Identifies "Blackout Windows" where multi-resource teams have concurrent leave.
- **Absence Heatmaps**: 180-day forecasting of peak workforce absence.

#### 🤖 B. Burnout Prevention Engine
- **Leave Neglect**: Alerts if an employee has <25% utilization for more than 90 days.
- **Exhaustion Risk**: Instant flags for staff exceeding 75% utilization.

#### � D. Intelligence Reports Hub
- **Consolidated Analytics**: Single source of truth for all management and compliance reporting.
- **10 Executive Views**: Includes Workforce Availability, Capacity Risk, Policy Audits, and SLA metrics.
- **Narrative Synthesis**: Automated board-ready summaries derived from raw workforce data.
- **High-Fidelity PDF Export**: Rebuilt engine for professional, board-ready distribution.

---

### 🔐 5. Security & Privacy Model
- **Enterprise Obfuscation**: Personal identifiable information (emails) is stored strictly in `api/notify.js` and never transmitted to the browser.
- **Master Authentication**: System-wide protection with password rotation capabilities.
- **Admin Isolation**: Separates "Employee View" from "Managerial Management" modes.

---

### 📦 6. Deployment & Activation
- **Hosting**: Fully optimized for Vercel.
- **Webhook Activation**: Requires `TEAMS_WORKFLOW_WEBHOOK_URL` environment variable for live notifications.
- **Sync Aware**: UI provides visual feedback on data synchronization status (Synced / Local-Only).

---

### 📁 7. Critical Project Documentation
- **[TEAMS_INTEGRATION.md](file:///c:/Dev/WFM Leave Tracker/TEAMS_INTEGRATION.md)**: Full guide for IT/DevOps.
- **[DEPLOYMENT.md](file:///c:/Dev/WFM Leave Tracker/DEPLOYMENT.md)**: Infrastructure setup.
- **[LOCAL_SETUP.md](file:///c:/Dev/WFM Leave Tracker/LOCAL_SETUP.md)**: Developer quickstart.
- **[Executive_Workforce_Report.md](file:///c:/Dev/WFM Leave Tracker/Executive_Workforce_Report.md)**: Logic documentation for stakeholders.

---

### 🌓 8. Final System Check
- **Current Load**: 15 Employees (Zayed to Ahmad).
- **Entitlement Standard**: 30-40 Days based on seniority.
- **Status**: Production-Grade / Active.
