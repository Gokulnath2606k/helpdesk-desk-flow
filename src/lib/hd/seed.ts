import { DEFAULT_SLA } from "./rules";
import type { Article, Category, HDState, Priority, Status, Team, Ticket, User } from "./types";

const H = 3_600_000;

export const DEMO_IDS = { employee: "u-alex", agent: "u-jordan", admin: "u-taylor" } as const;

const users: User[] = [
  { id: "u-alex", name: "Alex Morgan", email: "alex.morgan@northwind.io", role: "employee", department: "Finance", title: "Financial Analyst", active: true },
  { id: "u-jordan", name: "Jordan Lee", email: "jordan.lee@northwind.io", role: "agent", department: "IT", title: "Support Engineer", team: "Tier 2 Support", active: true },
  { id: "u-taylor", name: "Taylor Reed", email: "taylor.reed@northwind.io", role: "admin", department: "IT", title: "IT Administrator", active: true },
  { id: "u-priya", name: "Priya Shah", email: "priya.shah@northwind.io", role: "agent", department: "IT", title: "Service Desk Analyst", team: "Tier 1 Service Desk", active: true },
  { id: "u-marcus", name: "Marcus Webb", email: "marcus.webb@northwind.io", role: "agent", department: "IT", title: "Network Engineer", team: "Infrastructure", active: true },
  { id: "u-elena", name: "Elena Rossi", email: "elena.rossi@northwind.io", role: "agent", department: "IT", title: "Security Analyst", team: "Security Operations", active: true },
  { id: "u-sam", name: "Sam Okafor", email: "sam.okafor@northwind.io", role: "employee", department: "Sales", title: "Account Executive", active: true },
  { id: "u-mia", name: "Mia Chen", email: "mia.chen@northwind.io", role: "employee", department: "Marketing", title: "Content Lead", active: true },
  { id: "u-noah", name: "Noah Fischer", email: "noah.fischer@northwind.io", role: "employee", department: "Operations", title: "Logistics Manager", active: true },
  { id: "u-grace", name: "Grace Kim", email: "grace.kim@northwind.io", role: "employee", department: "Human Resources", title: "HR Partner", active: true },
  { id: "u-leo", name: "Leo Barros", email: "leo.barros@northwind.io", role: "employee", department: "Engineering", title: "Backend Developer", active: true },
  { id: "u-ava", name: "Ava Novak", email: "ava.novak@northwind.io", role: "employee", department: "Legal", title: "Counsel", active: false },
];

const categories: Category[] = [
  { name: "Hardware", subcategories: ["Laptop", "Monitor", "Printer", "Peripherals", "Mobile Device"] },
  { name: "Software", subcategories: ["Installation", "Licensing", "Crash / Error", "Update"] },
  { name: "VPN & Access", subcategories: ["VPN", "Password Reset", "Permissions", "MFA"] },
  { name: "Email", subcategories: ["Outlook", "Shared Mailbox", "Distribution List", "Spam"] },
  { name: "Network", subcategories: ["Wi-Fi", "Wired", "Slow Connection"] },
  { name: "Security", subcategories: ["Phishing Report", "Malware", "Lost Device"] },
];

const departments = ["Finance", "Sales", "Marketing", "Operations", "Human Resources", "Engineering", "Legal", "IT"];

const teams: Team[] = [
  { name: "Tier 1 Service Desk", description: "First-line triage, password resets, how-to", memberIds: ["u-priya"] },
  { name: "Tier 2 Support", description: "Escalated software & hardware issues", memberIds: ["u-jordan"] },
  { name: "Infrastructure", description: "Network, VPN, servers", memberIds: ["u-marcus"] },
  { name: "Security Operations", description: "Incidents, phishing, access reviews", memberIds: ["u-elena"] },
];

