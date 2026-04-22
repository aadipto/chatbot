"use client"

import { UIMessage } from "ai"
import { cn } from "@/lib/utils"
import { User, Bot, AlertTriangle, Phone, Siren, Clock, Stethoscope } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface ChatMessageProps {
  message: UIMessage
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user"
  
  const text = message.parts
    ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("") || ""

  const isEmergency = text.includes("EMERGENCY ALERT") || text.includes("EMERGENCY ALERT")
  const isUrgent = text.includes("URGENT") && !isEmergency

  return (
    <div
      className={cn(
        "flex gap-4 p-4 rounded-2xl transition-all",
        isUser
          ? "bg-primary text-primary-foreground ml-12 shadow-md"
          : isEmergency
          ? "bg-gradient-to-br from-red-50 to-red-100 border-2 border-red-400 dark:from-red-950/50 dark:to-red-900/30 dark:border-red-500 shadow-lg shadow-red-100 dark:shadow-red-950/20"
          : isUrgent
          ? "bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-400 dark:from-amber-950/50 dark:to-orange-900/30 dark:border-amber-500 shadow-md"
          : "bg-card border-2 border-border mr-12 shadow-sm"
      )}
    >
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm",
          isUser
            ? "bg-primary-foreground/20"
            : isEmergency
            ? "bg-red-500 text-white"
            : isUrgent
            ? "bg-amber-500 text-white"
            : "bg-primary/10"
        )}
      >
        {isUser ? (
          <User className="h-5 w-5" />
        ) : isEmergency ? (
          <Siren className="h-5 w-5 animate-pulse" />
        ) : isUrgent ? (
          <Clock className="h-5 w-5" />
        ) : (
          <Bot className="h-5 w-5 text-primary" />
        )}
      </div>
      <div className="flex-1 space-y-3 min-w-0">
        <div className="flex items-center gap-2">
          <p className={cn(
            "text-sm font-semibold",
            isUser ? "text-primary-foreground" : "text-foreground"
          )}>
            {isUser ? "You" : "Health Assistant"}
          </p>
          {isEmergency && (
            <Badge variant="destructive" className="text-xs px-2 py-0.5">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Critical
            </Badge>
          )}
          {isUrgent && (
            <Badge className="text-xs px-2 py-0.5 bg-amber-500 hover:bg-amber-600">
              <Clock className="h-3 w-3 mr-1" />
              Urgent
            </Badge>
          )}
        </div>
        <div className={cn(
          "text-sm leading-relaxed whitespace-pre-wrap break-words",
          isUser ? "text-primary-foreground/90" : "text-foreground/90"
        )}>
          {text}
        </div>
        {isEmergency && (
          <div className="mt-4 p-4 bg-red-500/10 dark:bg-red-500/20 rounded-xl border border-red-300 dark:border-red-600">
            <div className="flex items-center gap-3 mb-3">
              <Siren className="h-5 w-5 text-red-600 dark:text-red-400" />
              <span className="font-semibold text-red-700 dark:text-red-300">
                Immediate Action Required
              </span>
            </div>
            <Button 
              asChild 
              variant="destructive" 
              className="w-full shadow-lg hover:shadow-xl transition-shadow"
            >
              <a href="tel:911" className="flex items-center justify-center gap-2">
                <Phone className="h-5 w-5" />
                Call 911 Now
              </a>
            </Button>
          </div>
        )}
        {isUrgent && !isEmergency && (
          <div className="mt-4 p-4 bg-amber-500/10 dark:bg-amber-500/20 rounded-xl border border-amber-300 dark:border-amber-600">
            <div className="flex items-center gap-3">
              <Stethoscope className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <span className="text-sm text-amber-700 dark:text-amber-300">
                Please consult a healthcare provider within 24-48 hours
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
