import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { getPrisma } from "../prisma";

export const SESSION_COOKIE_NAME = "session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getSessionForToken(token: string | undefined) {
  if (!token || token.length > 512) {
    return null;
  }

  return getPrisma().session.findFirst({
    where: {
      tokenHash: hashSessionToken(token),
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
    },
  });
}

export async function getCurrentSession() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return getSessionForToken(token);
}

export async function createSession(userId: string, remember: boolean) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_MS * (remember ? 4 : 1),
  );

  await getPrisma().session.create({
    data: {
      id: randomUUID(),
      tokenHash: hashSessionToken(token),
      userId,
      expiresAt,
    },
  });

  (await cookies()).set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function revokeSessionForToken(token: string) {
  if (token.length > 512) {
    return;
  }

  await getPrisma().session.deleteMany({
    where: { tokenHash: hashSessionToken(token) },
  });
}
