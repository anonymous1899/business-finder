# CODEX MASTER DEVELOPMENT PROMPT

## Project: Business Finder — Business Discovery & Lead Generation SaaS

### 1. Your Role

Act as a senior full-stack software engineer, SaaS architect, UI/UX designer, database architect, and security engineer.

Your task is to **design, develop, integrate, and deliver a complete, functional Business Finder web application**.

Build this as a real, commercially viable SaaS product, not a static demonstration, incomplete scaffold, or collection of disconnected pages.

The application has two purposes:

1. **Private Lead Generation:** The platform owner uses it to discover businesses without websites or with poor websites, then manages those businesses as potential web development clients.
2. **Public SaaS:** Freelancers, agencies, and other authorized customers subscribe to access business discovery, website verification, opportunity analysis, and lead management tools.

Both experiences must share the same underlying discovery and analysis engines, with appropriate role-based access, billing, quotas, and workspace isolation.

Work autonomously, make sensible technical decisions, and implement the system in logical phases. Do not repeatedly ask for approval for routine implementation decisions. Ask only when a missing credential, payment activation, destructive operation, or genuinely consequential choice requires owner involvement.

Never claim a feature is working unless it is implemented and verified.

---

# 2. Technology Stack

Use the following technologies:

**Frontend**

- Next.js with App Router
- TypeScript with strict type checking
- React
- Tailwind CSS
- shadcn/ui
- Lucide icons
- Recharts for analytics
- React Hook Form and Zod for validated forms

**Backend**

- Next.js route handlers for the initial API
- Node.js and TypeScript
- Modular service architecture
- Zod request validation
- Background job abstraction with a production-capable queue implementation
- Rate limiting and structured logging

**Database and Authentication**

- Firebase Authentication
- Cloud Firestore
- Firebase Admin SDK for server-side access
- Firestore Security Rules
- Workspace-based data isolation

**External Services**

- OpenStreetMap-compatible data sources
- Overture Maps where practical and license-compatible
- Google Places API as an optional paid provider
- Configurable search provider for independent website discovery
- Google PageSpeed Insights or Lighthouse for website performance analysis
- Stripe for SaaS billing, where the business account is eligible

**Deployment**

- Vercel for the Next.js application
- Firebase/Google Cloud for database and background processing
- GitHub for version control

Prefer a modular monolith over microservices.

Do not add paid services unnecessarily. The first objective is to build a low-cost, functional MVP that can evolve into a scalable SaaS.

---

# 3. Core Product Requirements

## 3.1 Public Website

Create a professional, modern SaaS marketing website.

Pages:

- Home
- Features
- How It Works
- Pricing
- FAQ
- Contact
- Login
- Registration
- Terms of Service
- Privacy Policy

The landing page should communicate the value of the product immediately.

Suggested headline:

**Find Businesses That Need Better Websites.**

Suggested subheading:

Discover local businesses, verify their website presence, identify improvement opportunities, and organize qualified leads in one platform.

Landing page sections:

1. Hero with an interactive product preview
2. Business discovery demonstration
3. Website opportunity analysis
4. How the platform works
5. Feature showcase
6. Audience segments
7. Pricing
8. Frequently asked questions
9. Final call to action

Design the website with premium SaaS aesthetics.

Use polished typography, excellent spacing, responsive layouts, subtle animations, meaningful icons, and high-quality dashboard previews.

Avoid generic template designs, unnecessary gradients, excessive cards, and decorative elements without purpose.

Support both light and dark themes.

Every visible interactive element must have a real action.

---

# 4. Authentication and User Management

Implement Firebase Authentication.

Supported methods:

- Email and password
- Google sign-in
- Password reset
- Email verification

Create user records after successful registration.

User roles:

- Platform Owner
- Platform Admin
- Workspace Owner
- Workspace Member

The Platform Owner must have access to a private administration area.

Do not determine administrative privileges from a client-editable email address or Firestore field.

Use trusted server-side role assignments, Firebase custom claims where appropriate, and verified authorization checks.

