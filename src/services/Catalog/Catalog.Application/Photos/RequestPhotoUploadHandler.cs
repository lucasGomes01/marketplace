using BuildingBlocks.Application;
using Catalog.Application.Abstractions;

namespace Catalog.Application.Photos;

/// <summary><see cref="SellerId"/> vem do token de quem chama.</summary>
public sealed record RequestPhotoUploadCommand(Guid ProductId, Guid SellerId, string? ContentType, long? Size);

/// <param name="UploadUrl">URL pré-assinada: o navegador faz o PUT do arquivo direto nela, com o mesmo Content-Type.</param>
public sealed record PhotoUploadResponse(Guid UploadId, string UploadUrl);

/// <summary>
/// Primeiro passo do envio de uma Foto (ADR-009): emite a URL de upload para <c>tmp/{productId}/{uploadId}</c>.
/// O arquivo não passa pela API; a confirmação confere o que chegou.
/// </summary>
public sealed class RequestPhotoUploadHandler(IProductRepository products, IPhotoStorage storage, TimeProvider clock)
    : IHandler<RequestPhotoUploadCommand, PhotoUploadResponse>
{
    public static readonly TimeSpan UploadUrlValidity = TimeSpan.FromMinutes(10);

    public async Task<Result<PhotoUploadResponse>> HandleAsync(
        RequestPhotoUploadCommand command, CancellationToken cancellationToken = default)
    {
        var product = await products.FindByIdAsync(command.ProductId, cancellationToken);
        if (product is null || !product.IsOwnedBy(command.SellerId))
        {
            return PhotoErrors.ProductNotFound; // produto de outro vendedor: nem confirma que existe
        }
        if (!product.IsDraft)
        {
            return ProductErrors.NotDraft; // Fotos só mudam no Rascunho
        }
        if (string.IsNullOrWhiteSpace(command.ContentType))
        {
            return Error.Validation("contentType", "contentType.required", "Content type is required.");
        }

        var uploadId = Guid.CreateVersion7();
        var url = storage.SignUpload(
            PhotoKeys.Upload(product.Id, uploadId), command.ContentType.Trim(), clock.GetUtcNow() + UploadUrlValidity);
        return new PhotoUploadResponse(uploadId, url);
    }
}
