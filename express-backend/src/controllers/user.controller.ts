import type { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { registerUserSchema, loginUserSchema } from '../validators/user.validator';
import bcrypt from 'bcryptjs';
import jwt from "jsonwebtoken";


export const registerUser = async (req: Request, res:Response) => {
    console.log("📝 REGISTER USER HIT:", req.body);
    
    const result = registerUserSchema.safeParse(req.body);
    
    if(!result.success) {
        console.log("❌ Validation failed:", result.error.issues);
        return res.status(422).json({
            message: "Input Validation failed",
            error: result.error!.issues[0]?.message,
        });
    }

    const {userEmail, userName, userPassword, userIsDriver, userPhone, userGender} = result.data;
    console.log("✅ Validation passed for:", userEmail);

    try{
        const userAlreadyExists = await prisma.user.findUnique({
            where: {
                email: `${userEmail}`,
            },
        });

        if(userAlreadyExists) {
            console.log("⚠️ User already exists:", userEmail);
            return res.status(409).json({message: "User Already Exists!"});
        }
        
        console.log("🔐 Hashing password...");
        const hashedUserPassword = await bcrypt.hash(userPassword, 10);
        
        console.log("💾 Creating user in database...");
        const newUser = await prisma.user.create({
            data: {
                email: userEmail,
                password: hashedUserPassword,
                name: userName,
                isDriver: userIsDriver === true,
                phone: userPhone,
                gender: userGender,
            },
            select: {
                email: true,
                name: true,
                phone: true,
                gender: true,
                isDriver: true,
                points: true,
            }
        });

        console.log("✅ User Created successfully:", newUser.email);
        return res.status(201).json(newUser);

    } catch(error) {
        console.error("❌ Register User Error : ", error);
        return res.status(500).json({
            message: "Internal Server Error!"
        });
    }
}

export const loginUser = async (req: Request, res: Response) => {
    console.log("🔐 LOGIN USER HIT:", req.body);
    
    const result = loginUserSchema.safeParse(req.body);

    if(!result.success) {
        console.log("❌ Login validation failed:", result.error.issues);
        return res.status(422).json({
            message: "Input Validation Failed!",
            error: result.error!.issues[0]?.message,
        });
    }

    const {userEmail, userPassword} = result.data;
    console.log("✅ Login validation passed for:", userEmail);
    
    try{
        console.log("🔍 Looking up user:", userEmail);
        const user = await prisma.user.findUnique({
                where: {
                    email: `${userEmail}`
                },
                select: {
                    password: true,
                    email: true,
                    id: true,
                },
            });

        if(!user) {
            console.log("❌ User not found:", userEmail);
            return res.status(404).json({
                message: `Invalid Username and/or Password!`
            });
        }

        console.log("🔐 Comparing password...");
        const match = await bcrypt.compare(userPassword, user!.password!);
        if(!match) {
            console.log("❌ Password mismatch for:", userEmail);
            return res.status(401).json({
                message: `Invalid Username and/or Password!`
            });
        }

        try {
            console.log("🎫 Generating JWT token...");
            const token = jwt.sign({id: user.id}, process.env.JWT_SECRET!, {expiresIn: '1d'});
            console.log("✅ Login successful for:", userEmail);
            return res.status(200).json({
                message: `Login Successful!`,
                token: `${token}`
            });
        } catch (err) {
            console.error("❌ Error Generating Token : ", err);
            return res.status(500).json({
                message: `Login Failed!`,
            });
        }

    } catch (error) {
        console.error("❌ User Login error : " , error);
        return res.status(500).json({
            message: "Internal Server Error!"
        });
    }
}

export const profileController = async (req: Request, res: Response) => {
    const userId = req.userId;

    try {
        const user = await prisma.user.findUnique({
            where: {
                id: userId,
            },
            select: {
                email: true,
                name: true,
                phone: true,
                gender: true,
                isDriver: true,
                points: true,
                carbonSaved: true, // NEW: Include carbon savings in profile
            }
        });

        if(!user) {
            return res.status(404).json({
                message: `User Not Found!`
            });
        }

        return res.status(200).json({user});
    } catch(err) {
        console.error("Error Fetching Profile : ", err);
        return res.status(500).json({
            message: `Unable to process request!`
        });
    }

}