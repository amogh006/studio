import LoginForm from "@/components/login-form";
import { Sparkles } from "lucide-react";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="flex flex-col items-center space-y-2 mb-10 text-center">
        <div className="p-3 border rounded-lg bg-card">
           <Sparkles className="h-8 w-8 text-primary" style={{ color: 'hsl(var(--primary))' }} />
        </div>
        <h1 className="text-4xl font-bold tracking-tight font-headline">SlidesAI</h1>
        <p className="text-muted-foreground">Your AI-powered presentation assistant.</p>
      </div>
      <LoginForm />
    </main>
  );
}
