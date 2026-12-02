using BuildingBlocks.Application;
using Catalog.Application.Abstractions;
using Catalog.Domain;

namespace Catalog.Application.PublishProduct;

/// <summary><see cref="SellerId"/> vem do token de quem chama.</summary>
public sealed record PublishProductCommand(Guid ProductId, Guid SellerId);

/// <summary>Põe o Rascunho do dono à venda (<see cref="Product.Publish"/> confere as invariantes de venda).</summary>
public sealed class PublishProductHandler(IProductRepository products, IPhotoUrls photoUrls, TimeProvider clock)
    : IHandler<PublishProductCommand, ProductResponse>
{
    public async Task<Result<ProductResponse>> HandleAsync(
        PublishProductCommand command, CancellationToken cancellationToken = default)
    {
        var product = await products.FindForUpdateAsync(command.ProductId, cancellationToken);
        if (product is null || !product.IsOwnedBy(command.SellerId))
        {
            return ProductErrors.NotFound;
        }

        try
        {
            product.Publish(clock);
        }
        catch (ProductStateException)
        {
            return ProductErrors.NotDraft;
        }
        catch (DomainException)
        {
            return Error.Unprocessable("product.photo_required", "Add at least one photo before publishing.");
        }

        await products.SaveChangesAsync(cancellationToken);
        return ProductResponse.From(product, photoUrls);
    }
}
