"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createSession,
  revokeSessionForToken,
  SESSION_COOKIE_NAME,
} from "../lib/auth/session";
import { getPrisma } from "../lib/prisma";
import { verifyPassword } from "../lib/auth/password";

type LoginState = { error: string } | undefined;

export async function login(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const identity = formData.get("identity");
  const password = formData.get("password");

  if (
    typeof identity !== "string" ||
    typeof password !== "string" ||
    identity.length > 320 ||
    password.length === 0 ||
    password.length > 1024
  ) {
    return { error: "Email or password is incorrect." };
  }

  const user = await getPrisma().user.findFirst({
    where: {
      email: { equals: identity.trim(), mode: "insensitive" },
    },
    select: {
      id: true,
      passwordHash: true,
    },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Email or password is incorrect." };
  }

  await createSession(user.id, formData.get("remember") === "on");
  redirect("/dashboard");
}

export async function logout() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  cookieStore.delete(SESSION_COOKIE_NAME);

  if (token) {
    await revokeSessionForToken(token);
  }

  redirect("/login");
}
