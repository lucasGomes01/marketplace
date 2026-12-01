# T-032c — Regras das Fotos

- **Serviço:** Catalog + Web
- **Depende de:** T-032b
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-032. A tela de Fotos do Rascunho fica completa e segura. O Seller envia várias de uma vez, vê o andamento e
o erro de cada arquivo, remove e escolhe a Capa. A API recusa o que foge dos limites sem deixar lixo no armazenamento.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] `POST /products/{id}/photos/uploads` recusa com 422 tipo fora de `image/jpeg|png|webp`, tamanho acima de 10 MB e
      produto que já tem 8 Fotos.
- [ ] A confirmação recusa com 422, **apagando o `tmp`**, objeto maior que 10 MB (o PUT pré-assinado não limita
      tamanho), tipo diferente do permitido, imagem menor que 600×600 e uma nona Foto (duas abas abertas).
- [ ] Confirmar a mesma foto (mesmo hash) duas vezes no mesmo produto devolve a Foto já existente, sem duplicar.
- [ ] `DELETE /products/{id}/photos/{photoId}` → 204, e o objeto some do armazenamento. Se era a Capa, a seguinte vira Capa.
- [ ] `POST /products/{id}/photos/{photoId}/cover` → 200, e a Foto passa a ser a primeira em `images`.
- [ ] Na tela de Fotos: escolher vários arquivos de uma vez; andamento por arquivo; erro legível por arquivo (formato,
      tamanho, dimensão, limite de 8); aviso e envio desligado com 8 Fotos; remover; "Tornar capa".

## Testes esperados
- Unit: limite de 8, hash repetido idempotente, remover a Capa promove a seguinte, `MakeCover`, em `ProductTests`.
- Integração: na API do Catalog com SeaweedFS real, cada recusa acima conferindo que o `tmp` sumiu; a nona Foto;
  a Foto repetida; remover (objeto apagado); tornar Capa.
- Web (Vitest + MSW): vários arquivos, andamento, erro por arquivo, limite de 8, remover, tornar Capa.

## Fora de escopo
- Arrastar para reordenar e editar Fotos de produto Publicado (fase E).
- Limitar tamanho já no PUT (POST pré-assinado com `content-length-range`).

## Notas / decisões tomadas durante a tarefa
- A validação do lado do navegador é só conforto: a regra vale na API.
