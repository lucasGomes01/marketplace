using BuildingBlocks.Application;
using Catalog.Application.Abstractions;

namespace Catalog.Application.GetProduct;

/// <param name="ViewerId">Quem pergunta (do token), ou nulo sem token. Só o dono enxerga o próprio Rascunho.</param>
public sealed record GetProductByIdQuery(Guid ProductId, Guid? ViewerId = null);

public sealed class GetProductByIdHandler(IProductRepository products, IPhotoUrls photoUrls) : IHandler<GetProductByIdQuery, ProductResponse>
{
    public async Task<Result<ProductResponse>> HandleAsync(
        GetProductByIdQuery query, CancellationToken cancellationToken = default)
    {
        var product = await products.FindByIdAsync(query.ProductId, cancellationToken);
        var visible = product is not null
            && (!product.IsDraft || (query.ViewerId is { } viewer && product.IsOwnedBy(viewer)));

        return visible ? ProductResponse.From(product!, photoUrls) : ProductErrors.NotFound;
    }
}
