import { Router } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { requireAuth, requireSystemAdmin } from "../middleware";

const router = Router();

router.get("/organizations", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const orgs = await storage.getOrganizations();
    res.json(orgs);
  } catch (error) {
    console.error("Failed to get organizations:", error);
    res.status(500).json({ error: "組織一覧の取得に失敗しました" });
  }
});

router.post("/organizations", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "組織名は必須です" });
    }
    const org = await storage.createOrganization({ name, description });
    res.status(201).json(org);
  } catch (error) {
    console.error("Failed to create organization:", error);
    res.status(500).json({ error: "組織の作成に失敗しました" });
  }
});

router.patch("/organizations/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { name, description, isActive } = req.body;
    const org = await storage.updateOrganization(req.params.id, { name, description, isActive });
    if (!org) {
      return res.status(404).json({ error: "組織が見つかりません" });
    }
    res.json(org);
  } catch (error) {
    console.error("Failed to update organization:", error);
    res.status(500).json({ error: "組織の更新に失敗しました" });
  }
});

router.delete("/organizations/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const deleted = await storage.deleteOrganization(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "組織が見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete organization:", error);
    res.status(500).json({ error: "組織の削除に失敗しました" });
  }
});

router.get("/organizations/:id/members", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const members = await storage.getOrganizationMembers(req.params.id);
    res.json(members);
  } catch (error) {
    console.error("Failed to get organization members:", error);
    res.status(500).json({ error: "メンバー一覧の取得に失敗しました" });
  }
});

router.post("/organizations/:id/members", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { userId, role } = req.body;
    if (!userId || !role) {
      return res.status(400).json({ error: "ユーザーIDと権限は必須です" });
    }
    const member = await storage.addMember({
      organizationId: req.params.id,
      userId,
      role,
    });
    res.status(201).json(member);
  } catch (error) {
    console.error("Failed to add member:", error);
    res.status(500).json({ error: "メンバーの追加に失敗しました" });
  }
});

router.patch("/members/:id/role", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { role } = req.body;
    if (!role) {
      return res.status(400).json({ error: "権限は必須です" });
    }
    const member = await storage.updateMemberRole(req.params.id, role);
    if (!member) {
      return res.status(404).json({ error: "メンバーが見つかりません" });
    }
    res.json(member);
  } catch (error) {
    console.error("Failed to update member role:", error);
    res.status(500).json({ error: "権限の更新に失敗しました" });
  }
});

router.delete("/members/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const removed = await storage.removeMember(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: "メンバーが見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to remove member:", error);
    res.status(500).json({ error: "メンバーの削除に失敗しました" });
  }
});

router.get("/users", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const users = await storage.getAllUsers();
    res.json(users);
  } catch (error) {
    console.error("Failed to get users:", error);
    res.status(500).json({ error: "ユーザー一覧の取得に失敗しました" });
  }
});

router.post("/users", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const createUserSchema = z.object({
      email: z.string().email("有効なメールアドレスを入力してください"),
      password: z.string().min(8, "パスワードは8文字以上で入力してください"),
      firstName: z.string().min(1, "名前を入力してください"),
      lastName: z.string().min(1, "姓を入力してください"),
    });

    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      const firstError = Object.values(errors).flat()[0] || "入力内容を確認してください";
      return res.status(400).json({ error: firstError });
    }

    const { email, password, firstName, lastName } = parsed.data;

    const existingUser = await storage.getUserByEmail(email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ error: "このメールアドレスは既に登録されています" });
    }

    const bcrypt = await import("bcrypt");
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await storage.createUser({
      email: email.toLowerCase(),
      password: hashedPassword,
      firstName,
      lastName,
    });

    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json(userWithoutPassword);
  } catch (error) {
    console.error("Failed to create user:", error);
    res.status(500).json({ error: "ユーザーの作成に失敗しました" });
  }
});

router.get("/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const user = await storage.getUser(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "ユーザーが見つかりません" });
    }
    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error("Failed to get user:", error);
    res.status(500).json({ error: "ユーザーの取得に失敗しました" });
  }
});

router.patch("/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const updateUserSchema = z.object({
      email: z.string().email("有効なメールアドレスを入力してください").optional(),
      firstName: z.string().min(1, "名前を入力してください").optional(),
      lastName: z.string().min(1, "姓を入力してください").optional(),
      password: z.string().min(8, "パスワードは8文字以上で入力してください").optional(),
    });

    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      const firstError = Object.values(errors).flat()[0] || "入力内容を確認してください";
      return res.status(400).json({ error: firstError });
    }

    const { email, firstName, lastName, password } = parsed.data;

    if (email) {
      const existingUser = await storage.getUserByEmail(email.toLowerCase());
      if (existingUser && existingUser.id !== req.params.id) {
        return res.status(400).json({ error: "このメールアドレスは既に登録されています" });
      }
    }

    let hashedPassword: string | undefined;
    if (password) {
      const bcrypt = await import("bcrypt");
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const updatePayload: { email?: string; firstName?: string; lastName?: string; password?: string } = {};
    if (email) updatePayload.email = email;
    if (firstName) updatePayload.firstName = firstName;
    if (lastName) updatePayload.lastName = lastName;
    if (hashedPassword) updatePayload.password = hashedPassword;

    const updated = await storage.updateUser(req.params.id, updatePayload);

    if (!updated) {
      return res.status(404).json({ error: "ユーザーが見つかりません" });
    }

    const { password: _, ...userWithoutPassword } = updated;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error("Failed to update user:", error);
    res.status(500).json({ error: "ユーザーの更新に失敗しました" });
  }
});

router.delete("/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const deleted = await storage.deleteUser(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "ユーザーが見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete user:", error);
    res.status(500).json({ error: "ユーザーの削除に失敗しました" });
  }
});

export default router;
