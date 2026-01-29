# WhatsApp Integration

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

WhatsApp Integration uses WAHA (self-hosted) for direct text messaging without Meta template approval, with graceful fallback when unconfigured. Enables WhatsApp as a notification channel alongside email, push, and Slack.

</overview>

<current_state>
## Current State

- **Service**: WAHA (WhatsApp HTTP API) - self-hosted via Docker
- **Authentication**: QR code scan via WhatsApp mobile app
- **Session**: Single "default" session model (multi-session deferred)
- **Phone Format**: E.164 format required (+1234567890)
- **Verification**: 6-digit codes with 10-minute expiry
  - One pending code per user/org (unique constraint)
  - Delete expired codes on verification attempt
  - Delete used codes immediately after success
- **Graceful Degradation**: App works without WhatsApp configured

</current_state>

<rules>
## Rules/Conventions

- **Graceful Fallback**: Fall back to push notification when WhatsApp unavailable
- **E.164 Format**: Phone numbers must be in E.164 format for international compatibility
- **System Config Check**: Verify WAHA_API_URL exists before allowing WhatsApp channel selection
- **Soft Validation**: Log warning but allow save for unverified WhatsApp numbers (better UX)
- **Chat ID Format**: Convert phone to WhatsApp format: remove `+`, append `@c.us`
- **Message ID Tracking**: Store WAHA message ID for delivery confirmation matching
- **Environment Variable**: WAHA_API_URL (e.g., http://localhost:3000)

</rules>

<related_files>
## Related Files

### Client
- `src/lib/whatsapp/client.ts` - WAHA API client (sendTextMessage, getWahaSessionStatus, isWhatsAppConfigured)
- `src/lib/whatsapp/send-message.ts` - High-level message sending
- `src/lib/whatsapp/index.ts` - Module exports

### Schema
- `src/server/db/schema/preferences.ts` - whatsappVerificationCodes table
- `src/server/db/schema/preferences.ts` - userNotificationPreferences (whatsappPhone field)

### Sender
- `src/server/notifications/senders.ts` - WhatsApp channel sender implementation

</related_files>
