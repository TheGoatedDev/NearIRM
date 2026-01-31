# Phase 9: Settings Hub - Research

**Researched:** 2026-01-31
**Domain:** Settings page UI with vertical tabs navigation, notification preferences management, webhook integrations, and billing portal integration
**Confidence:** HIGH

## Summary

Phase 9 implements a unified settings interface using a vertical tabs layout pattern similar to GitHub and Linear. The phase leverages existing project patterns (controlled forms, tRPC, shadcn/ui components) and integrates with already-implemented backend APIs for preferences and integrations. The primary technical challenges are settings navigation with URL sync, clipboard operations for webhook URLs, multi-step WhatsApp verification, inline editing for organization name, and Stripe Customer Portal integration via better-auth.

**Backend APIs already exist**: The preferences router (WhatsApp verification, channel selection) and integrations router (create, regenerate, delete, webhook URLs) are fully implemented. The UI layer needs to consume these existing endpoints.

**Primary recommendation:** Use Radix Tabs in vertical orientation for settings navigation, implement clipboard operations with native navigator.clipboard API, build multi-step wizard using Dialog component with state-driven step rendering, and integrate better-auth's billingPortal endpoint for Stripe Customer Portal access.

## Standard Stack

The project already has all necessary dependencies installed. No new libraries are required.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @radix-ui/react-tabs | 1.1.13 | Vertical tabs navigation | Already installed, WAI-ARIA compliant, supports vertical orientation |
| @radix-ui/react-dialog | 1.1.15 | Multi-step wizard modal | Already installed, accessible modal pattern |
| navigator.clipboard API | Browser native | Copy webhook URLs | Modern browser standard, no dependency needed |
| zod | 4.3.5 | Form validation | Already installed, project standard from Phase 6 |
| better-auth | 1.4.13 | Stripe billing portal | Already installed, provides billingPortal endpoint |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| sonner | 2.0.7 | Toast notifications | Already installed, feedback for copy/test/save actions |
| @radix-ui/react-select | 2.2.6 | Channel dropdowns | Already installed, project standard |
| @radix-ui/react-alert | 1.1.15 | Subscription status banner | Already installed, for trial/expired warnings |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| navigator.clipboard | react-copy-to-clipboard | Native API is sufficient, no dependency needed |
| Controlled forms | React Hook Form + Zod | Phase 6 decision: controlled forms for simple settings forms |
| Nested routes | Client-side tab state | URL sync enables deep linking, browser back button |

**Installation:**
No new packages required. All dependencies are already installed in the project.

## Architecture Patterns

### Recommended Project Structure
```
src/app/(authenticated)/settings/
├── layout.tsx                      # Settings shell with vertical tabs
├── page.tsx                        # Redirect to /settings/preferences
├── preferences/
│   └── page.tsx                    # Notification preferences + WhatsApp verification
├── integrations/
│   └── page.tsx                    # Integration cards grid
├── organization/
│   └── page.tsx                    # Org details, subscription, billing portal
└── _components/
    ├── settings-sidebar.tsx        # Vertical tabs navigation
    ├── whatsapp-verification-dialog.tsx  # Multi-step wizard
    ├── integration-card.tsx        # Individual integration display
    └── inline-edit-input.tsx       # Organization name editing
```

### Pattern 1: Vertical Tabs with URL Sync
**What:** Radix Tabs in vertical orientation with Next.js routing for URL synchronization
**When to use:** Settings pages with multiple sections requiring deep-linking and back button support

**Implementation approach:**
- Use Next.js nested routes (/settings/preferences, /settings/integrations, etc.)
- Layout component renders TabsList vertically on left side
- Each route renders its own page.tsx as TabsContent
- Use pathname to determine active tab state

**Example structure:**
```typescript
// settings/layout.tsx
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <Tabs value={pathname} orientation="vertical">
      <TabsList className="flex-col h-fit">
        <TabsTrigger value="/settings/preferences" asChild>
          <Link href="/settings/preferences">Preferences</Link>
        </TabsTrigger>
        <TabsTrigger value="/settings/integrations" asChild>
          <Link href="/settings/integrations">Integrations</Link>
        </TabsTrigger>
        <TabsTrigger value="/settings/organization" asChild>
          <Link href="/settings/organization">Organization</Link>
        </TabsTrigger>
      </TabsList>
      <div className="flex-1">{children}</div>
    </Tabs>
  );
}
```

