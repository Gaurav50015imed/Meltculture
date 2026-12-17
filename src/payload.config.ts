import path from 'path'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { buildFigmaConfig } from '@payloadcms/figma'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Orders } from './collections/Orders'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Standalone mode: set DATABASE_URI (e.g. file:./melt-culture.db) to run on your own SQLite/libSQL database
// with local media storage. Leave it unset to keep the default Figma Make content system.
const databaseUri = process.env.DATABASE_URI
const standalone = Boolean(databaseUri)

if (standalone && process.env.AWS_EXECUTION_ENV && !process.env.FIGMA_CONTENT_API_ACCESS_KEY) {
  // The Figma plugin otherwise initializes a local token store, which is unsupported on Lambda.
  // Figma services are disabled in standalone mode; this non-secret sentinel only selects its
  // API-key auth branch so Payload orders can build without Figma credentials.
  process.env.FIGMA_CONTENT_API_ACCESS_KEY = 'standalone-disabled'
}

if (process.env.VERCEL && !databaseUri) {
  throw new Error(
    'Vercel deployment requires DATABASE_URI for a persistent libSQL/Turso database. Configure DATABASE_URI and DATABASE_AUTH_TOKEN in the Vercel project settings.',
  )
}

export default buildFigmaConfig({
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { 'en': adminLanguage },
  },
  collections: [Admins, Media, Folders, Tags, Orders],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  plugins: [mcpPlugin({})],
  ...(standalone
    ? {
        db: sqliteAdapter({
          client: { url: databaseUri!, authToken: process.env.DATABASE_AUTH_TOKEN },
          // Dev: schema is pushed automatically. Production: migrations in src/migrations run on start.
          prodMigrations: migrations,
        }),
      }
    : {}),
  figma: standalone
    ? {
        useContentSystem: false,
        storage: false,
        // The Figma config builder requires IDs even when its content system is disabled.
        // Stable placeholders are safe here: standalone mode never calls the Figma services.
        environmentId: process.env.FIGMA_EID || 'standalone',
        contentSystemId: process.env.FIGMA_CONTENT_API_CONTENT_SYSTEM_ID || 'standalone',
      }
    : {
        imageTransforms: {
          collections: { [Media.slug]: { variants: [] } },
        },
      },
})
