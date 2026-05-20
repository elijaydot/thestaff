import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const ANDROID_STORE_URL = "https://play.google.com/store/apps/details?id=com.thestaffjournal.app";
const IOS_STORE_URL = "https://thestaffjournal.app";

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isAndroidDevice() {
  return /android/i.test(navigator.userAgent);
}

function isMobileDevice() {
  return isAndroidDevice() || isIosDevice();
}

export default function JoinInvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const mobileDevice = isMobileDevice();

  const safeToken = (token || "").trim();
  const familyJoinPath = `/family?join=${encodeURIComponent(safeToken)}`;
  const appDeepLink = `thestaff:///family?join=${encodeURIComponent(safeToken)}`;

  useEffect(() => {
    if (!safeToken) return;
    if (loading) return;

    // If already authenticated in web, go directly to Family join flow.
    if (user) {
      navigate(familyJoinPath, { replace: true });
      return;
    }

    // On desktop web, skip app-deeplink attempt and continue directly in web flow.
    if (!mobileDevice) {
      navigate(`/auth?next=${encodeURIComponent(familyJoinPath)}`, { replace: true });
      return;
    }

    let openedApp = false;
    const onVisibility = () => {
      if (document.hidden) openedApp = true;
    };

    document.addEventListener("visibilitychange", onVisibility);

    // Attempt app open first; if app isn't installed, fallback to store.
    window.location.href = appDeepLink;

    const fallbackTimer = window.setTimeout(() => {
      if (openedApp || document.hidden) return;

      if (isAndroidDevice()) {
        window.location.href = ANDROID_STORE_URL;
        return;
      }

      if (isIosDevice()) {
        window.location.href = IOS_STORE_URL;
      }
    }, 1200);

    return () => {
      clearTimeout(fallbackTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [appDeepLink, familyJoinPath, loading, mobileDevice, navigate, safeToken, user]);

  if (!safeToken) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-xl border border-border/50 bg-card/90 p-6 text-center space-y-4">
          <h1 className="text-xl font-display font-semibold">Invalid Invite Link</h1>
          <p className="text-sm text-muted-foreground">This family invite link is missing a token.</p>
          <Button onClick={() => navigate("/auth", { replace: true })}>Go to Sign In</Button>
        </div>
      </div>
    );
  }

  // Desktop users are redirected to web flow immediately; avoid showing mobile app-open UI.
  if (!mobileDevice) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-xl border border-border/50 bg-card/90 p-6 text-center space-y-4">
        <h1 className="text-xl font-display font-semibold">Opening The Staff</h1>
        <p className="text-sm text-muted-foreground">
          We are opening the app so you can join the family group. If it does not open, use one of the options below.
        </p>
        <div className="flex flex-col gap-2">
          <Button onClick={() => (window.location.href = appDeepLink)}>Open App</Button>
          <Button
            variant="outline"
            onClick={() => navigate(`/auth?next=${encodeURIComponent(familyJoinPath)}`, { replace: true })}
          >
            Continue on Web
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              window.location.href = isIosDevice() ? IOS_STORE_URL : ANDROID_STORE_URL;
            }}
          >
            Get the App
          </Button>
        </div>
      </div>
    </div>
  );
}