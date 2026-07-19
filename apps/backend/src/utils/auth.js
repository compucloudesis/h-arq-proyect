import crypto from "node:crypto";

const sessions = new Map();

export function makeToken(user) {
  const raw = `${user.id}:${user.email}:${Date.now()}:${crypto.randomUUID()}`;
  return Buffer.from(raw).toString("base64url");
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(String(password), salt, 120000, 64, "sha512").toString("hex");
  return { salt, hash, stored: `${salt}:${hash}` };
}

export function verifyPassword(user, password) {
  const stored = String(user.passwordHash || "");
  const [salt, currentHash] = stored.split(":");
  if (!salt || !currentHash) return false;
  const { hash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(currentHash));
}

export function publicUser(user) {
  return {
    id: user.dni || user.id,
    name: user.name,
    lastName: user.lastName,
    dni: user.dni,
    phone: user.phone,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

export function getAuthUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;
  return sessions.get(token) || null;
}

export function saveSession(token, user) {
  sessions.set(token, user);
}

export function clearSessions() {
  sessions.clear();
}
