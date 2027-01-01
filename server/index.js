import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
const port = Number(process.env.PORT) || 3001;
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

const responseShape = {
  summary: "A concise, source-grounded summary.",
  keyPoints: ["Important point"],
  warnings: ["Uncertainty or missing detail that needs attention"],
  actionItems: [{
    title: "A clear action",
    description: "Optional context",
    owner: null,
    dueDate: null,
    priority: "Medium",
    needsClarification: false,
    sourceText: "The exact note fragment supporting this task"
  }]
};

function extractReferenceDate(noteText) {
  const match = noteText.match(/(?:^|\n)\s*(?:meeting\s+)?date\s*:\s*(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i);
  if (!match) return null;
  const monthNames = ["january","february","march","april","may","june","july","august","september","october","november","december"];
  const month = monthNames.indexOf(match[2].toLowerCase());
  const date = new Date(Date.UTC(Number(match[3]), month, Number(match[1])));
  if (date.getUTCFullYear() !== Number(match[3]) || date.getUTCMonth() !== month || date.getUTCDate() !== Number(match[1])) return null;
  return date;
}

function parseExplicitDate(text, referenceDate = null) {
  const match = text.match(/\b(?:by|before|due(?:\s+on)?)\s+(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+(\d{4}))?\b/i);
  if (!match) return null;
  const monthNames = ["january","february","march","april","may","june","july","august","september","october","november","december"];
  const month = monthNames.indexOf(match[2].toLowerCase());
  const day = Number(match[1]);
  const anchor = referenceDate || new Date();
  let year = match[3] ? Number(match[3]) : anchor.getUTCFullYear();
  let date = new Date(Date.UTC(year, month, day));
  if (!match[3] && date < new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), anchor.getUTCDate()))) {
    date = new Date(Date.UTC(year + 1, month, day));
  }
  if (date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0,10);
}
function analyseWithRules(noteText, referenceDate = extractReferenceDate(noteText)) {
  // Split both bullet-style notes and paragraph-style notes into individual thoughts.
  const lines = noteText
    .split(/\n+/)
    .flatMap(line => line.split(/(?<=[.!?])\s+/))
    .map(line => line.trim())
    .filter(Boolean);
  const candidates = lines.filter(line =>
    /\b(will|need to|needs to|must|should|follow up|prepare|finish|complete|review|send|write|update|test|book|confirm|decide|check|create|organise|organize|sort out|maybe get|get.{0,60}sorted)\b/i.test(line) &&
    // A tentative offer to ask somebody is not itself a confirmed task.
    !/\b(?:I can ask|I could ask|maybe ask|might ask|could ask)\b/i.test(line) &&
    !/^#{1,3}\s/.test(line)
  );
  const actionItems = candidates.slice(0,20).map(line => {
    const clean = line.replace(/^[-*•\d.)\s]+/, "").replace(/[.!?]+$/, "").trim();
    let owner = null;
    const namedOwner = clean.match(/\b([A-Z][a-z]{1,20})\s+(?:will|to)\s+/);
    if (namedOwner) owner = namedOwner[1];
    else if (/\bI\s+will\s+/i.test(clean) || /^I\s+(?:need|should|must)\s+to\s+/i.test(clean)) owner = "You";
    // Suggestions such as "I can ask Lerato?" are not confirmed assignments.
    const uncertainOwner = /\b(maybe|might|possibly|can ask|could ask|not sure)\b/i.test(clean);
    if (uncertainOwner) owner = null;
    const dueDate = parseExplicitDate(clean, referenceDate);
    const priority = /\b(urgent|asap|critical|immediately)\b/i.test(clean) ? "High" : "Medium";
    const title = clean
      .replace(/^([A-Z][a-z]{1,20})\s+(?:will|to)\s+/, "")
      .replace(/^I\s+will\s+/i, "")
      .replace(/^I\s+(?:need|should|must)\s+to\s+/i, "")
      .replace(/^Need someone\s+to\s+/i, "Find someone to ")
      .replace(/^Maybe get\s+/i, "Sort out ")
      .trim();
    return {
      title: title.charAt(0).toUpperCase() + title.slice(1),
      description: "",
      owner,
      dueDate,
      priority,
      needsClarification: !owner || !dueDate || uncertainOwner,
      sourceText: line
    };
  }).filter(item => item.title.length > 3);
  const warnings = [];
  if (actionItems.some(item => !item.owner)) warnings.push("Some actions do not have a clearly stated or confirmed owner. Add one only when you can confirm it.");
  if (actionItems.some(item => !item.dueDate)) warnings.push("Some actions have no explicit calendar deadline. No dates have been assumed.");
  if (!actionItems.length) warnings.push("No clear action statements were identified. You can still save this note and add tasks manually.");
  return {
    summary: lines.slice(0,4).join(" ").slice(0,500) || "No note content was provided.",
    keyPoints: lines.filter(line => !candidates.includes(line)).slice(0,6),
    warnings,
    actionItems
  };
}

