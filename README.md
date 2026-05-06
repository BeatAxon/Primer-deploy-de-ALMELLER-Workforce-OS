# ALMELLER Workforce OS

SaaS B2B multitenant para RR.HH., operaciones, nómina, comunicación interna y workforce analytics no invasivo.

## Desarrollo local

```bash
npm install
npm run dev
```

La app local abre en `http://localhost:3000`.

## Build

```bash
npm run build
```

El build usa `next build --webpack` para evitar locks de Turbopack en Windows. La tipografía usa stack local/sistema, sin dependencia de descarga desde Google Fonts.

## Variables de entorno

Ver `.env.example`.

Para producción en Vercel:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_SITE_URL=https://app.almeller.com
NEXT_PUBLIC_SUPABASE_AUTH=true
```

En Supabase Auth configura:

- Site URL: `https://app.almeller.com`
- Redirect URLs:
  - `https://app.almeller.com/auth/callback`
  - `http://localhost:3000/auth/callback`

## Despliegue Vercel

1. Conectar el repo en Vercel.
2. Configurar las variables anteriores.
3. Usar dominio `app.almeller.com`.
4. Ejecutar migraciones contra Supabase:

```bash
npx supabase db push
```

## Web móvil / PWA

La app incluye manifest básico PWA, `theme_color`, navegación inferior móvil y layout responsive para uso en desktop browser y mobile browser. No es una app nativa todavía.
