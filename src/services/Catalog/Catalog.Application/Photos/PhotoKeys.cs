using BuildingBlocks.Application;

namespace Catalog.Application.Photos;

/// <summary>Chaves no bucket de mídia: prefixo por dono (<c>products/</c>, depois <c>stores/</c>).</summary>
internal static class PhotoKeys
{
    /// <summary>Destino do PUT do navegador; a regra de ciclo de vida apaga o que sobrar em 1 dia.</summary>
    public static string Upload(Guid productId, Guid uploadId) => $"tmp/{productId}/{uploadId}";

    /// <summary>Chave final e imutável: o mesmo arquivo sempre cai na mesma chave.</summary>
    public static string Final(Guid productId, string hash, string extension) => $"products/{productId}/{hash}.{extension}";
}

internal static class PhotoErrors
{
    public static readonly Error ProductNotFound = Error.NotFound("product.not_found", "Product not found.");
}