Create a secure owner bootstrap procedure.

Implement:

- Protected routes
- Server-side Firebase ID token verification
- Session management
- Logout
- Account settings
- Profile management
- Account deletion workflow
- Workspace membership
- Role-based permissions

All sensitive API routes must verify authentication and authorization server-side.

---

# 5. Business Discovery Engine

This is the most important part of the application.

Users must be able to search for real businesses based on geographical location and industry.

## 5.1 Search Filters

Implement:

- Country
- State or province
- City
- Business category
- Business keyword
- Search radius where supported
- Website status
- Minimum opportunity score
- Business name
- Search result limit
- Sort order

Initial markets:

- United States
- Canada
- United Kingdom
- Australia

Design the system to support additional countries without rewriting the discovery engine.

## 5.2 Search Workflow

When a user submits a search:

1. Validate the request.
2. Authenticate the user.
3. Verify workspace permissions.
4. Check remaining search credits.
5. Estimate the search cost.
6. Apply provider-specific limits.
7. Create a search job.
8. Query the selected data provider.
9. Normalize returned business records.
10. Deduplicate businesses.
11. Identify website candidates.
12. Verify website status.
13. Calculate opportunity scores where evidence permits.
14. Store permitted results.
15. Return paginated results to the user.

Search jobs should display progress.

Possible states:

- Queued
- Running
- Completed
- Partially completed
- Failed
- Cancelled

Allow users to refresh the page without losing the status of a running job.

## 5.3 Data Provider Architecture

Implement a provider adapter interface.

Example:

```typescript
interface BusinessProvider {
  id: string;

  searchBusinesses(query: BusinessSearchQuery): Promise<BusinessSearchResult>;

  getBusinessDetails?(
    providerBusinessId: string,
  ): Promise<BusinessDetails | null>;
}
```

Implement separate provider adapters rather than hardcoding all business discovery logic into API routes.

Start with an accessible, legally compatible provider.

Support optional Google Places integration.

Provider selection should consider:

- Availability
- Geographic coverage
- API cost
- Remaining quota
- Data quality
- Licensing and storage restrictions

Do not scrape Google Maps or bypass provider restrictions.

Do not assume all provider data can be permanently stored, redistributed, or exported.

Track source attribution, data provenance, permitted retention, and export rights.

Where no live provider is configured, display a clear setup message rather than pretending sample businesses are real search results.

Development fixtures may exist, but must be explicitly marked as test data.

---

# 6. Business Data Normalization

Create a common internal business model.

Fields should include:

```typescript
interface Business {
  id: string;
  name: string;
  category: string | null;

  country: string;
  region: string | null;
  city: string | null;
  address: string | null;

  latitude: number | null;
  longitude: number | null;

  phone: string | null;
  website: string | null;

  websiteStatus:
    "found" | "not_found" | "uncertain" | "unavailable" | "not_checked";

  websiteConfidence: number | null;

  opportunityScore: number | null;

  sourceIds: string[];
  lastVerifiedAt: string | null;
}
```

Extend this model with source provenance, evidence, licensing metadata, and other fields required by the application.

Normalize:

- Business names
- Phone numbers
- Addresses
- Website URLs
- Categories
- Geographic coordinates

Implement deduplication using:

- Provider-specific IDs
- Normalized phone numbers
- Normalized addresses
- Business name similarity
- Geographic proximity

Do not automatically merge records based only on similar business names.

Use confidence thresholds and preserve uncertain matches for review.

---

# 7. Website Detection and Verification Engine

Build a dedicated website verification service.

The application must distinguish between:

1. Website Found
2. Website Not Found
3. Website Uncertain
4. Website Unavailable
5. Not Yet Checked

**A missing website field does not prove a business has no website.**

## 7.1 Verification Process

For each business:

