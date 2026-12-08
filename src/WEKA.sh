#!/bin/sh
# ============================================================
# DukaLangu — kuweka marekebisho ya upana wa dashibodi
#
# Faili zote kwenye zip hii ni TAMBARARE (hakuna folda ndani).
# Majina yameandikwa kwa "__" badala ya "/", mfano:
#     src__pages__office__OfficePages.jsx
# inakwenda:
#     src/pages/office/OfficePages.jsx
#
# Sababu: zip zenye folda ndani zilikuwa zinafunguliwa mahali
# pabaya — faili ziliishia kwenye mizizi na ndani ya utils/
# badala ya src/, na build haikuziona kabisa.
#
# Script hii inajitafutia repo yenyewe. Haijali umefungua zip
# wapi. Ikishindwa kuipata, inasimama bila kuandika kitu.
#
# MATUMIZI:   sh WEKA.sh
# ============================================================
set -e

HAPA=$(cd "$(dirname "$0")" && pwd)

# ---------- 1. Tafuta mizizi ya repo ----------
# Tunapanda juu tukitafuta vite.config.js PAMOJA na src/main.jsx.
# Vyote viwili lazima viwepo — hiyo ndiyo ishara ya repo halisi,
# si folda yoyote yenye jina linalofanana.
tafuta() {
  d="$1"
  i=0
  while [ "$i" -lt 8 ]; do
    if [ -f "$d/vite.config.js" ] && [ -f "$d/src/main.jsx" ]; then
      echo "$d"; return 0
    fi
    [ "$d" = "/" ] && break
    d=$(dirname "$d")
    i=$((i+1))
  done
  return 1
}

REPO=$(tafuta "$HAPA") || REPO=$(tafuta "$(pwd)") || {
  echo ""
  echo "✗ Sijaipata repo ya duka-langu-system."
  echo ""
  echo "  Nilitafuta kuanzia:  $HAPA"
  echo "  na kuanzia:          $(pwd)"
  echo ""
  echo "  Hamishia zip hii ndani ya folda ya repo (ile yenye"
  echo "  package.json na src/), kisha endesha tena:  sh WEKA.sh"
  echo ""
  echo "  Sijaandika wala kufuta kitu."
  exit 1
}

cd "$REPO"

echo ""
echo "Repo: $REPO"
echo ""

# ---------- 2. Weka faili ----------
echo "Kuweka faili:"
n=0
for f in "$HAPA"/src__*; do
  [ -e "$f" ] || continue
  jina=$(basename "$f")
  lengo=$(echo "$jina" | sed 's#__#/#g')
  mkdir -p "$REPO/$(dirname "$lengo")"
  cp "$f" "$REPO/$lengo"
  echo "  ✓ $lengo"
  n=$((n+1))
done

if [ "$n" -eq 0 ]; then
  echo "  ✗ Sijakuta faili yoyote ya src__* hapa. Zip haikufunguka vizuri."
  exit 1
fi

# ---------- 3. Safisha nakala zilizofunguliwa mahali pabaya ----------
# Hizi ni zip za zamani zilizofunguliwa nje ya src/. Hazikutumika
# na build hata siku moja, lakini zinachanganya.
echo ""
echo "Kusafisha nakala zisizotumika:"
s=0
for t in \
  "$REPO/App.jsx" \
  "$REPO/index.css" \
  "$REPO/components" \
  "$REPO/pages" \
  "$REPO/utils" \
  "$REPO/src/src"
do
  [ -e "$t" ] || continue
  # Usijifute chini ya miguu yako: kama zip ilifunguliwa ndani ya
  # folda inayotakiwa kuondolewa, iache na umwambie mtumiaji.
  case "$HAPA" in
    "$t"|"$t"/*)
      echo "  ! $(basename "$t") ina zip hii ndani yake — siigusi."
      echo "    Ifute mwenyewe baada ya kumaliza: rm -rf \"$t\""
      continue;;
  esac
  rm -rf "$t"
  echo "  ✓ imeondolewa: ${t#$REPO/}"
  s=$((s+1))
done
[ "$s" -eq 0 ] && echo "  (hakuna — zilishaondolewa)"

# ---------- 4. Thibitisha ----------
echo ""
echo "Kuthibitisha:"
if grep -q "min-width:0" "$REPO/src/index.css" 2>/dev/null; then
  echo "  ✓ src/index.css ina marekebisho ya upana"
else
  echo "  ✗ src/index.css HAINA marekebisho — kuna tatizo"
  exit 1
fi
if grep -q "ZOTE KWA" "$REPO/src/pages/office/OfficePages.jsx" 2>/dev/null; then
  echo "  ✓ src/pages/office/OfficePages.jsx ina marekebisho ya namba"
else
  echo "  ✗ OfficePages.jsx HAINA marekebisho — kuna tatizo"
  exit 1
fi

echo ""
echo "Faili $n zimewekwa. Sasa:"
echo ""
echo "    cd \"$REPO\""
echo "    npm run build        # thibitisha kabla ya kupush"
echo "    git add -A"
echo "    git commit -m \"Rekebisha upana wa dashibodi kwenye simu\""
echo "    git push origin main"
echo ""
