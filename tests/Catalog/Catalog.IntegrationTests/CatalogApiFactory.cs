using System.Net;
using System.Net.Http.Headers;
using Amazon.Runtime;
using Amazon.S3;
using BuildingBlocks.Auth;
using DotNet.Testcontainers.Builders;
using DotNet.Testcontainers.Containers;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Confluent.Kafka;
using Confluent.Kafka.Admin;
using Testcontainers.Kafka;
using Testcontainers.MsSql;

namespace Catalog.IntegrationTests;

/// <summary>
/// API do Catalog com SQL Server, Kafka e SeaweedFS (storage S3 das Fotos) reais (Testcontainers). Os tokens são
/// emitidos com a mesma lib e a mesma configuração que o serviço Users usa, sem precisar subir o Users.
/// </summary>
public sealed class CatalogApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly MsSqlContainer _sqlServer = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2022-latest").Build();

    // Igual à produção (ADR-003): tópicos declarados antes, sem criação automática.
    private readonly KafkaContainer _kafka = new KafkaBuilder("apache/kafka:4.1.0")
        .WithEnvironment("KAFKA_AUTO_CREATE_TOPICS_ENABLE", "false")
        .Build();

    private static readonly string[] Topics = ["order.placed", "stock.reserved", "stock.rejected"];

    public const string StorageBucket = "media";
    private const string StorageAccessKey = "integration";
    private const string StorageSecretKey = "integration-secret";

    // Chave e sal do imgproxy dos testes (hex), para conferir a assinatura das URLs das Fotos.
    public const string ImgproxyKey = "943b421c9eb07c830af81030552c86009268de4e532ba2ee2eab8247c6da0881";
    public const string ImgproxySalt = "520f986b998545b4785e0defbc4f3c1203f22de2374a3d53cb7a7fe9fea309c5";

    // Mesma subida do compose: as credenciais S3 viram o s3.json do SeaweedFS.
    private const string SeaweedFsStart =
        """printf '{"identities":[{"name":"app","credentials":[{"accessKey":"%s","secretKey":"%s"}],"actions":["Admin","Read","Write","List","Tagging"]}]}' "$S3_ACCESS_KEY" "$S3_SECRET_KEY" > /tmp/s3.json && exec /entrypoint.sh server -s3 -s3.config=/tmp/s3.json -ip.bind=0.0.0.0""";

    private readonly IContainer _storage = new ContainerBuilder("chrislusf/seaweedfs:4.55")
        .WithEnvironment("S3_ACCESS_KEY", StorageAccessKey)
        .WithEnvironment("S3_SECRET_KEY", StorageSecretKey)
        .WithEntrypoint("sh", "-c")
        .WithCommand(SeaweedFsStart)
        .WithPortBinding(8333, true)
        // Bucket privado: o GET anônimo na raiz dá 403 quando o S3 já responde.
        .WithWaitStrategy(Wait.ForUnixContainer().UntilHttpRequestIsSucceeded(request => request
            .ForPort(8333).ForPath("/").ForStatusCode(HttpStatusCode.Forbidden)))
        .Build();

    public string KafkaBootstrapServers => _kafka.GetBootstrapAddress();

    /// <summary>Endereço do storage que o Catalog usa para conversar com ele (a rede "interna").</summary>
    private string StorageServiceUrl => $"http://127.0.0.1:{_storage.GetMappedPublicPort(8333)}";

    /// <summary>Endereço do storage que o navegador enxerga: as URLs de upload são assinadas para ele.</summary>
    public string StoragePublicUrl => $"http://localhost:{_storage.GetMappedPublicPort(8333)}";

    /// <summary>Cliente S3 direto no storage, para conferir o que existe (ou não) no bucket.</summary>
    public IAmazonS3 CreateStorageClient() => new AmazonS3Client(
        new BasicAWSCredentials(StorageAccessKey, StorageSecretKey),
        new AmazonS3Config { ServiceURL = StorageServiceUrl, ForcePathStyle = true, AuthenticationRegion = "us-east-1" });

    async Task IAsyncLifetime.InitializeAsync()
    {
        await Task.WhenAll(_sqlServer.StartAsync(), _kafka.StartAsync(), _storage.StartAsync());
        // No compose quem cria o bucket é o media-init; aqui, o próprio factory.
        using (var storage = CreateStorageClient())
        {
            await storage.PutBucketAsync(StorageBucket);
        }
        using var admin = new AdminClientBuilder(new AdminClientConfig { BootstrapServers = _kafka.GetBootstrapAddress() }).Build();
        await admin.CreateTopicsAsync(Topics.Select(name => new TopicSpecification { Name = name, NumPartitions = 3, ReplicationFactor = 1 }));
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Default", _sqlServer.GetConnectionString());
        builder.UseSetting("Database:MigrateOnStartup", "true");
        builder.UseSetting("Kafka:BootstrapServers", _kafka.GetBootstrapAddress());
        builder.UseSetting("Jwt:Issuer", "marketplace-users");
        builder.UseSetting("Jwt:Audience", "marketplace");
        builder.UseSetting("Jwt:SigningKey", "integration-tests-signing-key-32-chars-min");
        builder.UseSetting("Jwt:ExpirationMinutes", "60");
        builder.UseSetting("Storage:ServiceUrl", StorageServiceUrl);
        builder.UseSetting("Storage:PublicUrl", StoragePublicUrl);
        builder.UseSetting("Storage:Bucket", StorageBucket);
        builder.UseSetting("Storage:AccessKey", StorageAccessKey);
        builder.UseSetting("Storage:SecretKey", StorageSecretKey);
        builder.UseSetting("Imgproxy:Key", ImgproxyKey);
        builder.UseSetting("Imgproxy:Salt", ImgproxySalt);
    }

    /// <summary>Client autenticado como um usuário novo com os papéis dados.</summary>
    public (HttpClient Client, Guid UserId) CreateClientAs(params string[] roles)
    {
        var userId = Guid.CreateVersion7();
        var token = Services.GetRequiredService<JwtTokenIssuer>().Issue(userId, $"{userId:N}@example.com", roles);
        var client = CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token.Value);
        return (client, userId);
    }

    public (HttpClient Client, Guid UserId) CreateSellerClient() => CreateClientAs("Buyer", "Seller");

    async Task IAsyncLifetime.DisposeAsync()
    {
        await DisposeAsync();
        await _sqlServer.DisposeAsync();
        await _kafka.DisposeAsync();
        await _storage.DisposeAsync();
    }
}

[CollectionDefinition(Name)]
public sealed class CatalogApiCollection : ICollectionFixture<CatalogApiFactory>
{
    public const string Name = "Catalog API";
}
