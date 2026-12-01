
import { put, del } from "@vercel/blob";
import { randomUUID } from "node:crypto";

export default async function handler(req, res) {
  // 只允許 POST
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  let imageBlob = null;

  try {
    // 讀取前端資料
    const body = typeof req.body === "string"
      ? JSON.parse(req.body)
      : req.body;

    if (!body || typeof body !== "object") {
      return res.status(400).json({
        error: "上傳資料格式錯誤"
      });
    }

    const { name, contact, image, w, h } = body;

    // 檢查姓名及聯絡方式
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof contact !== "string" ||
      !contact.trim()
    ) {
      return res.status(400).json({
        error: "請填寫姓名與聯絡方式"
      });
    }

    // 檢查圖片資料
    if (typeof image !== "string" || !image) {
      return res.status(400).json({
        error: "沒有收到照片資料"
      });
    }

    // 同時兼容純 Base64 和完整 JPEG Data URL
    const base64 = image.startsWith("data:image/jpeg;base64,")
      ? image.replace(/^data:image\/jpeg;base64,/, "")
      : image;

    // 檢查 Base64 格式
    if (
      !base64 ||
      base64.length % 4 !== 0 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)
    ) {
      return res.status(400).json({
        error: "圖片 Base64 格式錯誤"
      });
    }

    // 解碼圖片
    const buffer = Buffer.from(base64, "base64");

    // 限制圖片大小為 3MB
    if (buffer.length > 3 * 1024 * 1024) {
      return res.status(400).json({
        error: "照片太大，請重新選擇照片"
      });
    }

    // 確認確實為 JPEG
    if (
      buffer.length < 3 ||
      buffer[0] !== 0xFF ||
      buffer[1] !== 0xD8 ||
      buffer[2] !== 0xFF
    ) {
      return res.status(400).json({
        error: "圖片不是有效的 JPEG 格式"
      });
    }

    // 產生唯一檔名
    const id = `${Date.now()}-${randomUUID()}`;

    // 上傳照片到 Vercel Blob
    imageBlob = await put(
      `cardimg/${id}.jpg`,
      buffer,
      {
        access: "public",
        contentType: "image/jpeg"
      }
    );

    // 建立名片資料
    const card = {
      name: name.trim(),
      contact: contact.trim(),
      url: imageBlob.url,
      w: Number(w) || 800,
      h: Number(h) || 0,
      time: new Date().toISOString()
    };

    // 將名片資料存成 JSON
    await put(
      `cards/${id}.json`,
      JSON.stringify(card),
      {
        access: "public",
        contentType: "application/json"
      }
    );

    // 回傳前端所需資料
    return res.status(200).json(card);

  } catch (error) {
    console.error("名片上傳失敗：", error);

    // 若名片 JSON 儲存失敗，嘗試清除已上傳的照片
    if (imageBlob?.url) {
      try {
        await del(imageBlob.url);
      } catch (deleteError) {
        console.error("清除未完成的照片失敗：", deleteError);
      }
    }

    return res.status(500).json({
      error: "名片上傳失敗，請檢查 Vercel Blob 設定或稍後再試。"
    });
  }
}
