import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { platform } from "@/lib/platform";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import staffLogoImage from "@/assets/staff-logo.png";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff } from "lucide-react";

const authSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  displayName: z.string().optional(),
});

const googleWebClientId = (import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID ?? "").trim();
const googleIosClientId = (import.meta.env.VITE_GOOGLE_IOS_CLIENT_ID ?? "").trim();

function parseGoogleNativeError(error: unknown) {
  const fallback = "Something went wrong";
  if (!error) return fallback;

  if (typeof error === "string") {
    if (error.includes("10") || error.toUpperCase().includes("DEVELOPER_ERROR")) {
      return "Google configuration mismatch (DEVELOPER_ERROR). Confirm Web Client ID and SHA fingerprints in Google Cloud Console.";
    }
    return error;
  }

  if (error instanceof Error) {
    if (error.message.includes("10") || error.message.toUpperCase().includes("DEVELOPER_ERROR")) {
      return "Google configuration mismatch (DEVELOPER_ERROR). Confirm Web Client ID and SHA fingerprints in Google Cloud Console.";
    }
    return error.message || fallback;
  }

  const code = (error as any)?.code;
  const message =
    (error as any)?.message ||
    (error as any)?.error ||
    (error as any)?.localizedMessage ||
    (error as any)?.data?.message;
  if (code === 10 || `${code}` === "10") {
    return "Google configuration mismatch (DEVELOPER_ERROR). Confirm Web Client ID and SHA fingerprints in Google Cloud Console.";
  }
  return message ? `${message}${code ? ` (code: ${code})` : ""}` : fallback;
}

export default function AuthPage() {
  const { user, signUp, signIn, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const rawNext = searchParams.get("next") || "/";
  const postAuthPath = rawNext.startsWith("/") ? rawNext : "/";
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  // Web OAuth must return to /auth with next preserved so invite join confirmation can run post-login.
  const oauthRedirectUri = `${window.location.origin}/auth?next=${encodeURIComponent(postAuthPath)}`;

  // Redirect if already logged in
  useEffect(() => {
    if (user && !loading) {
      navigate(postAuthPath);
    }
  }, [user, loading, navigate, postAuthPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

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
        navigate(postAuthPath);
      }
    } else {
      const { error } = await signIn(email, password);
      if (!error) {
        navigate(postAuthPath);
      }
    }

    setIsSubmitting(false);
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      if (platform.isNative) {
        const startNativeBrowserOAuth = async () => {
          const { Browser } = await import("@capacitor/browser");
          const { data, error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: "thestaff://oauth-callback",
              skipBrowserRedirect: true,
              queryParams: { prompt: "select_account" },
            },
          });
          if (error || !data?.url) {
            throw error || new Error("Could not start Google sign-in");
          }
          await Browser.open({ url: data.url, presentationStyle: "popover" });
        };

        if (!googleWebClientId) {
          throw new Error(
            "Missing VITE_GOOGLE_WEB_CLIENT_ID. Add it to your environment and rebuild native assets."
          );
        }

        const nativeClientId = platform.isIOS && googleIosClientId ? googleIosClientId : googleWebClientId;

        if (!platform.isPluginAvailable("GoogleAuth")) {
          await startNativeBrowserOAuth();
          return;
        }

        try {
          // Native (Android/iOS): use Google SDK directly and exchange ID token with Supabase.
          const { GoogleAuth } = await import("@codetrix-studio/capacitor-google-auth");
          try {
            await GoogleAuth.initialize({
              clientId: nativeClientId,
              scopes: ["profile", "email"],
              grantOfflineAccess: false,
            });
          } catch {
            // initialize can be called multiple times safely
          }

          let googleUser: Awaited<ReturnType<typeof GoogleAuth.signIn>>;
          try {
            googleUser = await GoogleAuth.signIn();
          } catch (sdkError) {
            const message = parseGoogleNativeError(sdkError).toUpperCase();
            // Fallback only when native SDK sign-in itself cannot complete.
            if (!message.includes("UNIMPLEMENTED")) {
              console.warn("Native Google SDK sign-in failed; falling back to browser OAuth", sdkError);
            }
            await startNativeBrowserOAuth();
            return;
          }

          const idToken = googleUser?.authentication?.idToken;
          if (!idToken) {
            toast({
              title: "Google sign-in failed",
              description:
                "Google did not return an ID token. Ensure GoogleAuth serverClientId matches your Web Client ID and re-sync native assets.",
              variant: "destructive",
            });
            return;
          }

          const { error } = await supabase.auth.signInWithIdToken({
            provider: "google",
            token: idToken,
          });
          if (error) {
            toast({
              title: "Google sign-in failed",
              description: parseGoogleNativeError(error),
              variant: "destructive",
            });
            return;
          }
        } catch (sdkError) {
          // Unexpected native auth setup/runtime errors can still use browser OAuth as backup.
          console.warn("Native Google flow setup failed; falling back to browser OAuth", sdkError);
          await startNativeBrowserOAuth();
        }
      } else {
        // Web: direct Supabase OAuth -> Google -> Supabase callback -> current origin.
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: oauthRedirectUri,
            queryParams: { prompt: "select_account" },
          },
        });
        if (error) {
          toast({
            title: "Google sign-in failed",
            description: error.message,
            variant: "destructive",
          });
        }
        // Browser is now redirecting to Google.
      }
    } catch (error: any) {
      toast({
        title: "Google sign-in failed",
        description: platform.isNative ? parseGoogleNativeError(error) : error?.message || "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setIsGoogleLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-accent">Loading...</div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center bg-background px-4 ${platform.isNative ? 'safe-area-top safe-area-bottom' : ''}`}>
      {/* Logo */}
      <div className="mb-8 text-center flex flex-col items-center">
        <div className="relative mb-6 animate-float" style={{'--float-offset': '-5px'} as React.CSSProperties}>
          {/* Pulsing glow */}
          <div className="absolute -inset-3 bg-amber-400/10 rounded-full blur-2xl animate-pulse opacity-60"></div>
          {/* Main logo container */}
          <div className="relative w-32 h-32 bg-gradient-to-br from-background via-background/80 to-background/50 rounded-full flex items-center justify-center shadow-2xl border border-white/5 p-2">
            <img 
              src={staffLogoImage} 
              alt="THE STAFF Logo" 
              className="h-24 object-contain drop-shadow-lg"
            />
          </div>
        </div>
        <h1 className="font-display text-4xl font-extrabold gold-text tracking-wide">THE STAFF</h1>
        <p className="text-muted-foreground mt-2">Your gratitude journal</p>
      </div>

      {/* Auth Form */}
      <div className="w-full max-w-sm parchment-bg rounded-xl p-6 border border-border/30 card-glow">
        <h2 className="font-display text-xl font-semibold text-center mb-6">
          {isSignUp ? "Create Account" : "Welcome Back"}
        </h2>

        {/* Google Sign-In Button */}
        <Button
          type="button"
          variant="outline"
          className="w-full gap-3 mb-4"
          onClick={handleGoogleSignIn}
          disabled={isGoogleLoading}
        >
          {isGoogleLoading ? (
            <span className="animate-spin">✦</span>
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          )}
          Continue with Google
        </Button>

        <div className="relative mb-4">
          <Separator />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-xs text-muted-foreground">
            or
          </span>
        </div>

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
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={errors.password ? "border-destructive pr-10" : "pr-10"}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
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
      <p className="mt-8 text-sm text-foreground/60 text-center italic max-w-sm">
        "Enter his gates with thanksgiving and his courts with praise."
        <br />
        — Psalm 100:4
      </p>
    </div>
  );
}
