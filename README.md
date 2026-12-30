# Helpdesk Desk Flow

# MASTER PROJECT PROMPT: HELPDESK PRO — ENTERPRISE IT TICKET MANAGEMENT SYSTEM

## 1. Project Overview

Build a complete, professional, modern, responsive web application named **HelpDesk Pro — Enterprise IT Ticket Management System**.

HelpDesk Pro is an internal enterprise service management platform that enables employees to report IT issues, track support requests, communicate with IT support agents, and receive timely resolutions.

IT support agents can manage assigned tickets, investigate problems, update ticket statuses, communicate with employees, and document solutions. Administrators can manage users, departments, categories, priorities, support teams, service-level agreements, and system-wide analytics.

The application should resemble a real enterprise SaaS product used by medium-sized and large organizations.

Do not create just a static landing page or a simple dashboard mockup. Build a complete, multi-page, interactive web application with realistic navigation, functional buttons, forms, filters, tables, charts, role-specific interfaces, and connected data.

## 2. Project Objectives

The main objectives are:

- Centralize all IT support requests in one platform.
- Allow employees to create and track tickets.
- Enable support agents to prioritize, assign, investigate, and resolve tickets.
- Provide administrators with complete operational visibility.
- Monitor ticket resolution times and service-level agreements.
- Prevent invalid status changes and incomplete submissions.
- Provide searchable ticket histories and reporting.
- Deliver a professional interface suitable for a real-world company and a developer portfolio.

## 3. User Roles and Permissions

Create three distinct roles with separate dashboards and permissions.

### A. Employee

Employees should be able to:

- View their personal dashboard.
- Create new IT support tickets.
- View their own tickets.
- Search and filter their tickets.
- View ticket details and status history.
- Add comments and respond to support questions.
- Attach screenshots or supporting documents.
- Reopen eligible resolved tickets.
- View resolution notes and closure dates.
- Receive notifications when ticket statuses change.

Employees must not access other employees' private tickets.

### B. IT Support Agent

Support agents should be able to:

- View tickets assigned to them.
- View the team's unassigned ticket queue.
- Accept or claim available tickets.
- Assign tickets when permitted.
- Update ticket priority and status.
- Add internal notes that employees cannot see.
- Reply publicly to employees.
- Apply resolution categories and resolution notes.
- Mark tickets as resolved.
- Filter tickets by status, priority, department, SLA risk, and assignment.
- Search tickets by keyword, user, or ticket ID.

### C. Administrator

Administrators should have full visibility and control:

- System-wide executive dashboard with key performance indicators.
- User and role management: create, activate, deactivate, assign roles.
- Department management.
- Ticket categories and subcategories management.
- Priority levels and SLA policy configuration.
- Support teams and agent assignments.
- Audit logs and ticket history inspection.
- System settings and notification configurations.
- Reporting and CSV export capabilities.

## 4. Key Functional Modules

Build these core functional modules:

### Authentication and Role Switching

- Functional login screen with email and password fields.
- Include a quick demo switcher to switch between pre-seeded users:
  - Alex Morgan (Employee — Finance)
  - Jordan Lee (IT Support Agent — Tier 2 Support)
  - Taylor Reed (IT Administrator)
- Clear visual indicator showing the currently active user, email, and role.
- Profile menu with a logout option.

### Navigation and Shell

- Enterprise-grade sidebar navigation that adapts based on the active role.
- Top header with search bar, notification center bell with unread badge, quick "New Ticket" action button, and user profile avatar with dropdown.
- Breadcrumb navigation for nested routes.

### Dashboards (Role-Specific)

1. **Employee Dashboard**: Active tickets count, resolved count, tickets awaiting reply, recent activity, quick submit ticket widget, announcements/system status banner.
2. **Support Agent Dashboard**: My Assigned Tickets, Team Unassigned Queue, SLA Breaching Soon alert list, High/Urgent priority queue, Today's solved count.
3. **Admin Dashboard**: System KPIs (Total volume, Avg resolution time, First contact resolution %, SLA compliance %), Tickets by Status breakdown, Tickets by Category distribution chart, Team workload table, Recent audit activity.

### Ticket Management Workflow

- **Ticket Creation Form**: Title, Category, Subcategory, Priority (Low, Medium, High, Urgent), Department, Impact/Urgency selector, Rich Description, Attachment upload simulator.
- **Ticket List View**: Filterable table/grid with filters for Status, Priority, Department, Assignee, SLA status, Date range. Full-text search by ID, subject, requester. Sorting and pagination. Bulk actions for agents/admins.
- **Ticket Details View**: Complete header with ID, status badge, priority badge, SLA timer/countdown. Requester info sidebar. Two-tab conversation thread: Public replies (visible to requester) vs Internal notes (agents/admins only). Status transition buttons enforcing valid state transitions (New -> Open -> Pending -> Resolved -> Closed, with Reopen option). Activity audit log timeline.

### SLA & Escalation Engine

- Visual SLA countdown badges: On Track (Green), Approaching Breach (Yellow/Amber), Breached (Red).
- Configurable SLA thresholds by priority (e.g. Urgent: 1h first response, 4h resolution; High: 4h response, 12h resolution; Medium: 8h response, 24h resolution; Low: 24h response, 48h resolution).

### Knowledge Base / Self-Service Portal

- Searchable articles categorized by topic (Hardware, Software, VPN & Access, Email, Security).
- Article viewer with helpfulness rating.
- "Did this solve your issue?" widget before ticket submission to deflect common tickets.

### Administration & Settings

- User Management table with role assignments and status toggles.
- Categories & SLA configuration interface.
- Audit Log view.

### Notifications & Activity

- In-app notification drawer showing status updates, assignments, and mentions.
- Export to CSV functionality on ticket lists and reports.

Prioritize clean architecture, TypeScript, responsive layout with Tailwind CSS and Lucide icons, accessible UI components (shadcn/ui), and realistic mock seed data so the system feels alive and fully operational immediately upon launch.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://helpdesk-desk-flow.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d05a9aba-99d5-4abc-961c-84ba1e8a55e0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