function extractJson(text) {
  const cleaned = text.trim().replace(/^\`\`\`(?:json)?\s*/i,"").replace(/\s*\`\`\`$/,"");
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first < 0 || last <= first) throw new Error("AI provider returned an invalid structured response.");
  return JSON.parse(cleaned.slice(first,last+1));
}

function validateAnalysis(value, noteText = "") {
  if (!value || typeof value.summary !== "string" || !Array.isArray(value.actionItems)) {
    throw new Error("The AI response did not match Eddie's expected format.");
  }
  const referenceDate = extractReferenceDate(noteText);
  const actionItems = value.actionItems.slice(0,30)
    .filter(item => item && typeof item.title === "string" && item.title.trim())
    .map(item => {
      const sourceText = typeof item.sourceText === "string" ? item.sourceText.slice(0,500) : "";
      // Resolve yearless explicit deadlines against the meeting date in the source note.
      const groundedDate = sourceText ? parseExplicitDate(sourceText, referenceDate) : null;
      const dueDate = groundedDate;
      const owner = typeof item.owner === "string" && item.owner.trim() ? item.owner.trim().slice(0,80) : null;
      return {
        title: item.title.trim().slice(0,200),
        description: typeof item.description === "string" ? item.description.slice(0,1000) : "",
        owner,
        dueDate,
        priority: ["Low","Medium","High"].includes(item.priority) ? item.priority : "Medium",
        needsClarification: Boolean(item.needsClarification) || !owner || !dueDate,
        sourceText
      };
    });

  // Deterministic backstop: retain explicit named-person commitments if the model omits one.
  if (noteText) {
    const ruleItems = analyseWithRules(noteText, referenceDate).actionItems;
    for (const candidate of ruleItems) {
      if (!candidate.owner || !/\bwill\b/i.test(candidate.sourceText)) continue;
      const alreadyIncluded = actionItems.some(item =>
        item.sourceText.trim().toLowerCase() === candidate.sourceText.trim().toLowerCase()
      );
      if (!alreadyIncluded) actionItems.push(candidate);
    }
  }

  return {
    summary: value.summary.slice(0,3000),
    keyPoints: Array.isArray(value.keyPoints) ? value.keyPoints.filter(v => typeof v === "string").slice(0,12) : [],
    warnings: Array.isArray(value.warnings) ? value.warnings.filter(v => typeof v === "string").slice(0,12) : [],
    actionItems
  };
}
async function analyseWithGemini(noteText) {
  const requestStartedAt = Date.now();
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
  const prompt = `You are Eddie, a careful personal assistant. Analyse the user's notes and return ONLY valid JSON matching this shape: ${JSON.stringify(responseShape)}.
Rules:
- Summarise only what the notes say. Do not invent facts.
- Extract EVERY genuine action or commitment, not just the first few. Check every bullet and sentence before returning; include separate actions separately.
- Never omit a named person's explicit commitment (for example, "Thabo will prepare the demo script").
- Never invent owners or due dates. Use null when not explicitly stated.
- The note's reference date is: ${extractReferenceDate(noteText)?.toISOString().slice(0,10) || "not explicitly provided"}.
- For a deadline with a day and month but no year, use the year of the reference date if it is on or after that date; otherwise use the following year. Do not use a past year such as 2024 unless the note explicitly says 2024.
- Convert an explicit calendar date to YYYY-MM-DD. Relative phrases such as "soon", "next week", "this Friday", or "tomorrow" are ambiguous unless a precise reference date is supplied: use null and add a warning.
- If ownership is uncertain ("maybe ask Lerato"), set owner null and explain the uncertainty in warnings.
- Set needsClarification true when owner or deadline is missing or ambiguous.
- Keep sourceText as a short exact excerpt from the notes.
- Priority should be High only when urgency is explicit; otherwise Medium or Low.
- Use concise, helpful language.
User notes:
<NOTES>
${noteText}
</NOTES>`;
  const requestUrl = endpoint + "?key=" + encodeURIComponent(process.env.GEMINI_API_KEY);
  const requestBody = JSON.stringify({
    contents:[{parts:[{text:prompt}]}],
    generationConfig:{responseMimeType:"application/json",maxOutputTokens:1400,thinkingConfig:{thinkingLevel:"LOW"}}
  });

  // Gemini can take longer on first requests or when the service is busy.
  // Retry only timeouts and temporary server/rate-limit failures.
  let response;
  let payload;
  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      response = await fetch(requestUrl, {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:requestBody,
        signal:AbortSignal.timeout(150000)
      });
      payload = await response.json();
      console.log(`[Gemini Notes] attempt ${attempt}/${maxAttempts}: HTTP ${response.status} in ${Date.now() - requestStartedAt}ms`);
      if (response.ok) break;

      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt === maxAttempts) {
        const message = payload?.error?.message || "The AI provider request failed.";
        throw new Error(message.slice(0,300));
      }
    } catch (error) {
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      const retryable = timedOut || error?.name === "TypeError";
      console.error(`[Gemini Notes] attempt ${attempt}/${maxAttempts} failed after ${Date.now() - requestStartedAt}ms: ${error?.name || "Error"} - ${error?.message || "Unknown error"}`);
      if (!retryable || attempt === maxAttempts) {
        if (timedOut) {
          throw new Error("Gemini took too long to respond within 150 seconds. Please try again in a moment.");
        }
        throw error;
      }
    }

    // Brief backoff for temporary Gemini overload/rate-limit/server errors only.
    if (attempt < maxAttempts) {
      console.warn(`[Gemini Notes] retrying after temporary HTTP ${response?.status || "network"} failure`);
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
  const text = payload?.candidates?.[0]?.content?.parts?.map(part=>part.text||"").join("");
  if (!text) throw new Error("The AI provider returned an empty response.");
  return validateAnalysis(extractJson(text), noteText);
}

app.get("/api/diagnostics/gemini", async (_req,res)=>{
  if (!process.env.GEMINI_API_KEY) return res.json({configured:false,reachable:false,message:"No Gemini API key is loaded by the backend."});
  const model=process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const url="https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent?key="+encodeURIComponent(process.env.GEMINI_API_KEY);
  try {
    const started=Date.now();
    const response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:"Reply with the single word OK."}]}],generationConfig:{maxOutputTokens:8,thinkingConfig:{thinkingLevel:"LOW"}}}),signal:AbortSignal.timeout(60000)});
    const payload=await response.json().catch(()=>({}));
    if (!response.ok) return res.json({configured:true,reachable:false,model,httpStatus:response.status,message:(payload?.error?.message || "Gemini returned an HTTP error.").slice(0,220),durationMs:Date.now()-started});
    return res.json({configured:true,reachable:true,model,message:"Gemini connection successful.",durationMs:Date.now()-started});
  } catch(error) {
    return res.json({configured:true,reachable:false,model,message:error?.name==="TimeoutError" || error?.name==="AbortError" ? "The Gemini connection timed out." : (error.message || "Connection failed.").slice(0,220),errorType:error?.name || "Error"});
  }
});

app.get("/api/health", (_req,res)=>res.json({status:"ok",service:"eddie-api",aiConfigured:Boolean(process.env.GEMINI_API_KEY),aiModel:process.env.GEMINI_MODEL || "gemini-3.8-flash"}));

app.post("/api/notes/analyse", async (req,res)=>{
  const noteText = typeof req.body?.noteText === "string" ? req.body.noteText.trim() : "";
  if (!noteText) return res.status(400).json({error:"Please add some notes before asking Eddie to analyse them."});
  if (noteText.length > 20000) return res.status(413).json({error:"These notes are too long. Please keep them under 20,000 characters."});
  try {
    if (process.env.GEMINI_API_KEY) {
      try {
        const analysis = await analyseWithGemini(noteText);
        return res.json({mode:"AI",analysis});
      } catch(aiError) {
        console.error("Gemini notes analysis failed; using local fallback:",aiError?.name || "Error",aiError.message);
        const analysis = validateAnalysis(analyseWithRules(noteText),noteText);
        analysis.warnings.unshift("Gemini is currently unavailable. This is a basic local analysis; check every suggested action carefully before saving.");
        return res.json({mode:"demo-fallback",analysis,warning:"Live Gemini analysis failed; local fallback used."});
      }
    }
    return res.json({mode:"demo",analysis:validateAnalysis(analyseWithRules(noteText), noteText)});
  } catch(error) {
    console.error("Notes analysis failed:",error?.name || "Error",error.message);
    return res.status(500).json({error:"Eddie couldn't complete the analysis. Please check the backend logs and try again."});
  }
});


app.post("/api/chat", async (req,res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  const context = typeof req.body?.context === "string" ? req.body.context.slice(0,5000) : "";
  if (!message) return res.status(400).json({error:"Write a message before sending it to Eddie."});
  if (message.length > 4000) return res.status(413).json({error:"Please keep messages under 4,000 characters."});

  if (!process.env.GEMINI_API_KEY) {
    return res.json({
      mode:"demo",
      reply:"I'm currently in demo mode, so I can't generate a live AI response. I can still help you organise information: open Notes to analyse meeting notes, review suggested actions, and save the tasks you approve. I won't claim to have changed anything unless you confirm it."
    });
  }

  const chatStartedAt = Date.now();
  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const modelEndpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
    const prompt = "You are Eddie, a professional, concise personal assistant. Be warm but direct. Help the user plan, prioritise, and reason about their work. Use the supplied task context when relevant. Never claim you created, changed, deleted, sent, or scheduled anything; this chat cannot perform those actions. If the user wants notes converted into tasks, direct them to the Notes workspace. If information is missing, ask one focused question.\n\nTask context:\n" + (context || "No task context supplied.") + "\n\nUser: " + message;
    const response = await fetch(modelEndpoint + "?key=" + encodeURIComponent(process.env.GEMINI_API_KEY), {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:700,thinkingConfig:{thinkingLevel:"LOW"}}}),
      signal:AbortSignal.timeout(90000)
    });
    const payload = await response.json();
    console.log(`[Gemini Assistant] HTTP ${response.status} in ${Date.now() - chatStartedAt}ms`);
    if (!response.ok) throw new Error(payload?.error?.message || "Gemini chat request failed.");
    const reply = payload?.candidates?.[0]?.content?.parts?.map(part=>part.text||"").join("").trim();
    if (!reply) throw new Error("Eddie received an empty response. Please try again.");
    return res.json({mode:"AI",reply});
  } catch(error) {
    console.error(`[Gemini Assistant] failed after ${Date.now() - chatStartedAt}ms:`,error?.name || "Error",error.message);
    return res.json({mode:"demo-fallback",reply:"I'm having trouble reaching Gemini right now, so live AI replies are temporarily unavailable. I haven't changed any of your tasks. You can still manage tasks and projects, and try chatting again shortly.",warning:"Gemini did not respond. This is a local fallback message, not an AI-generated answer."});
  }
});

app.listen(port,()=>console.log("Eddie API listening on http://localhost:"+port));
