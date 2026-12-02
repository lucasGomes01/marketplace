using System.Text.Json;
using Catalog.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Catalog.Infrastructure.Persistence;

internal sealed class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable("Products");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).ValueGeneratedNever();

        builder.Property(p => p.Name).HasMaxLength(Product.NameMaxLength).IsRequired();
        builder.Property(p => p.Description).HasMaxLength(Product.DescriptionMaxLength);

        // Money é um value object: vira duas colunas na própria tabela de produtos.
        builder.ComplexProperty(p => p.Price, price =>
        {
            price.Property(m => m.Amount).HasColumnName("Price").HasPrecision(18, 2);
            price.Property(m => m.Currency).HasColumnName("Currency").HasMaxLength(3).IsFixedLength();
        });

        builder.Property(p => p.Category).HasMaxLength(Product.CategoryMaxLength).IsRequired()
            .HasDefaultValue(ProductCategories.Default);
        builder.Property(p => p.Brand).HasMaxLength(Product.BrandMaxLength);
        builder.Property(p => p.Sku).HasMaxLength(Product.SkuMaxLength);
        builder.Property(p => p.Condition).HasConversion<string>().HasMaxLength(20).IsRequired()
            .HasDefaultValue(ProductCondition.New);
        builder.Property(p => p.OriginalPrice).HasPrecision(18, 2);
        // Sem HasDefaultValue: Draft é o valor padrão do enum e o EF o omitiria do INSERT. O default "Published"
        // da coluna fica só na migração, para os produtos que já existiam.
        builder.Property(p => p.Status).HasConversion<string>().HasMaxLength(20).IsRequired();

        // Listas pequenas e sempre lidas junto com o produto: JSON numa coluna, sem tabela à parte.
        builder.PrimitiveCollection(p => p.ImageUrls).IsRequired();
        builder.Property(p => p.Attributes)
            .HasConversion(
                list => JsonSerializer.Serialize(list, JsonOptions),
                json => JsonSerializer.Deserialize<List<ProductAttribute>>(json, JsonOptions) ?? new List<ProductAttribute>(),
                new ValueComparer<List<ProductAttribute>>(
                    (a, b) => a!.SequenceEqual(b!),
                    list => list.Aggregate(0, (hash, item) => HashCode.Combine(hash, item)),
                    list => list.ToList()))
            .HasColumnType("nvarchar(max)")
            .IsRequired();

        // Fotos (ADR-009): só a chave no storage, numa tabela própria. O mesmo arquivo não entra duas vezes no produto.
        builder.Ignore(p => p.Photos);
        builder.Ignore(p => p.Cover);
        builder.OwnsMany<ProductPhoto>("_photos", photo =>
        {
            photo.ToTable("ProductImages");
            photo.WithOwner().HasForeignKey("ProductId");
            photo.HasKey(p => p.Id);
            photo.Property(p => p.Id).ValueGeneratedNever();
            photo.Property(p => p.Key).HasMaxLength(ProductPhoto.KeyMaxLength).IsRequired();
            photo.Property(p => p.Hash).HasMaxLength(ProductPhoto.HashLength).IsFixedLength().IsUnicode(false).IsRequired();
            photo.HasIndex("ProductId", nameof(ProductPhoto.Hash)).IsUnique();
        });

        // Concorrência otimista: duas reservas da mesma última unidade não podem ambas baixar o estoque.
        builder.Property<byte[]>("Version").IsRowVersion();

        builder.HasIndex(p => p.CreatedAt);
        builder.HasIndex(p => p.SellerId);
        builder.HasIndex(p => p.Category);
        builder.HasIndex(p => p.Status);
    }

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
}
