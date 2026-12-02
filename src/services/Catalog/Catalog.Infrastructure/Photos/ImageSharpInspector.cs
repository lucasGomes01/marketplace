using Catalog.Application.Abstractions;
using SixLabors.ImageSharp;
using ImageInfo = Catalog.Application.Abstractions.ImageInfo;

namespace Catalog.Infrastructure.Photos;

/// <summary>Lê só o cabeçalho (<c>Image.Identify</c>), sem decodificar a imagem inteira (ADR-009).</summary>
internal sealed class ImageSharpInspector : IImageInspector
{
    public ImageInfo? Identify(byte[] image)
    {
        try
        {
            var info = Image.Identify(image);
            var extension = info.Metadata.DecodedImageFormat?.FileExtensions.FirstOrDefault();
            return extension is null ? null : new ImageInfo(info.Width, info.Height, extension);
        }
        catch (Exception e) when (e is UnknownImageFormatException or InvalidImageContentException)
        {
            return null;
        }
    }
}
