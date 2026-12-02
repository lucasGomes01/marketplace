using Catalog.Application.Abstractions;
using Catalog.Domain;

namespace Catalog.Application;

public sealed record ProductAttributeResponse(string Name, string Value);

/// <summary>Variações de foto: miniatura (160 px), cartão (400 px) e ampliada (1200 px).</summary>
public sealed record PhotoUrlsResponse(string Thumb, string Card, string Large);

public sealed record ProductImageResponse(Guid Id, int Width, int Height, PhotoUrlsResponse Urls)
{
    public static ProductImageResponse From(ProductPhoto photo, IPhotoUrls urls) =>
        new(photo.Id, photo.Width, photo.Height, urls.For(photo.Key));
}

public sealed record ProductResponse(
    Guid Id,
    Guid SellerId,
    string Name,
    string? Description,
    decimal Price,
    string Currency,
    int Stock,
    DateTimeOffset CreatedAt)
{
    public string Category { get; init; } = ProductCategories.Default;
    public string? Brand { get; init; }
    public string? Sku { get; init; }
    public string Condition { get; init; } = nameof(ProductCondition.New);

    /// <summary><c>Draft</c> (só o dono vê) ou <c>Published</c> (à venda).</summary>
    public string Status { get; init; } = nameof(ProductStatus.Published);
    public IReadOnlyList<string> ImageUrls { get; init; } = [];

    /// <summary>Fotos na ordem da vitrine; a primeira é a Capa.</summary>
    public IReadOnlyList<ProductImageResponse> Images { get; init; } = [];
    public decimal? OriginalPrice { get; init; }
    public int? WeightGrams { get; init; }
    public int? LengthCm { get; init; }
    public int? WidthCm { get; init; }
    public int? HeightCm { get; init; }
    public int? WarrantyMonths { get; init; }
    public bool FreeShipping { get; init; }
    public IReadOnlyList<ProductAttributeResponse> Attributes { get; init; } = [];

    public static ProductResponse From(Product product, IPhotoUrls photoUrls) => new(
        product.Id,
        product.SellerId,
        product.Name,
        product.Description,
        product.Price.Amount,
        product.Price.Currency,
        product.Stock,
        product.CreatedAt)
    {
        Category = product.Category,
        Brand = product.Brand,
        Sku = product.Sku,
        Condition = product.Condition.ToString(),
        Status = product.Status.ToString(),
        ImageUrls = product.ImageUrls.ToList(),
        Images = product.Photos.Select(photo => ProductImageResponse.From(photo, photoUrls)).ToList(),
        OriginalPrice = product.OriginalPrice,
        WeightGrams = product.WeightGrams,
        LengthCm = product.LengthCm,
        WidthCm = product.WidthCm,
        HeightCm = product.HeightCm,
        WarrantyMonths = product.WarrantyMonths,
        FreeShipping = product.FreeShipping,
        Attributes = product.Attributes.Select(a => new ProductAttributeResponse(a.Name, a.Value)).ToList(),
    };
}

public sealed record PagedResponse<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);
