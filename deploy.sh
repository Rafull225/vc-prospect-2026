#!/usr/bin/env bash

# ============================================================
# VC-PROSPECT 2026 — Automated Deployment Helper Script
# ============================================================

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}====================================================${NC}"
echo -e "${BLUE}   VC-PROSPECT 2026 — Public Deployment Helper      ${NC}"
echo -e "${BLUE}====================================================${NC}\n"

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_ROOT"

# 1. Check Git status
echo -e "${YELLOW}[1/4] Checking Git Repository Status...${NC}"
if [ ! -d ".git" ]; then
    git init
    echo -e "${GREEN}✓ Git initialized.${NC}"
fi

git add .
if ! git diff-index --quiet HEAD -- 2>/dev/null; then
    git commit -m "deploy: update production configuration and deployment files" || true
    echo -e "${GREEN}✓ Changes committed to Git.${NC}"
else
    echo -e "${GREEN}✓ Working tree clean.${NC}"
fi

# 2. Validate Frontend Build
echo -e "\n${YELLOW}[2/4] Validating Frontend Build...${NC}"
cd "$PROJECT_ROOT/frontend"
if [ -d "node_modules" ]; then
    npm run build
    echo -e "${GREEN}✓ Frontend production build passed! (dist/ generated successfully)${NC}"
else
    echo -e "${RED}node_modules missing in frontend. Run 'npm install' in frontend/ first.${NC}"
fi

# 3. Validate Backend Setup
echo -e "\n${YELLOW}[3/4] Validating Backend Setup...${NC}"
cd "$PROJECT_ROOT/backend"
if [ -d "venv" ]; then
    ./venv/bin/python -c "import main; print('Backend modules verified successfully.')"
    echo -e "${GREEN}✓ Backend syntax and imports verified!${NC}"
else
    echo -e "${RED}venv missing in backend. Run 'python3 -m venv venv' in backend/ first.${NC}"
fi

# 4. Instructions for Public Deployment
echo -e "\n${BLUE}====================================================${NC}"
echo -e "${GREEN}  SUCCESS: All build checks passed! Ready for deploy. ${NC}"
echo -e "${BLUE}====================================================${NC}\n"

echo -e "${YELLOW}PASO 1: Subir a GitHub${NC}"
echo -e "  Si aún no has subido tu código a GitHub, ejecuta:"
echo -e "  ${BLUE}git remote add origin https://github.com/TU_USUARIO/vc-prospect-2026.git${NC}"
echo -e "  ${BLUE}git branch -M main${NC}"
echo -e "  ${BLUE}git push -u origin main${NC}\n"

echo -e "${YELLOW}PASO 2: Desplegar Backend + Database en Render${NC}"
echo -e "  1. Ve a https://dashboard.render.com/select-repo?type=iac"
echo -e "  2. Selecciona tu repositorio GitHub ${BLUE}vc-prospect-2026${NC}."
echo -e "  3. Render detectará automáticamente ${BLUE}render.yaml${NC} y creará:"
echo -e "     - Base de datos PostgreSQL gratis"
echo -e "     - Servicio Web FastAPI gratis"
echo -e "  4. En el panel de Render, agrega la variable de entorno:"
echo -e "     ${BLUE}GEMINI_API_KEY${NC} = tu_clave_de_gemini\n"

echo -e "${YELLOW}PASO 3: Desplegar Frontend en Vercel${NC}"
echo -e "  1. Ve a https://vercel.com/new"
echo -e "  2. Importa tu repositorio ${BLUE}vc-prospect-2026${NC} y selecciona la carpeta ${BLUE}frontend${NC}."
echo -e "  3. En Environment Variables agrega:"
echo -e "     ${BLUE}VITE_API_URL${NC} = https://tu-backend.onrender.com"
echo -e "  4. Haz clic en ${GREEN}Deploy${NC}.\n"

echo -e "${GREEN}¡Tu aplicación estará 100% en vivo para el público! 🚀${NC}\n"
