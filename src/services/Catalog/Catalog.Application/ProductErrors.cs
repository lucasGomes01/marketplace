using BuildingBlocks.Application;

namespace Catalog.Application;

internal static class ProductErrors
{
    /// <summary>Também para o produto de outro vendedor e o Rascunho alheio: nem confirma que existe.</summary>
    public static readonly Error NotFound = Error.NotFound("product.not_found", "Product not found.");

    public static readonly Error NotDraft = Error.Conflict("product.not_draft", "Only a draft can be changed this way.");
}
