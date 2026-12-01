import { put } from '@vercel/blob';
import { randomBytes } from 'node:crypto';

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const PREFIX = 'data:image/jpeg;base64,';

// JPEG 檔案開頭一定是 FF D8 FF，用來確認內容真的是圖片
const isJpeg = b => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const dim = n => (Number.isFinite(+n) && +n > 0 && +n <= 4000 ? Math.round(+n) : 0);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body || {};
  const name = String(body.name || '').trim().slice(0, 20);
  const contact = String(body.contact || '').trim().slice(0, 120);
  if (!name) return res.status(400).json({ error: '請填寫姓名' });
  if (!contact) return res.status(400).json({ error: '請填寫聯絡方式' });

  const image = String(body.image || '');
  if (!image.startsWith(PREFIX)) {
    return res.status(400).json({ error: '只能上傳圖片' });
  }
  const buffer = Buffer.from(image.slice(PREFIX.length), 'base64');
  if (!isJpeg(buffer)) {
    return res.status(400).json({ error: '檔案不是有效的圖片' });
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    return res.status(413).json({ error: '圖片太大' });
  }

  try {
    const id = `${Date.now()}-${randomBytes(4).toString('hex')}`;

    const img = await put(`cardimg/${id}.jpg`, buffer, {
      access: 'public',
      contentType: 'image/jpeg',
    });

    const card = {
      name,
      contact,
      url: img.url,
      w: dim(body.w),
      h: dim(body.h),
      time: new Date().toISOString(),
    };

    // 姓名與聯絡方式存成一個小 JSON，photos.js 會讀它
    await put(`cards/${id}.json`, JSON.stringify(card), {
      access: 'public',
      contentType: 'application/json',
    });

    res.status(200).json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}