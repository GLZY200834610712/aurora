import { createApp } from "vue";
import App from "./App.vue";
import { commands } from "./services/cmds";
import { installConsoleLogger } from "./services/logger";
import { defaultTheme, initializeTheme } from "./theme";
import { installDemoBridge } from "./demo";
import "./theme.css";
import "./aura.css";

installConsoleLogger("main");
installDemoBridge();

const app = createApp(App);

void commands
  .currentTheme()
  .then(initializeTheme)
  .catch((cause) => {
    console.error("Failed to load color theme:", cause);
    initializeTheme(defaultTheme);
  })
  .finally(() => app.mount("#main"));
