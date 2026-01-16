import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const authSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  displayName: z.string().optional(),
});

export default function AuthPage() {
  const { user, signUp, signIn, loading } = useAuth();
  const navigate = useNavigate();
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  // Redirect if already logged in
  useEffect(() => {
    if (user && !loading) {
      navigate("/");
    }
  }, [user, loading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Validate input
    const result = authSchema.safeParse({ email, password, displayName });
    if (!result.success) {
      const fieldErrors: { email?: string; password?: string } = {};
      result.error.errors.forEach((err) => {
        if (err.path[0] === "email") fieldErrors.email = err.message;
        if (err.path[0] === "password") fieldErrors.password = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);

    if (isSignUp) {
      const { error } = await signUp(email, password, displayName);
      if (!error) {
        navigate("/");
      }
    } else {
      const { error } = await signIn(email, password);
      if (!error) {
        navigate("/");
      }
    }

    setIsSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-accent">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      {/* Logo */}
      <div className="mb-8 text-center">
        <div className="w-16 h-24 mx-auto mb-4">
          <svg viewBox="0 0 80 200" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M40 10 C60 10, 70 25, 70 45 C70 65, 55 75, 40 75"
              stroke="url(#authStaffGradient)"
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="40" y1="75" x2="40" y2="190" stroke="url(#authStaffGradient)" strokeWidth="8" strokeLinecap="round" />
            <defs>
              <linearGradient id="authStaffGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="hsl(25 50% 30%)" />
                <stop offset="50%" stopColor="hsl(30 40% 45%)" />
                <stop offset="100%" stopColor="hsl(25 50% 30%)" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <h1 className="font-display text-3xl font-bold gold-text">THE STAFF</h1>
        <p className="text-muted-foreground mt-2">Your gratitude journal</p>
      </div>

      {/* Auth Form */}
      <div className="w-full max-w-sm parchment-bg rounded-xl p-6 border border-border/30 card-glow">
        <h2 className="font-display text-xl font-semibold text-center mb-6">
          {isSignUp ? "Create Account" : "Welcome Back"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                type="text"
                placeholder="Your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={errors.email ? "border-destructive" : ""}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={errors.password ? "border-destructive" : ""}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password}</p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <span className="animate-spin">✦</span>
            ) : isSignUp ? (
              "Create Account"
            ) : (
              "Sign In"
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm text-accent hover:underline"
          >
            {isSignUp
              ? "Already have an account? Sign in"
              : "Don't have an account? Sign up"}
          </button>
        </div>
      </div>

      {/* Scripture Quote */}
      <p className="mt-8 text-sm text-muted-foreground text-center italic max-w-sm">
        "Enter his gates with thanksgiving and his courts with praise."
        <br />
        — Psalm 100:4
      </p>
    </div>
  );
}
