export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST 요청만 허용됩니다." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "서버에 GEMINI_API_KEY 환경 변수가 설정되지 않았습니다." });
  }

  try {
    const { dong, day, timeRange, schedule, question } = req.body || {};

    const prompt = [
      `지역: ${dong || "군자동"}`,
      `기준 요일: ${day || "오늘"}요일`,
      `배출 시간대: ${timeRange || "18:00 ~ 24:00"}`,
      `오늘 상태: ${Array.isArray(schedule) ? schedule.join(" / ") : "정보 없음"}`,
      `원룸 자취 대학생 질문: ${question}`,
      "위 기준을 바탕으로 한국어로 짧고 명확하게(3~5문장) 안내해 주세요. 확실하지 않은 지자체 세부 규정은 관할 구청·동주민센터 확인이 필요하다고 덧붙여 주세요."
    ].join("\n");

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({
        error: geminiData?.error?.message || "Gemini API 요청 중 오류가 발생했습니다."
      });
    }

    const answer =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "답변을 생성하지 못했습니다.";

    return res.status(200).json({ answer });
  } catch (error) {
    return res.status(500).json({ error: error.message || "서버 오류가 발생했습니다." });
  }
}
