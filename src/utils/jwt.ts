import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";

export const signToken = (payload: object) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined");
  }

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  } as SignOptions);
};