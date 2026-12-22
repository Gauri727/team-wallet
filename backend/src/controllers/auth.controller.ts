
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import prisma from "../config/database";

const signupSchema = z.object({
  businessName: z.string().trim().min(1),
  email: z.string().trim().email().transform(v => v.toLowerCase()),
  password: z.string().min(8)
});

const loginSchema = z.object({
  email: z.string().trim().email().transform(v => v.toLowerCase()),
  password: z.string().min(1)
});

function createToken(userId: string, businessId: string) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { businessId },
    secret,
    {
      subject: userId,
      expiresIn: "7d"
    }
  );
}

export async function signup(req: Request, res: Response) {
  const parsed = signupSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      code: "VALIDATION",
      detail: "Enter a valid business name, email and password of at least 8 characters."
    });
  }

  const { businessName, email, password } = parsed.data;

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const result = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: { name: businessName }
      });

      const user = await tx.user.create({
        data: {
          businessId: business.id,
          email,
          passwordHash
        }
      });

      return { business, user };
    });

    return res.status(201).json({
      token: createToken(result.user.id, result.business.id),
      businessId: result.business.id,
      userId: result.user.id
    });

  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        code: "EMAIL_TAKEN",
        detail: "This email is already registered."
      });
    }

    console.error("Signup error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to create account."
    });
  }
}

export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      code: "VALIDATION",
      detail: "Enter a valid email and password."
    });
  }

  try {
    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        code: "INVALID_CREDENTIALS",
        detail: "Invalid email or password."
      });
    }

    return res.status(200).json({
      token: createToken(user.id, user.businessId),
      businessId: user.businessId,
      userId: user.id
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to login."
    });
  }
}
