namespace Catalog.Domain;

/// <summary>
/// Foto do produto: só a referência ao arquivo no object storage (chave imutável), nunca o binário (ADR-009).
/// A de menor <see cref="Position"/> é a Capa.
/// </summary>
public sealed class ProductPhoto
{
    public const int KeyMaxLength = 300;
    public const int HashLength = 64;

    public Guid Id { get; private set; }
    public string Key { get; private set; } = null!;

    /// <summary>SHA-256 do arquivo, em hexadecimal.</summary>
    public string Hash { get; private set; } = null!;

    public int Position { get; private set; }
    public int Width { get; private set; }
    public int Height { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    // Usado pelo EF Core.
    private ProductPhoto() { }

    internal ProductPhoto(string key, string hash, int position, int width, int height, DateTimeOffset createdAt)
    {
        Id = Guid.CreateVersion7();
        Key = key;
        Hash = hash;
        Position = position;
        Width = width;
        Height = height;
        CreatedAt = createdAt;
    }
}