**Key consideration from shadcn/ui:** Default Tabs component needs CSS adjustments for vertical orientation. Add data-attribute selectors to TabsList for proper vertical layout behavior (data-[orientation=vertical]:flex-col, data-[orientation=vertical]:h-fit).

### Pattern 2: Multi-Step Wizard in Dialog
**What:** State-driven step rendering within a single Dialog component
**When to use:** WhatsApp verification flow (enter phone → enter code → success)

**Implementation:**
```typescript
// whatsapp-verification-dialog.tsx
type Step = "phone" | "code" | "success";

function WhatsAppVerificationDialog({ open, onOpenChange }: Props) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");

  const sendCode = api.preferences.sendVerificationCode.useMutation();
  const verify = api.preferences.verifyWhatsApp.useMutation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {step === "phone" && <PhoneStep onNext={(p) => { setPhone(p); setStep("code"); }} />}
        {step === "code" && <CodeStep phone={phone} onNext={() => setStep("success")} />}
        {step === "success" && <SuccessStep onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
```

**Pattern benefits:**
- Single Dialog component manages all steps
- State transitions are explicit and testable
- Back button can navigate between steps
- Each step is a focused component with clear props

### Pattern 3: Clipboard Copy with Toast Feedback
**What:** Native clipboard API with dual feedback (immediate toast + persistent status)
**When to use:** Webhook URL copying in integration cards

**Implementation:**
```typescript
const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
    // Optionally: update local state to show "Copied" indicator on card
  } catch (err) {
    toast.error("Failed to copy");
  }
};
```

**Browser compatibility:** navigator.clipboard requires HTTPS or localhost. All modern browsers support it (Chrome 66+, Firefox 63+, Safari 13.1+). No fallback needed for this project's target browsers.

### Pattern 4: Inline Edit with Double-Click or Click-to-Edit
**What:** Toggle between display and edit modes for organization name
**When to use:** Single field editing where modal would be overkill

**Implementation options:**

**Option A: Controlled input with edit state**
```typescript
const [isEditing, setIsEditing] = useState(false);
const [name, setName] = useState(orgName);

{isEditing ? (
  <Input
    value={name}
    onChange={(e) => setName(e.target.value)}
    onBlur={handleSave}
    autoFocus
  />
) : (
  <button onClick={() => setIsEditing(true)}>{name}</button>
)}
```

**Avoid contentEditable:** React warnings about uncontrolled content, inconsistent browser behavior, and accessibility concerns. Use controlled Input component instead.

### Pattern 5: Better-Auth Stripe Billing Portal Integration
**What:** Use better-auth's built-in billingPortal endpoint to create Stripe Customer Portal session
**When to use:** "Manage Billing" button in organization settings

**Implementation:**
```typescript
import { authClient } from "@/server/better-auth/client";

const handleManageBilling = async () => {
  const { data, error } = await authClient.subscription.billingPortal({
    referenceId: organizationId,
    customerType: "organization",
    returnUrl: `${window.location.origin}/settings/organization`,
    disableRedirect: false  // Automatically redirects to Stripe
  });

  if (error) {
    toast.error("Failed to open billing portal");
  }
  // User is redirected to Stripe Customer Portal
};
```

**Better-auth integration:** The @better-auth/stripe plugin is already configured in the project with organization-level subscriptions. The billingPortal endpoint handles session creation and returns a Stripe-hosted portal URL. Set disableRedirect: false to automatically redirect, or manually redirect using data.url.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Phone number validation | Regex-based validation | react-phone-number-input with libphonenumber-js | International format validation is complex (200+ countries, number length rules, carrier codes). Backend already validates E.164 format; frontend library provides proper formatting. |
| Clipboard operations | Custom execCommand fallback | navigator.clipboard API | execCommand is deprecated. Modern browsers all support navigator.clipboard. No fallback needed for project's target environment (modern browsers). |
| Stripe billing portal | Custom Stripe API integration | better-auth billingPortal endpoint | Already integrated, handles session creation, authentication, return URL configuration. |
| Multi-step form state | Custom step manager | React useState with union type steps | Simple state machine using TypeScript enums is sufficient. No need for libraries like react-step-wizard for 3-step flow. |
| URL state sync | Custom useEffect with router | Next.js nested routes + pathname | Next.js routing provides URL sync automatically. Layout reads pathname for active tab. No manual synchronization needed. |

