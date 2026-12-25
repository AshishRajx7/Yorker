import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

declare const process: {
  cwd(): string;
  env: Record<string, string | undefined>;
};

const PLACEHOLDER_SITE_URL = 'https://YOUR_PRODUCTION_DOMAIN';

function resolveSiteUrl(mode: string): string {
  const env = loadEnv(mode, process.cwd(), '');
  const raw = (env.VITE_SITE_URL || process.env.VITE_SITE_URL || '').trim();
  return raw ? raw.replace(/\/+$/, '') : PLACEHOLDER_SITE_URL;
}

function seoSiteUrlPlugin(siteUrl: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'yorker-seo-site-url',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    transformIndexHtml(html) {
      return html.replace(/__SITE_URL__/g, siteUrl);
    },
    async closeBundle() {
      const nodeFs = await import(/* @vite-ignore */ `${'node:fs'}`);
      const nodePath = await import(/* @vite-ignore */ `${'node:path'}`);
      const distDir = nodePath.resolve(process.cwd(), outDir);
      for (const file of ['robots.txt', 'sitemap.xml']) {
        const target = nodePath.join(distDir, file);
        if (nodeFs.existsSync(target)) {
          const content = nodeFs.readFileSync(target, 'utf8') as string;
          nodeFs.writeFileSync(target, content.replace(/__SITE_URL__/g, siteUrl), 'utf8');
        }
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const siteUrl = resolveSiteUrl(mode);
  return {
    plugins: [react(), tailwindcss(), seoSiteUrlPlugin(siteUrl)],
  };
});