const templates: [string, string, string, string, string][] = [
  ["Laptop won't boot after Windows update", "Hardware", "Laptop", "Tier 2 Support", "Since this morning's forced update my laptop shows a blue screen with INACCESSIBLE_BOOT_DEVICE and restarts in a loop."],
  ["VPN disconnects every 10 minutes", "VPN & Access", "VPN", "Infrastructure", "When working from home the GlobalProtect VPN drops roughly every 10 minutes, killing my SAP session."],
  ["Need Power BI Pro license", "Software", "Licensing", "Tier 1 Service Desk", "I need a Power BI Pro license to publish the quarterly finance dashboards to the shared workspace."],
  ["Suspicious invoice email received", "Security", "Phishing Report", "Security Operations", "Got an email from 'accounts@n0rthwind.io' with an invoice attachment asking to update bank details."],
  ["Outlook keeps asking for password", "Email", "Outlook", "Tier 1 Service Desk", "Outlook prompts for credentials every few minutes even after entering the correct password."],
  ["Second monitor not detected", "Hardware", "Monitor", "Tier 2 Support", "The docking station no longer detects my second Dell monitor. Tried another cable."],
  ["Access to Finance shared drive", "VPN & Access", "Permissions", "Tier 1 Service Desk", "Please grant read/write access to \\\\fs01\\finance\\close for the month-end team."],
  ["Wi-Fi extremely slow on 3rd floor", "Network", "Slow Connection", "Infrastructure", "Speed tests on the 3rd floor east wing show under 2 Mbps since Monday."],
  ["Excel crashes opening large workbooks", "Software", "Crash / Error", "Tier 2 Support", "Excel crashes immediately when opening any workbook over 50MB. Event log shows mso.dll fault."],
  ["MFA device replacement", "VPN & Access", "MFA", "Security Operations", "I got a new phone and can't approve Authenticator prompts anymore."],
  ["Printer on 2nd floor jamming", "Hardware", "Printer", "Tier 1 Service Desk", "HP LaserJet near the kitchen jams on every duplex job."],
  ["Add me to sales-emea distribution list", "Email", "Distribution List", "Tier 1 Service Desk", "I moved to the EMEA team and need to receive the sales-emea emails."],
  ["Adobe Acrobat install request", "Software", "Installation", "Tier 1 Service Desk", "Need Acrobat Pro for redlining contracts."],
  ["Lost company phone at airport", "Security", "Lost Device", "Security Operations", "Left my iPhone at JFK terminal 4. Please wipe it remotely."],
  ["Password reset for ERP", "VPN & Access", "Password Reset", "Tier 1 Service Desk", "Locked out of the ERP after too many attempts."],
  ["Keyboard keys sticking", "Hardware", "Peripherals", "Tier 1 Service Desk", "Several keys on my wireless keyboard stick. Requesting a replacement."],
];

const statusMix: Status[] = ["new", "open", "open", "pending", "resolved", "closed", "new", "open", "resolved", "pending", "closed", "open"];
const priorityMix: Priority[] = ["medium", "high", "low", "urgent", "medium", "high", "low", "medium", "urgent", "medium", "high", "low", "medium"];
const requesters = ["u-alex", "u-sam", "u-mia", "u-noah", "u-grace", "u-leo", "u-alex"];
const agentsByTeam: Record<string, string> = {
  "Tier 1 Service Desk": "u-priya",
  "Tier 2 Support": "u-jordan",
  Infrastructure: "u-marcus",
  "Security Operations": "u-elena",
};

