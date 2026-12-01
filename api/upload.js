const { name, contact, image, w, h } = req.body;

if (
  typeof image !== "string" ||
  !/^[A-Za-z0-9+/]+={0,2}$/.test(image)
) {
  return res.status(400).json({
    error: "只能上傳有效的 JPEG 圖片"
  });
}

const buffer = Buffer.from(image, "base64");

// 確認 JPEG 檔案標頭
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