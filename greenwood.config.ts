import type { Config } from '@greenwood/cli';
import { greenwoodHtmlModulesResource } from './html-modules-plugin.ts';

export default {
  prerender: true,
  plugins: [
    greenwoodHtmlModulesResource(),
  ]
} satisfies Config;
