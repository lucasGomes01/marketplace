using Catalog.Domain;

namespace Catalog.UnitTests.Application;

internal static class ProductOnSale
{
    /// <summary>Dá ao Rascunho uma Foto e o publica, como o Seller faz antes de vender.</summary>
    public static Product Published(this Product product, TimeProvider clock)
    {
        product.AddPhoto($"products/{product.Id}/capa.jpg", Guid.NewGuid().ToString("N"), 800, 800, clock);
        product.Publish(clock);
        return product;
    }
}
