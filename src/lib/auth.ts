import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { dash } from "@better-auth/infra";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const authBaseUrl =
  process.env.BETTER_AUTH_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

function expandLocalOrigins(origin: string): string[] {
  const url = new URL(origin);
  if (url.hostname === "localhost") {
    return [origin, `${url.protocol}//127.0.0.1${url.port ? `:${url.port}` : ""}`];
  }
  if (url.hostname === "127.0.0.1") {
    return [origin, `${url.protocol}//localhost${url.port ? `:${url.port}` : ""}`];
  }
  return [origin];
}

const trustedOrigins = Array.from(
  new Set(
    [process.env.BETTER_AUTH_URL, process.env.NEXT_PUBLIC_APP_URL]
      .filter((value): value is string => Boolean(value))
      .flatMap(expandLocalOrigins)
  )
);

export const auth = betterAuth({
  baseURL: authBaseUrl,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.users,
      session: schema.authSessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "client",
        input: false, // cannot be set by user at signup
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5, // 5 minutes
    },
  },
  trustedOrigins,
  plugins: [dash()],
});

type AuthSession = typeof auth.$Infer.Session;
type AuthUser = AuthSession["user"] & {
  role: (typeof schema.userRoleEnum.enumValues)[number];
};

export type Session = Omit<AuthSession, "user"> & { user: AuthUser };
export type User = Session["user"];

export async function getAuthSession(headers: Headers): Promise<Session | null> {
  return (await auth.api.getSession({ headers })) as Session | null;
}