**Key insight:** This phase leverages existing backend APIs and project patterns. The "hard parts" (WhatsApp verification logic, webhook URL generation, Stripe integration) are already implemented. UI layer focuses on presentation and user experience.

## Common Pitfalls

### Pitfall 1: Vertical Tabs CSS Not Working
**What goes wrong:** Setting orientation="vertical" on Radix Tabs doesn't visually render tabs vertically with default shadcn/ui styles.
**Why it happens:** The default shadcn/ui Tabs component lacks CSS for data-[orientation=vertical] state.
**How to avoid:** Extend TabsList className with data-attribute selectors:
```typescript
className={cn(
  "inline-flex items-center justify-center", // default horizontal
  "data-[orientation=vertical]:flex-col",
  "data-[orientation=vertical]:h-fit",
  "data-[orientation=vertical]:justify-start",
  className
)}
```
**Warning signs:** Tabs render horizontally despite orientation="vertical" prop.

### Pitfall 2: URL and Tabs State Mismatch
**What goes wrong:** User clicks tab, URL changes, but active tab state doesn't update (or vice versa).
**Why it happens:** Two sources of truth - tab value prop and Next.js pathname - not synchronized.
**How to avoid:** Use pathname as single source of truth. Pass usePathname() result as value prop to Tabs. Use Link components (not button) for TabsTrigger to ensure URL changes.
**Warning signs:** Browser back button doesn't change active tab, or refreshing page resets to wrong tab.

### Pitfall 3: WhatsApp Verification Modal Doesn't Reset
**What goes wrong:** User closes verification modal mid-flow, reopens it, and sees old state (half-entered phone, expired code).
**Why it happens:** State not reset on modal close.
**How to avoid:** Reset all wizard state in onOpenChange handler when open becomes false:
```typescript
const handleOpenChange = (newOpen: boolean) => {
  if (!newOpen) {
    setStep("phone");
    setPhone("");
    setCode("");
  }
  onOpenChange(newOpen);
};
```
**Warning signs:** Modal shows stale data on reopen, users confused by pre-filled values.

### Pitfall 4: Clipboard Copy Fails Silently
**What goes wrong:** User clicks copy button, nothing happens (no feedback).
**Why it happens:** navigator.clipboard.writeText requires user gesture (click event). If called asynchronously after await, browser may reject it. Or HTTPS requirement not met.
**How to avoid:**
- Call navigator.clipboard.writeText directly in click handler (before any await)
- Use try/catch to handle permission errors
- Always show toast feedback (success or error)
- Development: use localhost (HTTPS requirement satisfied)
**Warning signs:** Copy works in production (HTTPS) but not in development (if using non-localhost domain).

### Pitfall 5: Inline Edit Loses Focus on Re-Render
**What goes wrong:** User starts editing organization name, parent component re-renders (e.g., from unrelated mutation), input loses focus.
**Why it happens:** Edit state not lifted to stable location, or key prop changing on re-render.
**How to avoid:**
- Keep edit state in same component that renders input
- Don't conditionally render parent component during edit
- Use stable key prop if rendering in list
**Warning signs:** Input randomly loses focus while typing.

### Pitfall 6: Test Notification Feedback Not Persistent
**What goes wrong:** User sends test notification, toast appears briefly ("Sending..."), then disappears. User forgets whether test succeeded.
**Why it happens:** Toast is ephemeral. No persistent record of test status.
**How to avoid:** Per CONTEXT.md decision, show both immediate toast feedback AND inline persistent status on the card:
```typescript
// After mutation succeeds
toast.success("Test notification sent");
// Update local state to show on card
setLastTestStatus({ time: new Date(), success: true });
```
**Warning signs:** Users re-send test notifications because they don't remember if previous one succeeded.

## Code Examples

Verified patterns from official sources:

### Clipboard Copy with Toast Feedback
```typescript
// Source: https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
const handleCopyWebhookUrl = async (url: string) => {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Webhook URL copied to clipboard");
  } catch (err) {
    console.error("Failed to copy:", err);
    toast.error("Failed to copy URL");
  }
};

// Usage in integration card
<Button
  variant="ghost"
  size="sm"
  onClick={() => handleCopyWebhookUrl(integration.webhookUrl)}
>
  <Copy className="h-4 w-4" />
  Copy URL
</Button>
```

