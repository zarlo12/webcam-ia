#!/bin/bash

# 🎄 Pruebas de los endpoints de la postal navideña de Claro empresas
#
# Uso:  ./test-navidad.sh ruta/a/una/foto.jpg [escena] [proveedor]
#       escena    = 1 Gala Dorada | 2 Rojo Claro | 3 Invierno Mágico  (por defecto 1)
#       proveedor = replicate | fal   (por defecto, el que tenga desplegado)

BASE_URL="${NAVIDAD_BASE_URL:-https://us-central1-imagen-ia-845a3.cloudfunctions.net}"
PHOTO="$1"
DISENO="${2:-1}"
PROVEEDOR="$3"

echo "🎄 1. Health check — proveedor activo y escenas"
curl -s "$BASE_URL/navidadHealthCheck" | python3 -m json.tool

if [ -z "$PHOTO" ]; then
    echo ""
    echo "ℹ️  Para probar la postal pasa una foto:"
    echo "   ./test-navidad.sh foto-de-grupo.jpg 3"
    exit 0
fi

if [ ! -f "$PHOTO" ]; then
    echo "❌ No existe el archivo: $PHOTO"
    exit 1
fi

echo ""
echo "🎄 2. Creando la postal con la escena $DISENO${PROVEEDOR:+ vía $PROVEEDOR}..."

curl -X POST "$BASE_URL/generateNavidadImage" \
  -F "image=@$PHOTO" \
  -F "diseno=$DISENO" \
  ${PROVEEDOR:+-F "provider=$PROVEEDOR"} \
  -F "nombre=Prueba cURL" \
  -F "celular=3000000000" \
  -F "correo=prueba@ejemplo.com" \
  -F "empresa=Empresa de prueba" \
  --max-time 120 \
  -s | python3 -m json.tool

echo ""
echo "✅ Listo. La URL en 'imageUrl' es la postal final en Firebase Storage."
