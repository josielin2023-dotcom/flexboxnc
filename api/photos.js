import { list } from '@vercel/blob';

/* 舊資料：檔名 "memories/1730000000000-夕陽.jpg" → 說明文字 "夕陽" */
function captionFrom(pathname) {
  return pathname
    .replace(/^memories\//, '')
    .replace(/^\d+-/, '')
    .replace(/\.[^.]+$/, '');
}

export default async function handler(req, res) {
  try {
    const [cardList, legacyList] = await Promise.all([
      list({ prefix: 'cards/', limit: 1000 }),
      list({ prefix: 'memories/', limit: 1000 }),
    ]);

    // 新版名片：讀每張的 JSON
    const cards = (
      await Promise.all(
        cardList.blobs.map(async (b) => {
          try {
            const r = await fetch(b.url, { cache: 'no-store' });
            if (!r.ok) return null;
            const c = await r.json();
            return {
              name: c.name,
              contact: c.contact,
              url: c.url,
              w: c.w,
              h: c.h,
              time: c.time || b.uploadedAt,
            };
          } catch {
            return null;
          }
        })
      )
    ).filter(Boolean);

    // 舊版照片：沒有聯絡方式，照原樣顯示
    const legacy = legacyList.blobs.map((b) => ({
      name: captionFrom(b.pathname),
      contact: '',
      url: b.url,
      time: b.uploadedAt,
    }));

    // 由新到舊
    const all = [...cards, ...legacy].sort(
      (a, b) => new Date(b.time) - new Date(a.time)
    );

    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(all);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}