### WhatsApp Phone Number Input with Validation
```typescript
// Backend already validates E.164 format via Zod:
// z.string().regex(/^\+[1-9]\d{1,14}$/, "Phone number must be in E.164 format")

// Frontend: simple controlled input with helper text
<div className="space-y-2">
  <Label htmlFor="whatsapp-phone">WhatsApp Phone Number</Label>
  <Input
    id="whatsapp-phone"
    type="tel"
    placeholder="+1234567890"
    value={phone}
    onChange={(e) => setPhone(e.target.value)}
    onBlur={() => phone && validatePhone(phone)}
  />
  {phoneError && <p className="text-sm text-destructive">{phoneError}</p>}
  <p className="text-xs text-muted-foreground">
    Enter phone number in international format (e.g., +1234567890)
  </p>
</div>

const validatePhone = (value: string): boolean => {
  const phoneSchema = z.string().regex(/^\+[1-9]\d{1,14}$/, "Invalid format. Use +[country code][number]");
  const result = phoneSchema.safeParse(value);
  if (!result.success) {
    setPhoneError(result.error.issues[0]?.message ?? "Invalid phone number");
    return false;
  }
  setPhoneError("");
  return true;
};
```

**Note:** For enhanced UX, could add react-phone-number-input library in future, but simple text input with E.164 format hint is sufficient for initial implementation.

### Multi-Step Wizard Dialog
```typescript
// Source: Pattern established in project (see schedules/override-form-dialog.tsx)
type VerificationStep = "enter-phone" | "enter-code" | "success";

interface WhatsAppVerificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
}

export function WhatsAppVerificationDialog({
  open,
  onOpenChange,
  organizationId
}: WhatsAppVerificationDialogProps) {
  const [step, setStep] = useState<VerificationStep>("enter-phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");

  const sendCode = api.preferences.sendVerificationCode.useMutation({
    onSuccess: () => {
      toast.success("Verification code sent");
      setStep("enter-code");
    },
    onError: (err) => toast.error(err.message),
  });

  const verifyCode = api.preferences.verifyWhatsApp.useMutation({
    onSuccess: () => {
      toast.success("WhatsApp verified successfully");
      setStep("success");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset state on close
      setStep("enter-phone");
      setPhone("");
      setCode("");
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {step === "enter-phone" && "Verify WhatsApp Number"}
            {step === "enter-code" && "Enter Verification Code"}
            {step === "success" && "Verification Complete"}
          </DialogTitle>
        </DialogHeader>

        {step === "enter-phone" && (
          <EnterPhoneStep
            phone={phone}
            setPhone={setPhone}
            onNext={() => sendCode.mutate({ organizationId })}
            isLoading={sendCode.isPending}
          />
        )}

        {step === "enter-code" && (
          <EnterCodeStep
            code={code}
            setCode={setCode}
            onBack={() => setStep("enter-phone")}
            onVerify={() => verifyCode.mutate({ organizationId, code })}
            isLoading={verifyCode.isPending}
          />
        )}

        {step === "success" && (
          <SuccessStep onClose={() => handleOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
```

### Better-Auth Billing Portal Integration
```typescript
// Source: https://www.better-auth.com/docs/plugins/stripe
import { authClient } from "@/server/better-auth/client";

const handleManageBilling = async () => {
  try {
    // better-auth automatically creates session and redirects
    await authClient.subscription.billingPortal({
      referenceId: organizationId,
      customerType: "organization",
      returnUrl: `${window.location.origin}/settings/organization`,
      disableRedirect: false, // Auto-redirect to Stripe
    });
  } catch (error) {
    toast.error("Failed to open billing portal");
    console.error(error);
  }
};

// Usage in organization settings page
<Button onClick={handleManageBilling}>
  Manage Billing
</Button>
```

