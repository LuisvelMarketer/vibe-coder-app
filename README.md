# ✨ Aura - Plataforma de Desarrollo Agéntico

<div align="center">
  <img src="nextjs_space/public/favicon.svg" alt="Aura Logo" width="120" />
  
  **Desarrollo de Software con Inteligencia Artificial**
  
  ![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
  ![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue?style=flat-square&logo=typescript)
  ![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20DB-green?style=flat-square&logo=supabase)
  ![Docker](https://img.shields.io/badge/Docker-Ready-blue?style=flat-square&logo=docker)
</div>

---

## 🚀 Características

- **Chat Agéntico con IA** - Claude Sonnet / GPT-4o para generación de código
- **Preview en Tiempo Real** - Sandpack con hot reload instantáneo
- **Self-Healing** - Detección y corrección automática de errores
- **Sistema de Plantillas** - Dashboard, Blog, Landing, E-commerce
- **Control de Versiones** - Snapshots con restauración un clic
- **Exportar ZIP** - Código listo para producción
- **Seguridad Enterprise** - RLS, Rate Limiting, Validación Zod

---

## 📦 Instalación

### Requisitos Previos

- Node.js 18+
- Yarn (recomendado) o npm
- Cuenta en [Supabase](https://supabase.com)
- API Key de [Abacus.AI](https://abacus.ai) (para el chat IA)

### 1. Clonar el Repositorio

```bash
git clone https://github.com/tu-usuario/aura.git
cd aura
```

### 2. Instalar Dependencias

```bash
cd nextjs_space
yarn install
```

### 3. Configurar Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com/dashboard)
2. Ve a **SQL Editor** y ejecuta el contenido de `supabase_schema.sql`
3. Copia las credenciales desde **Project Settings > API**:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 4. Configurar Variables de Entorno

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...

# Site URL
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=genera-un-secreto-aleatorio

# Abacus.AI - RouteLLM API
ABACUSAI_API_KEY=tu-api-key-de-abacus
```

> 💡 **Generar NEXTAUTH_SECRET:**
> ```bash
> openssl rand -base64 32
> ```

### 5. Ejecutar en Desarrollo

```bash
yarn dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

---

## 🔑 Obtener ABACUSAI_API_KEY

La API Key de Abacus.AI te permite usar modelos como Claude y GPT-4 para el chat agéntico.

1. Regístrate en [Abacus.AI](https://abacus.ai)
2. Ve a **Settings > API Keys**
3. Crea una nueva API Key
4. Copia la key y pégala en tu `.env`

---

## 🐳 Despliegue con Docker

Para producción con Docker:

```bash
# Construir imagen
docker compose build

# Ejecutar
docker compose up -d

# Ver logs
docker compose logs -f app
```

Ver `DEPLOYMENT.md` para instrucciones completas de despliegue en VPS.

---

## 📁 Estructura del Proyecto

```
aura/
├── nextjs_space/           # Aplicación Next.js 14
│   ├── app/                # App Router
│   │   ├── api/            # API Routes
│   │   ├── dashboard/      # Dashboard principal
│   │   └── project/[id]/   # Editor de proyecto
│   ├── components/         # Componentes React
│   │   ├── chat/           # Panel de chat IA
│   │   ├── preview/        # Preview Sandpack
│   │   └── ui/             # Componentes UI
│   └── lib/                # Lógica compartida
│       ├── ai/             # Cliente RouteLLM
│       ├── supabase/       # Clientes Supabase
│       └── templates/      # Plantillas
├── nginx/                  # Config Nginx
├── Dockerfile              # Build multi-stage
├── docker-compose.yml      # Orquestación
├── supabase_schema.sql     # Schema de BD
├── DEPLOYMENT.md           # Guía despliegue
└── SECURITY_CHECKLIST.md   # Checklist seguridad
```

---

## 🛡️ Seguridad

Aura implementa múltiples capas de seguridad:

- **Supabase Auth** - Autenticación segura
- **Row Level Security** - Aislamiento de datos por usuario
- **Rate Limiting** - Protección contra abuso
- **Validación Zod** - Sanitización de inputs
- **Security Headers** - HSTS, CSP, XSS Protection

Ver `SECURITY_CHECKLIST.md` para el checklist completo.

---

## 🤝 Contribuir

1. Fork el repositorio
2. Crea una rama (`git checkout -b feature/nueva-feature`)
3. Commit tus cambios (`git commit -m 'Add nueva feature'`)
4. Push a la rama (`git push origin feature/nueva-feature`)
5. Abre un Pull Request

---

## 📄 Licencia

MIT License - Ver [LICENSE](LICENSE) para más detalles.

---

<div align="center">
  <sub>Hecho con 💜 por el equipo Aura</sub>
</div>
