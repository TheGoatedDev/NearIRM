# Phase 13: Marketing Pages — Context

> Decisions made during discussion that guide research and planning.

## Home Page Hero

### Animated Mockup
- **Style:** Phone notification flow
- **Sequence:** Alert firing → phone notification → acknowledge tap → resolved
- Purpose is to show the end-to-end incident response in a relatable, mobile-first way

### Headline Approach
- **Tone:** Pain-focused (not direct competitor comparison)
- Example direction: "On-call shouldn't be complicated"
- Addresses frustration without naming competitors

### Call to Action
- **Primary CTA:** "Get started free" — implies free tier exists
- **Secondary content:** Integration logos below hero
- Logo strip showing: Grafana, Prometheus, custom webhooks

---

## Pricing Presentation

### Layout
- **Format:** Single centered card with all features listed
- One tier keeps it simple and scannable

### Billing Toggle
- **Display:** Monthly/Annual toggle with savings badge
- Show "Save 17%" (or actual percentage) when annual selected

### Data Retention
- **Default:** 12 months incident history included
- **Extended:** Available on request
- **Display:** Feature footnote — "12 months included, extended retention available on request"

### Pricing Model
- Free trial → paid is all-inclusive and unlimited
- No per-user fees or usage caps on paid plan

### FAQ Content
- **Scope:** Billing basics only
- Include: When charged, how to cancel, refund policy
- Skip limits/overages (unlimited plan)

---

## Comparison Approach (Why NearIRM Page)

### Tone
- **Style:** Pain-focused narrative, not direct competitor naming
- Describes problems teams face, not "vs PagerDuty"

### Pain Points to Address
1. **Pricing complexity** — "Tired of per-user fees that balloon as you grow?"
2. **Setup overhead** — "Spent weeks configuring escalation policies?"
3. **Feature bloat** — "Paying for features your team doesn't use?"
4. **Enterprise sales** — "Want to just sign up without a sales call?"

### Page Format
- **Style:** Story flow narrative
- Structure: "You've tried..." → "You need..." → "NearIRM is..."
- Scrolling narrative that builds to conclusion

### Ending
- **CTA:** Direct to signup
- "Ready to simplify?" with Get Started button

---

## Contact Form Handling

### Form Fields
- **Required:** Name, Email, Message (standard set)
- No company/team size qualification

### Spam Protection
- **Method:** Cloudflare Turnstile
- Privacy-friendly alternative to reCAPTCHA

### Submission Delivery
- **Method:** Existing SMTP infrastructure
- **Destination:** irm@nearlunar.com
- No database storage needed

### After Submission
- **Feedback:** Toast notification
- Form clears after success, ready for another message
- No redirect to separate thank-you page

---

## Scope Notes

These pages are static marketing content. Dynamic features like pricing calculator, live chat, or CRM integration are out of scope for this phase.