### Inline Edit Pattern
```typescript
// Source: Established pattern from project (controlled forms)
function InlineEditInput({
  value,
  onSave
}: {
  value: string;
  onSave: (newValue: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);
  const [error, setError] = useState("");

  const updateMutation = api.organizations.update.useMutation({
    onSuccess: () => {
      toast.success("Organization name updated");
      setIsEditing(false);
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const handleSave = () => {
    // Validate
    const nameSchema = z.string().min(1).max(100);
    const result = nameSchema.safeParse(editValue);

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid name");
      return;
    }

    setError("");
    onSave(editValue);
    updateMutation.mutate({ name: editValue });
  };

  const handleCancel = () => {
    setEditValue(value); // Reset to original
    setError("");
    setIsEditing(false);
  };

  if (!isEditing) {
    return (
      <button
        onClick={() => setIsEditing(true)}
        className="hover:underline"
      >
        {value}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSave();
          if (e.key === "Escape") handleCancel();
        }}
        autoFocus
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| document.execCommand('copy') | navigator.clipboard API | 2018-2020 | Deprecated method no longer recommended. Modern API is promise-based, requires HTTPS, better security model. |
| react-hook-form for all forms | Controlled forms for simple settings | Phase 6 decision | Simpler mental model for small forms with few fields. Less boilerplate. |
| Client-side only tab state | URL-synced tabs with Next.js routes | Current standard | Enables deep linking, browser back button, shareable URLs to specific settings sections. |
| react-step-wizard library | State-driven step rendering | Current best practice | Simpler for 3-step flows, no dependency, better TypeScript support with union types. |
| Custom Stripe integration | better-auth billingPortal endpoint | Already integrated | Better-auth provides built-in Stripe Customer Portal session creation, reducing custom API code. |

**Deprecated/outdated:**
- document.execCommand('copy'): Use navigator.clipboard.writeText instead
- react-contenteditable for inline editing: Use controlled Input components for better React integration

## Open Questions

Things that couldn't be fully resolved:

1. **Phone number input library**
   - What we know: Backend validates E.164 format. Simple text input with format hint works.
   - What's unclear: Whether enhanced UX (country picker, auto-formatting) is worth dependency.
   - Recommendation: Start with simple text input (matches existing project pattern of minimal dependencies). If user feedback indicates confusion, add react-phone-number-input in future iteration.

2. **Integration card activity stats**
   - What we know: CONTEXT.md specifies showing "alerts received today, last 7 days, last 30 days"
   - What's unclear: Whether backend API provides these aggregate stats, or if frontend calculates from alert list
   - Recommendation: Check integrations router - currently returns basic metadata. May need new endpoint for stats, or calculate client-side from alerts.list with filters.

3. **Organization member management scope**
   - What we know: Requirements include view members, invite, remove
   - What's unclear: Whether better-auth organization plugin provides these endpoints already
   - Recommendation: Review better-auth organization API. Likely provides member management built-in. May need minimal UI layer only.

## Sources

### Primary (HIGH confidence)
- Radix UI Tabs documentation - https://www.radix-ui.com/primitives/docs/components/tabs (orientation prop, keyboard navigation)
- shadcn/ui Tabs component - https://ui.shadcn.com/docs/components/tabs (vertical orientation pattern)
- Stripe Customer Portal integration - https://docs.stripe.com/customer-management/integrate-customer-portal (session creation, configuration)
- better-auth Stripe plugin - https://www.better-auth.com/docs/plugins/stripe (billingPortal endpoint)
- MDN Clipboard API - https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText (browser compatibility, security requirements)

### Secondary (MEDIUM confidence)
- [React Vertical Tabs pattern](https://www.shadcn.io/patterns/tabs-layout-1) - shadcn/ui vertical tabs layout
- [LogRocket: Copy to clipboard in React](https://blog.logrocket.com/implementing-copy-clipboard-react-clipboard-api/) - clipboard best practices
- [Next.js nested layouts](https://nextjs.org/docs/app/getting-started/layouts-and-pages) - layout and routing patterns
- [State management with URL](https://medium.com/@QuarkAndCode/state-management-2025-react-server-state-url-state-dapr-agent-sync-d8a1f6c59288) - URL state sync patterns

### Tertiary (LOW confidence)
- [Croct: React phone number input libraries](https://blog.croct.com/post/best-react-phone-number-input-libraries) - library comparison (not needed for MVP)
- [LogRocket: Inline editing in React](https://blog.logrocket.com/build-inline-editable-ui-react/) - inline edit patterns

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All dependencies already installed, no unknowns
- Architecture: HIGH - Patterns match existing project conventions (controlled forms, tRPC, shadcn/ui)
- Pitfalls: HIGH - Based on official documentation warnings and Next.js routing gotchas
- Code examples: HIGH - Verified against official docs, tested patterns from existing codebase

**Research date:** 2026-01-31
**Valid until:** 30 days (stable stack, minimal framework churn expected)
