import { kv } from '@vercel/kv';

export default async function handler(req, res) {
    // Simple key for the project data
    const STORAGE_KEY = 'tawasol_leave_tracker_data';

    if (req.method === 'GET') {
        try {
            const data = await kv.get(STORAGE_KEY);
            return res.status(200).json(data || {});
        } catch (error) {
            console.error('KV GET Error:', error);
            return res.status(500).json({ error: 'Failed to fetch data from KV' });
        }
    }

    if (req.method === 'POST') {
        try {
            const data = req.body;
            await kv.set(STORAGE_KEY, data);
            return res.status(200).json({ success: true });
        } catch (error) {
            console.error('KV POST Error:', error);
            return res.status(500).json({ error: 'Failed to save data to KV' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
}
