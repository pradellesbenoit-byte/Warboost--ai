import {createLocalizedMessages} from "./localized-message.js";
import {API_COPY_FACTORIES} from "./api-copy-factories.js";

export function createAdviceUiCopy(locale){
  const messages=createLocalizedMessages(locale);
  return Object.freeze({
    global:API_COPY_FACTORIES.GLOBAL_DIAGNOSTIC_UI(messages),
    shop:API_COPY_FACTORIES.DIAGNOSTIC_SHOP_UI(messages),
    extra:API_COPY_FACTORIES.ADVICE_UI_EXTRA(messages)
  });
}
