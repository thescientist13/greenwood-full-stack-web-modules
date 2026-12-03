import type { Config } from '@greenwood/cli';
import { HtmlModulesResource } from './html-modules-plugin.ts';

export default {
  // TODO: https://github.com/thescientist13/greenwood-full-stack-web-modules/issues/12
  // prerender: true,
  plugins: [{
    type: 'resource',
    name: 'html-modules-plugin:resource',
    provider: () => new HtmlModulesResource()
  }]
} satisfies Config;