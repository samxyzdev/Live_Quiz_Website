import type { Config } from "@react-router/dev/config";

export default {
  // The classroom container serves the client routes from Express.
  ssr: process.env.QUIZ_STATIC_BUILD !== "1",
} satisfies Config;
