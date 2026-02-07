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

#### 🤖 B. Strategic Intelligence Engine (v3)
- **Bridge Pattern Detection**: Automated tactical analysis of leaves adjacent to holidays/weekends.
- **Role Coverage SLA**: Critical alerts for role-based zero coverage (Continuity Guard).
- **Actionable Recommendations**: Translates numerical data into operational advice (e.g., "Defer Milestones").
- **Burnout Mitigation**: Differentiates between immediate exhaustion (>90%) and long-term "Leave Neglect".

#### 📊 C. Intelligence Reports Hub
- **Consolidated Analytics**: Single source of truth for all management and compliance reporting.
- **Unified Intelligence Feed**: Continuous 10-module narrative layout with smooth-scrolling anchor navigation.
- **Data-Driven Auditing**: All reports utilize a regulator-safe audit trail (`submissionDate` and `approvedAt`).

#### 🔐 D. Restricted Settings Hub (Super-User)
- **Consolidated Governance**: Moves system configuration (Employees, Users, Leave Types) into a single dashboard.
- **Strict Privacy**: Visible exclusively to `zayed.aljeaidi`; hidden from all other Admin and Staff accounts.

#### 📈 E. Intelligent Excel Ledger (v2)
- **Dynamic Status Tracking**: Excel exports now include real-time `ACTIVE` / `AWAY` status indicators.
- **Strategic Trajectory**: Lists the *Next Approved* and *Next Pending* leaves for every staff member.
- **Capacity Risk Profiling**: Automated flag for `🚨 HIGH (Capacity Risk)` if pending leave banks exceed 10 days.
- **Audit-Ready Summaries**: Provides total confirmed future durations and total pending days per resource.

#### 📅 F. Calendar Intelligence & UI Refinement (v4)
- **Long-Range Planning**: Multi-year navigation capabilities (Previous/Next Year selection) for long-term forecasting.
- **International Standardization**: Fully aligned with global business standards (Saturday/Sunday weekends).
- **High-Fidelity Interaction**: Enhanced year-view visibility with clear weekend demarcation and interference-free leave overlays.
- **Cognitive Load Reduction**: Optimized typography weights for leave types and statuses to improve readability and scanability.

#### 🧠 G. TAWASOL Cortex AI (v4)
- **Neural Interface**: Futuristic, glassmorphism-styled intelligence hub replacing static alerts.
- **Generative Briefings**: Constructs natural-language daily summaries (e.g., *"Coverage projected to hit 65% low on Oct 12"*).
- **Predictive Analytics**:
    - **Fatigue Forecasting**: Identifies employees approaching burnout thresholds before critical impact.
    - **Micro-Pattern Detection**: Flags "1-day leave swarming" anomalies.
- **Visual Intelligence**: Features animated "thinking" states and color-coded neural pulses for system status.

---

### 🔐 5. Security & Privacy Model
- **Regulator-Safe Audit Trail**: Immutable timestamps recorded for every state change in the leave lifecycle.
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
- **[Executive_Workforce_Report.md](file:///c:/Dev/WFM Leave Tracker/Executive_Workforce_Report.md)**: Logic documentation for stakeholders.

---

### 🌓 8. Final System Check
- **Current Load**: 15 Employees (Zayed to Ahmad).
- **Compliance Status**: Audit-Ready / Regulator-Safe.
- **Status**: Production-Grade / Active.
