import { z } from "zod";

export const SPORTS = ["football", "cricket", "badminton", "basketball"] as const;

export const AREAS = [
  "Agrabad",
  "Anderkilla",
  "Bahaddarhat",
  "Bakalia",
  "Bayezid",
  "Chandgaon",
  "Chawkbazar",
  "Double Mooring",
  "EPZ",
  "GEC Circle",
  "Halishahar",
  "Hathazari",
  "Jamal Khan",
  "Kazir Dewri",
  "Khulshi",
  "Kotwali",
  "Lalkhan Bazar",
  "Muradpur",
  "Nasirabad",
  "Oxygen",
  "Pahartali",
  "Panchlaish",
  "Patenga",
  "Patiya",
  "Sholashahar",
  "Sitakunda",
] as const;

export const SORTS = ["newest", "price_asc", "price_desc", "rating"] as const;

const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .optional()
    .transform((value) => (value === undefined ? undefined : value || null));

const imageUrl = z
  .string()
  .trim()
  .max(500, "That link is too long")
  .regex(/^(https:\/\/\S+|\/images\/[\w./-]+)$/, "Use an image link that starts with https://");

const turfFields = z.object({
  name: z.string().trim().min(3, "Name needs at least 3 characters").max(60, "Keep the name under 60 characters"),
  description: optionalText(1000),
  descriptionBn: optionalText(1000),
  area: z.enum(AREAS, { error: "Pick an area from the list" }),
  address: z.string().trim().min(3, "Add a road or block").max(120, "Keep the address under 120 characters"),
  sports: z
    .array(z.enum(SPORTS, { error: "Unknown sport" }))
    .min(1, "Pick at least one sport")
    .max(SPORTS.length)
    .transform((sports) => [...new Set(sports)]),
  surface: optionalText(40),
  size: optionalText(40),
  pricePerHour: z
    .number({ error: "Enter the price for one hour" })
    .int("Use whole taka")
    .min(100, "The lowest price is ৳100")
    .max(50000, "The highest price is ৳50,000"),
  openHour: z.number({ error: "Pick an opening time" }).int().min(0).max(23),
  closeHour: z.number({ error: "Pick a closing time" }).int().min(1).max(24),
  hasLights: z.boolean(),
  isActive: z.boolean(),
  images: z.array(imageUrl).max(4, "Add up to 4 photos"),
});

const hoursInOrder = (turf: { openHour?: number; closeHour?: number }) =>
  turf.openHour === undefined || turf.closeHour === undefined || turf.openHour < turf.closeHour;

const hoursMessage = { message: "Closing time must be after opening time", path: ["closeHour"] };

export const createTurfBody = turfFields
  .extend({
    openHour: turfFields.shape.openHour.default(6),
    closeHour: turfFields.shape.closeHour.default(23),
    hasLights: turfFields.shape.hasLights.default(true),
    isActive: turfFields.shape.isActive.default(true),
    images: turfFields.shape.images.default([]),
  })
  .refine(hoursInOrder, hoursMessage);

export const updateTurfBody = turfFields
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: "Send at least one field to change" })
  .refine(hoursInOrder, hoursMessage);

export const listTurfsQuery = z
  .object({
    search: z.preprocess(blankToUndefined, z.string().trim().max(100).optional()),
    sport: z.preprocess(blankToUndefined, z.enum(SPORTS, { error: "Unknown sport" }).optional()),
    area: z.preprocess(blankToUndefined, z.enum(AREAS, { error: "Unknown area" }).optional()),
    minPrice: z.preprocess(blankToUndefined, z.coerce.number().int().min(0).optional()),
    maxPrice: z.preprocess(blankToUndefined, z.coerce.number().int().min(0).optional()),
    lights: z.preprocess(
      blankToUndefined,
      z
        .enum(["true", "false"])
        .optional()
        .transform((value) => (value === undefined ? undefined : value === "true")),
    ),
    sort: z.preprocess(blankToUndefined, z.enum(SORTS, { error: "Unknown sort" }).default("newest")),
    page: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).default(1)),
    limit: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(50).default(9)),
  })
  .refine((query) => query.minPrice === undefined || query.maxPrice === undefined || query.minPrice <= query.maxPrice, {
    message: "Minimum price can't be above the maximum",
    path: ["maxPrice"],
  });

export const turfIdParams = z.object({
  id: z.string().min(1).max(50),
});

export const turfSlugParams = z.object({
  slug: z.string().trim().min(1).max(80),
});

export type CreateTurfBody = z.infer<typeof createTurfBody>;
export type UpdateTurfBody = z.infer<typeof updateTurfBody>;
export type ListTurfsQuery = z.infer<typeof listTurfsQuery>;
export type TurfSort = (typeof SORTS)[number];
export type TurfIdParams = z.infer<typeof turfIdParams>;
export type TurfSlugParams = z.infer<typeof turfSlugParams>;
