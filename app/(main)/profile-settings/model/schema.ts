import { z } from 'zod'

export const profileSchema = z.object({
    username: z
        .string()
        .min(6, 'Minimum 6 characters')
        .max(30, 'Maximum 30 characters')
        .regex(/^[a-zA-Z0-9_-]+$/, 'Only Latin letters, numbers, _ and -'),
    firstName: z
        .string()
        .min(1, 'Required field')
        .max(50, 'Maximum 50 characters')
        .regex(/^[a-zA-Zа-яА-ЯёЁ]+$/, 'Only letters'),
    lastName: z
        .string()
        .min(1, 'Required field')
        .max(50, 'Maximum 50 characters')
        .regex(/^[a-zA-Zа-яА-ЯёЁ]+$/, 'Only letters'),
    dateOfBirth: z.string().optional(),
    country: z.string().optional(),
    city: z.string().optional(),
    aboutMe: z.string().max(200, 'Maximum 200 characters').optional(),
})

export type ProfileFormData = z.infer<typeof profileSchema>
