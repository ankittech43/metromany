import { createHash, randomUUID } from "node:crypto";
import { SQL } from "bun";

const baseUrl = Bun.env.MYSQL_ADMIN_URL ?? "mysql://root:@127.0.0.1:3306/mysql";
const databaseUrl = Bun.env.MYSQL_URL ?? "mysql://root:@127.0.0.1:3306/metromany";
const admin = new SQL(baseUrl);
await admin`CREATE DATABASE IF NOT EXISTS metromany CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`;
const db = new SQL(databaseUrl);
await db`CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NULL UNIQUE,
  mobile VARCHAR(30) NULL UNIQUE,
  password_hash CHAR(64) NOT NULL,
  role ENUM('member','admin') NOT NULL DEFAULT 'member',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT user_login_required CHECK (email IS NOT NULL OR mobile IS NOT NULL)
) ENGINE=InnoDB`;
const roleColumn = await db`SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'role' LIMIT 1`;
if (!roleColumn.length) await db`ALTER TABLE users ADD COLUMN role ENUM('member','admin') NOT NULL DEFAULT 'member' AFTER password_hash`;
await db`CREATE TABLE IF NOT EXISTS conversations (id CHAR(36) PRIMARY KEY, member_id CHAR(36) NOT NULL, participant_key VARCHAR(80) NOT NULL, participant_name VARCHAR(120) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, UNIQUE KEY unique_member_participant (member_id, participant_key), INDEX idx_conversation_member (member_id)) ENGINE=InnoDB`;
await db`CREATE TABLE IF NOT EXISTS profiles (member_id CHAR(36) PRIMARY KEY, profile_data JSON NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB`;
await db`CREATE TABLE IF NOT EXISTS preferences (member_id CHAR(36) PRIMARY KEY, preference_data JSON NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB`;
await db`CREATE TABLE IF NOT EXISTS documents (id CHAR(36) PRIMARY KEY, member_id CHAR(36) NOT NULL, document_type VARCHAR(60) NOT NULL, document_data JSON NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, UNIQUE KEY unique_member_document (member_id, document_type)) ENGINE=InnoDB`;
await db`CREATE TABLE IF NOT EXISTS messages (id CHAR(36) PRIMARY KEY, conversation_id CHAR(36) NOT NULL, sender_id CHAR(36) NOT NULL, body TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_messages_conversation (conversation_id, created_at)) ENGINE=InnoDB`;
await db`CREATE TABLE IF NOT EXISTS member_interests (id CHAR(36) PRIMARY KEY, sender_id CHAR(36) NOT NULL, recipient_key VARCHAR(80) NOT NULL, status ENUM('sent','withdrawn') NOT NULL DEFAULT 'sent', created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY unique_interest (sender_id, recipient_key)) ENGINE=InnoDB`;
await db`CREATE TABLE IF NOT EXISTS member_reports (id CHAR(36) PRIMARY KEY, reporter_id CHAR(36) NOT NULL, reported_key VARCHAR(80) NOT NULL, reason VARCHAR(120) NOT NULL DEFAULT 'Profile concern', status ENUM('open','reviewed','closed') NOT NULL DEFAULT 'open', created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_reports_status (status, created_at)) ENGINE=InnoDB`;

const email = "ankittech43@gmail.com";
const password = "test@12345678";
const passwordHash = createHash("sha256").update(password).digest("hex");
const existing = await db`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
if (existing.length) {
  await db`UPDATE users SET name = ${"Ankit"}, password_hash = ${passwordHash}, role = 'admin' WHERE email = ${email}`;
  console.log(`Seed user updated: ${email}`);
} else {
  await db`INSERT INTO users (id, name, email, password_hash, role) VALUES (${randomUUID()}, ${"Ankit"}, ${email}, ${passwordHash}, 'admin')`;
  console.log(`Seed user created: ${email}`);
}

const ankitUser = await db`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
if (ankitUser.length) {
  const ankitProfile = {
    name: "Ankit", dob: "1997-04-12", gender: "Man", maritalStatus: "Never married", height: "5 ft 9 in", city: "Delhi", motherTongue: "Hindi",
    about: "Thoughtful, family-oriented and curious to learn. I value honest communication, mutual respect and building a calm, supportive life together.",
    education: "B.Tech Computer Science", profession: "Software Engineer", company: "Technology company", income: "₹10–20 LPA", workLocation: "Gurugram / Remote",
    family: "Nuclear family", familyValues: "Moderate and progressive", siblings: "One sibling", diet: "Vegetarian", smoking: "No", drinking: "No", hobbies: "Travel, music, reading, fitness",
    religion: "Hindu", culture: "North Indian", caste: "Prefer not to disclose", subCaste: "Prefer not to disclose", horoscope: "Delhi, India · Birth details available privately", manglik: "Prefer not to disclose",
    openness: "Open to inter-caste", partnerAge: "24–30", partnerLocation: "Delhi NCR / Bengaluru", partnerEducation: "Graduate or above", partnerReligion: "No strict preference", expectations: "Looking for a kind, emotionally mature and supportive partner who values family, equality and personal growth.",
    photoCount: 1, profileType: "marriage", privacy: { showCommunity: false, showIncome: false }, completion: 100
  };
  const ankitProfileJson = JSON.stringify(ankitProfile);
  await db`INSERT INTO profiles (member_id, profile_data) VALUES (${ankitUser[0].id}, ${ankitProfileJson}) ON DUPLICATE KEY UPDATE profile_data = ${ankitProfileJson}, updated_at = CURRENT_TIMESTAMP`;
  console.log("Ankit profile details seeded");
}