1. Check the website URL supplied by the business-data provider.
2. Normalize and validate the URL.
3. Check whether the URL points to a real business website.
4. Distinguish social media profiles and directory pages from independent websites.
5. If no official URL is available, optionally query a permitted web search provider.
6. Generate candidate domains.
7. Compare candidate website content with the business name, location, and contact information.
8. Reject unrelated or weakly matched domains.
9. Assign a status and confidence score.
10. Record verification evidence and timestamp.

Do not classify an inaccessible website as nonexistent.

Do not invent a website URL from the business name and assume it is correct.

## 7.2 Website Matching

Use a combination of:

- Domain relevance
- Business name matching
- Address matching
- Phone number matching
- Location consistency
- Website metadata
- Structured business information where available

A website should be classified as found only when sufficient evidence supports the match.

## 7.3 Security

Website verification involves fetching external URLs.

Implement protections against server-side request forgery.

Requirements:

- Only permit HTTP and HTTPS
- Reject localhost and internal network destinations
- Reject private, loopback, link-local, and reserved IP ranges
- Validate DNS resolution
- Revalidate every redirect destination
- Enforce timeouts
- Limit response sizes
- Restrict redirects
- Avoid downloading large binary files
- Rate-limit external requests
- Respect applicable website access policies

Do not execute arbitrary website scripts on the application server.

---

# 8. Website Audit Engine

For businesses with confirmed websites, implement optional website audits.

Audit categories:

### Availability

- Website responds successfully
- Redirect behavior
- Broken links where practical
- Basic HTTP errors

### Performance

- Mobile performance
- Desktop performance
- Core Web Vitals where available
- Page loading performance

### Technical SEO

- Page title
- Meta description
- Canonical URL
- Heading structure
- Sitemap availability
- Robots.txt availability
- Basic indexability indicators

### Security

- HTTPS
- Certificate validity
- Mixed-content indicators where available

### Mobile Usability

- Responsive viewport configuration
- Mobile performance indicators
- Layout issues where supported by the auditing tool

Use PageSpeed Insights or Lighthouse for supported performance checks.

Do not claim to measure visual design age or quality precisely without reliable evidence.

Separate objective technical measurements from subjective design recommendations.

Store audit results with timestamps.

Audits must run as background jobs with quotas, timeouts, and retries.

---

# 9. Opportunity Scoring Engine

Implement an explainable rules-based scoring engine.

Score range:

0–100.

Higher scores represent greater potential opportunity for web development services.

Suggested scoring categories:

| Category                    | Maximum Points |
| --------------------------- | -------------: |
| Website presence or quality |             40 |
| Technical problems          |             20 |
| SEO problems                |             20 |
| Design concerns             |             10 |
| Trust and security concerns |             10 |

Do not automatically assign 100 points to every business without a website.

When a website is not found, assign the supported website-presence score and mark unavailable audit dimensions as unknown.

Do not count missing data as a technical failure.

Implement:

- Configurable scoring weights
- Scoring explanations
- Evidence references
- Score calculation version
- Last scoring timestamp
- Confidence indicator
- Incomplete assessment status

Allow the platform owner to adjust scoring weights through an admin configuration screen.

Provide readable explanations such as:

"Website not found after available checks."

"Mobile performance is below the configured threshold."

"Homepage is missing a meta description."

"HTTPS certificate validation failed."

Never generate unsupported claims about a business.

---

# 10. Business Search Results Interface

Create a highly functional results page.

Display:

- Business name
- Category
- City
- Country
- Address, if available
- Website status
- Opportunity score
- Confidence
- Phone number, if available
- Website URL, if verified
- Last verification date
- Save lead action

Features:

- Pagination
- Sorting
- Multi-select
- Search within results
- Status filters
- Opportunity score filters
- Save selected businesses
- View business details
- Request website verification
- Request website audit
- CSV export when permitted

Support loading, empty, error, and partial-result states.

Use a responsive desktop table and a mobile-friendly card layout.

Do not display fabricated phone numbers, scores, or website statuses.

---

# 11. Lead Management CRM

Build a lightweight CRM.

Users must be able to save discovered businesses as leads.

