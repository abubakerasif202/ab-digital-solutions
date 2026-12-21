import { fileURLToPath } from "node:url";
import config from "../../playwright.config.mjs";

const studioConfig = {
  ...config,
  testDir: fileURLToPath(new URL("../../tests/e2e/", import.meta.url)),
  projects: config.projects.filter(project => project.name === "chromium").map(project => ({
    ...project,
    use: {
      ...project.use,
      launchOptions: {
        chromiumSandbox: true,
        executablePath: process.env.CHROMIUM_PATH,
        args: ["--use-angle=swiftshader"],
      },
    },
  })),
};

export default studioConfig;
