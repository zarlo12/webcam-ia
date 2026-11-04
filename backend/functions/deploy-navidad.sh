#!/bin/bash

# 🎄 Claro empresas · Postal navideña
# Despliega SOLO las funciones de esta activación.
#
# Importante: se despliega por nombre a propósito. Un `firebase deploy --only functions`
# sin filtro volvería a desplegar claro-tech-summit y claro-datatech —que están EN
# PRODUCCIÓN—, feria, circus y las funciones genéricas del mismo proyecto.

set -e

echo "🎄 =========================================="
echo "🎄  CLARO EMPRESAS · POSTAL NAVIDEÑA · DEPLOY"
echo "🎄 =========================================="
echo ""

if [ ! -f "package.json" ]; then
    echo "❌ Ejecuta este script desde backend/functions/"
    exit 1
fi

if [ ! -f ".env" ]; then
    echo "❌ Falta el archivo .env con STORAGE_BUCKET y la clave del proveedor"
    exit 1
fi

# El recorte sigue a IMAGE_PROVIDER: su clave tiene que estar, o el kiosco
# falla en la primera foto del evento en vez de aquí.
PROVIDER=$(grep -E "^IMAGE_PROVIDER=" .env | cut -d= -f2- | tr -d ' "' | tr '[:upper:]' '[:lower:]')
PROVIDER=${PROVIDER:-replicate}

case "$PROVIDER" in
    fal)
        grep -qE "^FAL_KEY=.+" .env || { echo "❌ IMAGE_PROVIDER=fal pero falta FAL_KEY en .env"; exit 1; }
        echo "✅ Recorte con fal.ai (BiRefNet v2, bordes refinados)"
        ;;
    replicate)
        grep -qE "^REPLICATE_API_TOKEN=.+" .env || { echo "❌ IMAGE_PROVIDER=replicate pero falta REPLICATE_API_TOKEN en .env"; exit 1; }
        echo "✅ Recorte con Replicate (BiRefNet)"
        ;;
    *)
        echo "❌ IMAGE_PROVIDER debe ser 'replicate' o 'fal'. Está en: '$PROVIDER'"
        exit 1
        ;;
esac

# Fondos y marcos viajan dentro del paquete de la función.
for n in 1 2 3; do
    for a in "fondo-$n.jpg" "marco-$n.png"; do
        if [ ! -f "assets/navidad/$a" ]; then
            echo "❌ Falta assets/navidad/$a"
            echo "   Corre: python3 ../../scripts/prepare-navidad-assets.py"
            exit 1
        fi
    done
done
echo "✅ Los 3 fondos y los 3 marcos presentes"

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
echo "🎄 Funciones a desplegar:"
echo "   - generateNavidadImage       (POST · foto + escena → postal)"
echo "   - navidadHealthCheck         (GET  · estado y escenas)"
echo "   - listNavidadParticipantes   (GET  · listado para el panel)"
echo ""
echo "⚠️  NO se tocan las funciones de Summit ni de DATA TECH, que están en producción."
echo ""
read -p "¿Desplegar a Firebase? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Despliegue cancelado"
    exit 0
fi

echo ""
echo "🚀 Desplegando..."
firebase deploy --only "functions:generateNavidadImage,functions:navidadHealthCheck,functions:listNavidadParticipantes"

echo ""
echo "🎄 =========================================="
echo "🎄  DESPLIEGUE COMPLETO"
echo "🎄 =========================================="
echo ""
echo "📋 Verifica el servicio:"
echo "   curl https://us-central1-imagen-ia-845a3.cloudfunctions.net/navidadHealthCheck"
echo ""
echo "🔍 Logs:"
echo "   firebase functions:log --only generateNavidadImage"
echo ""
