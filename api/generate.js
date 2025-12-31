// api/generate.js
export default async function handler(req, res) {
  const { prompt } = req.query;
  if (!prompt) return res.status(400).json({ error: "Prompt is required" });

  try {
    const targetUrl = `https://magma-api.biz.id/ai/deepseek?prompt=${encodeURIComponent(
      prompt
    )}`;
    const response = await fetch(targetUrl);
    const data = await response.json();

    // Kirim seluruh objek data ke frontend
    return res.status(200).json(data);
  } catch (error) {
    return res
      .status(500)
      .json({ error: "Gagal mengambil data", details: error.message });
  }
}
