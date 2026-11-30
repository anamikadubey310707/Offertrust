import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import { NotFoundError, UnauthorizedError } from "@/lib/errors";
import type {
  AuthGateway,
  AuthUserRecord,
  DecodedAuthToken,
  UsersRepository,
} from "@/lib/adapters/firebase/types";
import type { AuditLogRecord, NotificationRecord, UserProfile } from "@/types/user";

function mapDecodedToken(decoded: {
  uid: string;
  email?: string;
  email_verified?: boolean;
  name?: unknown;
}): DecodedAuthToken {
  return {
    uid: decoded.uid,
    email: decoded.email ?? null,
    emailVerified: Boolean(decoded.email_verified),
    name: typeof decoded.name === "string" ? decoded.name : null,
  };
}

function mapAuthUser(record: {
  uid: string;
  email?: string;
  emailVerified: boolean;
  disabled: boolean;
  displayName?: string;
}): AuthUserRecord {
  return {
    uid: record.uid,
    email: record.email ?? null,
    emailVerified: record.emailVerified,
    disabled: record.disabled,
    displayName: record.displayName ?? null,
  };
}

export function createAuthGateway(auth: Auth): AuthGateway {
  return {
    async verifyIdToken(idToken: string, checkRevoked = true): Promise<DecodedAuthToken> {
      try {
        return mapDecodedToken(await auth.verifyIdToken(idToken, checkRevoked));
      } catch {
        throw new UnauthorizedError("INVALID_TOKEN", "Invalid or revoked authentication token.");
      }
    },
    async verifySessionCookie(sessionCookie: string, checkRevoked = true): Promise<DecodedAuthToken> {
      try {
        return mapDecodedToken(await auth.verifySessionCookie(sessionCookie, checkRevoked));
      } catch {
        throw new UnauthorizedError("SESSION_EXPIRED", "Session cookie is invalid or expired.");
      }
    },
    async createSessionCookie(idToken: string, expiresInMs: number): Promise<string> {
      return auth.createSessionCookie(idToken, { expiresIn: expiresInMs });
    },
    async getAuthUser(uid: string): Promise<AuthUserRecord> {
      return mapAuthUser(await auth.getUser(uid));
    },
    async getAuthUserByEmail(email: string): Promise<AuthUserRecord | null> {
      try {
        return mapAuthUser(await auth.getUserByEmail(email));
      } catch {
        return null;
      }
    },
    async setUserDisabled(uid: string, disabled: boolean): Promise<void> {
      await auth.updateUser(uid, { disabled });
    },
    async revokeRefreshTokens(uid: string): Promise<void> {
      await auth.revokeRefreshTokens(uid);
    },
  };
}

export function createUsersRepository(db: Firestore): UsersRepository {
  return {
    async getUserProfile(uid: string): Promise<UserProfile | null> {
      const snap = await db.collection("users").doc(uid).get();
      return snap.exists ? (snap.data() as UserProfile) : null;
    },
    async getUserByEmail(email: string): Promise<UserProfile | null> {
      const snap = await db
        .collection("users")
        .where("email", "==", email.trim().toLowerCase())
        .limit(1)
        .get();
      const doc = snap.docs[0];
      return doc ? (doc.data() as UserProfile) : null;
    },
    async listUsers(): Promise<UserProfile[]> {
      const snap = await db.collection("users").orderBy("createdAt", "desc").get();
      return snap.docs.map((d) => d.data() as UserProfile);
    },
    async createUserProfile(profile: UserProfile): Promise<void> {
      await db.collection("users").doc(profile.uid).create(profile);
    },
    async updateUserProfile(uid: string, patch: Partial<UserProfile>): Promise<void> {
      await db.collection("users").doc(uid).update(patch);
    },
  };
}

export function createAuditAndNotificationRepos(db: Firestore) {
  return {
    auditLogs: {
      async appendAuditLog(log: AuditLogRecord): Promise<void> {
        await db.collection("auditLogs").doc(log.id).create(log);
      },
    },
    notifications: {
      async createNotification(notification: NotificationRecord): Promise<void> {
        await db.collection("notifications").doc(notification.id).create(notification);
      },
      async listNotificationsByUser(recipientUid: string): Promise<NotificationRecord[]> {
        const snap = await db
          .collection("notifications")
          .where("recipientUid", "==", recipientUid)
          .orderBy("createdAt", "desc")
          .limit(50)
          .get();
        return snap.docs.map((d) => d.data() as NotificationRecord);
      },
      async markNotificationRead(id: string, recipientUid: string): Promise<void> {
        const ref = db.collection("notifications").doc(id);
        const snap = await ref.get();
        if (!snap.exists || (snap.data() as NotificationRecord).recipientUid !== recipientUid) {
          throw new NotFoundError("NOT_FOUND", "Notification not found.");
        }
        await ref.update({ read: true });
      },
    },
  };
}
