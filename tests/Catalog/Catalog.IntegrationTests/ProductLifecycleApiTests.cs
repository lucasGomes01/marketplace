using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using static Catalog.IntegrationTests.SellerFlow;

namespace Catalog.IntegrationTests;

/// <summary>Rascunho e Publicar: o produto nasce Rascunho, que só o dono vê, e vai à venda ao ser publicado.</summary>
[Collection(CatalogApiCollection.Name)]
public class ProductLifecycleApiTests(CatalogApiFactory factory)
{
    private sealed record ProductBody(Guid Id, string Name, string Status);

    private sealed record PageBody(List<ProductBody> Items, int TotalCount);

    private static async Task<ProductBody> CreateDraft(HttpClient seller, string name = "Cafeteira")
    {
        var response = await seller.PostAsJsonAsync("/products", new { name, price = 299.90m, stock = 2 });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ProductBody>())!;
    }

    private static async Task<string?> ProblemCode(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<ProblemDetails>())!.Extensions["code"]?.ToString();

    [Fact]
    public async Task A_new_product_is_a_draft()
    {
        var (seller, _) = factory.CreateSellerClient();

        var product = await CreateDraft(seller);

        Assert.Equal("Draft", product.Status);
    }

    [Fact]
    public async Task The_owner_publishes_a_draft_that_has_a_photo()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateDraft(seller);
        await UploadPhoto(seller, product.Id);

        var response = await seller.PostAsync($"/products/{product.Id}/publish", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Published", (await response.Content.ReadFromJsonAsync<ProductBody>())!.Status);
        var shown = await factory.CreateClient().GetFromJsonAsync<ProductBody>($"/products/{product.Id}");
        Assert.Equal("Published", shown!.Status);
    }

    [Fact]
    public async Task A_draft_without_photos_cannot_be_published()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateDraft(seller);

        var response = await seller.PostAsync($"/products/{product.Id}/publish", null);

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal("product.photo_required", await ProblemCode(response));
        Assert.Equal("Draft", (await seller.GetFromJsonAsync<ProductBody>($"/products/{product.Id}"))!.Status);
    }

    [Fact]
    public async Task Publishing_twice_is_a_conflict()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateDraft(seller);
        await UploadPhoto(seller, product.Id);
        await Publish(seller, product.Id);

        var response = await seller.PostAsync($"/products/{product.Id}/publish", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("product.not_draft", await ProblemCode(response));
    }

    [Fact]
    public async Task Only_the_owner_can_publish()
    {
        var (owner, _) = factory.CreateSellerClient();
        var (otherSeller, _) = factory.CreateSellerClient();
        var product = await CreateDraft(owner);
        await UploadPhoto(owner, product.Id);

        Assert.Equal(HttpStatusCode.NotFound, (await otherSeller.PostAsync($"/products/{product.Id}/publish", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await otherSeller.PostAsync($"/products/{Guid.CreateVersion7()}/publish", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClient().PostAsync($"/products/{product.Id}/publish", null)).StatusCode);
        Assert.Equal("Draft", (await owner.GetFromJsonAsync<ProductBody>($"/products/{product.Id}"))!.Status);
    }

    [Fact]
    public async Task Only_the_owner_sees_a_draft()
    {
        var (owner, _) = factory.CreateSellerClient();
        var (otherSeller, _) = factory.CreateSellerClient();
        var product = await CreateDraft(owner);

        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync($"/products/{product.Id}")).StatusCode);
        var anonymous = await factory.CreateClient().GetAsync($"/products/{product.Id}");
        Assert.Equal(HttpStatusCode.NotFound, anonymous.StatusCode);
        Assert.Equal("product.not_found", await ProblemCode(anonymous));
        Assert.Equal(HttpStatusCode.NotFound, (await otherSeller.GetAsync($"/products/{product.Id}")).StatusCode);
    }

    [Fact]
    public async Task Drafts_are_not_listed_nor_found_by_search()
    {
        var (seller, _) = factory.CreateSellerClient();
        var tag = Guid.NewGuid().ToString("N")[..8];
        var draft = await CreateDraft(seller, $"Rascunho {tag}");
        var published = await CreatePublished<ProductBody>(seller, new { name = $"Publicado {tag}", price = 10m, stock = 1 });

        var search = await seller.GetFromJsonAsync<PageBody>($"/products?q={tag}");
        var storefront = await factory.CreateClient().GetFromJsonAsync<PageBody>("/products?pageSize=50");

        Assert.Equal([published.Id], search!.Items.Select(p => p.Id));
        Assert.Equal(1, search.TotalCount);
        Assert.DoesNotContain(storefront!.Items, p => p.Id == draft.Id);
        Assert.All(storefront.Items, p => Assert.Equal("Published", p.Status));
    }

    [Fact]
    public async Task Photos_of_a_published_product_cannot_change()
    {
        var (seller, _) = factory.CreateSellerClient();
        var product = await CreateDraft(seller);
        var file = Photo();
        var pending = await RequestUpload(seller, product.Id, file);
        await UploadPhoto(seller, product.Id);
        await Publish(seller, product.Id);
        Assert.Equal(HttpStatusCode.OK, (await PutToStorage(pending.UploadUrl, file, "image/jpeg")).StatusCode);

        var request = await seller.PostAsJsonAsync($"/products/{product.Id}/photos/uploads", new { contentType = "image/jpeg", size = file.Length });
        var confirm = await seller.PostAsJsonAsync($"/products/{product.Id}/photos", new { uploadId = pending.UploadId });

        Assert.Equal(HttpStatusCode.Conflict, request.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, confirm.StatusCode);
        Assert.Equal("product.not_draft", await ProblemCode(confirm));
    }
}