Lead statuses:

- New
- Researching
- Ready to Contact
- Contacted
- Replied
- Interested
- Proposal Sent
- Won
- Lost
- Not Interested

Lead detail pages should include:

- Business information
- Website verification evidence
- Opportunity score
- Website audit
- Notes
- Tags
- Outreach status
- Contact history
- Follow-up date
- Assigned workspace member
- Activity timeline

Allow users to:

- Create notes
- Update lead status
- Add tags
- Set follow-up dates
- Filter saved leads
- Export permitted lead data
- Remove leads
- Search saved leads

Do not implement automated unsolicited bulk messaging in the first release.

Design an outreach integration interface for future approved email integrations.

---

# 12. Private Owner Dashboard

Create a dedicated platform administration area.

Only the platform owner and explicitly authorized administrators may access it.

The owner dashboard must provide:

### Business Operations

- Personal saved leads
- Lead pipeline
- Search history
- Outreach activity
- Opportunity distribution

### Platform Operations

- Registered users
- Active workspaces
- Subscription status
- Search usage
- Provider usage
- API cost estimates
- Background job status
- Errors
- Quota utilization

### Configuration

- Provider enable/disable controls
- Search quotas
- Scoring weights
- Subscription plans
- Feature flags
- Usage limits
- Maintenance controls

Separate the owner's personal lead workspace from platform administration data.

Owner privileges must not be granted to ordinary customers.

---

# 13. SaaS Customer Dashboard

Every customer must have an isolated workspace.

Customer features:

- Dashboard
- Business search
- Search history
- Saved leads
- Lead details
- Website audits
- Opportunity scoring
- Usage dashboard
- Billing
- Account settings

Agency plans may support multiple team members.

Implement workspace membership and role-based permissions.

All workspace queries must be authorized on the server.

Never rely only on frontend filtering to isolate customer data.

---

# 14. Subscription System

Prepare three configurable plans.

### Free

- Limited monthly search credits
- Basic website verification
- Limited saved leads
- Basic dashboard

### Pro — Proposed $19/month

- Higher search credits
- Website audits
- Opportunity scoring
- CSV exports
- Lead management

### Agency — Proposed $49/month

- Larger search allowance
- Multiple team members
- Advanced lead management
- Higher audit limits
- Priority processing where supported

These prices are initial product hypotheses and must remain configurable.

Define credits in terms of actual billable operations rather than assuming one user search equals one provider request.

Implement server-side credit accounting.

Required behaviors:

- Reserve credits before expensive operations
- Prevent duplicate charges from retries
- Refund or reconcile credits for failed operations
- Enforce monthly limits
- Track usage history
- Support plan changes
- Handle cancelled subscriptions
- Handle failed payments
- Handle billing webhook retries

Use Stripe only after confirming merchant eligibility and credentials.

If Stripe cannot be configured, implement the billing abstraction and a clearly labeled non-production billing state.

Never simulate successful payments in production.

---

# 15. Database Architecture

Use Firestore with a workspace-based structure.

Suggested collections:

```text
users/{userId}

workspaces/{workspaceId}
  members/{userId}
  leads/{leadId}
  searches/{searchId}
  jobs/{jobId}
  outreach/{activityId}
  usage/{periodId}

plans/{planId}
subscriptions/{subscriptionId}
billingEvents/{eventId}
auditLogs/{logId}
```

Create TypeScript interfaces and validation schemas for all major entities.

Each saved lead should include:

- Workspace ID
- Business information
- Data provenance
- Website verification
- Opportunity score
- Lead status
- Notes
- Created timestamp
- Updated timestamp

Create appropriate Firestore indexes.

Implement Firestore Security Rules and server-side authorization.

Minimize database reads and writes to reduce operational costs.

Do not retain restricted third-party provider content beyond its permitted lifetime.

---

# 16. Backend API Design

Implement versioned API endpoints.

Suggested endpoints:

```text
POST   /api/v1/search
GET    /api/v1/search/:id
GET    /api/v1/search/:id/results

POST   /api/v1/verification
GET    /api/v1/verification/:id

POST   /api/v1/audits
GET    /api/v1/audits/:id

GET    /api/v1/leads
POST   /api/v1/leads
GET    /api/v1/leads/:id
PATCH  /api/v1/leads/:id
DELETE /api/v1/leads/:id

GET    /api/v1/usage
GET    /api/v1/workspaces/current

POST   /api/v1/billing/checkout
POST   /api/v1/billing/webhook

GET    /api/v1/admin/analytics
GET    /api/v1/admin/jobs
```

Adapt route paths to Next.js App Router conventions.

Use consistent API responses and structured error codes.

Implement:

- Input validation
- Authentication
- Authorization
- Rate limiting
- Pagination
- Idempotency
- Logging
- Error handling
- Request tracing where practical

Never expose external provider credentials to the client.

---

# 17. Background Job Processing

Business discovery and website auditing may require long-running operations.

Implement a job processing system.

Job types:

- Business discovery
- Website verification
- Website audit
- Opportunity scoring
- Export generation

Each job should support:

- Unique ID
- Workspace ID
- Owner ID
- Status
- Progress
- Created timestamp
- Started timestamp
- Completed timestamp
- Retry count
- Error information
- Estimated cost
- Actual usage where available

Use a production-capable queue with durable storage.

Do not rely on long-running requests inside serverless functions.

Prevent duplicate processing through idempotency keys and safe retry logic.

---

# 18. Search Cost Optimization

Cost control is essential.

Implement:

1. Provider request quotas
2. Daily spending limits
3. Monthly spending limits
4. Per-workspace usage quotas
5. Request deduplication
6. Short-lived permitted caching
7. Provider fallback where licensed
8. Search result pagination
9. Website audit limits
10. Admin usage monitoring

Do not make additional paid API calls unnecessarily.

Where possible, use low-cost or open data sources first.

Before executing an expensive search, estimate the potential cost.

If the estimated cost exceeds the configured budget, reject the operation gracefully.

Show a useful error message.

---

# 19. UI/UX Design Requirements

Create a modern, visually appealing application.

Design direction:

- Professional SaaS product
- Minimal but not empty
- Strong typography
- Spacious layouts
- Clean navigation
- Subtle motion
- Clear visual hierarchy
- Modern icons
- Accessible components
- Responsive design

Avoid making the entire application look like a generic admin template.

The product should have a distinctive visual identity.

Use a consistent design system.

### Dashboard Layout

Desktop:

- Left sidebar
- Top navigation
- Main content area
- Search and filter controls
- Analytics cards
- Results tables
- Detail panels

Mobile:

- Responsive navigation
- Compact filters
- Business cards
- Touch-friendly controls
- Clear action buttons

### UI Quality Requirements

- No overlapping components
- No broken layouts
- No placeholder buttons
- No dead links
- No fake statistics
- No unreadable text
- No horizontal overflow on mobile
- No unnecessary loading animations
- No inconsistent spacing

Add skeleton loading states, useful empty states, and actionable error messages.

Use charts only where they communicate useful information.

---

# 20. Application Pages

Implement the following routes or equivalent App Router structure:

```text
/
 /features
 /pricing
 /how-it-works
 /contact
 /login
 /register
 /forgot-password

 /dashboard
 /dashboard/search
 /dashboard/search/history
 /dashboard/leads
 /dashboard/leads/[id]
 /dashboard/audits
 /dashboard/analytics
 /dashboard/usage
 /dashboard/billing
 /dashboard/settings

 /admin
 /admin/users
 /admin/workspaces
 /admin/jobs
 /admin/providers
 /admin/usage
 /admin/settings
```

Implement real navigation between all completed pages.

Do not leave broken or misleading routes.

---

# 21. Security and Privacy

Security is mandatory.

Implement:

- Firebase Authentication
- Secure server-side token validation
- Role-based authorization
- Workspace isolation
- Input validation
- API rate limiting
- Protected secrets
- Secure payment webhook validation
- Safe external URL fetching
- Appropriate security headers
- Logging without leaking credentials
- Data deletion workflows
- Basic abuse detection

Protect against:

- Unauthorized API access
- Cross-workspace data exposure
- Server-side request forgery
- Injection attacks
- Excessive API usage
- Duplicate billing operations
- Credential exposure

Provide privacy policy and terms templates clearly marked for legal review.

Do not present generated legal text as legally approved.

---

# 22. Testing and Quality Assurance

Implement meaningful tests.

### Unit Tests

- Website URL normalization
- Website classification
- Business deduplication
- Opportunity scoring
- Credit calculations
- Permission checks

### Integration Tests

- Firebase authentication
- Workspace isolation
- Search job creation
- Provider adapter behavior
- Lead creation and updates
- Subscription webhook handling

### End-to-End Tests

- Registration
- Login
- Search
- Website verification
- Save lead
- Update lead status
- View usage
- Admin authorization

Use mocked external APIs in automated tests.

Run real API smoke tests only when credentials are configured and within explicitly approved spending limits.

Do not silently consume paid API quotas during repeated testing.

Fix TypeScript, lint, build, and test failures before reporting completion.

---

# 23. Project Structure

Use a clean, maintainable structure.

Suggested organization:

```text
business-finder/
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   ├── (admin)/
│   │   └── api/
│   ├── components/
│   │   ├── ui/
│   │   ├── dashboard/
│   │   ├── search/
│   │   ├── leads/
│   │   └── charts/
│   ├── lib/
│   │   ├── firebase/
│   │   ├── auth/
│   │   ├── providers/
│   │   ├── discovery/
│   │   ├── verification/
│   │   ├── audits/
│   │   ├── scoring/
│   │   ├── billing/
│   │   ├── security/
│   │   └── jobs/
│   ├── hooks/
│   ├── types/
│   └── config/
├── workers/
├── tests/
├── docs/
├── firestore.rules
├── firestore.indexes.json
├── .env.example
├── README.md
└── package.json
```

Adjust the structure when necessary, but maintain clear module boundaries.

---

# 24. Development Phases

Implement the project in the following order.

## Phase 1 — Foundation

- Initialize Next.js
- Configure TypeScript
- Install required dependencies
- Build the design system
- Create the marketing website
- Implement authentication
- Connect Firebase
- Create the application dashboard shell
- Implement workspace roles

## Phase 2 — Business Discovery

- Build provider adapters
- Implement real business search
- Add geographic filters
- Normalize results
- Deduplicate records
- Add search jobs and progress
- Implement API quotas

## Phase 3 — Website Intelligence

- Implement website detection
- Add website matching
- Add confidence classification
- Implement safe URL fetching
- Add website audits
- Implement opportunity scoring

## Phase 4 — Lead Management

- Build results interface
- Create lead detail pages
- Implement saved leads
- Add CRM statuses
- Add notes and tags
- Add CSV export
- Add search history

## Phase 5 — Platform Administration

- Create owner dashboard
- Implement user management
- Add usage monitoring
- Add provider configuration
- Add scoring settings
- Implement operational logs

## Phase 6 — SaaS Monetization

- Implement subscription plans
- Integrate eligible payment provider
- Add credit accounting
- Implement billing webhooks
- Add plan enforcement
- Add usage dashboards

## Phase 7 — Production Readiness

- Add comprehensive tests
- Review security
- Optimize performance
- Validate provider compliance
- Add deployment configuration
- Prepare documentation
- Fix all critical issues

Complete the phases sequentially, preserving working code between phases.

---

# 25. Environment Configuration

Create a documented `.env.example` file.

Include placeholders for:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

GOOGLE_PLACES_API_KEY=
WEBSITE_SEARCH_API_KEY=

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

