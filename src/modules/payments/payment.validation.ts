import { z } from "zod";

const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

const gatewayId = z
  .string()
  .regex(/^[\w.-]{1,100}$/)
  .optional()
  .catch(undefined);

export const bookingIdParams = z.object({
  bookingId: z.string().min(1).max(50),
});

export const tranIdParams = z.object({
  tranId: z.string().regex(/^[A-Z0-9]{8,40}$/, "Unknown transaction"),
});

export const gatewayBody = z.object({
  val_id: gatewayId,
  tran_id: gatewayId,
});

export const listPaymentsQuery = z.object({
  status: z.preprocess(
    blankToUndefined,
    z.enum(["INITIATED", "VALID", "FAILED", "CANCELLED"], { error: "Unknown status" }).optional(),
  ),
  refundDue: z.preprocess(blankToUndefined, z.enum(["true", "false"]).default("false")).transform((value) => value === "true"),
  page: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(50).default(10)),
});

export type BookingIdParams = z.infer<typeof bookingIdParams>;
export type TranIdParams = z.infer<typeof tranIdParams>;
export type GatewayBody = z.infer<typeof gatewayBody>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuery>;
