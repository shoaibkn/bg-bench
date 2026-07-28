import { action } from "./_generated/server";
import { createAuth } from "./auth";

export const DEFAULT_SEED_EMAIL = "admin@bgbench.com";
export const DEFAULT_SEED_PASSWORD = "AdminPassword123!";
export const DEFAULT_SEED_NAME = "Admin User";

export const seedDefaultUser = action({
  args: {},
  handler: async (ctx) => {
    try {
      const auth = createAuth(ctx as any);
      const res = await auth.api.signUpEmail({
        body: {
          email: DEFAULT_SEED_EMAIL,
          password: DEFAULT_SEED_PASSWORD,
          name: DEFAULT_SEED_NAME,
        },
      });
      return {
        success: true,
        message: `Default user seeded: ${DEFAULT_SEED_EMAIL}`,
        user: res.user,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "Default user already exists or seeding failed",
      };
    }
  },
});
