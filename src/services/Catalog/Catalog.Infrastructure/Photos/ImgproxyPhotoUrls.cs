using System.Security.Cryptography;
using System.Text;
using Catalog.Application;
using Catalog.Application.Abstractions;
using Microsoft.Extensions.Options;

namespace Catalog.Infrastructure.Photos;

/// <summary>Seção <c>Imgproxy</c>: chave e sal (hex) que assinam as URLs, os mesmos do container do imgproxy.</summary>
public sealed class ImgproxyOptions
{
    public string Key { get; set; } = string.Empty;
    public string Salt { get; set; } = string.Empty;
}

/// <summary>
/// Caminhos do Gateway (<c>/img/...</c>) para o imgproxy, assinados com HMAC e sem validade: a mesma Foto sempre
/// gera a mesma URL, então o cache vale para sempre e ninguém usa o imgproxy como redimensionador de terceiros.
/// Formato de saída automático (o imgproxy escolhe webp/avif pelo <c>Accept</c>).
/// </summary>
internal sealed class ImgproxyPhotoUrls(IOptions<ImgproxyOptions> imgproxy, IOptions<StorageOptions> storage) : IPhotoUrls
{
    public const string PathPrefix = "/img";
    public const int ThumbSize = 160;
    public const int CardSize = 400;
    public const int LargeSize = 1200;

    private readonly byte[] _key = Convert.FromHexString(imgproxy.Value.Key);
    private readonly byte[] _salt = Convert.FromHexString(imgproxy.Value.Salt);
    private readonly string _bucket = storage.Value.Bucket;

    public PhotoUrlsResponse For(string key) => new(Url(key, ThumbSize), Url(key, CardSize), Url(key, LargeSize));

    private string Url(string key, int size)
    {
        var path = $"/rs:fit:{size}:{size}/plain/s3://{_bucket}/{key}";
        return $"{PathPrefix}/{Sign(path)}{path}";
    }

    private string Sign(string path)
    {
        var mac = HMACSHA256.HashData(_key, (byte[])[.. _salt, .. Encoding.UTF8.GetBytes(path)]);
        return Convert.ToBase64String(mac).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }
}
