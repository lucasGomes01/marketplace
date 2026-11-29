# ADR-006 — Especificações dinâmicas em tabelas tipadas (EAV), não em JSON

- **Data:** 2026-11-29
- **Status:** aceita (decidida em `.scratch/produto-real/issues/03`; implementação na T-029)

## Contexto
A ficha técnica de hoje é uma lista livre de pares nome/valor gravada como JSON (`nvarchar(max)`) no produto, e as
categorias são 14 códigos fixos no código. O vendedor escreve "Memória", "memoria" ou "RAM" para a mesma coisa, e
não existe filtro por especificação. Uma loja de verdade tem uma **árvore de categorias** em que cada Categoria
define seus **Atributos** (tipo, unidade, obrigatoriedade, opções), e esses mesmos atributos viram os **filtros da
busca com contagem** ("Armazenamento: 128 GB (34)").

## Decisão
Modelo relacional **tipado** no CatalogDb:

| Tabela | Papel |
|---|---|
| `Categories` (`Id, ParentId?, Slug, Name, Position, IsActive`) | Árvore de 2 níveis: Departamento › Categoria |
| `AttributeDefinitions` (`Id, Code, Name, DataType, Unit?, GroupName, HelpText?`) | `DataType`: `Text`, `Number`, `Boolean`, `Option`, `Options` |
| `AttributeOptions` (`Id, AttributeId, Code, Label, Position, IsActive`) | Valores permitidos das listas |
| `CategoryAttributes` (`CategoryId, AttributeId, IsRequired, IsFilterable, Position`) | Uma Categoria herda os do seu Departamento |
| `ProductAttributeValues` (`ProductId, AttributeId, OptionId?, TextValue?, NumberValue?, BoolValue?`) | Uma coluna por tipo; `Options` = uma linha por opção |

Índices `(AttributeId, OptionId)` e `(AttributeId, NumberValue)` fazem a contagem das facetas ser um `GROUP BY` sobre
índice. As categorias e atributos vêm de uma semente versionada aplicada na subida, não de uma tela de admin.

## Alternativas consideradas
- **JSON por produto** (`{"ram":"8gb",...}`) lido com `OPENJSON`/`JSON_VALUE`: gravar é mais simples e o esquema
  muda sem migração, mas o SQL Server não indexa o conteúdo do JSON sem uma coluna computada por atributo. As
  contagens das facetas virariam varredura da tabela inteira a cada busca.
- **JSON com o esquema por categoria + colunas computadas indexadas**: precisa de DDL toda vez que surge um
  atributo filtrável, ou seja, a semente passaria a mudar o esquema do banco.
- **Motor de busca à parte** (Elasticsearch/OpenSearch/Meilisearch) com as facetas prontas: é o que se usa em
  escala, mas traz mais um sistema, sincronização por evento e consistência eventual da vitrine. Fica como evolução
  se o SQL não der conta.

## Consequências
- (+) Valores validados contra o esquema da Categoria (no domínio, por um `AttributeSchema`): acaba "memoria" × "RAM".
- (+) Filtros e contagens indexados; o filtro por faixa numérica pode vir depois sem mudar o modelo.
- (+) A ficha livre continua existindo como "Outras especificações": nada se perde.
- (−) Mais tabelas e junções; ler a ficha de um produto exige montar os valores a partir de várias linhas.
- (−) A contagem disjuntiva custa uma consulta extra por atributo filtrado.
- (−) Mudar o tipo de um atributo que já tem valores exige migração de dados à mão.
