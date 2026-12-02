using BuildingBlocks.Messaging;
using BuildingBlocks.Outbox;
using Catalog.Application.Abstractions;
using Catalog.Application.ReserveStock;
using Catalog.Infrastructure.Persistence;
using Catalog.Infrastructure.Photos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Catalog.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddCatalogInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<CatalogDbContext>(options =>
            options.UseSqlServer(configuration.GetConnectionString("Default")));

        services.AddScoped<IProductRepository, ProductRepository>();
        services.AddScoped<IStockStore, StockStore>();

        // Fotos (ADR-009): bucket S3 de mídia + URLs assinadas do imgproxy.
        services.Configure<StorageOptions>(configuration.GetSection("Storage"));
        services.Configure<ImgproxyOptions>(configuration.GetSection("Imgproxy"));
        services.AddSingleton<IPhotoStorage, S3PhotoStorage>();
        services.AddSingleton<IImageInspector, ImageHeaderInspector>();
        services.AddSingleton<IPhotoUrls, ImgproxyPhotoUrls>();

        // Eventos: stock.reserved/stock.rejected vão pelo outbox (mesma transação da reserva) e o consumo de
        // order.placed usa o grupo do serviço.
        services.AddOutbox<CatalogDbContext>(configuration);
        services.AddKafkaEventConsumer<OrderPlaced, ReserveStockHandler>(OrderPlaced.EventType, "catalog-service");
        services.TryAddSingleton(TimeProvider.System);

        return services;
    }

    public static async Task MigrateCatalogDatabaseAsync(this IServiceProvider services)
    {
        using var scope = services.CreateScope();
        await scope.ServiceProvider.GetRequiredService<CatalogDbContext>().Database.MigrateAsync();
    }
}
