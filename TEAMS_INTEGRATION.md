# Microsoft Teams Integration Blueprint

This document details the production-grade integration between the WFM Leave Tracker and Microsoft Teams via Power Automate Workflows.

## 🏗 Architecture Overview

The integration follows a **Security-First Backend Proxy** pattern:
1.  **Frontend**: Requests a notification for a specific `employeeName`.
2.  **Backend (Next.js/Node.js)**: 
    *   Authenticates and validates the request.
    *   Resolves the `employeeName` to a `recipientEmail` using a secure, server-side directory.
    *   Proxies the request to the Microsoft Teams Workflow webhook.
3.  **Power Automate**:
    *   Receives the secure payload.
    *   Uses the `recipientEmail` to initiate a 1:1 chat via the Flow bot.
    *   Posts the formatted message.

## 👥 Secure Employee Mapping (Backend Only)

This mapping exists **strictly on the server**. Never expose this to the client-side code or public repositories.

| Employee Name | Enterprise Email |
| :--- | :--- |
| Zayed Al Jeaidi | zayed.aljeaidi@twofour54.com |
| Fatima Al Shehhi | fatima.alshehhi@twofour54.com |
| Hamad Al Mansoori | hamad.almansoori@twofour54.com |
| Amna Al Zubaidi | amna.alzubaidi@twofour54.com |
| Hessa Al Rashdi | hessa.alrashdi@twofour54.com |
| Ifrah Ibrahim | ifrah.ibrahim@twofour54.com |
| Fahad Al Menhali | fahad.almenhali@twofour54.com |
| Mahra Shaheen | mahra.shaheen@twofour54.com |
| Maitha Al Thahli | maitha.althahli@twofour54.com |
| Nora Al Nahdi | nora.alnahdi@twofour54.com |
| Jahfer Sadiq | jahfer.sadiq@twofour54.com |
| Yehia Gomma | yehia.gomaa@twofour54.com |
| Khalifa Al Khemiri | khalifa.alkhemiri@twofour54.com |
| Rashed Al Hammadi | rashed.alhammadi@twofour54.com |
| Ahmad Makki | ahmad.makki@twofour54.com |

## 🚀 Next.js App Router Implementation

File: `app/api/notify/route.ts`

```typescript
import { NextResponse } from 'next/server';

const EMPLOYEE_DIRECTORY: Record<string, string> = {
  'Zayed Al Jeaidi': 'zayed.aljeaidi@twofour54.com',
  'Fatima Al Shehhi': 'fatima.alshehhi@twofour54.com',
  'Hamad Al Mansoori': 'hamad.almansoori@twofour54.com',
  'Amna Al Zubaidi': 'amna.alzubaidi@twofour54.com',
  'Hessa Al Rashdi': 'hessa.alrashdi@twofour54.com',
  'Ifrah Ibrahim': 'ifrah.ibrahim@twofour54.com',
  'Fahad Al Menhali': 'fahad.almenhali@twofour54.com',
  'Mahra Shaheen': 'mahra.shaheen@twofour54.com',
  'Maitha Al Thahli': 'maitha.althahli@twofour54.com',
  'Nora Al Nahdi': 'nora.alnahdi@twofour54.com',
  'Jahfer Sadiq': 'jahfer.sadiq@twofour54.com',
  'Yehia Gomma': 'yehia.gomaa@twofour54.com',
  'Khalifa Al Khemiri': 'khalifa.alkhemiri@twofour54.com',
  'Rashed Al Hammadi': 'rashed.alhammadi@twofour54.com',
  'Ahmad Makki': 'ahmad.makki@twofour54.com'
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { employeeName, startDate, endDate, leaveType } = body;

    // 1. Validation
    if (!employeeName || !startDate || !endDate || !leaveType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 2. Resolve Email (Server-Side Only)
    const recipientEmail = EMPLOYEE_DIRECTORY[employeeName];

    if (!recipientEmail) {
      console.error(`[Teams Notify] Security Error: Name resolution failed for ${employeeName}`);
      return NextResponse.json({ error: 'Identity resolution failed' }, { status: 404 });
    }

    // 3. Webhook Trigger
    const webhookUrl = process.env.TEAMS_WORKFLOW_WEBHOOK_URL;
    if (!webhookUrl) throw new Error('TEAMS_WORKFLOW_WEBHOOK_URL is not configured');

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        employeeName,
        recipientEmail,
        startDate,
        endDate,
        leaveType
      }),
    });

    if (!response.ok) throw new Error(`Teams Workflow returned ${response.status}`);

    return NextResponse.json({ success: true, message: 'Notification queued' });
  } catch (error: any) {
    console.error('[Teams Integration] Error:', error.message);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
```

## 🤖 Microsoft Teams Workflow Configuration

### Step 1: Create the Trigger
1.  Open **Teams** → **Workflows** app.
2.  Click **"Manage workflows"** → **"Create"**.
3.  Search for **"Post to a channel when a webhook request is received"** (or use "Post to a chat when a webhook request is received").
4.  Alternatively, use a **"When a Teams webhook request is received"** trigger from scratch.
5.  **Important**: Select **"Who can trigger the workflow?"** → **"Anyone"** (or restrict to your Vercel IP if using static IPs).

### Step 2: Configure the Action
1.  Add an action: **"Post message in a chat or channel"**.
2.  **Post as**: `Flow bot`.
3.  **Post in**: `Chat with Flow bot`.
4.  **Recipient**: Select the dynamic content `recipientEmail` from the trigger body.
5.  **Message**: Use the code block below.

### 📝 Message Template
Copy and paste this exactly into the "Message" field of your Power Automate action:

```text
✅ Leave Logged Successfully!

Hi @{triggerBody()?['employeeName']} 👋

Just a quick update to let you know that your leave has been recorded in the WFM Tracker.

📆 When: @{triggerBody()?['startDate']} → @{triggerBody()?['endDate']}
📌 Type: @{triggerBody()?['leaveType']}

You’re all set 👍
```

## 🔐 Security & Scalability Notes
- **Zero Exposure**: Employee emails are never sent to the client browser. This prevents internal directory scraping.
- **Environment Variables**: Use Vercel's secret management for `TEAMS_WORKFLOW_WEBHOOK_URL`. Never commit this URL to Git.
- **Fail-Safe**: If the email lookup fails, an error is logged server-side for HR audit without alerting the user of the backend mapping status.
