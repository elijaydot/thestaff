const LAST_UPDATED = "April 27, 2026";

export default function Privacy() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">Last updated: {LAST_UPDATED}</p>

        <div className="space-y-8 text-foreground">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Overview</h2>
            <p>
              This Privacy Policy explains how THE STAFF ("we", "us", "our") collects, uses, and protects your
              information when you use the app. Our goal is to keep your gratitude journaling data private, secure,
              and under your control.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Information We Collect</h2>
            <p className="mb-4">
              We collect only the information needed to deliver core app functionality:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Account information, such as your email address and profile display name.</li>
              <li>Journal content you create, including entries, letters, prayers, and reflections.</li>
              <li>Media you choose to upload, such as photos and audio recordings.</li>
              <li>Operational telemetry (for example, app errors and diagnostic events) used to improve reliability.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">How We Use Your Information</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Provide and maintain your journaling experience.</li>
              <li>Sync your data across devices when you are signed in.</li>
              <li>Send reminders and notifications only when you enable them.</li>
              <li>Improve product quality, performance, and accessibility.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Legal Bases and Consent</h2>
            <p className="mb-4">
              Where required by law, we process data based on your consent, our contractual obligation to provide
              the app, and our legitimate interests in security and product reliability.
            </p>
            <p>
              You may withdraw optional consents (for example, smart features and notifications) in app settings at any time.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Data Storage and Security</h2>
            <p>
              We apply industry-standard safeguards to protect your data in transit and at rest. While no method of
              transmission or storage is 100% secure, we continuously improve our controls and monitor for abuse.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Permissions We Request</h2>
            <p className="mb-4">Our app requests the following permissions:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Camera:</strong> Capture photos for journal entries.</li>
              <li><strong>Microphone:</strong> Record voice notes and audio reflections.</li>
              <li><strong>Photos/Storage:</strong> Select and save media you attach to entries.</li>
              <li><strong>Notifications:</strong> Deliver reminders and updates you opt into.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Data Sharing</h2>
            <p>
              We do not sell your personal data. We share data only with essential service providers that help us run
              the app (for example, authentication, storage, and delivery services) under contractual confidentiality and
              security obligations.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Data Retention</h2>
            <p>
              We retain your data while your account is active, or as needed to provide the service and meet legal obligations.
              You can request account deletion and data export from support.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Your Rights</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Access a copy of your personal data.</li>
              <li>Correct inaccurate or incomplete data.</li>
              <li>Request deletion of your account and associated data.</li>
              <li>Export your journal content in supported formats.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Changes to This Policy</h2>
            <p>
              We may update this policy periodically. Material updates will be reflected by changing the "Last updated"
              date and, where appropriate, by in-app notice.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Contact Us</h2>
            <p>
              For privacy questions or rights requests, contact support@thestaffjournal.app.
            </p>
            <p className="mt-2 text-muted-foreground">
              We typically respond within 24-48 hours.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
