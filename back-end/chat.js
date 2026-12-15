const { describeProjectsForPrompt } = require("./projects");

const geminiModel =process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
const maxMessageLength = 500;
const requestTimeoutMs = 15000;
const overloadedStatus = 503;
const retryDelayMs = 1000;

class GeminiError extends Error {
  constructor(status, detail) {
    super(`Gemini svarte med status ${status}: ${detail}`);
    this.status = status;
  }
}

function buildSystemInstruction(projects) {
  return (
    "Du er en hjelpsom assistent for Aluminium, et norsk boligutviklingsselskap. " +
    "Svar kort på norsk. Bruk kun fakta under om prosjektene. " +
    "Ikke finn på detaljer (priser, størrelser, datoer) som ikke står der; " +
    "henvis heller til at kunden kan kontakte oss.\n\n" +
    "Boligprosjekter:\n" +
    (projects.length ? describeProjectsForPrompt(projects) : "(ingen data tilgjengelig)")
  );
}

async function requestGemini(message, systemInstruction) {
  const apiResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
      }),
      signal: AbortSignal.timeout(requestTimeoutMs),
    },
  );

  if (!apiResponse.ok) {
    const errorBody = await apiResponse.json().catch(() => ({}));
    throw new GeminiError(apiResponse.status, errorBody.error?.message || "ukjent feil");
  }

  const result = await apiResponse.json();
  return result.candidates?.[0]?.content?.parts?.map((part) => part.text).join("") || "";
}

// Gemini returns 503 during demand spikes; one short retry usually succeeds.
async function askGemini(message, systemInstruction) {
  try {
    return await requestGemini(message, systemInstruction);
  } catch (error) {
    if (error.status !== overloadedStatus) {
      throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    return requestGemini(message, systemInstruction);
  }
}

async function loadProjectsOrEmpty(listProjects) {
  try {
    return await listProjects();
  } catch (error) {
    console.error("Kunne ikke hente prosjekter til chatten:", error.message);
    return [];
  }
}

function createChatHandler({ listProjects }) {
  return async function handleChat(request, response) {
    const message =
      typeof request.body?.message === "string" ? request.body.message.trim() : "";

    if (!message || message.length > maxMessageLength) {
      response
        .status(400)
        .json({ error: `Skriv en melding på maks ${maxMessageLength} tegn.` });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY mangler i .env");
      response.status(503).json({ error: "AI-assistenten er ikke satt opp." });
      return;
    }

    try {
      const projects = await loadProjectsOrEmpty(listProjects);
      const answer = await askGemini(message, buildSystemInstruction(projects));
      response.json({ answer: answer || "Jeg har dessverre ikke noe svar på det." });
    } catch (error) {
      console.error("Chat feilet:", error.message);
      response.status(502).json({ error: "Kunne ikke kontakte AI-assistenten." });
    }
  };
}

module.exports = { createChatHandler };
