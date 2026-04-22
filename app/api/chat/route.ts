import { consumeStream, convertToModelMessages, streamText, UIMessage } from "ai"
import { createGroq } from "@ai-sdk/groq"
import { saveMessage, saveSession, getSession } from "@/lib/dynamodb"
import { v4 as uuidv4 } from "uuid"

export const maxDuration = 30
export const runtime = "edge"

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY!,
})

// -------------------- SYMPTOMS --------------------

const EMERGENCY_SYMPTOMS = [
  "chest pain","difficulty breathing","shortness of breath","severe bleeding",
  "loss of consciousness","fainting","stroke symptoms","slurred speech",
  "facial drooping","arm weakness","sudden severe headache","seizure",
  "allergic reaction","anaphylaxis","suicidal thoughts","self harm",
  "overdose","poisoning","severe burns","severe trauma","heart attack",
  "can't breathe","choking","unresponsive","coughing blood","vomiting blood",
]

const URGENT_SYMPTOMS = [
  "high fever","persistent vomiting","severe abdominal pain","bloody stool",
  "severe dehydration","confusion","vision changes","sudden vision loss",
  "severe dizziness","weakness on one side","persistent chest discomfort",
  "rapid heartbeat","severe headache","stiff neck with fever","rash with fever",
  "swelling of face or throat","difficulty swallowing","severe back pain",
  "numbness","tingling",
]

// -------------------- ESCALATION --------------------

function checkForEscalation(text: string) {
  const lower = text.toLowerCase()

  const emergency = EMERGENCY_SYMPTOMS.filter(s => lower.includes(s))
  if (emergency.length) return { level: "emergency" as const, matchedSymptoms: emergency }

  const urgent = URGENT_SYMPTOMS.filter(s => lower.includes(s))
  if (urgent.length) return { level: "urgent" as const, matchedSymptoms: urgent }

  return { level: "normal" as const, matchedSymptoms: [] }
}

// -------------------- SYSTEM PROMPT --------------------

const SYSTEM_PROMPT = `You are a medical symptom assessment assistant.

- Ask clarifying questions
- Suggest multiple possible conditions
- Recommend next steps
- Always include a disclaimer

SAFETY:
- Emergency → tell user to call emergency services
- Urgent → doctor within 24–48 hrs
- Never give final diagnosis
`

// -------------------- ROUTE --------------------

export async function POST(req: Request) {
  const body = await req.json()
  const messages: UIMessage[] = body.messages || []

  // ✅ FIXED sessionId (handles "", null, undefined)
  const existingSessionId = body.sessionId
  const sessionId =
    existingSessionId && existingSessionId.trim() !== ""
      ? existingSessionId
      : uuidv4()

  // -------------------- USER MESSAGE --------------------

  const latestUserMessage = [...messages].reverse().find(m => m.role === "user")

  const userText =
    latestUserMessage?.parts
      ?.filter((p: any) => p.type === "text")
      ?.map((p: any) => p.text)
      ?.join(" ") || ""

  const escalation = checkForEscalation(userText)

  let systemPrompt = SYSTEM_PROMPT

  if (escalation.level === "emergency") {
    systemPrompt += `

⚠️ EMERGENCY ALERT: ${escalation.matchedSymptoms.join(", ")}

- Call emergency services immediately`
  } else if (escalation.level === "urgent") {
    systemPrompt += `

URGENT: ${escalation.matchedSymptoms.join(", ")}

- Seek care within 24–48 hours`
  }

  // -------------------- DB SAVE --------------------

  try {
    if (latestUserMessage) {
      await saveMessage({
        sessionId,
        // ✅ FIXED messageId
        messageId:
          latestUserMessage.id && latestUserMessage.id.trim() !== ""
            ? latestUserMessage.id
            : uuidv4(),

        timestamp: new Date().toISOString(),
        role: "user",
        content: userText,
        isEscalation: escalation.level !== "normal",
      })
    }

    const existingSession = await getSession(sessionId)

    await saveSession({
      sessionId,
      createdAt: existingSession?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      symptoms: [
        ...(existingSession?.symptoms || []),
        ...escalation.matchedSymptoms,
      ],
      predictions: existingSession?.predictions || [],
      escalated:
        escalation.level !== "normal" || existingSession?.escalated || false,
      escalationReason:
        escalation.level !== "normal"
          ? escalation.level
          : existingSession?.escalationReason,
    })
  } catch (err) {
    console.error("DB error:", err)
  }

  // -------------------- AI STREAM --------------------

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system: systemPrompt,
    messages: await convertToModelMessages(messages),
    abortSignal: req.signal,
  })

  return result.toUIMessageStreamResponse({
    originalMessages: messages,

    async onFinish({ messages: allMessages, isAborted }) {
      if (isAborted) return

      try {
        const last = allMessages.at(-1)

        if (last?.role === "assistant") {
          const text =
            last.parts
              ?.filter((p: any) => p.type === "text")
              ?.map((p: any) => p.text)
              ?.join(" ") || ""

          await saveMessage({
            sessionId,
            // ✅ FIXED assistant messageId
            messageId:
              last.id && last.id.trim() !== "" ? last.id : uuidv4(),

            timestamp: new Date().toISOString(),
            role: "assistant",
            content: text,
          })
        }
      } catch (err) {
        console.error("Save assistant error:", err)
      }
    },

    consumeSseStream: consumeStream,
    sendFinish: true,

    headers: {
      "X-Session-Id": sessionId,
      "X-Escalation-Level": escalation.level,
    },
  })
}