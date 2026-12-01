const { name, contact, image, w, h } = req.body;

if (
  typeof image !== "string" ||
  !image.startsWith("data:image/jpeg;base64,")
) {
  return res.status(400).json({
    error: "只能上傳有效的 JPEG 圖片"
  });
}

const base64 = image.replace(
  /^data:image\/jpeg;base64,/,
  ""
);

const buffer = Buffer.from(base64, "base64");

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