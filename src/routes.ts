import { Router } from "express";
import authRoutes from "./modules/auth/auth.routes.ts";
import bookingRoutes from "./modules/bookings/booking.routes.ts";
import healthRoutes from "./modules/health/health.routes.ts";
import paymentRoutes from "./modules/payments/payment.routes.ts";
import reviewRoutes from "./modules/reviews/review.routes.ts";
import statsRoutes from "./modules/stats/stats.routes.ts";
import turfRoutes from "./modules/turfs/turf.routes.ts";
import userRoutes from "./modules/users/user.routes.ts";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/turfs", turfRoutes);
router.use("/bookings", bookingRoutes);
router.use("/payments", paymentRoutes);
router.use("/stats", statsRoutes);
router.use("/reviews", reviewRoutes);

export default router;
