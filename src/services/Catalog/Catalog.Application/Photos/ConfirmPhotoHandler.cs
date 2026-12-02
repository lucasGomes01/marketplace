using System.Security.Cryptography;
using BuildingBlocks.Application;
using Catalog.Application.Abstractions;

namespace Catalog.Application.Photos;

public sealed record ConfirmPhotoCommand(Guid ProductId, Guid SellerId, Guid UploadId);

/// <summary>
/// Segundo passo do envio: confere o arquivo que chegou ao <c>tmp/</c>, lê largura e altura, calcula o hash, copia
/// para a chave final imutável, apaga o <c>tmp</c> e liga a Foto ao produto.
/// </summary>
public sealed class ConfirmPhotoHandler(
    IProductRepository products, IPhotoStorage storage, IImageInspector images, IPhotoUrls photoUrls, TimeProvider clock)
    : IHandler<ConfirmPhotoCommand, ProductImageResponse>
{
    public async Task<Result<ProductImageResponse>> HandleAsync(
        ConfirmPhotoCommand command, CancellationToken cancellationToken = default)
    {
        var product = await products.FindForUpdateAsync(command.ProductId, cancellationToken);
        if (product is null || !product.IsOwnedBy(command.SellerId))
        {
            return PhotoErrors.ProductNotFound;
        }
        if (!product.IsDraft)
        {
            return ProductErrors.NotDraft; // o tmp, se houver, a regra de ciclo de vida apaga
        }

        var uploadKey = PhotoKeys.Upload(product.Id, command.UploadId);
        if (await storage.HeadAsync(uploadKey, cancellationToken) is null)
        {
            return Error.Unprocessable("photo.upload_not_found", "The photo was not uploaded.");
        }

        var bytes = await storage.ReadAsync(uploadKey, cancellationToken);
        if (images.Identify(bytes) is not { } info)
        {
            await storage.DeleteAsync(uploadKey, cancellationToken);
            return Error.Unprocessable("photo.not_an_image", "The file is not a supported image.");
        }

        var hash = Convert.ToHexStringLower(SHA256.HashData(bytes));
        var finalKey = PhotoKeys.Final(product.Id, hash, info.Extension);
        await storage.CopyAsync(uploadKey, finalKey, cancellationToken);
        await storage.DeleteAsync(uploadKey, cancellationToken);

        var photo = product.AddPhoto(finalKey, hash, info.Width, info.Height, clock);
        await products.SaveChangesAsync(cancellationToken);
        return ProductImageResponse.From(photo, photoUrls);
    }
}