const demoPassword = "Demo@123456";
const demoPasswordHash = createHash("sha256").update(demoPassword).digest("hex");
const demoMembers = [
  { name: "Arjun Mehta", email: "arjun.mehta@metromany.demo", gender: "male", religion: "Hindu", caste: "Brahmin", culture: "North Indian", intercaste: false, city: "Delhi", occupation: "Product Manager", education: "MBA, IIM Ahmedabad", imageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=85" },
  { name: "Kabir Singh", email: "kabir.singh@metromany.demo", gender: "male", religion: "Sikh", caste: "Jat", culture: "Punjabi", intercaste: true, city: "Chandigarh", occupation: "Architect", education: "B.Arch, SPA Delhi", imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85" },
  { name: "Rohan Nair", email: "rohan.nair@metromany.demo", gender: "male", religion: "Hindu", caste: "Nair", culture: "Malayali", intercaste: true, city: "Bengaluru", occupation: "Software Engineer", education: "B.Tech, NIT Calicut", imageUrl: "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=900&q=85" },
  { name: "Vikram Rao", email: "vikram.rao@metromany.demo", gender: "male", religion: "Hindu", caste: "Reddy", culture: "Telugu", intercaste: false, city: "Hyderabad", occupation: "Investment Analyst", education: "CA, CFA", imageUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=85" },
  { name: "Aditya Khan", email: "aditya.khan@metromany.demo", gender: "male", religion: "Muslim", caste: "Sunni", culture: "Indian Muslim", intercaste: true, city: "Mumbai", occupation: "Doctor", education: "MBBS, KEM Mumbai", imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85" },
  { name: "Priya Sharma", email: "priya.sharma@metromany.demo", gender: "female", religion: "Hindu", caste: "Brahmin", culture: "North Indian", intercaste: false, city: "Delhi", occupation: "Product Designer", education: "B.Des, NID Ahmedabad", imageUrl: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=900&q=85" },
  { name: "Meera Kapoor", email: "meera.kapoor@metromany.demo", gender: "female", religion: "Hindu", caste: "Khatri", culture: "Punjabi", intercaste: true, city: "Bengaluru", occupation: "Doctor", education: "MD, AIIMS Delhi", imageUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85" },
  { name: "Riya Malhotra", email: "riya.malhotra@metromany.demo", gender: "female", religion: "Hindu", caste: "Bania", culture: "North Indian", intercaste: true, city: "Gurugram", occupation: "Architect", education: "M.Arch, CEPT", imageUrl: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=900&q=85" },
  { name: "Aisha Khan", email: "aisha.khan@metromany.demo", gender: "female", religion: "Muslim", caste: "Sunni", culture: "Indian Muslim", intercaste: false, city: "Mumbai", occupation: "Consultant", education: "MBA, ISB Hyderabad", imageUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85" },
  { name: "Ananya Iyer", email: "ananya.iyer@metromany.demo", gender: "female", religion: "Hindu", caste: "Brahmin", culture: "Tamil", intercaste: true, city: "Chennai", occupation: "Research Scientist", education: "PhD, IISc Bengaluru", imageUrl: "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=900&q=85" }
];

for (const member of demoMembers) {
  const found = await db`SELECT id FROM users WHERE email = ${member.email} LIMIT 1`;
  const memberId = found[0]?.id ?? randomUUID();
  if (found.length) {
    await db`UPDATE users SET name = ${member.name}, password_hash = ${demoPasswordHash}, role = 'member' WHERE id = ${memberId}`;
  } else {
    await db`INSERT INTO users (id, name, email, password_hash, role) VALUES (${memberId}, ${member.name}, ${member.email}, ${demoPasswordHash}, 'member')`;
  }
  const profileData = JSON.stringify({ ...member, demo: true, lookingFor: "marriage", verified: true });
  await db`INSERT INTO profiles (member_id, profile_data) VALUES (${memberId}, ${profileData}) ON DUPLICATE KEY UPDATE profile_data = ${profileData}, updated_at = CURRENT_TIMESTAMP`;
}
console.log(`Demo members ready: ${demoMembers.length} (login password: ${demoPassword})`);
