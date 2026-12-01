
import { put, del } from '@vercel/blob';
import { randomBytes } from 'node:crypto';

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const PREFIX = 'data:image/jpeg;base64,';

const isJpeg = buffer =>
    buffer.length > 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

const dim = value =>
    Number.isFinite(+value) && +value > 0 && +value <= 4000
        ? Math.round(+value)
        : 0;

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({
            error: 'Method not allowed'
        });
    }

    const body = req.body || {};

    const name = String(body.name || '').trim().slice(0, 20);
    const contact = String(body.contact || '').trim().slice(0, 120);

    if (!name) {
        return res.status(400).json({
            error: '請填寫姓名'
        });
    }

    if (!contact) {
        return res.status(400).json({
            error: '請填寫聯絡方式'
        });
    }

    const image = String(body.image || '');

    if (!image.startsWith(PREFIX)) {
        return res.status(400).json({
            error: '只能上傳有效的 JPEG 圖片'
        });
    }

    const base64 = image.slice(PREFIX.length);

    // 避免不合法的 Base64 字串
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
        return res.status(400).json({
            error: '圖片資料格式錯誤'
        });
    }

    const buffer = Buffer.from(base64, 'base64');

    if (!isJpeg(buffer)) {
        return res.status(400).json({
            error: '檔案不是有效的 JPEG 圖片'
        });
    }

    if (buffer.length > MAX_IMAGE_BYTES) {
        return res.status(413).json({
            error: '圖片太大'
        });
    }

    let uploadedImageUrl = null;

    try {
        const id =
            `${Date.now()}-${randomBytes(4).toString('hex')}`;

        const img = await put(
            `cardimg/${id}.jpg`,
            buffer,
            {
                access: 'public',
                contentType: 'image/jpeg'
            }
        );

        uploadedImageUrl = img.url;

        const card = {
            name,
            contact,
            url: img.url,
            w: dim(body.w),
            h: dim(body.h),
            time: new Date().toISOString()
        };

        await put(
            `cards/${id}.json`,
            JSON.stringify(card),
            {
                access: 'public',
                contentType: 'application/json'
            }
        );

        return res.status(200).json(card);

    } catch (err) {
        // 如果 JSON 儲存失敗，清除剛上傳的圖片
        if (uploadedImageUrl) {
            try {
                await del(uploadedImageUrl);
            } catch (deleteError) {
                console.error('清除失敗的圖片時發生錯誤');
            }
        }

        console.error('名片上傳失敗');

        return res.status(500).json({
            error: '上傳失敗，請稍後再試'
        });
    }
}
