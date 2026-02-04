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

/**
 * Resolve employee email from name (case-insensitive)
 */
function resolveEmail(employeeName) {
    if (!employeeName) return null;

    // Try exact match first
    if (EMPLOYEE_DIRECTORY[employeeName]) {
        return EMPLOYEE_DIRECTORY[employeeName];
    }

    // Try case-insensitive match
    const normalizedName = employeeName.toLowerCase().trim();
    const entry = Object.entries(EMPLOYEE_DIRECTORY).find(
        ([name]) => name.toLowerCase().trim() === normalizedName
    );

    return entry ? entry[1] : null;
}

export default async function handler(req, res) {
    // Only accept POST requests
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { employeeName, leaveType, startDate, endDate } = req.body;

        // Validate required fields
        if (!employeeName || !leaveType || !startDate || !endDate) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['employeeName', 'leaveType', 'startDate', 'endDate']
            });
        }

        // Resolve employee email
        const recipientEmail = resolveEmail(employeeName);

        if (!recipientEmail) {
            console.warn(`[Teams Notify] Employee not found in directory: ${employeeName}`);
            return res.status(404).json({
                error: 'Employee not found in directory',
                employeeName
            });
        }

        // Get webhook URL from environment variable
        const webhookUrl = process.env.TEAMS_WORKFLOW_WEBHOOK_URL;

        if (!webhookUrl) {
            console.error('[Teams Notify] TEAMS_WORKFLOW_WEBHOOK_URL not configured');
            return res.status(500).json({
                error: 'Teams webhook not configured',
                message: 'Please set TEAMS_WORKFLOW_WEBHOOK_URL environment variable'
            });
        }

        // Prepare payload for Power Automate
        const payload = {
            employeeName,
            recipientEmail,
            startDate,
            endDate,
            leaveType
        };

        // Send to Teams Workflow
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[Teams Notify] Webhook failed:', response.status, errorText);
            return res.status(500).json({
                error: 'Failed to send Teams notification',
                status: response.status,
                details: errorText
            });
        }

        console.log(`[Teams Notify] Success: ${employeeName} -> ${recipientEmail}`);

        return res.status(200).json({
            success: true,
            message: 'Teams notification sent',
            employeeName,
            // Do NOT return email to frontend for security
        });

    } catch (error) {
        console.error('[Teams Notify] Error:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
}
