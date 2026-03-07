const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const generateMeetingInsights = async (transcript) => {
  const completion = await groq.chat.completions.create({
    // model: "llama3-8b-8192",
    model: "llama-3.1-8b-instant",

// messages: [
//   {
//     role: "system",
//     content: `
// You are a strict JSON generator.
// You must return ONLY valid JSON.
// No explanations.
// No markdown.
// No extra text.
// All keys must be in double quotes.
// `
//   },
//   {
//     role: "user",
//     content: `
// Analyze this meeting transcript and return ONLY valid JSON in this exact format:

// {
//   "summary": " "Generate a professional executive summary that rephrases the content. Do not repeat sentences exactly.",
//   "decisions": ["string"],
//   "actionItems": [
//     {
//       "task": "string",
//       "assignedTo": "string",
//       "deadline": "Return deadline strictly in YYYY-MM-DD format. If not mentioned, return null."
//     }
//   ]
// }

// Transcript:
// """
// ${transcript}
// """
// `
//   }
// ],
messages: [
  {
    role: "system",
    content: `
You are an AI Meeting Intelligence System.
You must return ONLY valid JSON.
No explanations.
No markdown.
All keys must use double quotes.
`
  },
  {
    role: "user",
    content: `
Analyze the meeting transcript and return STRICT valid JSON in this format:

{
  "summary": "Professional executive summary (max 150 words). Rephrase content clearly and do not copy sentences directly.",
  "decisions": ["List important decisions taken"],
  "actionItems": [
    {
      "task": "Clear task description",
      "assignedTo": "Person responsible (or Unknown if not mentioned)",
      "deadline": "ISO date format (YYYY-MM-DD) if possible, otherwise null"
    }
  ],
  "risks": [
    "Identify potential project risks such as tight deadlines, dependency conflicts, resource overload, unclear ownership, or budget risks"
  ],
  "sentiment": "Classify overall tone as Positive, Neutral, or Negative",
  "insights": [
    "Generate intelligent observations such as number of tasks, deadline pressure, workload distribution, delivery risks, productivity signals"
  ]
}

Rules:
- Return ONLY valid JSON.
- No extra text.
- If no risks found, return empty array [].
- If sentiment unclear, default to "Neutral".

Transcript:
"""
${transcript}
"""
`
  }
],
    temperature: 0.2
  });
  const content = completion.choices[0].message.content;
  // Remove markdown if exists
const cleaned = content.replace(/```json|```/g, "").trim();

// Extract JSON safely
const jsonMatch = cleaned.match(/\{[\s\S]*\}/);

if (!jsonMatch) {
  throw new Error("No valid JSON found in AI response");
}

return JSON.parse(jsonMatch[0]);

  // const content = completion.choices[0].message.content;
  // return JSON.parse(content);
};

console.log("calling Groq API.....");

module.exports = { generateMeetingInsights };