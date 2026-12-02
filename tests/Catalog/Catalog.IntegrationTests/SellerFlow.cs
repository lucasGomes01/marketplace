using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace Catalog.IntegrationTests;

/// <summary>
/// O caminho do Seller pela API, como o navegador faz: criar (Rascunho), pedir a URL de upload, PUT direto no
/// storage, confirmar a Foto e publicar.
/// </summary>
internal static class SellerFlow
{
    public sealed record UploadBody(Guid UploadId, string UploadUrl);

    private sealed record IdBody(Guid Id);

    /// <summary>Foto real de 1200×900 (a mesma do E2E, ligada ao projeto em <c>Fixtures/</c>).</summary>
    public static byte[] Photo() => File.ReadAllBytes(Path.Combine(AppContext.BaseDirectory, "Fixtures", "foto-com-gps.jpg"));

    /// <summary>O PUT que o navegador faz na URL pré-assinada: direto no storage, sem token da API.</summary>
    public static async Task<HttpResponseMessage> PutToStorage(string uploadUrl, byte[] file, string contentType)
    {
        using var http = new HttpClient();
        var content = new ByteArrayContent(file);
        content.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return await http.PutAsync(uploadUrl, content);
    }

    public static async Task<UploadBody> RequestUpload(HttpClient seller, Guid productId, byte[] file, string contentType = "image/jpeg")
    {
        var response = await seller.PostAsJsonAsync($"/products/{productId}/photos/uploads", new { contentType, size = file.Length });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<UploadBody>())!;
    }

    public static async Task UploadPhoto(HttpClient seller, Guid productId, byte[]? file = null)
    {
        file ??= Photo();
        var upload = await RequestUpload(seller, productId, file);
        Assert.Equal(HttpStatusCode.OK, (await PutToStorage(upload.UploadUrl, file, "image/jpeg")).StatusCode);
        var confirm = await seller.PostAsJsonAsync($"/products/{productId}/photos", new { uploadId = upload.UploadId });
        Assert.Equal(HttpStatusCode.OK, confirm.StatusCode);
    }

    public static async Task Publish(HttpClient seller, Guid productId)
    {
        var response = await seller.PostAsync($"/products/{productId}/publish", null);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    /// <summary>Cria o Rascunho, envia uma Foto e publica; devolve o produto como a API mostra depois de publicado.</summary>
    public static async Task<T> CreatePublished<T>(HttpClient seller, object product)
    {
        var response = await seller.PostAsJsonAsync("/products", product);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var id = (await response.Content.ReadFromJsonAsync<IdBody>())!.Id;
        await UploadPhoto(seller, id);
        await Publish(seller, id);
        return (await seller.GetFromJsonAsync<T>($"/products/{id}"))!;
    }
}
