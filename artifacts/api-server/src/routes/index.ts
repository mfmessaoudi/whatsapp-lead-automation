import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import workspacesRouter from "./workspaces";
import whatsappRouter from "./whatsapp";
import rulesRouter from "./rules";
import conversationsRouter from "./conversations";
import leadsRouter from "./leads";
import subscriptionsRouter from "./subscriptions";
import teamRouter from "./team";
import analyticsRouter from "./analytics";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(workspacesRouter);
router.use(whatsappRouter);
router.use(rulesRouter);
router.use(conversationsRouter);
router.use(leadsRouter);
router.use(subscriptionsRouter);
router.use(teamRouter);
router.use(analyticsRouter);
router.use(adminRouter);

export default router;
