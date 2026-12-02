namespace Catalog.Application.Abstractions;

/// <summary>Um objeto que já está no storage.</summary>
public sealed record StoredObject(long Size, string? ContentType);

/// <summary>
/// Porta do object storage das Fotos (S3 na Infrastructure, ADR-009). O binário nunca passa pela API no envio:
/// o navegador faz o PUT direto numa URL assinada; a API só confere, copia e apaga.
/// </summary>
public interface IPhotoStorage
{
    /// <summary>URL pré-assinada para um PUT com exatamente esse <paramref name="contentType"/>, no host público.</summary>
    string SignUpload(string key, string contentType, DateTimeOffset expiresAt);

    /// <summary>Tamanho e tipo do objeto, ou null se ele não existe.</summary>
    Task<StoredObject?> HeadAsync(string key, CancellationToken cancellationToken);

    Task<byte[]> ReadAsync(string key, CancellationToken cancellationToken);

    Task CopyAsync(string sourceKey, string destinationKey, CancellationToken cancellationToken);

    Task DeleteAsync(string key, CancellationToken cancellationToken);
}

/// <summary>Formato e dimensões lidos do cabeçalho de uma imagem.</summary>
/// <param name="Extension">Extensão da chave final (ex.: "jpg", "png", "webp").</param>
public sealed record ImageInfo(int Width, int Height, string Extension);

public interface IImageInspector
{
    /// <summary>Dimensões e formato, ou null se os bytes não são uma imagem reconhecida.</summary>
    ImageInfo? Identify(byte[] image);
}

/// <summary>URLs das Variações de foto (caminhos do Gateway em <c>/img/...</c>, assinados para o imgproxy).</summary>
public interface IPhotoUrls
{
    PhotoUrlsResponse For(string key);
}