function buildTickets(now: number): Ticket[] {
  const out: Ticket[] = [];
  for (let i = 0; i < 42; i++) {
    const [title, category, subcategory, team, description] = templates[i % templates.length];
    const status = statusMix[i % statusMix.length];
    const priority = priorityMix[i % priorityMix.length];
    const requesterId = requesters[i % requesters.length];
    const requester = users.find((u) => u.id === requesterId)!;
    const ageH = [0.5, 2, 3, 6, 9, 14, 20, 30, 44, 60, 90, 130, 200][i % 13] + (i % 5);
    const createdAt = now - ageH * H;
    let assigneeId: string | null = status === "new" ? null : agentsByTeam[team];
    if (team === "Tier 2 Support" && status !== "new") assigneeId = "u-jordan";
    if (i % 7 === 3 && status === "open") assigneeId = "u-jordan";
    const id = `HD-${1001 + i}`;
    const t: Ticket = {
      id,
      title,
      description,
      category,
      subcategory,
      priority,
      status,
      department: requester.department,
      impact: (["individual", "team", "department", "individual"] as const)[i % 4],
      requesterId,
      assigneeId,
      team,
      createdAt,
      updatedAt: createdAt + H * 0.5,
      attachments: i % 3 === 0 ? [{ name: "screenshot.png", size: 284_000 }] : [],
      comments: [],
      history: [{ id: `${id}-e0`, at: createdAt, actorId: requesterId, action: "Ticket created" }],
    };
    if (assigneeId) {
      t.firstResponseAt = createdAt + H * 0.4;
      t.history.push({ id: `${id}-e1`, at: createdAt + H * 0.3, actorId: assigneeId, action: `Assigned to ${users.find((u) => u.id === assigneeId)!.name}` });
      t.comments.push({ id: `${id}-c1`, authorId: assigneeId, body: "Thanks for reporting this. I'm looking into it now and will update you shortly.", internal: false, createdAt: createdAt + H * 0.4 });
      t.comments.push({ id: `${id}-c2`, authorId: assigneeId, body: "Checked logs — looks related to last week's config change. Will verify with Infra.", internal: true, createdAt: createdAt + H * 0.6 });
    }
    if (status === "pending") {
      t.comments.push({ id: `${id}-c3`, authorId: assigneeId!, body: "Could you confirm whether this happens on another device as well?", internal: false, createdAt: createdAt + H });
      t.history.push({ id: `${id}-e2`, at: createdAt + H, actorId: assigneeId!, action: "Status changed Open → Pending" });
    }
    if (status === "resolved" || status === "closed") {
      const resolvedAt = createdAt + Math.min(ageH * 0.6, (i % 2 ? 6 : 30)) * H;
      t.resolvedAt = resolvedAt;
      t.resolutionCategory = ["Configuration change", "Hardware replaced", "User education", "Software reinstalled"][i % 4];
      t.resolutionNote = "Applied fix and verified with the requester. Monitoring for recurrence.";
      t.history.push({ id: `${id}-e3`, at: resolvedAt, actorId: assigneeId ?? "u-jordan", action: "Status changed Open → Resolved" });
      if (status === "closed") {
        t.closedAt = resolvedAt + 24 * H;
        t.history.push({ id: `${id}-e4`, at: t.closedAt, actorId: "u-taylor", action: "Status changed Resolved → Closed" });
      }
    }
    t.updatedAt = Math.max(...t.history.map((h) => h.at), ...t.comments.map((c) => c.createdAt));
    out.push(t);
  }
  return out;
}

