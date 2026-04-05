export default function Privacy() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">Last updated: {new Date().toLocaleDateString()}</p>

        <div className="space-y-8 text-foreground">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Information We Collect</h2>
            <p className="mb-4">
              THE SHEPHERD's STAFF is a personal gratitude journaling app. We collect only the information necessary to provide our service:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Account information (email address for authentication)</li>
              <li>Journal entries and gratitude content you create</li>
              <li>Photos and audio recordings you choose to attach to entries</li>
              <li>App usage data for improving functionality</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">How We Use Your Information</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>To provide and maintain the journaling service</li>
              <li>To sync your data across devices</li>
              <li>To send you notifications if you've enabled them</li>
              <li>To improve app features and user experience</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Data Storage and Security</h2>
            <p className="mb-4">
              Your data is securely stored and encrypted. We use industry-standard security measures to protect your personal information and journal entries.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Permissions</h2>
            <p className="mb-4">Our app requests the following permissions:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Camera:</strong> To take photos for your journal entries</li>
              <li><strong>Microphone:</strong> To record audio memos and voice notes</li>
              <li><strong>Storage:</strong> To save and access your photos and audio recordings</li>
              <li><strong>Notifications:</strong> To send you reminders and updates (optional)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Data Sharing</h2>
            <p>
              We do not sell, trade, or share your personal data with third parties. Your journal entries remain private and are only accessible by you.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Your Rights</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Access your personal data</li>
              <li>Correct inaccurate data</li>
              <li>Delete your account and data</li>
              <li>Export your journal entries</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Changes to This Policy</h2>
            <p>
              We may update this privacy policy from time to time. We will notify you of any changes by posting the new policy on this page.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Contact Us</h2>
            <p>
              If you have questions about this privacy policy, please contact us at support@thestaffjournal.app or through the app settings.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
