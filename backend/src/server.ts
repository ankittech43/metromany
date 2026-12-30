import { createHash, randomUUID } from "node:crypto";
import { SQL } from "bun";

const port = Number(Bun.argv[2] ?? Bun.env.BACKEND_PORT ?? 4000);
const mysqlUrl = Bun.env.MYSQL_URL ?? "mysql://root:@127.0.0.1:3306/metromany";
const db = new SQL(mysqlUrl);
const hashPassword = (value: string) => createHash("sha256").update(value).digest("hex");
const normalize = (value: string) => value.trim().toLowerCase();
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isMobile = (value: string) => /^\+?[0-9\s()-]{8,18}$/.test(value);
const cors = { "Access-Control-Allow-Origin": Bun.env.FRONTEND_ORIGIN ?? "*", "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Member-ID", "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS" };
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { ...cors, "Cache-Control": "no-store" } });
const ensureCommunicationTables = async () => {
  await db`CREATE TABLE IF NOT EXISTS profiles (member_id CHAR(36) PRIMARY KEY, profile_data JSON NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB`;
  await db`CREATE TABLE IF NOT EXISTS preferences (member_id CHAR(36) PRIMARY KEY, preference_data JSON NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB`;
  await db`CREATE TABLE IF NOT EXISTS documents (id CHAR(36) PRIMARY KEY, member_id CHAR(36) NOT NULL, document_type VARCHAR(60) NOT NULL, document_data JSON NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, UNIQUE KEY unique_member_document (member_id, document_type)) ENGINE=InnoDB`;
  await db`CREATE TABLE IF NOT EXISTS conversations (id CHAR(36) PRIMARY KEY, member_id CHAR(36) NOT NULL, participant_key VARCHAR(80) NOT NULL, participant_name VARCHAR(120) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, UNIQUE KEY unique_member_participant (member_id, participant_key), INDEX idx_conversation_member (member_id)) ENGINE=InnoDB`;
  await db`CREATE TABLE IF NOT EXISTS messages (id CHAR(36) PRIMARY KEY, conversation_id CHAR(36) NOT NULL, sender_id CHAR(36) NOT NULL, body TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_messages_conversation (conversation_id, created_at)) ENGINE=InnoDB`;
  await db`CREATE TABLE IF NOT EXISTS member_interests (id CHAR(36) PRIMARY KEY, sender_id CHAR(36) NOT NULL, recipient_key VARCHAR(80) NOT NULL, status ENUM('sent','withdrawn') NOT NULL DEFAULT 'sent', created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY unique_interest (sender_id, recipient_key)) ENGINE=InnoDB`;
  await db`CREATE TABLE IF NOT EXISTS member_reports (id CHAR(36) PRIMARY KEY, reporter_id CHAR(36) NOT NULL, reported_key VARCHAR(80) NOT NULL, reason VARCHAR(120) NOT NULL DEFAULT 'Profile concern', status ENUM('open','reviewed','closed') NOT NULL DEFAULT 'open', created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_reports_status (status, created_at)) ENGINE=InnoDB`;
};

