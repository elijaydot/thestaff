import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const LAST_UPDATED = "April 27, 2026";

export default function Terms() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fromSettingsAbout = searchParams.get("from") === "settings-about";

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(fromSettingsAbout ? "/settings?section=about" : "/settings");
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Terms of Service</h1>
        <p className="text-sm sm:text-base text-muted-foreground mb-6 sm:mb-8">Last updated: {LAST_UPDATED}</p>

        <div className="space-y-6 sm:space-y-8 text-foreground text-sm sm:text-base leading-relaxed">
          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Acceptance of Terms</h2>
            <p>
              By downloading, installing, or using THE STAFF ("Service"), you agree to these Terms of Service.
              If you do not agree, do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Description of Service</h2>
            <p className="mb-3 sm:mb-4">
              THE STAFF is a gratitude journaling application that allows you to:
            </p>
            <ul className="list-disc pl-5 sm:pl-6 space-y-2">
              <li>Create entries with text, photos, audio, and scripture references.</li>
              <li>Track prayers, reflections, streaks, and milestones.</li>
              <li>Share selected content through supported collaboration features.</li>
              <li>View analytics and insights from your journaling activity.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">User Responsibilities</h2>
            <ul className="list-disc pl-5 sm:pl-6 space-y-2">
              <li>You are responsible for account confidentiality and activities under your account.</li>
              <li>You agree to provide accurate information and keep it updated.</li>
              <li>You must use the Service in compliance with applicable laws and regulations.</li>
              <li>You are responsible for content you create, upload, or share.</li>
              <li>You must not attempt unauthorized access to systems, accounts, or data.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Content Ownership and Rights</h2>
            <p className="mb-3 sm:mb-4">
              You retain ownership of your content. You grant us a limited, revocable license to host, process,
              and display your content solely to operate and improve the Service for you.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Privacy and Data Protection</h2>
            <p>
              Your privacy matters. Our Privacy Policy explains how we collect, use, and protect information.
              The Privacy Policy is incorporated into these Terms by reference.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Prohibited Uses</h2>
            <ul className="list-disc pl-5 sm:pl-6 space-y-2">
              <li>Using the Service for unlawful, abusive, deceptive, or harmful activities.</li>
              <li>Uploading malware or attempting to exploit app vulnerabilities.</li>
              <li>Harassing, threatening, or impersonating others.</li>
              <li>Attempting reverse engineering except where legally permitted.</li>
              <li>Interfering with platform integrity, availability, or security controls.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Subscriptions and Billing</h2>
            <p>
              If paid features are offered, pricing, renewal terms, and cancellation details are shown before purchase.
              App store billing terms may apply based on your platform.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Service Availability and Changes</h2>
            <p>
              We work to keep the Service available and reliable, but do not guarantee uninterrupted operation.
              We may modify features, perform maintenance, or discontinue features when needed.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Account Suspension or Termination</h2>
            <p>
              You may stop using the Service at any time. We may suspend or terminate accounts that violate these Terms
              or create legal/security risk.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Disclaimer of Warranties</h2>
            <p>
              The Service is provided "as is" and "as available" without warranties of any kind, express or implied,
              except where prohibited by law.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Limitation of Liability</h2>
            <p>
              To the extent permitted by law, we are not liable for indirect, incidental, consequential, special,
              exemplary, or punitive damages arising from your use of the Service.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Governing Law</h2>
            <p>
              These Terms are governed by applicable laws of the jurisdiction in which the service provider operates,
              unless otherwise required by local consumer protection law.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Changes to Terms</h2>
            <p>
              We may update these Terms periodically. Material updates will be reflected by changing the "Last updated"
              date and, where appropriate, through in-app notice.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-2xl font-semibold mb-3 sm:mb-4">Contact Information</h2>
            <p>
              Questions about these Terms can be sent to support@thestaffjournal.app.
            </p>
            <p className="mt-2 text-muted-foreground">
              Support response target: 24-48 hours.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
