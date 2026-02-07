import { alertRouter } from "@/server/api/routers/alert";
import { billingRouter } from "@/server/api/routers/billing";
import { deliveryRouter } from "@/server/api/routers/delivery";
import { integrationsRouter } from "@/server/api/routers/integrations";
import { policiesRouter } from "@/server/api/routers/policies";
import { preferencesRouter } from "@/server/api/routers/preferences";
import { schedulesRouter } from "@/server/api/routers/schedules";
import { targetRouter } from "@/server/api/routers/target";
import { teamsRouter } from "@/server/api/routers/teams";
import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
	alert: alertRouter,
	billing: billingRouter,
	delivery: deliveryRouter,
	integrations: integrationsRouter,
	policies: policiesRouter,
	preferences: preferencesRouter,
	schedules: schedulesRouter,
	target: targetRouter,
	teams: teamsRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.alert.getAll();
 */
export const createCaller = createCallerFactory(appRouter);