const articles = (now: number): Article[] => [
  { id: "kb-vpn-setup", title: "Connecting to the corporate VPN", topic: "VPN & Access", summary: "Install GlobalProtect and connect from home or travel.", body: ["Download GlobalProtect from the Software Center.", "Enter the portal address vpn.northwind.io and sign in with your corporate credentials.", "Approve the MFA prompt on your Authenticator app.", "If the connection drops repeatedly, switch from Wi-Fi 5GHz to 2.4GHz or use a wired connection, then reconnect."], views: 1840, helpful: 212, notHelpful: 14, updatedAt: now - 10 * 24 * H },
  { id: "kb-password-reset", title: "Reset your password with self-service", topic: "VPN & Access", summary: "Unlock your account in under 2 minutes without a ticket.", body: ["Go to passwordreset.northwind.io.", "Verify your identity with MFA.", "Choose a password with at least 14 characters.", "Wait 5 minutes for the change to sync to VPN and email."], views: 3220, helpful: 410, notHelpful: 22, updatedAt: now - 3 * 24 * H },
  { id: "kb-outlook-prompts", title: "Outlook keeps asking for credentials", topic: "Email", summary: "Clear cached credentials to stop repeated sign-in prompts.", body: ["Close Outlook.", "Open Credential Manager and remove entries starting with MicrosoftOffice.", "Restart Outlook and sign in once.", "If prompts continue, create a new Outlook profile from Control Panel > Mail."], views: 990, helpful: 120, notHelpful: 18, updatedAt: now - 20 * 24 * H },
  { id: "kb-dock-monitors", title: "Docking station not detecting monitors", topic: "Hardware", summary: "Firmware and driver steps for Dell WD19 docks.", body: ["Disconnect the dock power for 30 seconds.", "Update dock firmware through Dell Command Update.", "Install the latest DisplayLink driver.", "Try each monitor individually to isolate a faulty cable."], views: 640, helpful: 71, notHelpful: 9, updatedAt: now - 40 * 24 * H },
  { id: "kb-phishing", title: "How to report a phishing email", topic: "Security", summary: "Use the Report button so Security can quarantine it fast.", body: ["Do not click links or open attachments.", "Click 'Report Phishing' in the Outlook ribbon.", "If you already clicked a link, reset your password immediately and open an Urgent ticket."], views: 1500, helpful: 300, notHelpful: 5, updatedAt: now - 7 * 24 * H },
  { id: "kb-software-request", title: "Requesting new software", topic: "Software", summary: "Approved apps install instantly from Software Center.", body: ["Open Software Center from the Start menu.", "Search the catalog; approved apps install without a ticket.", "For licensed apps, submit a Software > Licensing ticket with business justification."], views: 870, helpful: 95, notHelpful: 11, updatedAt: now - 15 * 24 * H },
  { id: "kb-mfa-new-phone", title: "Moving MFA to a new phone", topic: "Security", summary: "Transfer Authenticator before wiping your old device.", body: ["Sign in to mysignins.northwind.io from your laptop.", "Add a new Authenticator method and scan the QR code with the new phone.", "Remove the old device. If you no longer have the old phone, open an MFA ticket."], views: 720, helpful: 88, notHelpful: 7, updatedAt: now - 5 * 24 * H },
  { id: "kb-printer-jam", title: "Clearing printer paper jams", topic: "Hardware", summary: "Safe steps for HP LaserJet duplex jams.", body: ["Open the rear duplex door and pull paper gently in the direction of travel.", "Check the tray guides match the paper size.", "Use 80gsm paper for duplex jobs."], views: 410, helpful: 40, notHelpful: 6, updatedAt: now - 60 * 24 * H },
];

export function createSeed(now = Date.now()): HDState {
  const tickets = buildTickets(now);
  return {
    users,
    tickets,
    categories,
    departments,
    teams,
    sla: DEFAULT_SLA,
    articles: articles(now),
    settings: {
      companyName: "Northwind Industries",
      reopenWindowDays: 7,
      emailNotifications: true,
      autoCloseDays: 3,
      announcement: "Scheduled maintenance: Email services will be briefly unavailable Saturday 02:00–04:00 UTC.",
    },
    notifications: [
      { id: "n1", userId: "u-alex", text: "HD-1002 status changed to Open", ticketId: "HD-1002", read: false, at: now - 2 * H },
      { id: "n2", userId: "u-alex", text: "Jordan Lee replied on HD-1022", ticketId: "HD-1022", read: false, at: now - 5 * H },
      { id: "n3", userId: "u-jordan", text: "HD-1009 was assigned to you", ticketId: "HD-1009", read: false, at: now - 1 * H },
      { id: "n4", userId: "u-jordan", text: "SLA at risk on HD-1004", ticketId: "HD-1004", read: false, at: now - 3 * H },
      { id: "n5", userId: "u-taylor", text: "3 tickets breached SLA today", read: false, at: now - 4 * H },
      { id: "n6", userId: "u-taylor", text: "New user Leo Barros activated", read: true, at: now - 30 * H },
    ],
    audit: [
      { id: "a1", at: now - 30 * H, actorId: "u-taylor", action: "Activated user", target: "Leo Barros" },
      { id: "a2", at: now - 50 * H, actorId: "u-taylor", action: "Updated SLA policy", target: "High priority" },
      { id: "a3", at: now - 70 * H, actorId: "u-taylor", action: "Deactivated user", target: "Ava Novak" },
      { id: "a4", at: now - 5 * H, actorId: "u-jordan", action: "Resolved ticket", target: "HD-1005" },
      { id: "a5", at: now - 2 * H, actorId: "u-priya", action: "Claimed ticket", target: "HD-1003" },
    ],
    nextTicketNo: 1001 + tickets.length,
  };
}
