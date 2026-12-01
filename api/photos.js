
import { list } from '@vercel/blob';

function captionFrom(pathname) {
    return pathname
        .replace(/^memories\//, '')
        .replace(/^\d+-/, '')
        .replace(/\.[^.]+$/, '');
}

async function listAll(prefix) {
    let cursor;
    const results = [];

    do {
        const result = await list({
            prefix,
            limit: 1000,
            ...(cursor ? { cursor } : {})
        });

        results.push(...result.blobs);
        cursor = result.hasMore ? result.cursor : undefined;

    } while (cursor);

    return results;
}

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({
            error: 'Method not allowed'
        });
    }

    try {
        const [cardBlobs, legacyBlobs] = await Promise.all([
            listAll('cards/'),
            listAll('memories/')
        ]);

        const cards = (
            await Promise.all(
                cardBlobs.map(async blob => {
                    try {
                        const response = await fetch(blob.url, {
                            cache: 'no-store'
                        });

                        if (!response.ok) return null;

                        const card = await response.json();

                        if (!card.url || !card.name) return null;

                        return {
                            name: card.name,
                            contact: card.contact || '',
                            url: card.url,
                            w: card.w || 0,
                            h: card.h || 0,
                            time: card.time || blob.uploadedAt
                        };

                    } catch {
                        return null;
                    }
                })
            )
        ).filter(Boolean);

        // 舊版照片資料相容
        const legacy = legacyBlobs.map(blob => ({
            name: captionFrom(blob.pathname),
            contact: '',
            url: blob.url,
            time: blob.uploadedAt
        }));

        const all = [...cards, ...legacy].sort(
            (a, b) =>
                new Date(b.time || 0) -
                new Date(a.time || 0)
        );

        res.setHeader('Cache-Control', 'no-store');

        return res.status(200).json(all);

    } catch (err) {
        console.error('讀取名片資料失敗');

        return res.status(500).json({
            error: '無法讀取名片資料'
        });
    }
}
