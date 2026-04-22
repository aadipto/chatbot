import { DynamoDBClient } from "@aws-sdk/client-dynamodb"
import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
  GetCommand,
} from "@aws-sdk/lib-dynamodb"
import { v4 as uuidv4 } from "uuid"

// -------------------- CLIENT --------------------

const client = new DynamoDBClient({
  region: "local",
  endpoint: process.env.DYNAMODB_ENDPOINT || "http://localhost:8000",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "local",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "local",
  },
})

export const docClient = DynamoDBDocumentClient.from(client)

// -------------------- TYPES --------------------

export interface ChatSession {
  sessionId: string
  createdAt: string
  updatedAt: string
  symptoms: string[]
  predictions: string[]
  escalated: boolean
  escalationReason?: string
}

export interface ChatMessage {
  sessionId: string
  messageId: string
  timestamp: string
  role: "user" | "assistant"
  content: string
  isEscalation?: boolean
}

// -------------------- SESSION --------------------

export async function saveSession(session: ChatSession) {
  // ✅ Ensure valid sessionId
  if (!session.sessionId || session.sessionId.trim() === "") {
    session.sessionId = uuidv4()
  }

  const safeSession: ChatSession = {
    ...session,
    createdAt: session.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    symptoms: session.symptoms || [],
    predictions: session.predictions || [],
    escalated: session.escalated ?? false,
  }

  await docClient.send(
    new PutCommand({
      TableName: "ChatSessions",
      Item: safeSession,
    })
  )
}

export async function getSession(sessionId: string): Promise<ChatSession | null> {
  // ✅ Prevent invalid key crash
  if (!sessionId || sessionId.trim() === "") {
    return null
  }

  const result = await docClient.send(
    new GetCommand({
      TableName: "ChatSessions",
      Key: { sessionId },
    })
  )

  return (result.Item as ChatSession) || null
}

// -------------------- MESSAGE --------------------

export async function saveMessage(message: ChatMessage) {
  // ❌ Hard fail if sessionId missing (critical key)
  if (!message.sessionId || message.sessionId.trim() === "") {
    throw new Error("Invalid sessionId")
  }

  // ✅ Fix messageId
  const safeMessageId =
    message.messageId && message.messageId.trim() !== ""
      ? message.messageId
      : uuidv4()

  // ✅ Fix content
  const safeContent =
    message.content && message.content.trim() !== ""
      ? message.content
      : "No content"

  const safeMessage: ChatMessage = {
    ...message,
    messageId: safeMessageId,
    content: safeContent,
    timestamp: message.timestamp || new Date().toISOString(),
  }

  console.log("Saving message:", safeMessage) // 🔍 debug

  await docClient.send(
    new PutCommand({
      TableName: "ChatMessages",
      Item: safeMessage, // ✅ IMPORTANT FIX
    })
  )
}

export async function getMessages(sessionId: string): Promise<ChatMessage[]> {
  // ✅ Prevent invalid query
  if (!sessionId || sessionId.trim() === "") {
    return []
  }

  const result = await docClient.send(
    new QueryCommand({
      TableName: "ChatMessages",
      KeyConditionExpression: "sessionId = :sid",
      ExpressionAttributeValues: {
        ":sid": sessionId,
      },
      ScanIndexForward: true, // ✅ chronological order
    })
  )

  return (result.Items as ChatMessage[]) || []
}