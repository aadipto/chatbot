"use client"

import { useState, useRef, useEffect } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { ChatMessage } from "./chat-message"
import { ChatInput } from "./chat-input"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { 
  Activity, 
  AlertTriangle, 
  Shield, 
  Sparkles, 
  MessageCircle,
  Thermometer,
  HeartPulse,
  Brain,
  Pill
} from "lucide-react"

export function ChatContainer() {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Generate session ID only on client to avoid hydration mismatch
  useEffect(() => {
    setSessionId(crypto.randomUUID())
  }, [])

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ 
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages }) => ({
        body: { messages, sessionId },
      }),
    }),
  })

  const isLoading = status === "streaming" || status === "submitted"

  const hasEmergency = messages.some((m) => {
    const text = m.parts
      ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
      .map((p) => p.text)
      .join("") || ""
    return text.includes("EMERGENCY ALERT")
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const examplePrompts = [
    { icon: Thermometer, text: "I have a fever and headache" },
    { icon: HeartPulse, text: "My heart is racing" },
    { icon: Brain, text: "I feel dizzy and confused" },
    { icon: Pill, text: "I have stomach pain after eating" },
  ]

  return (
    <Card className="flex flex-col h-[calc(100vh-12rem)] overflow-hidden border-2 shadow-lg">
      <CardHeader className="border-b bg-gradient-to-r from-primary/5 to-accent/30 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
                <Activity className="h-6 w-6" />
              </div>
              <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-green-500 border-2 border-card" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                Health Assistant
                <Sparkles className="h-4 w-4 text-primary" />
              </h2>
              <p className="text-sm text-muted-foreground">AI-powered symptom analysis</p>
            </div>
          </div>
          {hasEmergency && (
            <Badge variant="destructive" className="flex items-center gap-1.5 px-3 py-1.5 animate-pulse">
              <AlertTriangle className="h-3.5 w-3.5" />
              Emergency
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 p-0 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-6 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center space-y-6">
                <div className="relative">
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/20 to-accent shadow-inner">
                    <Shield className="h-10 w-10 text-primary" />
                  </div>
                  <div className="absolute -top-2 -right-2">
                    <MessageCircle className="h-8 w-8 text-primary/60" />
                  </div>
                </div>
                <div className="space-y-2 max-w-md">
                  <h3 className="font-semibold text-xl text-foreground">
                    How can I help you today?
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Describe your symptoms in detail and I will help you understand 
                    potential causes and recommend appropriate next steps.
                  </p>
                </div>
                
                <Alert className="max-w-md bg-primary/5 border-primary/20">
                  <AlertTriangle className="h-4 w-4 text-primary" />
                  <AlertTitle className="text-sm font-medium">Important Notice</AlertTitle>
                  <AlertDescription className="text-xs">
                    This is not a substitute for professional medical advice. 
                    For emergencies, call 911 immediately.
                  </AlertDescription>
                </Alert>

                <Separator className="my-2" />

                <div className="w-full max-w-md space-y-3">
                  <p className="text-sm font-medium text-muted-foreground">Try asking about:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {examplePrompts.map((prompt, index) => (
                      <button
                        key={index}
                        onClick={() => sendMessage({ text: prompt.text })}
                        className="flex items-center gap-3 p-3 text-left text-sm bg-secondary/50 hover:bg-secondary rounded-xl transition-colors border border-transparent hover:border-primary/20 group"
                      >
                        <prompt.icon className="h-4 w-4 text-primary shrink-0 group-hover:scale-110 transition-transform" />
                        <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                          {prompt.text}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}

            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex gap-4 p-4 rounded-2xl bg-card border-2 border-border mr-12 shadow-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <Activity className="h-5 w-5 text-primary animate-pulse" />
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-sm font-medium text-foreground">Health Assistant</p>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                    <p className="text-sm text-muted-foreground">Analyzing symptoms...</p>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <Alert variant="destructive" className="shadow-sm">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>
                  {error.message || "Something went wrong. Please try again."}
                </AlertDescription>
              </Alert>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
      </CardContent>

      <div className="border-t bg-card/50 p-4 space-y-3">
        <ChatInput onSend={(text) => sendMessage({ text })} isLoading={isLoading} />
        <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            Online
          </span>
          <span>Session: {sessionId ? sessionId.slice(0, 8) : "..."}...</span>
        </div>
      </div>
    </Card>
  )
}
