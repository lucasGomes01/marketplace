// PROTÓTIPO descartável do ticket 02 (imagens) — não é código de produção, sem testes de propósito.
#:sdk Microsoft.NET.Sdk.Web
#:package AWSSDK.S3@4.0.*
#:package SixLabors.ImageSharp@3.1.*
#:property PublishAot=false

using System.Security.Cryptography;
using System.Text;
using Amazon.S3;
using Amazon.S3.Model;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Metadata.Profiles.Exif;
using SixLabors.ImageSharp.PixelFormats;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var cfg = app.Configuration;
string bucket = cfg["Storage:Bucket"]!;
string publicS3 = cfg["Storage:PublicUrl"]!;
string imgproxyPublic = cfg["Imgproxy:PublicUrl"]!;
var creds = new Amazon.Runtime.BasicAWSCredentials("proto", "proto-secret-wipe-me");

AmazonS3Client Client(string url) => new(creds, new AmazonS3Config
{
    ServiceURL = url, ForcePathStyle = true, AuthenticationRegion = "us-east-1", UseHttp = url.StartsWith("http:"),
});
var s3 = Client(cfg["Storage:ServiceUrl"]!);   // conversa de verdade com o storage (rede interna)
var signer = Client(publicS3);                  // só assina URLs para o host que o navegador enxerga
var log = new List<string>();

// --- preparo do bucket: criação, CORS e ciclo de vida do tmp/ ---
for (var i = 0; ; i++)
{
    try { await s3.PutBucketAsync(bucket); log.Add("bucket criado"); break; }
    catch (AmazonS3Exception e) when (e.ErrorCode is "BucketAlreadyOwnedByYou" or "BucketAlreadyExists") { log.Add("bucket já existia"); break; }
    catch (Exception e) when (i < 30) { Console.WriteLine($"aguardando seaweedfs: {e.Message}"); await Task.Delay(2000); }
}
try
{
    await s3.PutCORSConfigurationAsync(new PutCORSConfigurationRequest
    {
        BucketName = bucket,
        Configuration = new CORSConfiguration { Rules = [ new CORSRule {
            AllowedOrigins = ["http://localhost:5099"], AllowedMethods = ["PUT", "GET"], AllowedHeaders = ["*"], MaxAgeSeconds = 3600 } ] },
    });
    log.Add("CORS do bucket: OK");
}
catch (Exception e) { log.Add($"CORS do bucket FALHOU: {e.Message}"); }
try
{
    await s3.PutLifecycleConfigurationAsync(new PutLifecycleConfigurationRequest
    {
        BucketName = bucket,
        Configuration = new LifecycleConfiguration { Rules = [ new LifecycleRule {
            Id = "tmp-1-dia", Status = LifecycleRuleStatus.Enabled,
            Filter = new LifecycleFilter { LifecycleFilterPredicate = new LifecyclePrefixPredicate { Prefix = "tmp/" } },
            Expiration = new LifecycleRuleExpiration { Days = 1 } } ] },
    });
    var back = await s3.GetLifecycleConfigurationAsync(bucket);
    log.Add($"ciclo de vida tmp/: aceito, relido {back.Configuration?.Rules?.Count ?? 0} regra(s)");
}
catch (Exception e) { log.Add($"ciclo de vida tmp/ FALHOU: {e.Message}"); }

string[] allowed = ["image/jpeg", "image/png", "image/webp"];
const long MaxBytes = 10 * 1024 * 1024;

app.MapGet("/", () => Results.Content(File.ReadAllText("/app/index.html"), "text/html"));
app.MapGet("/setup-log", () => log);

// Foto de teste com EXIF de GPS ("a casa do vendedor"), para conferir que o imgproxy remove.
app.MapGet("/sample.jpg", () =>
{
    using var img = new Image<Rgb24>(1600, 1200);
    for (var y = 0; y < img.Height; y++) for (var x = 0; x < img.Width; x++) img[x, y] = (x / 100 + y / 100) % 2 == 0 ? new Rgb24(11, 92, 107) : new Rgb24(245, 165, 36);
    var exif = new ExifProfile();
    exif.SetValue(ExifTag.Make, "PROTOTIPO-CAMERA");
    exif.SetValue(ExifTag.GPSLatitudeRef, "S");
    exif.SetValue(ExifTag.GPSLatitude, [new Rational(23), new Rational(33), new Rational(1)]);
    exif.SetValue(ExifTag.GPSLongitudeRef, "W");
    exif.SetValue(ExifTag.GPSLongitude, [new Rational(46), new Rational(38), new Rational(1)]);
    img.Metadata.ExifProfile = exif;
    var ms = new MemoryStream(); img.SaveAsJpeg(ms); ms.Position = 0;
    return Results.File(ms, "image/jpeg");
});

