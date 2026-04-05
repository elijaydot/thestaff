export default function Terms() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Terms of Service</h1>
        <p className="text-muted-foreground mb-8">Last updated: {new Date().toLocaleDateString()}</p>

        <div className="space-y-8 text-foreground">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Acceptance of Terms</h2>
            <p>
              By downloading, installing, or using THE SHEPHERD's STAFF gratitude journaling app ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Description of Service</h2>
            <p className="mb-4">
              THE SHEPHERD's STAFF is a personal gratitude journaling application that allows you to:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Record daily gratitude entries with text, photos, and audio</li>
              <li>Track prayer requests and answered prayers</li>
              <li>Attach scripture references to your entries</li>
              <li>Share gratitude with family and friends through groups</li>
              <li>Access insights and analytics about your gratitude journey</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">User Responsibilities</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>You are responsible for maintaining the confidentiality of your account credentials</li>
              <li>You must provide accurate and complete information when creating your account</li>
              <li>You agree not to use the Service for any unlawful or prohibited purposes</li>
              <li>You are solely responsible for all content you create, upload, or share through the Service</li>
              <li>You must not attempt to gain unauthorized access to other users' accounts or data</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Content Ownership and Rights</h2>
            <p className="mb-4">
              You retain full ownership of all content you create through the Service, including journal entries, photos, audio recordings, and other personal data. By using the Service, you grant us a limited license to store, process, and display your content solely for the purpose of providing the Service to you.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Privacy and Data Protection</h2>
            <p>
              Your privacy is important to us. Please review our Privacy Policy to understand how we collect, use, and protect your information. The Privacy Policy is incorporated into these Terms by reference.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Prohibited Uses</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Sharing inappropriate, offensive, or harmful content</li>
              <li>Attempting to reverse engineer or hack the application</li>
              <li>Using the Service to spam or harass other users</li>
              <li>Violating any applicable laws or regulations</li>
              <li>Interfering with the proper functioning of the Service</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Service Availability</h2>
            <p>
              We strive to provide continuous access to the Service, but we do not guarantee uninterrupted availability. We may temporarily suspend the Service for maintenance, updates, or other operational reasons.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Account Termination</h2>
            <p>
              You may terminate your account at any time through the app settings. We reserve the right to suspend or terminate accounts that violate these Terms of Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Disclaimer of Warranties</h2>
            <p>
              The Service is provided "as is" without warranties of any kind, either express or implied. We do not warrant that the Service will be error-free or continuously available.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Limitation of Liability</h2>
            <p>
              In no event shall we be liable for any indirect, incidental, special, or consequential damages arising out of or in connection with your use of the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Changes to Terms</h2>
            <p>
              We may update these Terms of Service from time to time. We will notify you of any material changes by posting the new terms in the app and updating the "Last updated" date.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Contact Information</h2>
            <p>
              If you have questions about these Terms of Service, please contact us at support@thestaffjournal.app or through the app settings.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
