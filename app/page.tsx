import { ChatContainer } from "@/components/chat/chat-container"
import { Stethoscope, Heart, ShieldCheck } from "lucide-react"

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 shadow-sm">
        <div className="container flex h-16 items-center justify-between px-4 max-w-5xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-md">
              <Stethoscope className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">MedAssist AI</h1>
              <p className="text-xs text-muted-foreground">Symptom Checker</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>HIPAA Compliant</span>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <Heart className="h-4 w-4 text-primary" />
            </div>
          </div>
        </div>
      </header>
      <div className="flex-1 container px-4 py-6 max-w-3xl mx-auto">
        <ChatContainer />
      </div>
      <footer className="border-t bg-card/50 py-4">
        <div className="container max-w-3xl mx-auto px-4">
          <p className="text-center text-xs text-muted-foreground">
            This tool is for informational purposes only and is not a substitute for professional medical advice.
          </p>
        </div>
      </footer>
    </main>
  )
}
