# 🚀 Guía de Despliegue - Vibe Coding Platform

## Requisitos Previos

### En tu VPS Hostinger:
- Ubuntu 20.04+ o Debian 11+
- Docker 20.10+
- Docker Compose 2.0+
- Mínimo 2GB RAM, 20GB SSD
- Puerto 80/443 abiertos

### Servicios Externos:
- Cuenta de Supabase (gratuita funciona)

---

## 🛠️ Paso 1: Preparar el VPS

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Instalar Docker Compose
sudo apt install docker-compose-plugin -y

# Añadir usuario al grupo docker
sudo usermod -aG docker $USER
newgrp docker
```

---

## 🗄️ Paso 2: Configurar Supabase

1. Ve a [supabase.com](https://supabase.com) y crea un proyecto

2. En SQL Editor, ejecuta estas tablas:

```sql
-- Tabla de proyectos
CREATE TABLE projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  template_id VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de archivos
CREATE TABLE project_files (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, file_path)
);

-- Tabla de snapshots (versionado) - FASE 2
CREATE TABLE project_snapshots (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name VARCHAR(100) NOT NULL,
  files_snapshot JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_project_files_project_id ON project_files(project_id);
CREATE INDEX idx_project_files_user_id ON project_files(user_id);
CREATE INDEX idx_project_snapshots_project_id ON project_snapshots(project_id);
```

3. Configura Row Level Security (RLS):

```sql
-- Habilitar RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_files ENABLE ROW LEVEL SECURITY;

-- Políticas para projects
CREATE POLICY "Users can view own projects"
  ON projects FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own projects"
  ON projects FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own projects"
  ON projects FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own projects"
  ON projects FOR DELETE
  USING (auth.uid() = user_id);

-- Políticas para project_files
CREATE POLICY "Users can view own files"
  ON project_files FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own files"
  ON project_files FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own files"
  ON project_files FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own files"
  ON project_files FOR DELETE
  USING (auth.uid() = user_id);

-- Habilitar RLS para snapshots - FASE 2
ALTER TABLE project_snapshots ENABLE ROW LEVEL SECURITY;

-- Políticas para project_snapshots
CREATE POLICY "Users can view own snapshots"
  ON project_snapshots FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own snapshots"
  ON project_snapshots FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own snapshots"
  ON project_snapshots FOR DELETE
  USING (auth.uid() = user_id);
```

4. Obtén las credenciales en Project Settings > API:
   - `SUPABASE_URL` (Project URL)
   - `SUPABASE_ANON_KEY` (anon public key)

---

## 📦 Paso 3: Subir el Proyecto

```bash
# En tu máquina local
scp -r vibe_coding_platform user@tu-vps-ip:~/

# O con git
git clone tu-repo.git
cd vibe_coding_platform
```

---

## 🔐 Paso 4: Configurar Variables de Entorno

```bash
cd ~/vibe_coding_platform
cp .env.example .env
nano .env
```

Edita el archivo `.env`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key

# URLs
NEXT_PUBLIC_SITE_URL=https://tu-dominio.com
NEXTAUTH_URL=https://tu-dominio.com
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# FASE 2 (dejar vacío por ahora)
ROUTELLM_API_KEY=
```

---

## 🚀 Paso 5: Desplegar

### Opción A: Solo App (sin Nginx)

```bash
docker compose up -d app
```

Accede via: `http://tu-vps-ip:3000`

### Opción B: Con Nginx (recomendado para producción)

```bash
docker compose --profile with-nginx up -d
```

Accede via: `http://tu-vps-ip`

---

## 🔒 Paso 6: Configurar SSL (Opcional pero Recomendado)

Usando Certbot:

```bash
sudo apt install certbot
sudo certbot certonly --standalone -d tu-dominio.com

# Copiar certificados
mkdir -p nginx/ssl
sudo cp /etc/letsencrypt/live/tu-dominio.com/fullchain.pem nginx/ssl/cert.pem
sudo cp /etc/letsencrypt/live/tu-dominio.com/privkey.pem nginx/ssl/key.pem
```

Descomenta la configuración HTTPS en `nginx/nginx.conf` y reinicia:

```bash
docker compose --profile with-nginx restart nginx
```

---

## 📊 Comandos Útiles

```bash
# Ver logs
docker compose logs -f app

# Reiniciar
docker compose restart app

# Actualizar
git pull
docker compose build --no-cache app
docker compose up -d app

# Ver estado
docker compose ps

# Health check
curl http://localhost:3000/api/health
```

---

## ⚠️ Troubleshooting

### Error: "Cannot connect to Supabase"
- Verifica que las variables NEXT_PUBLIC_* estén correctas
- Comprueba que el proyecto de Supabase esté activo

### Error: "Rate limit exceeded"
- Espera 1 minuto y reintenta
- Verifica que no haya un ataque en curso

### Error: "Container unhealthy"
```bash
docker compose logs app
docker compose restart app
```

---

## 🌟 Próximos Pasos (FASE 2)

1. Obtener API key de RouteLLM (Abacus.AI)
2. Configurar `ROUTELLM_API_KEY` en `.env`
3. Implementar integración de chat
4. Añadir Sandpack para preview

---

¿Problemas? Revisa los logs: `docker compose logs -f`
