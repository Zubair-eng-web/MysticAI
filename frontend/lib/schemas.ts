import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z
  .object({
    fullName: z.string().min(2, "Enter your full name"),
    email: z.string().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v === true, "You must accept the terms"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;

export const numerologySchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100, "Name is too long"),
  dateOfBirth: z
    .string()
    .min(1, "Select your date of birth")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date")
    .refine((v) => new Date(v) <= new Date(), "Date cannot be in the future")
    .refine((v) => new Date(v).getFullYear() >= 1900, "Year must be 1900 or later"),
  language: z.enum(["en", "ur", "roman-ur", "sd"]),
});

export type NumerologyValues = z.infer<typeof numerologySchema>;

export const dreamSchema = z.object({
  title: z.string().trim().min(2, "Enter a title").max(120, "Title is too long"),
  description: z.string().trim().min(20, "Describe your dream in at least 20 characters").max(5000, "Description is too long"),
  dreamDate: z
    .string()
    .min(1, "Select the dream date")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date"),
  emotions: z.string().max(200, "Too long").optional(),
  category: z.enum(["", "recurring", "lucid", "nightmare", "other"]),
  language: z.enum(["en", "ur", "roman-ur", "sd"]),
});

export type DreamValues = z.infer<typeof dreamSchema>;

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100, "Name is too long"),
  email: z.string().email("Enter a valid email address"),
  language: z.enum(["en", "ur", "roman-ur", "sd"]),
  dateFormat: z.enum(["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]),
});

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ProfileValues = z.infer<typeof profileSchema>;
export type PasswordValues = z.infer<typeof passwordSchema>;
