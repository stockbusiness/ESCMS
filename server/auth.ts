import type { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import bcrypt from "bcrypt";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { registerSchema, loginSchema, changePasswordSchema, type User } from "@shared/models/auth";

const PgSession = connectPgSimple(session);

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

const SALT_ROUNDS = 10;

export function setupAuth(app: Express) {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET environment variable is required");
  }

  // Trust proxy in production (Replit deployments are behind a proxy)
  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.use(
    session({
      store: new PgSession({
        conString: process.env.DATABASE_URL,
        tableName: "sessions",
        createTableIfMissing: true,
      }),
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        sameSite: "lax",
      },
    })
  );

  // Middleware to load user from session
  app.use(async (req: Request, res: Response, next: NextFunction) => {
    if (req.session.userId) {
      const user = await db.query.users.findFirst({
        where: eq(users.id, req.session.userId),
      });
      if (user) {
        req.user = user;
      }
    }
    next();
  });
}

export function registerAuthRoutes(app: Express) {
  // Register new user - DISABLED for external users
  // Users must be created by system administrators through the admin panel
  app.post("/api/auth/register", async (req, res) => {
    return res.status(403).json({ 
      error: "新規登録は無効になっています。管理者にお問い合わせください。" 
    });
  });

  // Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "入力内容を確認してください",
          details: parsed.error.flatten().fieldErrors 
        });
      }

      const { email, password } = parsed.data;

      // Find user
      const user = await db.query.users.findFirst({
        where: eq(users.email, email.toLowerCase()),
      });

      if (!user) {
        return res.status(401).json({ error: "メールアドレスまたはパスワードが正しくありません" });
      }

      // Verify password
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "メールアドレスまたはパスワードが正しくありません" });
      }

      // Regenerate session to prevent session fixation
      req.session.regenerate((err) => {
        if (err) {
          console.error("Session regeneration error:", err);
          return res.status(500).json({ error: "ログインに失敗しました" });
        }
        
        req.session.userId = user.id;
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("Session save error:", saveErr);
            return res.status(500).json({ error: "ログインに失敗しました" });
          }
          
          // Return user without password
          const { password: _, ...userWithoutPassword } = user;
          res.json(userWithoutPassword);
        });
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "ログインに失敗しました" });
    }
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "ログアウトに失敗しました" });
      }
      res.clearCookie("connect.sid");
      res.json({ success: true });
    });
  });

  // Get current user
  app.get("/api/auth/user", (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }
    // Exclude password from response
    const { password, ...userWithoutPassword } = req.user as User;
    res.json(userWithoutPassword);
  });

  // Change password
  app.post("/api/auth/change-password", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }

    try {
      const parsed = changePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        const errors = parsed.error.flatten();
        const fieldError = Object.values(errors.fieldErrors).flat()[0];
        const formError = errors.formErrors[0];
        return res.status(400).json({ 
          error: fieldError || formError || "入力内容を確認してください"
        });
      }

      const { currentPassword, newPassword } = parsed.data;

      // Get current user with password
      const currentUser = req.user as User;
      const user = await db.query.users.findFirst({
        where: eq(users.id, currentUser.id),
      });

      if (!user) {
        return res.status(404).json({ error: "ユーザーが見つかりません" });
      }

      // Verify current password
      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        return res.status(400).json({ error: "現在のパスワードが正しくありません" });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

      // Update password
      await db.update(users)
        .set({ password: hashedPassword, updatedAt: new Date() })
        .where(eq(users.id, user.id));

      res.json({ success: true, message: "パスワードを変更しました" });
    } catch (error) {
      console.error("Password change error:", error);
      res.status(500).json({ error: "パスワードの変更に失敗しました" });
    }
  });
}

// Middleware to require authentication
export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "認証が必要です" });
  }
  next();
}
