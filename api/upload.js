
const { name, contact, image, w, h } = req.body;

// 確認圖片資料存在
if (typeof image !== "string" || !image) {
  return res.status(400).json({
    error: "沒有收到照片資料"
  });
}

// 前端目前傳送純 Base64
const base64 = image.startsWith("data:image/jpeg;base64,")
  ? image.replace(/^data:image\/jpeg;base64,/, "")
  : image;

// 檢查 Base64 格式
if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
  return res.status(400).json({
    error: "圖片 Base64 格式錯誤"
  });
}

// 解碼圖片
const buffer = Buffer.from(base64, "base64");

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
