import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import { createApp } from "vue";
import App from "./App.vue";
import LocaleLink from "./components/common/LocaleLink.vue";
import router from "./router";
import i18n, { ensureLocaleLoaded, getInitialLocale } from "./i18n";
import "./style.css";

async function bootstrap() {
  try {
    await ensureLocaleLoaded(getInitialLocale());
  } catch (error) {
    console.error("[i18n] 初始化預設語系失敗:", error);
  }

  const app = createApp(App);
  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);

  app.use(pinia);
  app.use(i18n);
  app.use(router);
  app.component("LocaleLink", LocaleLink);
  app.mount("#app");
}

void bootstrap();
