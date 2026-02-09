# 🚀 Vibe Coding Platform

**Plataforma de Desarrollo Agéntico Ultra-Segura**

FASE 1: La Fortaleza - Fundación segura con arquitectura preparada para IA.

---

## 🏗️ Arquitectura

```
vibe_coding_platform/
├── nextjs_space/           # Aplicación Next.js 14
│   ├── app/                # App Router
│   │   ├── api/            # API Routes
│   │   │   ├── auth/       # Auth endpoints
│   │   │   ├── chat/       # Chat (FASE 2)
│   │   │   ├── health/     # Health check
│   │   │   └── projects/   # CRUD proyectos
│   │   ├── auth/           # Auth pages
│   │   ├── dashboard/      # Dashboard principal
│   │   ├── login/          # Página login
│   │   ├── signup/         # Página registro
│   │   └── project/[id]/   # Editor de proyecto
│   ├── components/         # Componentes React
│   │   ├── chat/           # Panel de chat
│   │   ├── preview/        # Panel de preview
│   │   └── ui/             # Componentes base
│   └── lib/                # Lógica compartida
│       ├── ai/             # RouteLLM client (FASE 2)
│       ├── supabase/       # Clientes Supabase
│       └── templates/      # Plantillas de proyecto
├── nginx/                  # Configuración Nginx
├── Dockerfile              # Build multi-stage
├── docker-compose.yml      # Orquestación
├── DEPLOYMENT.md           # Guía de despliegue
└── SECURITY_CHECKLIST.md   # Validación seguridad
```

---

## ✨ Características

### FASE 1 (Actual)
- ✅ Autenticación con Supabase Auth
- ✅ Row Level Security (RLS) en todas las tablas
- ✅ Rate limiting en todas las APIs
- ✅ Validación con Zod
- ✅ UUIDs para recursos
- ✅ Security headers
- ✅ Layout responsivo 3 columnas
- ✅ Dark/Light mode
- ✅ CRUD de proyectos
- ✅ Sistema de plantillas
- ✅ Docker optimizado

### FASE 2 (Próximamente)
- 🚧 Chat agéntico con RouteLLM
- 🚧 Modelos: Claude 3.5 Sonnet / GPT-4o Mini
- 🚧 Preview con Sandpack (hot reload)
- 🚧 Acciones agénticas (CREATE_FILE, etc.)

---

## 🚀 Setup Local

### 1. Clonar e instalar

```bash
git clone <repo>
cd vibe_coding_platform/nextjs_space
yarn install
```

### 2. Configurar Supabase

1. Crear proyecto en [supabase.com](https://supabase.com)
2. Ejecutar SQL de tablas (ver `DEPLOYMENT.md`)
3. Configurar RLS policies
4. Copiar credenciales

### 3. Variables de entorno

```bash
cp .env.example .env
```

Editar `.env`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=generate-random-secret
```

### 4. Ejecutar

```bash
yarn dev
```

Abrir: http://localhost:3000

---

## 📦 Despliegue

Ver **[DEPLOYMENT.md](./DEPLOYMENT.md)** para instrucciones completas de despliegue en VPS Hostinger.

---

## 🛡️ Seguridad

Ver **[SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md)** para validación completa de medidas de seguridad.

---

## 📚 Stack Tecnológico

| Capa | Tecnología |
|------|------------|
| Frontend | Next.js 14, React 18, Tailwind CSS |
| Auth | Supabase Auth |
| Database | Supabase (PostgreSQL) |
| Validación | Zod |
| Icons | Lucide React |
| Deployment | Docker, Nginx |
| AI (FASE 2) | RouteLLM (Abacus.AI) |
| Preview (FASE 2) | Sandpack |

---

## 🤝 Contribuir

1. Fork del proyecto
2. Crear rama: `git checkout -b feature/mi-feature`
3. Commit: `git commit -m 'Add mi feature'`
4. Push: `git push origin feature/mi-feature`
5. Pull Request

---

## 📄 Licencia

MIT License - Ver [LICENSE](./LICENSE)

---

**Vibe Coding** - Secure by Design 🛡️
