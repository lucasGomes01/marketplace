using Catalog.Application;
using Catalog.Application.Abstractions;

namespace Catalog.UnitTests.Application;

internal sealed class FakePhotoUrls : IPhotoUrls
{
    public PhotoUrlsResponse For(string key) => new($"/thumb/{key}", $"/card/{key}", $"/large/{key}");
}