// 1) A API emite a URL pré-assinada; o arquivo não passa por ela.
app.MapPost("/uploads", (UploadRequest r) =>
{
    if (!allowed.Contains(r.ContentType)) return Results.BadRequest($"tipo não aceito: {r.ContentType}");
    if (r.Size > MaxBytes) return Results.BadRequest("acima de 10 MB");
    var key = $"tmp/{Guid.NewGuid():N}";
    var url = signer.GetPreSignedURL(new GetPreSignedUrlRequest
    {
        BucketName = bucket, Key = key, Verb = HttpVerb.PUT, ContentType = r.ContentType,
        Expires = DateTime.UtcNow.AddMinutes(10), Protocol = Protocol.HTTP,
    });
    return Results.Ok(new { key, uploadUrl = url });
});

// 2) Confirmação: HEAD no objeto, confere limites, lê dimensões, move para chave imutável e assina o imgproxy.
app.MapPost("/uploads/confirm", async (ConfirmRequest r) =>
{
    var steps = new List<string>();
    var head = await s3.GetObjectMetadataAsync(bucket, r.Key);
    steps.Add($"HEAD: {head.ContentLength} bytes, {head.Headers.ContentType}");
    if (head.ContentLength > MaxBytes || !allowed.Contains(head.Headers.ContentType))
    {
        await s3.DeleteObjectAsync(bucket, r.Key);
        return Results.BadRequest(new { steps, erro = "recusado e apagado" });
    }
    using var obj = await s3.GetObjectAsync(bucket, r.Key);
    using var buf = new MemoryStream(); await obj.ResponseStream.CopyToAsync(buf);
    var bytes = buf.ToArray();
    var info = Image.Identify(bytes);
    var gpsOriginal = info.Metadata.ExifProfile?.TryGetValue(ExifTag.GPSLatitude, out _) == true;
    steps.Add($"dimensões {info.Width}×{info.Height}; EXIF com GPS no original: {gpsOriginal}");
    if (info.Width < 600 || info.Height < 600) steps.Add("AVISO: abaixo de 600×600 (seria recusada)");

    var hash = Convert.ToHexStringLower(SHA256.HashData(bytes))[..16];
    var ext = head.Headers.ContentType.Split('/')[1].Replace("jpeg", "jpg");
    var finalKey = $"products/demo-produto/{hash}.{ext}";
    await s3.CopyObjectAsync(new CopyObjectRequest { SourceBucket = bucket, SourceKey = r.Key, DestinationBucket = bucket, DestinationKey = finalKey });
    await s3.DeleteObjectAsync(bucket, r.Key);
    steps.Add($"copiado para {finalKey} e tmp apagado");

    var path = $"/rs:fit:400:400/f:webp/plain/s3://{bucket}/{finalKey}";
    var signed = $"{imgproxyPublic}/{Sign(path)}{path}";
    var unsigned = $"{imgproxyPublic}/insecure{path}";

    // confere a variação gerada pela rede interna
    using var http = new HttpClient();
    var variant = await http.GetByteArrayAsync($"http://imgproxy:8080/{Sign(path)}{path}");
    var vInfo = Image.Identify(variant);
    steps.Add($"imgproxy: {variant.Length} bytes, {vInfo.Metadata.DecodedImageFormat?.Name} {vInfo.Width}×{vInfo.Height}, EXIF presente: {vInfo.Metadata.ExifProfile is not null}, original {bytes.Length} bytes");
    var bad = await http.GetAsync($"http://imgproxy:8080/insecure{path}");
    steps.Add($"URL sem assinatura → HTTP {(int)bad.StatusCode}");
    var directGet = await http.GetAsync($"http://seaweedfs:8333/{bucket}/{finalKey}");
    steps.Add($"GET anônimo direto no bucket → HTTP {(int)directGet.StatusCode}");

    return Results.Ok(new { steps, finalKey, imageUrl = signed, unsignedUrl = unsigned });
});

app.Run();

static string Sign(string path)
{
    var key = Convert.FromHexString("943b421c9eb07c830af81030552c86009268de4e532ba2ee2eab8247c6da0881");
    var salt = Convert.FromHexString("520f986b998545b4785e0defbc4f3c1203f22de2374a3d53cb7a7fe9fea309c5");
    var mac = HMACSHA256.HashData(key, (byte[])[.. salt, .. Encoding.UTF8.GetBytes(path)]);
    return Convert.ToBase64String(mac).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}

record UploadRequest(string ContentType, long Size);
record ConfirmRequest(string Key);
