# Motion System

## Principles

1. Motion explains change; it never hides delay.
2. Content enters before decoration.
3. No luxury overshoot on buttons or destructive actions.
4. Every animation has a static equivalent.
5. Only one ambient loop may run in a viewport.
6. Reduced motion removes movement, not information.

## Signature motion 1 — The Reveal

**Emotion:** quiet confidence.

**Timeline:**

- 0ms: dark background is already present.
- 120ms: eyebrow and display heading fade upward 12px.
- 280ms: supporting copy and primary action arrive.
- 800ms: motion settles with `cubic-bezier(.22,1,.36,1)`.
- Ambient sheen may cross the background once, never loop on text.

**Reduced motion:** instant crossfade, 180ms maximum, no transform.

## Signature motion 2 — The Seal

**Emotion:** completion and care.

**Timeline:**

- 0ms: confirmation content appears.
- 80ms: circular seal scales from 0.92 to 1.
- 180ms: check mark draws or fades in.
- 360ms: ticket details rise 8px.
- 600ms: QR and download action become available.

**Reduced motion:** seal and ticket appear together without scaling.

## Signature motion 3 — The Curtain

**Emotion:** crossing from guest to member.

**Timeline:**

- 0ms: outgoing authentication surface remains visible.
- 100ms: dark panel expands from the brand edge.
- 320ms: new workspace navigation fades in.
- 520ms: dashboard content reveals.
- 760ms: interaction unlocks.

**Reduced motion:** direct route change with a 120ms opacity transition.

## Transition variants

| ID | Name | Use | Duration |
|---|---|---|---|
| V1 | Shared hero | Event list to event detail | 420ms |
| V2 | Curtain | Login to workspace | 760ms |
| V3 | Modal depth | Open a temporary task | 240ms |
| V4 | Sheet expansion | Contextual panel to full screen | 320ms |
| V5 | List reorder | Builder section reordering | 280ms |
| V6 | Toast settle | Action acknowledgement | 220ms |
| V7 | Skeleton crossfade | Loading to content | 180ms |
| V8 | Drawer ingress | Notifications or mobile nav | 300ms |
| V9 | Pull-to-refresh | Data refresh | Native |
| V10 | Print transition | Ticket print layout | Instant |

## Performance budget

- No layout animation on large lists.
- Transform and opacity only for continuous motion.
- Images reserve dimensions before loading.
- Decorative layers use `pointer-events: none`.
- Stop ambient animation when offscreen or paused.
- Target 60fps on a mid-range mobile device.

## Implementation

Canonical values live where they are implemented: CSS keyframes and easings in `src/app/globals.css`, component springs via `motion/react` in `src/components`. There is no separate motion token file. The design atlas exposes a motion pause control.
