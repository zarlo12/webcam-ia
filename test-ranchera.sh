#!/bin/bash

# 🤠 Prueba de punta a punta de Ranchera · Foto con marco
#
# Uso:  ./test-ranchera.sh ruta/a/una/foto.jpg
#
# Sube la foto, comprueba que vuelve con el marco (2500×1665) por el dominio del
# sitio y deja impresos el id y los comandos para borrar la prueba de producción.

FUNCIONES="${RANCHERA_FUNCIONES:-https://us-central1-imagen-ia-845a3.cloudfunctions.net}"
SITIO="${RANCHERA_SITIO:-https://ranchera-fotos.web.app}"
FOTO="$1"

echo "🤠 1. Health check"
curl -s "$FUNCIONES/rancheraHealthCheck" | python3 -m json.tool

if [ -z "$FOTO" ]; then
    echo ""
    echo "ℹ️  Para probar la subida pasa una foto:  ./test-ranchera.sh foto.jpg"
    exit 0
fi
if [ ! -f "$FOTO" ]; then
    echo "❌ No existe el archivo: $FOTO"
    exit 1
fi

echo ""
echo "🤠 2a. Sin autorización de datos (Habeas Data) debe dar 403"
curl -s -o /dev/null -w "   HTTP %{http_code}\n" -F "foto=@$FOTO;type=image/jpeg" "$FUNCIONES/rancheraSubirFoto"

echo ""
echo "🤠 2b. Subiendo la foto con autorización..."
VERSION=$(grep -oE 'habeas-[0-9]{4}-[0-9]{2}-[0-9]{2}' src/config/habeasData.ts | head -1)
RESPUESTA=$(curl -s -w "\n%{time_total}" \
    --form-string "autorizacion=$VERSION" \
    --form-string "autorizadaEn=$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    -F "foto=@$FOTO;type=image/jpeg" "$FUNCIONES/rancheraSubirFoto")
TIEMPO=$(echo "$RESPUESTA" | tail -1)
JSON=$(echo "$RESPUESTA" | sed '$d')
echo "$JSON" | python3 -m json.tool
ID=$(echo "$JSON" | python3 -c "import sys, json; print(json.load(sys.stdin).get('id', ''))" 2>/dev/null)
echo "⏱️  ${TIEMPO}s"

if [ -z "$ID" ]; then
    echo "❌ No se recibió id"
    exit 1
fi

echo ""
echo "🤠 3. La foto por el dominio del sitio (Hosting → rancheraFoto)"
SALIDA="${TMPDIR:-/tmp}/ranchera-$ID.jpg"
curl -s -D - -o "$SALIDA" "$SITIO/foto/$ID.jpg" | grep -iE "^(HTTP|content-type|content-length|cache-control)"
python3 -c "
from PIL import Image
im = Image.open('$SALIDA'); print('   medida:', im.size, '✅' if im.size == (2500, 1665) else '❌ se esperaba 2500×1665')
" 2>/dev/null || echo "   (instala Pillow para verificar la medida)"

echo ""
echo "🤠 4. Un id inexistente debe dar 404"
curl -s -o /dev/null -w "   HTTP %{http_code}\n" "$SITIO/foto/zzzzzzzzzz.jpg"

echo ""
echo "📱 Página del celular:  $SITIO/f/$ID"
echo ""
echo "🧹 Para borrar esta prueba de producción:"
echo "   (gcloud con la cuenta dueña del proyecto: agrega --account=... si la activa es otra)"
echo "   gcloud storage rm gs://\$(grep ^STORAGE_BUCKET= backend/functions/.env | cut -d= -f2)/ranchera-fotos/fotos/$ID.jpg"
echo "   firebase firestore:delete ranchera_fotos/$ID --project imagen-ia-845a3 --force"
