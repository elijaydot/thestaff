---
name: page-rework-auditor
description: Audits an existing page screenshot against 100k UI/UX standards and decomposes it into static native chrome vs. Server-Driven UI (SDUI) blocks.
---
# Page Rework & SDUI Decomposition Workflow

When the user provides a screenshot or page file for rework:
1. **Visual & UX Critique (100k Standard):**
   - Identify visual clutter, inconsistent spacing, weak typographic hierarchy, or web-like artifacts (unpadded edges, non-native modals, missing safe-area insets).
   - Upgrade contrast, breathing room, tactile card depth (`surface-panel`), and Framer Motion micro-interactions using `TheStaffBrandBoard` tokens.
2. **Static vs. Dynamic Split:**
   - **Keep Static (Client Core):** Primary navigation bars, core input composers (e.g., Gratitude Entry box), and offline-critical tools (Bible reader controls).
   - **Convert to SDUI Blocks:** Hero cards, daily prompts, featured challenges, seasonal banners, prayer highlights, and recommendation rails.
3. **Output Deliverables:**
   - Updated Zod schema definitions in `src/types/sdui.ts`.
   - New modular SDUI block component(s) + matching `<BlockSkeleton />` in `src/components/sdui/blocks/`.
   - Refactored page TSX using `<SDUIRenderer />` with zero hardcoded promotional/feed content.
