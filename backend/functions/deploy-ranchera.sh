#!/bin/bash

# 🤠 Ranchera · Foto con marco
# Despliega SOLO las funciones de esta activación.
#
# Importante: se despliega por nombre a propósito. Un `firebase deploy --only functions`
# sin filtro volvería a desplegar las campañas que están EN PRODUCCIÓN en el mismo
# proyecto (navidad, DATA TECH, Summit, feria, circus y las genéricas).
#
# Después, el sitio (desde la raíz del repo):
#   firebase hosting:sites:create ranchera-fotos --project imagen-ia-845a3   # solo la primera vez
#   firebase deploy --only hosting --project imagen-ia-845a3
# El Hosting necesita rancheraFoto ya desplegada: /foto/** se le pasa a ella.

set -e

echo "🤠 =========================================="
echo "🤠  RANCHERA · FOTO CON MARCO · DEPLOY"
echo "🤠 =========================================="
echo ""

if [ ! -f "package.json" ]; then
    echo "❌ Ejecuta este script desde backend/functions/"
    exit 1
fi

if [ ! -f ".env" ] || ! grep -qE "^STORAGE_BUCKET=.+" .env; then
    echo "❌ Falta STORAGE_BUCKET en backend/functions/.env"
    exit 1
fi
echo "✅ STORAGE_BUCKET configurado (sin IA: no hace falta ninguna clave de proveedor)"

# El marco viaja dentro del paquete de la función.
if [ ! -f "assets/ranchera/marco.png" ]; then
    echo "❌ Falta assets/ranchera/marco.png"
    echo "   Corre: python3 ../../scripts/prepare-ranchera-assets.py"
    exit 1
fi
echo "✅ Marco presente"

NODE_VERSION=$(node -v | cut -d'v' -f 2 | cut -d'.' -f 1)
if [ "$NODE_VERSION" -lt 22 ]; then
    echo "❌ Se requiere Node.js 22 o superior (actual: $(node -v))"
    exit 1
fi
echo "✅ Node.js $(node -v)"

echo ""
echo "📦 Instalando dependencias..."
npm install

echo ""
echo "🔨 Compilando TypeScript..."
npm run build
echo "✅ Compilación correcta"

echo ""
echo "🤠 Funciones a desplegar:"
echo "   - rancheraSubirFoto     (POST · foto → marco → Storage → id del QR)"
echo "   - rancheraFoto          (GET  · /foto/<id>.jpg, por Hosting)"
echo "   - rancheraHealthCheck   (GET  · estado)"
echo ""
echo "⚠️  NO se tocan las funciones de las otras campañas."
echo ""
read -p "¿Desplegar a Firebase? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Despliegue cancelado"
    exit 0
fi

echo ""
echo "🚀 Desplegando..."
firebase deploy --only "functions:rancheraSubirFoto,functions:rancheraFoto,functions:rancheraHealthCheck"

echo ""
echo "🤠 =========================================="
echo "🤠  DESPLIEGUE COMPLETO"
echo "🤠 =========================================="
echo ""
echo "📋 Verifica el servicio:"
echo "   curl https://us-central1-imagen-ia-845a3.cloudfunctions.net/rancheraHealthCheck"
echo ""
echo "🔍 Logs:"
echo "   firebase functions:log --only rancheraSubirFoto"
echo ""
