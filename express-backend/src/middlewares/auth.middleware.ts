import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

interface JwtTokenPayload extends JwtPayload{
    id: number;
}

export function jwtAuthGuard(req: Request, res: Response, next: NextFunction) {
    const authorizationHeader = req.headers.authorization;

    const token = authorizationHeader?.startsWith(`Bearer `) ? authorizationHeader.slice(7) : undefined;

    if(!token) {
        return res.status(401).json({
            message: "Unauthorized access!"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtTokenPayload;
        req.userId = decoded.id;
        next();
    } catch (error) {
        console.log("Token Guard Error : ", error);
        return res.status(403).json({
            message: `Invalid token, Sign In again!`
        });
    }
}