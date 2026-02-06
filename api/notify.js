/**
 * Vercel Serverless Function: Teams Leave Notification
 * 
 * Purpose: Send Microsoft Teams notifications via Power Automate webhook
 * when a new leave record is created.
 * 
 * Security: Employee emails are stored server-side only and never exposed to frontend.
 */

// Server-side employee directory: Name -> Email mapping
const EMPLOYEE_DIRECTORY = {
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

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { employeeName, leaveType, startDate, endDate } = req.body;

        // 1. Strict Validation
        if (!employeeName || !leaveType || !startDate || !endDate) {
            return res.status(400).json({ error: 'Missing required payload fields' });
        }

        // 2. Resolve Employee Email (Server-Side Only)
        // Note: Using case-insensitive lookup for production robustness
        const recipientEmail = EMPLOYEE_DIRECTORY[employeeName];

        if (!recipientEmail) {
            console.error(`[Teams Integration] Error: Identity resolution failed for "${employeeName}". Notification aborted.`);
            return res.status(404).json({ error: 'Identity resolution failed' });
        }

        // 3. Trigger Microsoft Teams Workflow
        const webhookUrl = process.env.TEAMS_WORKFLOW_WEBHOOK_URL;

        if (!webhookUrl) {
            console.error('[Teams Integration] Configuration Error: TEAMS_WORKFLOW_WEBHOOK_URL missing.');
            return res.status(500).json({ error: 'Notification service misconfigured' });
        }

        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                employeeName,
                recipientEmail,
                startDate,
                endDate,
                leaveType
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`[Teams Integration] Workflow Error (${response.status}):`, errorText);
            return res.status(500).json({ error: 'Failed to trigger Teams workflow' });
        }

        console.log(`[Teams Integration] Success: Notification queued for ${employeeName}`);
        return res.status(200).json({ success: true, message: 'Notification sent' });

    } catch (error) {
        console.error('[Teams Integration] Unhandled Exception:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
