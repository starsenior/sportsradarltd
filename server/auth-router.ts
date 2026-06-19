import { router, publicProcedure, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { getDb, ensureCustomerExists } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import * as bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ENV } from "./_core/env";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { sendPasswordResetEmail, sendUserIdRecoveryEmail, sendTwoFactorCodeEmail } from "./email";
import * as crypto from "crypto";
import { validatePassword } from "@shared/passwordValidation";

/**
 * Custom Authentication Router
 * Handles email/password login (no 2FA)
 */
export const authRouter = router({
  /**
   * Login with email and password
   */
  login: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Validate password format (for new accounts)
      const passwordValidation = validatePassword(input.password);
      // Note: We don't reject login for existing users with old passwords,
      // but we validate for new registrations
      // Find user by email
      const database = await getDb();
      if (!database) throw new Error("Database not available");
      
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (!user) {
        throw new Error("Invalid email or password");
      }

      // Verify password
      if (!user.passwordHash) {
        throw new Error("Invalid email or password");
      }

      const isValidPassword = await bcrypt.compare(
        input.password,
        user.passwordHash
      );

      if (!isValidPassword) {
        throw new Error("Invalid email or password");
      }

      // Ensure customer record exists for email preferences
      await ensureCustomerExists(user.email!, user.name, user.phone);

      // Check if user has 2FA enabled
      if (user.twoFactorEnabled) {
        // Generate 6-digit 2FA code
        const twoFactorCode = Math.floor(100000 + Math.random() * 900000).toString();
        const twoFactorExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

        // Save 2FA code to database
        await database
          .update(users)
          .set({
            twoFactorCode,
            twoFactorExpiry,
            lastSignedIn: new Date(),
          })
          .where(eq(users.id, user.id));

        // Send 2FA code via email
        try {
          await sendTwoFactorCodeEmail({
            email: user.email!,
            name: user.name || 'User',
            code: twoFactorCode,
          });
        } catch (error) {
          console.error("Failed to send 2FA code email:", error);
          throw new Error("Failed to send verification code. Please try again.");
        }

        // Return success with needs2FA flag (don't return token yet)
        return {
          success: true,
          needs2FA: true,
          userId: user.id, // Return user ID so frontend can verify code
        };
      } else {
        // 2FA disabled - return token directly
        const token = jwt.sign(
          {
            userId: user.id,
            email: user.email,
            role: user.role,
          },
          ENV.jwtSecret,
          { expiresIn: "7d" }
        );

        // Update last signed in
        await database
          .update(users)
          .set({ lastSignedIn: new Date() })
          .where(eq(users.id, user.id));

        return {
          success: true,
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        };
      }
    }),

  /**
   * Verify 2FA code and complete login
   */
  verify2FA: publicProcedure
    .input(
      z.object({
        userId: z.number(),
        code: z.string().length(6),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      // Find user by ID
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!user) {
        throw new Error("Invalid verification code");
      }

      // Check if code matches
      if (user.twoFactorCode !== input.code) {
        throw new Error("Invalid verification code");
      }

      // Check if code is expired
      if (!user.twoFactorExpiry || user.twoFactorExpiry < new Date()) {
        throw new Error("Verification code has expired. Please request a new one.");
      }

      // Clear 2FA code from database
      await database
        .update(users)
        .set({
          twoFactorCode: null,
          twoFactorExpiry: null,
        })
        .where(eq(users.id, user.id));

      // Create JWT token
      const token = jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role,
        },
        ENV.jwtSecret,
        { expiresIn: "7d" }
      );

      // Return token and user info
      return {
        success: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    }),

  /**
   * Resend 2FA code
   */
  resend2FA: publicProcedure
    .input(
      z.object({
        userId: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      // Find user by ID
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!user) {
        throw new Error("User not found");
      }

      // Generate new 6-digit 2FA code
      const twoFactorCode = Math.floor(100000 + Math.random() * 900000).toString();
      const twoFactorExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      // Save new 2FA code to database
      await database
        .update(users)
        .set({
          twoFactorCode,
          twoFactorExpiry,
        })
        .where(eq(users.id, user.id));

      // Send new 2FA code via email
      try {
        await sendTwoFactorCodeEmail({
          email: user.email!,
          name: user.name || 'User',
          code: twoFactorCode,
        });
      } catch (error) {
        console.error("Failed to send 2FA code email:", error);
        throw new Error("Failed to send verification code. Please try again.");
      }

      return { success: true };
    }),

  /**
   * Logout - clear session cookie
   */
  logout: publicProcedure.mutation(async ({ ctx }) => {
    ctx.res.clearCookie(COOKIE_NAME, getSessionCookieOptions(ctx.req));
    return { success: true };
  }),

  /**
   * Get current user (returns null if not authenticated)
   */
  me: publicProcedure.query(async ({ ctx }) => {
    return ctx.user;
  }),

  /**
   * Update user profile (protected)
   */
  updateProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);

      if (!user) {
        throw new Error("User not found");
      }

      // Check if email is being changed and if it's already in use
      if (input.email && input.email !== ctx.user.email) {
        const [existingUser] = await database
          .select()
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);

        if (existingUser) {
          throw new Error("Email address is already in use");
        }
      }

      // Update user profile
      const updateData: any = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.email !== undefined) updateData.email = input.email;
      if (input.phone !== undefined) updateData.phone = input.phone;

      await database
        .update(users)
        .set(updateData)
        .where(eq(users.id, ctx.user.id));

      // Send security notification if email or profile was changed
      const { sendSecurityNotificationEmail } = await import("./email");
      try {
        const changeType = input.email ? 'email' : 'profile';
        await sendSecurityNotificationEmail({
          email: input.email || user.email!,
          name: input.name || user.name || 'User',
          changeType,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error("Failed to send security notification email:", error);
      }

      return { success: true };
    }),

  /**
   * Update 2FA preference (protected)
   */
  update2FAPreference: protectedProcedure
    .input(
      z.object({
        enabled: z.boolean(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      // Update 2FA preference
      await database
        .update(users)
        .set({ twoFactorEnabled: input.enabled })
        .where(eq(users.id, ctx.user.id));

      return { success: true };
    }),

  /**
   * Request password change - Step 1: Verify current password and send 2FA code
   */
  requestPasswordChange: protectedProcedure
    .input(
      z.object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(8),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");
      
      // Validate new password strength
      const passwordValidation = validatePassword(input.newPassword);
      if (!passwordValidation.isValid) {
        throw new Error(`Password does not meet requirements: ${passwordValidation.errors.join(', ')}`);
      }
      
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);

      if (!user || !user.passwordHash) {
        throw new Error("User not found");
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(
        input.currentPassword,
        user.passwordHash
      );

      if (!isValidPassword) {
        throw new Error("Current password is incorrect");
      }

      // Generate 2FA code
      const twoFactorCode = crypto.randomInt(100000, 999999).toString();
      const twoFactorExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      // Store the new password hash temporarily in a field (we'll use a temp field)
      const tempPasswordHash = await bcrypt.hash(input.newPassword, 10);
      
      // Update user with 2FA code and temp password
      await database
        .update(users)
        .set({
          twoFactorCode,
          twoFactorExpiry,
          // Store temp password in a custom field - we'll add this to schema
          tempPasswordHash: tempPasswordHash,
        })
        .where(eq(users.id, ctx.user.id));

      // Send 2FA code via email
      const { sendTwoFactorCodeEmail } = await import("./email");
      try {
        await sendTwoFactorCodeEmail({
          email: user.email!,
          name: user.name || 'User',
          code: twoFactorCode,
        });
      } catch (error) {
        console.error("Failed to send 2FA code email:", error);
        throw new Error("Failed to send verification code. Please try again.");
      }

      return { success: true, userId: user.id };
    }),

  /**
   * Complete password change - Step 2: Verify 2FA code and update password
   */
  completePasswordChange: protectedProcedure
    .input(
      z.object({
        userId: z.number(),
        code: z.string().length(6),
        newPassword: z.string().min(8),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      // Verify user matches
      if (input.userId !== ctx.user.id) {
        throw new Error("Unauthorized");
      }

      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!user) {
        throw new Error("User not found");
      }

      // Verify 2FA code
      if (!user.twoFactorCode || user.twoFactorCode !== input.code) {
        throw new Error("Invalid verification code");
      }

      // Check if code expired
      if (!user.twoFactorExpiry || new Date() > user.twoFactorExpiry) {
        throw new Error("Verification code has expired. Please request a new one.");
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(input.newPassword, 10);

      // Update password and clear 2FA fields
      await database
        .update(users)
        .set({
          passwordHash: newPasswordHash,
          twoFactorCode: null,
          twoFactorExpiry: null,
          tempPasswordHash: null,
        })
        .where(eq(users.id, input.userId));

      // Send security notification email
      const { sendPasswordChangeConfirmationEmail } = await import("./email");
      try {
        await sendPasswordChangeConfirmationEmail({
          email: user.email!,
          name: user.name || 'User',
        });
      } catch (error) {
        console.error("Failed to send security notification email:", error);
        // Don't throw error - password was changed successfully
      }

      return { success: true };
    }),

  /**
   * Resend password change 2FA code
   */
  resendPasswordChange2FA: protectedProcedure
    .mutation(async ({ ctx }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);

      if (!user) {
        throw new Error("User not found");
      }

      // Check if there's a pending password change (tempPasswordHash exists)
      if (!user.tempPasswordHash) {
        throw new Error("No pending password change request found");
      }

      // Generate new 6-digit 2FA code
      const twoFactorCode = Math.floor(100000 + Math.random() * 900000).toString();
      const twoFactorExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      // Save new 2FA code to database
      await database
        .update(users)
        .set({
          twoFactorCode,
          twoFactorExpiry,
        })
        .where(eq(users.id, user.id));

      // Send new 2FA code via email
      try {
        const { sendTwoFactorCodeEmail } = await import("./email");
        await sendTwoFactorCodeEmail({
          email: user.email!,
          name: user.name || 'User',
          code: twoFactorCode,
        });
      } catch (error) {
        console.error("Failed to send 2FA code email:", error);
        throw new Error("Failed to send verification code. Please try again.");
      }

      return { success: true };
    }),

  /**
   * Legacy change password (protected) - keeping for backward compatibility
   */
  changePassword: protectedProcedure
    .input(
      z.object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(8),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Get current user's password hash
      const database = await getDb();
      if (!database) throw new Error("Database not available");
      
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);

      if (!user || !user.passwordHash) {
        throw new Error("User not found");
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(
        input.currentPassword,
        user.passwordHash
      );

      if (!isValidPassword) {
        throw new Error("Current password is incorrect");
      }

      // Validate new password strength
      const passwordValidation = validatePassword(input.newPassword);
      if (!passwordValidation.isValid) {
        throw new Error(`Password does not meet requirements: ${passwordValidation.errors.join(', ')}`);
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(input.newPassword, 10);

      // Update password
      await database
        .update(users)
        .set({ passwordHash: newPasswordHash })
        .where(eq(users.id, ctx.user.id));

      // Send security notification email
      const { sendPasswordChangeConfirmationEmail } = await import("./email");
      try {
        await sendPasswordChangeConfirmationEmail({
          email: user.email!,
          name: user.name || 'User',
        });
      } catch (error) {
        console.error("Failed to send security notification email:", error);
      }

      return { success: true };
    }),

  /**
   * Request password reset - sends email with reset token
   */
  requestPasswordReset: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      // Find user by email
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      // Always return success even if user not found (security best practice)
      if (!user) {
        return { success: true };
      }

      // Generate secure reset token
      const resetToken = crypto.randomBytes(32).toString("hex");
      const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

      // Save token to database
      await database
        .update(users)
        .set({
          passwordResetToken: resetToken,
          passwordResetExpiry: resetExpiry,
        })
        .where(eq(users.id, user.id));

      // Send reset email
      try {
        await sendPasswordResetEmail(user.email!, resetToken);
      } catch (error) {
        console.error("Failed to send password reset email:", error);
        throw new Error("Failed to send reset email. Please try again.");
      }

      return { success: true };
    }),

  /**
   * Reset password using token from email
   */
  resetPassword: publicProcedure
    .input(
      z.object({
        token: z.string().min(1),
        newPassword: z.string().min(8),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      // Find user by reset token
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.passwordResetToken, input.token))
        .limit(1);

      if (!user) {
        throw new Error("Invalid or expired reset link");
      }

      // Check if token is expired
      if (!user.passwordResetExpiry || user.passwordResetExpiry < new Date()) {
        throw new Error("Reset link has expired. Please request a new one.");
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(input.newPassword, 10);

      // Update password and clear reset token
      await database
        .update(users)
        .set({
          passwordHash: newPasswordHash,
          passwordResetToken: null,
          passwordResetExpiry: null,
        })
        .where(eq(users.id, user.id));

      return { success: true };
    }),

  /**
   * Request user ID recovery - sends email with account information
   */
  requestUserId: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
      })
    )
    .mutation(async ({ input }) => {
      const database = await getDb();
      if (!database) throw new Error("Database not available");

      // Find user by email
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      // Always return success even if user not found (security best practice)
      if (!user) {
        return { success: true };
      }

      // Send user ID recovery email
      try {
        await sendUserIdRecoveryEmail(user.email!, user.name || '');
      } catch (error) {
        console.error("Failed to send user ID recovery email:", error);
        throw new Error("Failed to send account information. Please try again.");
      }

      return { success: true };
    }),
});