async function api(req: Request, path: string) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  try {
    if ((req.method === "GET" || req.method === "POST" || req.method === "PUT") && (path === "/api/profile" || path === "/api/preferences" || path === "/api/documents" || path === "/api/conversations" || path === "/api/interests" || path === "/api/reports" || path.startsWith("/api/conversations/"))) await ensureCommunicationTables();
    if (req.method === "POST" && path === "/api/auth/register") {
      const body = await req.json().catch(() => ({}));
      const name = String(body.name ?? "").trim();
      const identifier = normalize(String(body.identifier ?? ""));
      const password = String(body.password ?? "");
      if (name.length < 2) return json({ message: "Please enter your full name." }, 400);
      if (!isEmail(identifier) && !isMobile(identifier)) return json({ message: "Enter a valid email address or mobile number." }, 400);
      if (password.length < 8) return json({ message: "Password must be at least 8 characters." }, 400);
      const email = isEmail(identifier) ? identifier : null;
      const mobile = isMobile(identifier) ? identifier : null;
      const existing = await db`SELECT id FROM users WHERE email = ${email} OR mobile = ${mobile} LIMIT 1`;
      if (existing.length) return json({ message: "An account already exists with this login." }, 409);
      const id = randomUUID();
      await db`INSERT INTO users (id, name, email, mobile, password_hash, role) VALUES (${id}, ${name}, ${email}, ${mobile}, ${hashPassword(password)}, 'member')`;
      return json({ user: { id, name, email, mobile, role: 'member' } }, 201);
    }
    if (req.method === "POST" && path === "/api/auth/login") {
      const body = await req.json().catch(() => ({}));
      const identifier = normalize(String(body.identifier ?? ""));
      const password = String(body.password ?? "");
      const rows = await db`SELECT id, name, email, mobile, password_hash, role FROM users WHERE email = ${identifier} OR mobile = ${identifier} LIMIT 1`;
      const user = rows[0];
      if (!user || user.password_hash !== hashPassword(password)) return json({ message: "The login details do not match our records." }, 401);
      return json({ user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile, role: user.role ?? 'member' } });
    }
    if (req.method === "GET" && path === "/api/health") return json({ ok: true, service: "metromany-backend", database: "mysql" });
    if (req.method === "GET" && path === "/api/matches") {
      const memberId = String(req.headers.get("x-member-id") ?? "").trim();
      const rows = await db`SELECT u.id, u.name, u.email, p.profile_data AS profileData FROM users u INNER JOIN profiles p ON p.member_id = u.id WHERE u.id <> ${memberId || ""} AND JSON_EXTRACT(p.profile_data, '$.demo') = true ORDER BY u.name`;
      const profiles = rows.map((row: any, index: number) => {
        const data = typeof row.profileData === "string" ? JSON.parse(row.profileData) : row.profileData;
        return { id: row.id, name: row.name, email: row.email, ...data, matchScore: `${94 - (index % 5) * 3}%` };
      });
      return json({ profiles });
    }
    if (req.method === "GET" && path === "/api/profile") {
      const memberId = String(req.headers.get("x-member-id") ?? "").trim();
      if (!memberId) return json({ message: "Member identity is required." }, 400);
      const rows = await db`SELECT profile_data AS profileData, updated_at AS updatedAt FROM profiles WHERE member_id = ${memberId} LIMIT 1`;
      return json({ profile: rows.length ? (typeof rows[0].profileData === "string" ? JSON.parse(rows[0].profileData) : rows[0].profileData) : null, updatedAt: rows[0]?.updatedAt ?? null });
    }
    if (req.method === "PUT" && path === "/api/profile") {
      const memberId = String(req.headers.get("x-member-id") ?? "").trim();
      const body = await req.json().catch(() => ({}));
      if (!memberId || !body || typeof body !== "object") return json({ message: "Profile data is required." }, 400);
      const profileData = JSON.stringify(body);
      await db`INSERT INTO profiles (member_id, profile_data) VALUES (${memberId}, ${profileData}) ON DUPLICATE KEY UPDATE profile_data = ${profileData}, updated_at = CURRENT_TIMESTAMP`;
      return json({ ok: true, profile: body });
    }
    if (req.method === "GET" && path === "/api/preferences") {
      const memberId = String(req.headers.get("x-member-id") ?? "").trim();
      if (!memberId) return json({ message: "Member identity is required." }, 400);
      const rows = await db`SELECT preference_data AS preferenceData, updated_at AS updatedAt FROM preferences WHERE member_id = ${memberId} LIMIT 1`;
      return json({ preferences: rows.length ? (typeof rows[0].preferenceData === "string" ? JSON.parse(rows[0].preferenceData) : rows[0].preferenceData) : null, updatedAt: rows[0]?.updatedAt ?? null });
    }
    if (req.method === "PUT" && path === "/api/preferences") {
      const memberId = String(req.headers.get("x-member-id") ?? "").trim();
      const body = await req.json().catch(() => ({}));
      if (!memberId || !body || typeof body !== "object") return json({ message: "Preference data is required." }, 400);
      const preferenceData = JSON.stringify(body);
      await db`INSERT INTO preferences (member_id, preference_data) VALUES (${memberId}, ${preferenceData}) ON DUPLICATE KEY UPDATE preference_data = ${preferenceData}, updated_at = CURRENT_TIMESTAMP`;
      return json({ ok: true, preferences: body });
    }
    if (req.method === "GET" && path === "/api/documents") {
      const memberId = String(req.headers.get("x-member-id") ?? "").trim();
      if (!memberId) return json({ message: "Member identity is required." }, 400);
      const rows = await db`SELECT document_type AS documentType, document_data AS documentData, updated_at AS updatedAt FROM documents WHERE member_id = ${memberId} ORDER BY updated_at DESC`;
      return json({ documents: rows.map((row: any) => ({ documentType: row.documentType, data: typeof row.documentData === "string" ? JSON.parse(row.documentData) : row.documentData, updatedAt: row.updatedAt })) });
    }
    if (req.method === "PUT" && path === "/api/documents") {
      const memberId = String(req.headers.get("x-member-id") ?? "").trim();
      const body = await req.json().catch(() => ({}));
      const documentType = String(body.documentType ?? "").trim();
      const documentData = body.data;
      if (!memberId || !documentType || !documentData || typeof documentData !== "object") return json({ message: "Document data is required." }, 400);
      const id = randomUUID();
      const payload = JSON.stringify(documentData);
      await db`INSERT INTO documents (id, member_id, document_type, document_data) VALUES (${id}, ${memberId}, ${documentType}, ${payload}) ON DUPLICATE KEY UPDATE document_data = ${payload}, updated_at = CURRENT_TIMESTAMP`;
      return json({ ok: true, documentType, data: documentData });
    }
    if (req.method === "GET" && path === "/api/conversations") {
      const memberId = String(req.headers.get("x-member-id") ?? "").trim();
      if (!memberId) return json({ message: "Member identity is required." }, 400);
      const rows = await db`SELECT id, participant_key AS participantKey, participant_name AS participantName, updated_at AS updatedAt FROM conversations WHERE member_id = ${memberId} ORDER BY updated_at DESC`;
      return json({ conversations: rows });
    }
    if (req.method === "POST" && path === "/api/conversations") {
      const body = await req.json().catch(() => ({}));
      const memberId = String(body.memberId ?? "").trim();
      const participantKey = String(body.participantKey ?? "").trim();
      const participantName = String(body.participantName ?? "").trim();
      if (!memberId || !participantKey || !participantName) return json({ message: "Conversation participants are required." }, 400);
      const existing = await db`SELECT id, participant_key, participant_name FROM conversations WHERE member_id = ${memberId} AND participant_key = ${participantKey} LIMIT 1`;
      if (existing.length) return json({ conversation: existing[0] });
      const id = randomUUID();
      await db`INSERT INTO conversations (id, member_id, participant_key, participant_name) VALUES (${id}, ${memberId}, ${participantKey}, ${participantName})`;
      return json({ conversation: { id, participantKey, participantName } }, 201);
    }
    if (req.method === "POST" && path.match(/^\/api\/conversations\/[^/]+\/messages$/)) {
      const conversationId = path.split("/")[3];
      const body = await req.json().catch(() => ({}));
      const senderId = String(body.senderId ?? "").trim();
      const message = String(body.body ?? "").trim();
      if (!senderId || message.length < 1 || message.length > 4000) return json({ message: "Enter a message up to 4000 characters." }, 400);
      const exists = await db`SELECT id FROM conversations WHERE id = ${conversationId} AND member_id = ${senderId} LIMIT 1`;
      if (!exists.length) return json({ message: "Conversation not found." }, 404);
      const id = randomUUID();
      await db`INSERT INTO messages (id, conversation_id, sender_id, body) VALUES (${id}, ${conversationId}, ${senderId}, ${message})`;
      await db`UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ${conversationId}`;
      return json({ message: { id, conversationId, senderId, body: message } }, 201);
    }
    if (req.method === "GET" && path.match(/^\/api\/conversations\/[^/]+\/messages$/)) {
      const conversationId = path.split("/")[3];
      const rows = await db`SELECT id, conversation_id AS conversationId, sender_id AS senderId, body, created_at AS createdAt FROM messages WHERE conversation_id = ${conversationId} ORDER BY created_at ASC`;
      return json({ messages: rows });
    }
    if (req.method === "POST" && path === "/api/interests") {
      const body = await req.json().catch(() => ({}));
      const senderId = String(body.senderId ?? "").trim();
      const recipientKey = String(body.recipientKey ?? "").trim();
      if (!senderId || !recipientKey) return json({ message: "Interest participants are required." }, 400);
      await db`INSERT INTO member_interests (id, sender_id, recipient_key) VALUES (${randomUUID()}, ${senderId}, ${recipientKey}) ON DUPLICATE KEY UPDATE status = 'sent'`;
      return json({ ok: true, status: "sent" }, 201);
    }
    if (req.method === "POST" && path === "/api/reports") {
      const body = await req.json().catch(() => ({}));
      const reporterId = String(body.reporterId ?? "").trim();
      const reportedKey = String(body.reportedKey ?? "").trim();
      const reason = String(body.reason ?? "Profile concern").trim().slice(0, 120);
      if (!reporterId || !reportedKey) return json({ message: "Report participants are required." }, 400);
      await db`INSERT INTO member_reports (id, reporter_id, reported_key, reason) VALUES (${randomUUID()}, ${reporterId}, ${reportedKey}, ${reason})`;
      return json({ ok: true, status: "open" }, 201);
    }
    return json({ message: "Not found" }, 404);
  } catch (error) {
    console.error(error);
    return json({ message: "Backend or MySQL is not ready. Check MYSQL_URL and run database/schema.sql." }, 503);
  }
}

Bun.serve({ hostname: "0.0.0.0", port, async fetch(req) { return api(req, new URL(req.url).pathname); } });
console.log(`MetroMany backend running at http://0.0.0.0:${port}`);
