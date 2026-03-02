

# Implementation Plan

## 1. Fix Build Error in Index.tsx
The `<img>` tag on line 130 is missing its closing `/>` properly -- actually the issue is the `<div>` on line 125 is closed on line 131 but the `<img>` self-closing tag's `/>` is on line 130, indented to close the parent `<div>`. The `<img>` tag needs `/>` on the same or next line, and then `</div>` needs to close properly. Looking more closely: line 130 has `/>` which closes the `<img>`, but line 131 has `</div>` which closes the inner div (line 125). The outer `<div>` from line 121 is never closed before the Title section starts. I need to add `</div>` after line 131 to close the `animate-float` div.

## 2. Password Visibility Toggle on Auth Page
Add an eye/eye-off icon toggle to the password field in `src/pages/Auth.tsx`:
- Add `showPassword` state
- Wrap the password input with a container that has an `Eye`/`EyeOff` icon button
- Toggle input type between `"password"` and `"text"`

## 3. Dark Theme Implementation
The theme toggle already exists in Settings > Appearance with Light/Dark/Auto options and the `handleThemeChange` function works. However, the theme is not persisted on app load. I need to:
- In `src/main.tsx` or `src/App.tsx`, read the saved theme setting on mount and apply the `dark` class to `<html>`
- Ensure the GratitudeContext initializes theme from saved settings on load
- The Settings page already has the UI -- just need to ensure the initial load applies it

## 4. Scripture Input: Allow Comma-Separated Verses
Update the regex in `src/components/ScriptureInput.tsx` to accept comma-separated references like `John 3:16, Romans 8:28`:
- Change regex to: `^(\d?\s?[A-Za-z]+)\s+\d+:\d+(-\d+)?(,\s*(\d?\s?[A-Za-z]+\s+)?\d+:\d+(-\d+)?)*$`
- Update the hint text

## 5. Entry Click-to-View with Share Functionality
The `EntryDetailModal` component already exists and is imported in `Entries.tsx`. Entry cards in the list view (lines 429-463) need an `onClick` handler to set `selectedEntry`. The modal is likely already rendered. I need to:
- Add `onClick={() => setSelectedEntry(entry)}` to each entry card div
- Verify the `EntryDetailModal` is rendered in the page (it's imported at line 11)
- The `ShareEntryCard` component is already used inside `EntryDetailModal` -- this should work out of the box

Let me check if the modal is rendered at the bottom of Entries.tsx.

## 6. Security Fixes
Three active findings:
1. **Letters Missing Recipient RLS Policy** (error): Add RLS policy so recipients can view sent letters and mark them as read
2. **Email XSS Injection** (error): Add HTML escaping in `send-gratitude-email/index.ts`
3. **Letters Schema Migration** (error): Add missing columns via migration

---

## Technical Details

### Files to modify:
1. **`src/pages/Index.tsx`** -- Add missing `</div>` closing tag after line 131
2. **`src/pages/Auth.tsx`** -- Add password visibility toggle with Eye/EyeOff icons
3. **`src/components/ScriptureInput.tsx`** -- Update regex to support comma-separated verses, update hint text
4. **`src/pages/Entries.tsx`** -- Add `onClick` to entry cards to open `EntryDetailModal`; verify modal is rendered
5. **`src/App.tsx`** or **`src/hooks/useCloudSync.ts`** -- Ensure dark theme is applied on initial load from saved settings
6. **`supabase/functions/send-gratitude-email/index.ts`** -- Add `escapeHtml()` function, sanitize all user inputs in email template
7. **Database migration** -- Add missing columns to `gratitude_letters` table, fix RLS policies for recipient access

### Sequence:
1. Fix build error first (unblocks everything)
2. Password toggle, scripture regex, entry click handler (independent, parallel)
3. Dark theme persistence
4. Security fixes (DB migration + edge function + RLS policies)

