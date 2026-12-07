import { z } from "zod";

export const httpUrlSchema = z
  .string()
  .max(500, "URL must be at most 500 characters")
  .refine(
    (val) => {
      if (val === "") return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http(s) URL" }
  );
