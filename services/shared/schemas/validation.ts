import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email().max(254),
  displayName: z.string().trim().min(1).max(100),
  password: z.string().min(12).max(128),
}).strict();
export type RegisterRequest = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
}).strict();
export type LoginRequest = z.infer<typeof loginSchema>;

export const recoveryIdSchema = z.object({
  ownerId: z.string().uuid(),
}).strict();
export type RecoveryIdRequest = z.infer<typeof recoveryIdSchema>;

export const enrollDeviceSchema = z.object({
  nickname: z.string().trim().min(1).max(80),
  platform: z.enum(['apple', 'google', 'microsoft']),
  deviceType: z.enum(['phone', 'tablet', 'laptop']),
  reference: z.string().trim().max(120).optional(),
}).strict();
export type EnrollDeviceRequest = z.infer<typeof enrollDeviceSchema>;

export const deviceIdParamsSchema = z.object({ deviceId: z.string().uuid() });

export const ownershipCheckSchema = z.object({
  method: z.enum(['device-possession', 'official-account-recovery']),
}).strict();
export type OwnershipCheckRequest = z.infer<typeof ownershipCheckSchema>;

export const handoffSchema = z.object({
  platformAction: z.enum(['account-recovery', 'find-device', 'secure-device']),
  consent: z.literal(true),
}).strict();
export type HandoffRequest = z.infer<typeof handoffSchema>;

export const consentSchema = z.object({
  recoveryNotifications: z.boolean(),
  locationRequests: z.literal(false),
}).strict();
export type ConsentRequest = z.infer<typeof consentSchema>;

