using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using Amazon.S3;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;

namespace Catalog.IntegrationTests;

/// <summary>
/// O caminho da Foto como o navegador faz: pede a URL de upload, envia o arquivo direto ao storage (PUT
/// pré-assinado) e confirma. Depois a Foto aparece em <c>images</c>, com URLs assinadas do imgproxy (ADR-009).
/// </summary>
[Collection(CatalogApiCollection.Name)]
public class ProductPhotosApiTests(CatalogApiFactory factory)
{
    private sealed record UploadBody(Guid UploadId, string UploadUrl);

    private sealed record UrlsBody(string Thumb, string Card, string Large);

    private sealed record ImageBody(Guid Id, int Width, int Height, UrlsBody Urls);

    private sealed record ProductBody(Guid Id, List<ImageBody> Images, List<string> ImageUrls);

    private sealed record PageBody(List<ProductBody> Items);

    private static byte[] Jpeg(int width, int height)
    {
        using var image = new Image<Rgb24>(width, height, new Rgb24(11, 92, 107));
        using var stream = new MemoryStream();
        image.SaveAsJpeg(stream);
        return stream.ToArray();
    }

    private static async Task<ProductBody> CreateProduct(HttpClient seller)
    {
        var response = await seller.PostAsJsonAsync("/products", new { name = "Cafeteira", price = 299.90m, stock = 2 });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductBody>())!;
    }

    /// <summary>O PUT que o navegador faz na URL pré-assinada: direto no storage, sem token da API.</summary>
    private static async Task<HttpResponseMessage> PutToStorage(string uploadUrl, byte[] file, string contentType)
    {
        using var http = new HttpClient();
        var content = new ByteArrayContent(file);
        content.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return await http.PutAsync(uploadUrl, content);
    }

    private static async Task<UploadBody> RequestUpload(HttpClient seller, Guid productId, byte[] file, string contentType = "image/jpeg")
    {
        var response = await seller.PostAsJsonAsync($"/products/{productId}/photos/uploads", new { contentType, size = file.Length });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<UploadBody>())!;
    }

    private static async Task UploadPhoto(HttpClient seller, Guid productId, byte[] file)
    {
        var upload = await RequestUpload(seller, productId, file);
        Assert.Equal(HttpStatusCode.OK, (await PutToStorage(upload.UploadUrl, file, "image/jpeg")).StatusCode);
        var confirm = await seller.PostAsJsonAsync($"/products/{productId}/photos", new { uploadId = upload.UploadId });
        Assert.Equal(HttpStatusCode.OK, confirm.StatusCode);
    }

    private async Task<bool> ExistsInStorage(string key)
    {
        using var storage = factory.CreateStorageClient();
        try
        {
            await storage.GetObjectMetadataAsync(CatalogApiFactory.StorageBucket, key);
            return true;
        }
        catch (AmazonS3Exception e) when (e.StatusCode == HttpStatusCode.NotFound)
        {
            return false;
        }
    }

    /// <summary>Assinatura de URL do imgproxy: HMAC-SHA256(chave, sal + caminho), em base64 url-safe sem "=".</summary>
    private static string ImgproxySignature(string path)
    {
        var mac = HMACSHA256.HashData(
            Convert.FromHexString(CatalogApiFactory.ImgproxyKey),
            (byte[])[.. Convert.FromHexString(CatalogApiFactory.ImgproxySalt), .. Encoding.UTF8.GetBytes(path)]);
        return Convert.ToBase64String(mac).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }

    [Fact]
    public async Task Seller_sends_a_photo_straight_to_the_storage_and_the_product_shows_it()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateProduct(seller);
        var file = Jpeg(1600, 1200);
        var hash = Convert.ToHexStringLower(SHA256.HashData(file));

        var upload = await RequestUpload(seller, product.Id, file);
        Assert.StartsWith($"{factory.StoragePublicUrl}/{CatalogApiFactory.StorageBucket}/tmp/{product.Id}/", upload.UploadUrl);
        Assert.Equal(HttpStatusCode.OK, (await PutToStorage(upload.UploadUrl, file, "image/jpeg")).StatusCode);
        var confirm = await seller.PostAsJsonAsync($"/products/{product.Id}/photos", new { uploadId = upload.UploadId });

        Assert.Equal(HttpStatusCode.OK, confirm.StatusCode);
        var photo = await confirm.Content.ReadFromJsonAsync<ImageBody>();
        Assert.Equal((1600, 1200), (photo!.Width, photo.Height));

        var shown = await factory.CreateClient().GetFromJsonAsync<ProductBody>($"/products/{product.Id}");
        Assert.Equal(photo, Assert.Single(shown!.Images));
        Assert.Empty(shown.ImageUrls); // expand: o campo antigo continua no contrato

        Assert.True(await ExistsInStorage($"products/{product.Id}/{hash}.jpg"));
        Assert.False(await ExistsInStorage($"tmp/{product.Id}/{upload.UploadId}"));
    }

    [Fact]
    public async Task Upload_url_only_accepts_the_content_type_it_was_signed_for()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateProduct(seller);
        var file = Jpeg(800, 800);
        var upload = await RequestUpload(seller, product.Id, file, "image/jpeg");

        var response = await PutToStorage(upload.UploadUrl, file, "image/png");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Photo_urls_are_signed_imgproxy_paths_in_three_fixed_sizes()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateProduct(seller);
        var file = Jpeg(1000, 1000);
        var hash = Convert.ToHexStringLower(SHA256.HashData(file));
        await UploadPhoto(seller, product.Id, file);

        var urls = Assert.Single((await factory.CreateClient().GetFromJsonAsync<ProductBody>($"/products/{product.Id}"))!.Images).Urls;

        var source = $"plain/s3://{CatalogApiFactory.StorageBucket}/products/{product.Id}/{hash}.jpg";
        foreach (var (url, size) in new[] { (urls.Thumb, 160), (urls.Card, 400), (urls.Large, 1200) })
        {
            var path = $"/rs:fit:{size}:{size}/{source}";
            Assert.Equal($"/img/{ImgproxySignature(path)}{path}", url);
        }
    }

    [Fact]
    public async Task The_listing_shows_the_photos_too()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateProduct(seller);
        await UploadPhoto(seller, product.Id, Jpeg(700, 700));

        var page = await factory.CreateClient().GetFromJsonAsync<PageBody>("/products?pageSize=50");

        var listed = Assert.Single(page!.Items, p => p.Id == product.Id);
        Assert.Equal((700, 700), (Assert.Single(listed.Images).Width, listed.Images[0].Height));
    }

    [Fact]
    public async Task Only_the_owner_can_send_photos()
    {
        var (owner, _) = factory.CreateSellerClient();
        var (otherSeller, _) = factory.CreateSellerClient();
        var product = await CreateProduct(owner);
        var upload = await RequestUpload(owner, product.Id, Jpeg(700, 700));
        var request = new { contentType = "image/jpeg", size = 1000 };

        Assert.Equal(HttpStatusCode.NotFound, (await otherSeller.PostAsJsonAsync($"/products/{product.Id}/photos/uploads", request)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await otherSeller.PostAsJsonAsync($"/products/{product.Id}/photos", new { uploadId = upload.UploadId })).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().PostAsJsonAsync($"/products/{product.Id}/photos/uploads", request)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().PostAsJsonAsync($"/products/{product.Id}/photos", new { uploadId = upload.UploadId })).StatusCode);
    }

    [Fact]
    public async Task Confirming_an_upload_that_never_reached_the_storage_is_rejected()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateProduct(seller);
        var upload = await RequestUpload(seller, product.Id, Jpeg(700, 700));

        var response = await seller.PostAsJsonAsync($"/products/{product.Id}/photos", new { uploadId = upload.UploadId });

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Empty((await factory.CreateClient().GetFromJsonAsync<ProductBody>($"/products/{product.Id}"))!.Images);
    }
}
