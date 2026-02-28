# Community Post Drafts

## Hacker News (Show HN)

**Title:** Show HN: Free incident management tools (SLA calculator, IRP generator, severity matrix, more)

**Text:**
We built 8 free interactive tools for DevOps and SRE teams:

- SLA & Uptime Calculator: calculate allowed downtime for any SLA target, compare nines, compute error budgets
- Incident Response Plan Generator: multi-step form that produces a complete IRP document
- Severity Matrix Builder: define P1-P4 levels with response times and notification channels
- Runbook Template Generator: step-by-step runbooks with rollback procedures
- MTTR Calculator: track MTTA/MTTR/MTBF with industry benchmark comparison
- On-Call Schedule Generator: build rotations with holiday exclusions, export to iCal
- Error Budget Calculator: SLO tracking with burn rate and exhaustion forecast
- Incident Management Template: full workflow from detection through postmortem

All tools run client-side (no data sent to a server), export to markdown, and work on mobile. No signup required.

https://nearirm.com/tools

We're building NearIRM, an incident response platform. These tools target keywords our potential customers search for, and they're genuinely useful standalone. Built with Next.js, all client-side React.

---

## Reddit r/devops

**Title:** Free tools we built for incident management teams (SLA calculator, IRP generator, severity matrix, MTTR calculator, more)

**Body:**
Hey r/devops,

We put together a set of free interactive tools for incident management and on-call teams. Everything runs in your browser, no signup or data collection.

**What's included:**

- **SLA & Uptime Calculator** - punch in your SLA target, see allowed downtime per day/week/month/year, compare nines
- **Incident Response Plan Generator** - walks you through a form and generates a complete IRP document you can export as markdown
- **Severity Matrix Builder** - define severity levels with response times, notification channels, color coding
- **Runbook Template Generator** - create runbooks with response steps and rollback procedures
- **MTTR Calculator** - enter incident timestamps, get MTTA/MTTR/MTBF with DORA benchmark comparison
- **On-Call Schedule Generator** - build rotations, exclude holidays, export as markdown or iCal
- **Error Budget Calculator** - SLO target + error rate = remaining budget, burn rate, exhaustion forecast
- **Incident Management Template** - full workflow covering detection through postmortem

Link: https://nearirm.com/tools

Disclosure: we're building an incident response platform (NearIRM), so yes there are CTAs on the pages. But the tools themselves are fully functional without an account.

Happy to hear feedback on what's useful and what's missing.

---

## Reddit r/sre

**Title:** Free SLA uptime calculator + error budget calculator for SRE teams

**Body:**
Built a couple of free tools that might be useful:

**SLA & Uptime Calculator** (https://nearirm.com/tools/sla-uptime-calculator)
- Quick presets for common nines (99% through 99.999%)
- Downtime table: allowed downtime per day, week, month, quarter, year
- Nines comparison chart
- Error budget section: input total requests + SLO, get allowed failures

**Error Budget Calculator** (https://nearirm.com/tools/error-budget-calculator)
- Set your SLO target and current error rate
- See total budget, consumed %, remaining budget
- Burn rate calculation with exhaustion forecast
- Visual progress bar (green/yellow/red)

**MTTR Calculator** (https://nearirm.com/tools/mttr-calculator)
- Add incident timestamps
- Auto-calculates MTTA, MTTR, MTBF
- Shows where you fall against DORA benchmarks

All client-side, no data leaves your browser, export to markdown. We have 5 more tools for incident response plans, severity matrices, runbooks, on-call schedules, and incident management templates at https://nearirm.com/tools.

---

## Reddit r/sysadmin

**Title:** Free on-call schedule generator + runbook template tool

**Body:**
Made a couple of free tools that might save you some time:

**On-Call Schedule Generator** (https://nearirm.com/tools/on-call-schedule-generator)
- Add team members, pick rotation type (daily/weekly/biweekly)
- Set start date, number of rotations, holiday exclusions
- Visual color-coded calendar output
- Export as markdown table or download as .ics file for Google Calendar/Outlook

**Runbook Template Generator** (https://nearirm.com/tools/runbook-template-generator)
- Enter service name and type
- Add numbered response steps with descriptions
- Add rollback procedures
- Live preview, export as markdown

Also have an SLA calculator, MTTR calculator, incident response plan generator, severity matrix builder, and more at https://nearirm.com/tools.

Everything runs in your browser, no account needed.

---

## Dev.to Article

**Title:** We Built 8 Free Tools for Incident Management Teams

**Tags:** devops, sre, webdev, opensource

**Body:**

Every engineering team deals with incidents. SLA targets, severity levels, on-call rotations, runbooks, postmortems. Most of the planning for this stuff happens in spreadsheets or gets skipped entirely.

We built 8 free interactive tools to make this easier. They all run client-side (your data stays in your browser), export to markdown, and don't require an account.

### The Tools

**[SLA & Uptime Calculator](https://nearirm.com/tools/sla-uptime-calculator)**
Enter an uptime target, see exactly how much downtime you're allowed per day, week, month, quarter, and year. Includes a nines comparison table and error budget calculator.

**[Incident Response Plan Generator](https://nearirm.com/tools/incident-response-plan-generator)**
A multi-step form that generates a complete incident response plan. Enter your org details, define severity levels, pick communication channels, assign roles, and export the full plan as markdown.

**[Severity Matrix Builder](https://nearirm.com/tools/incident-severity-matrix)**
Define severity levels (P1 through P4 by default) with criteria, response times, notification channels, and color coding. Export as a markdown table.

**[Runbook Template Generator](https://nearirm.com/tools/runbook-template-generator)**
Create service runbooks with numbered response steps and rollback procedures. Live preview as you type.

**[MTTR Calculator](https://nearirm.com/tools/mttr-calculator)**
Enter incident timestamps and get MTTA, MTTR, and MTBF with DORA benchmark comparison.

**[On-Call Schedule Generator](https://nearirm.com/tools/on-call-schedule-generator)**
Build on-call rotations for your team. Supports daily, weekly, and biweekly rotation types with holiday exclusions. Export as markdown or download as an .ics calendar file.

**[Error Budget Calculator](https://nearirm.com/tools/error-budget-calculator)**
Set your SLO target and error rate to see remaining error budget, burn rate, and exhaustion forecast.

**[Incident Management Template](https://nearirm.com/tools/incident-management-template)**
Configure a full incident workflow covering detection, triage, response, resolution, and postmortem. Includes role assignments and communication templates.

### Why We Built These

We're building [NearIRM](https://nearirm.com), an incident response platform. These tools target keywords that our potential customers search for on Google. They're a marketing play, but they're also genuinely useful on their own.

The whole thing is built with Next.js and React. Each tool is a client component that does all computation in the browser. No API calls, no data collection.

### Tech Details

- Next.js 16 App Router
- All tools are `"use client"` components with `useState`/`useReducer`
- Shadcn UI components (Radix primitives + Tailwind)
- Export via `navigator.clipboard` and `Blob` + `URL.createObjectURL`
- iCal export uses template literals (no library)
- JSON-LD structured data on every page for SEO
- Zero external dependencies added

Check them out at [nearirm.com/tools](https://nearirm.com/tools) and let me know what you think.