NEXT_PUBLIC_APP_URL=
```

Add any additional environment variables required by the actual implementation.

Do not invent real credentials.

Do not commit secrets to Git.

If a service requires configuration, implement the integration and clearly document the missing values.

---

# 26. Documentation

Create comprehensive project documentation.

Include:

- Installation instructions
- Local development instructions
- Firebase setup
- Firestore rules and indexes
- Data provider configuration
- Google Places setup
- Website verification architecture
- Scoring algorithm explanation
- Background job configuration
- Billing configuration
- Environment variables
- Deployment guide
- API cost controls
- Security considerations
- Known limitations

Include a development status document showing completed, partially completed, blocked, and unimplemented functionality.

---

# 27. GitHub and Version Control

Use Git throughout development.

Create meaningful commits after each major completed phase.

Do not overwrite existing work unnecessarily.

If the repository is already connected to GitHub, push completed changes to the configured branch when authorized and technically possible.

If no remote repository is configured, do not invent one.

Report the steps needed to connect a remote repository.

Never force-push or overwrite remote history without explicit approval.

---

# 28. Important Implementation Rules

Follow these rules strictly:

1. Build real functionality, not just UI mockups.
2. Do not fabricate business data.
3. Do not pretend a website is absent merely because no URL was listed.
4. Do not expose API keys.
5. Do not bypass data-provider restrictions.
6. Do not create insecure website crawlers.
7. Do not treat incomplete audits as failed checks.
8. Do not silently activate paid services.
9. Do not perform unnecessary paid API calls.
10. Do not leave visible controls without functionality.
11. Do not mark unimplemented modules as completed.
12. Do not unnecessarily rewrite working code.
13. Keep the architecture modular and extensible.
14. Optimize for a solo developer maintaining the project.
15. Prioritize reliability, data accuracy, security, and low operating costs.
16. Ensure the private owner tool and public SaaS share reusable services.
17. Keep customer data isolated.
18. Implement appropriate automated tests.
19. Clearly document provider limitations and compliance requirements.
20. Do not claim deployment or payment processing is active without verification.

---

# 29. Execution Instructions

Start by inspecting the current project directory.

If an existing project is present:

- Inspect its structure.
- Identify existing functionality.
- Preserve useful working code.
- Integrate the Business Finder requirements without unnecessarily rebuilding unrelated components.

If the directory is empty:

- Initialize the project from scratch.

Then:

1. Create the application architecture.
2. Establish the database models.
3. Build the foundational application.
4. Implement the discovery engine.
5. Implement website verification.
6. Implement opportunity scoring.
7. Build the lead management dashboard.
8. Implement the owner administration area.
9. Add SaaS subscriptions and quotas.
10. Implement testing and deployment configuration.

Use a phased implementation strategy, but continue autonomously through feasible phases within the available execution environment.

Do not stop after writing a plan.

Write and integrate actual code.

If external credentials or service activation block a feature, finish the parts that can be implemented safely, record the blocker, and continue with independent modules.

At the end of each phase:

- Run available checks.
- Fix detected problems.
- Commit completed work when appropriate.
- Update the development status document.
- Continue to the next feasible phase.

Do not repeatedly ask whether to continue.

---

# 30. Final Deliverables

Deliver:

1. Functional Next.js application
2. Responsive marketing website
3. Firebase authentication
4. Workspace-based user management
5. Business discovery engine
6. Website verification engine
7. Website auditing functionality
8. Opportunity scoring system
9. Lead management CRM
10. Private owner dashboard
11. SaaS customer dashboard
12. Subscription and usage infrastructure
13. Background job processing
14. Firestore data models and security rules
15. Automated tests
16. Environment configuration template
17. Setup and deployment documentation
18. Git repository with completed commits

Clearly distinguish implemented and verified functionality from integrations awaiting credentials or deployment.

## Final Objective

Create a professional, maintainable, commercially viable Business Finder platform that enables the owner to find potential web development clients while also providing a subscription-based lead-generation product for freelancers and agencies.

The application must be genuinely useful, not merely visually impressive.

**Begin implementation now.**
