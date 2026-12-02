using System.Net;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Catalog.Application.Abstractions;
using Microsoft.Extensions.Options;

namespace Catalog.Infrastructure.Photos;

/// <summary>Seção <c>Storage</c>: o bucket de mídia num S3 compatível (SeaweedFS no compose, R2 na nuvem).</summary>
public sealed class StorageOptions
{
    /// <summary>Endereço que o Catalog usa para conversar com o storage (ex.: <c>http://seaweedfs:8333</c>).</summary>
    public string ServiceUrl { get; set; } = string.Empty;

    /// <summary>Endereço que o navegador enxerga (ex.: <c>http://localhost:8333</c>); só entra nas assinaturas.</summary>
    public string PublicUrl { get; set; } = string.Empty;

    public string Bucket { get; set; } = "media";
    public string AccessKey { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
    public string Region { get; set; } = "us-east-1";
}

/// <summary>
/// Dois clientes S3 (padrão do protótipo 02): um no endereço interno, que conversa com o storage, e outro no
/// público, que só assina. A assinatura SigV4 amarra o host, então a URL do navegador tem de nascer com o dele.
/// </summary>
internal sealed class S3PhotoStorage : IPhotoStorage, IDisposable
{
    private readonly AmazonS3Client _s3;
    private readonly AmazonS3Client _signer;
    private readonly string _bucket;
    private readonly Protocol _publicProtocol;

    public S3PhotoStorage(IOptions<StorageOptions> options)
    {
        var o = options.Value;
        _bucket = o.Bucket;
        _s3 = Client(o, o.ServiceUrl);
        _signer = Client(o, o.PublicUrl);
        _publicProtocol = o.PublicUrl.StartsWith("https:", StringComparison.OrdinalIgnoreCase) ? Protocol.HTTPS : Protocol.HTTP;
    }

    private static AmazonS3Client Client(StorageOptions o, string url) => new(
        new BasicAWSCredentials(o.AccessKey, o.SecretKey),
        new AmazonS3Config
        {
            ServiceURL = url,
            ForcePathStyle = true,
            AuthenticationRegion = o.Region,
            // Sem os checksums novos do SDK v4, que nem todo S3 compatível entende.
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
        });

    public string SignUpload(string key, string contentType, DateTimeOffset expiresAt) =>
        _signer.GetPreSignedURL(new GetPreSignedUrlRequest
        {
            BucketName = _bucket,
            Key = key,
            Verb = HttpVerb.PUT,
            ContentType = contentType,
            Expires = expiresAt.UtcDateTime,
            Protocol = _publicProtocol,
        });

    public async Task<StoredObject?> HeadAsync(string key, CancellationToken cancellationToken)
    {
        try
        {
            var head = await _s3.GetObjectMetadataAsync(_bucket, key, cancellationToken);
            return new StoredObject(head.ContentLength, head.Headers.ContentType);
        }
        catch (AmazonS3Exception e) when (e.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task<byte[]> ReadAsync(string key, CancellationToken cancellationToken)
    {
        using var response = await _s3.GetObjectAsync(_bucket, key, cancellationToken);
        using var buffer = new MemoryStream();
        await response.ResponseStream.CopyToAsync(buffer, cancellationToken);
        return buffer.ToArray();
    }

    public Task CopyAsync(string sourceKey, string destinationKey, CancellationToken cancellationToken) =>
        _s3.CopyObjectAsync(new CopyObjectRequest
        {
            SourceBucket = _bucket,
            SourceKey = sourceKey,
            DestinationBucket = _bucket,
            DestinationKey = destinationKey,
        }, cancellationToken);

    public Task DeleteAsync(string key, CancellationToken cancellationToken) =>
        _s3.DeleteObjectAsync(_bucket, key, cancellationToken);

    public void Dispose()
    {
        _s3.Dispose();
        _signer.Dispose();
    }
}
