import { z } from "zod";

export const registerUserSchema = z.object({
    userEmail: z.email("Invalid Email !"),
    userName: z.string().min(1, "Name is required !"),
    userPassword: z.string().min(8, "Password must contain at least 8 characters!"),
    userIsDriver: z.boolean().optional(),
    userPhone: z.string().min(6, "Phone number is required!"), // FIXED: Made phone required
    userGender: z.enum(["Male", "Female"]).optional(),
})

export const loginUserSchema = z.object({
    userEmail: z.email("Invalid Email !"),
    userPassword: z.string().min(8, "Incorrect Password!")
})