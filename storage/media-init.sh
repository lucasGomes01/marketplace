#!/bin/sh
# Prepara o bucket de mídia no SeaweedFS (idempotente): cria o bucket privado, o CORS para o PUT direto do
# navegador e a regra que apaga o tmp/ abandonado em 1 dia. Roda e sai, como o kafka-init (ADR-009).
# Variáveis: S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY, S3_CORS_ORIGINS (separadas por vírgula).
set -eu

s3() { # s3 <método> <caminho> [arquivo-do-corpo]
  if [ -n "${3:-}" ]; then
    md5=$(md5sum "$3" | cut -d' ' -f1 | xxd -r -p | base64)
    curl -fsS -X "$1" --aws-sigv4 "aws:amz:us-east-1:s3" --user "$S3_ACCESS_KEY:$S3_SECRET_KEY" \
      -H "Content-MD5: $md5" -H "Content-Type: application/xml" --data-binary "@$3" "$S3_ENDPOINT$2"
  else
    curl -fsS -X "$1" --aws-sigv4 "aws:amz:us-east-1:s3" --user "$S3_ACCESS_KEY:$S3_SECRET_KEY" "$S3_ENDPOINT$2"
  fi
}

until curl -s -o /dev/null "$S3_ENDPOINT"; do echo "aguardando o storage em $S3_ENDPOINT"; sleep 2; done

if s3 HEAD "/$S3_BUCKET" > /dev/null 2>&1; then
  echo "bucket $S3_BUCKET já existe"
else
  s3 PUT "/$S3_BUCKET" > /dev/null
  echo "bucket $S3_BUCKET criado"
fi

origins=""
for origin in $(echo "$S3_CORS_ORIGINS" | tr ',' ' '); do
  origins="$origins<AllowedOrigin>$origin</AllowedOrigin>"
done
cat > /tmp/cors.xml <<XML
<CORSConfiguration><CORSRule>$origins<AllowedMethod>PUT</AllowedMethod><AllowedHeader>*</AllowedHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule></CORSConfiguration>
XML
s3 PUT "/$S3_BUCKET?cors" /tmp/cors.xml > /dev/null
echo "CORS: $S3_CORS_ORIGINS"

cat > /tmp/lifecycle.xml <<XML
<LifecycleConfiguration><Rule><ID>tmp-1-dia</ID><Filter><Prefix>tmp/</Prefix></Filter><Status>Enabled</Status><Expiration><Days>1</Days></Expiration></Rule></LifecycleConfiguration>
XML
s3 PUT "/$S3_BUCKET?lifecycle" /tmp/lifecycle.xml > /dev/null
echo "ciclo de vida: tmp/ apagado em 1 dia"
