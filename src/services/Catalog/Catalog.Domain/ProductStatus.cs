namespace Catalog.Domain;

/// <summary>
/// Ciclo de vida do Product: nasce <see cref="Draft"/> (só o dono vê) e vai à venda ao ser <see cref="Published"/>,
/// sem volta (<c>Paused</c> é da fase E).
/// </summary>
public enum ProductStatus
{
    Draft,
    Published,
}

/// <summary>A operação não vale no status atual do produto (ex.: publicar de novo, mexer em Fotos de um Publicado).</summary>
public sealed class ProductStateException(string message) : DomainException(message, "status");
