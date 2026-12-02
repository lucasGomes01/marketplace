using System.Buffers.Binary;
using System.Text;
using Catalog.Application.Abstractions;
using Catalog.Infrastructure.Photos;

namespace Catalog.UnitTests;

/// <summary>
/// Leitura de formato e dimensões só pelo cabeçalho (ADR-009). As amostras são montadas byte a byte, seguindo as
/// especificações de cada formato (JPEG/JFIF, PNG, WebP RIFF).
/// </summary>
public class ImageHeaderInspectorTests
{
    private readonly ImageHeaderInspector _inspector = new();

    private static byte[] Bytes(params object[] parts) => parts.SelectMany(part => part switch
    {
        byte b => [b],
        int i => [(byte)i],
        string s => Encoding.ASCII.GetBytes(s),
        byte[] array => array,
        _ => throw new ArgumentException($"parte inesperada: {part}"),
    }).ToArray();

    private static byte[] U16BE(int value) { var b = new byte[2]; BinaryPrimitives.WriteUInt16BigEndian(b, (ushort)value); return b; }
    private static byte[] U16LE(int value) { var b = new byte[2]; BinaryPrimitives.WriteUInt16LittleEndian(b, (ushort)value); return b; }
    private static byte[] U32BE(uint value) { var b = new byte[4]; BinaryPrimitives.WriteUInt32BigEndian(b, value); return b; }
    private static byte[] U32LE(uint value) { var b = new byte[4]; BinaryPrimitives.WriteUInt32LittleEndian(b, value); return b; }
    private static byte[] U24LE(int value) => [(byte)value, (byte)(value >> 8), (byte)(value >> 16)];

    /// <summary>Segmento JPEG: marcador + tamanho (inclui os 2 bytes do tamanho) + conteúdo.</summary>
    private static byte[] Segment(int marker, byte[] content) => Bytes(0xFF, marker, U16BE(content.Length + 2), content);

    /// <summary>SOFn com precisão 8, altura, largura e 3 componentes.</summary>
    private static byte[] StartOfFrame(int marker, int width, int height) =>
        Segment(marker, Bytes(8, U16BE(height), U16BE(width), 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1));

    private static byte[] Jpeg(params byte[][] segments) =>
        Bytes(0xFF, 0xD8, segments.SelectMany(s => s).ToArray(), Segment(0xDA, new byte[10]), new byte[16], 0xFF, 0xD9);

    private static readonly byte[] Jfif = Segment(0xE0, Bytes("JFIF", 0, 1, 1, 0, U16BE(72), U16BE(72), 0, 0));

    [Fact]
    public void Reads_a_baseline_jpeg()
    {
        var image = Jpeg(Jfif, StartOfFrame(0xC0, 1600, 1200));

        Assert.Equal(new ImageInfo(1600, 1200, "jpg"), _inspector.Identify(image));
    }

    [Fact]
    public void Reads_a_progressive_jpeg_after_the_tables()
    {
        var quantization = Segment(0xDB, new byte[65]);
        var huffman = Segment(0xC4, new byte[29]); // C4 não é SOF, apesar do número

        var image = Jpeg(Jfif, quantization, huffman, StartOfFrame(0xC2, 640, 480));

        Assert.Equal(new ImageInfo(640, 480, "jpg"), _inspector.Identify(image));
    }

    [Fact]
    public void Skips_a_large_exif_block_before_the_frame()
    {
        // EXIF de celular: câmera, GPS e miniatura embutida vêm antes do SOF.
        var exif = Segment(0xE1, Bytes("Exif", 0, 0, "MM", 0, 42, U32BE(8), new byte[20_000]));

        var image = Jpeg(exif, Jfif, StartOfFrame(0xC0, 4032, 3024));

        Assert.Equal(new ImageInfo(4032, 3024, "jpg"), _inspector.Identify(image));
    }

    [Fact]
    public void Jpeg_fill_bytes_between_segments_are_ignored()
    {
        var image = Jpeg(Jfif, Bytes(0xFF, 0xFF), StartOfFrame(0xC1, 800, 600));

        Assert.Equal(new ImageInfo(800, 600, "jpg"), _inspector.Identify(image));
    }

    [Fact]
    public void Reads_a_png()
    {
        var image = Bytes(0x89, "PNG", 0x0D, 0x0A, 0x1A, 0x0A, U32BE(13), "IHDR", U32BE(1024), U32BE(768), 8, 6, 0, 0, 0, U32BE(0));

        Assert.Equal(new ImageInfo(1024, 768, "png"), _inspector.Identify(image));
    }

    [Fact]
    public void Reads_a_lossy_webp()
    {
        // VP8: 3 bytes do quadro, código de início 9D 01 2A e as dimensões em 14 bits (os 2 de cima são a escala).
        var frame = Bytes(0x10, 0x02, 0x00, 0x9D, 0x01, 0x2A, U16LE(1200 | (1 << 14)), U16LE(900), new byte[8]);
        var image = Bytes("RIFF", U32LE((uint)(4 + 8 + frame.Length)), "WEBP", "VP8 ", U32LE((uint)frame.Length), frame);

        Assert.Equal(new ImageInfo(1200, 900, "webp"), _inspector.Identify(image));
    }

    [Fact]
    public void Reads_a_lossless_webp()
    {
        // VP8L: assinatura 0x2F e depois largura-1 (14 bits) e altura-1 (14 bits), little-endian.
        var bits = (uint)(800 - 1) | ((uint)(600 - 1) << 14);
        var data = Bytes(0x2F, U32LE(bits), new byte[5]);
        var image = Bytes("RIFF", U32LE((uint)(4 + 8 + data.Length)), "WEBP", "VP8L", U32LE((uint)data.Length), data);

        Assert.Equal(new ImageInfo(800, 600, "webp"), _inspector.Identify(image));
    }

    [Fact]
    public void Reads_an_extended_webp()
    {
        // VP8X: flags + 3 reservados, e a tela com largura-1 e altura-1 em 24 bits.
        var data = Bytes(0x10, 0, 0, 0, U24LE(2000 - 1), U24LE(1500 - 1));
        var image = Bytes("RIFF", U32LE((uint)(4 + 8 + data.Length)), "WEBP", "VP8X", U32LE((uint)data.Length), data);

        Assert.Equal(new ImageInfo(2000, 1500, "webp"), _inspector.Identify(image));
    }

    public static TheoryData<string, byte[]> NotImages => new()
    {
        { "vazio", [] },
        { "texto", Encoding.ASCII.GetBytes("isto não é uma imagem, é um texto qualquer") },
        { "GIF", Bytes("GIF89a", U16LE(10), U16LE(10), 0, 0, 0) },
        { "JPEG cortado antes do SOF", Bytes(0xFF, 0xD8, 0xFF, 0xE1, U16BE(20_000), "Exif", 0, 0) },
        { "JPEG cortado no meio do SOF", Bytes(0xFF, 0xD8, 0xFF, 0xC0, U16BE(17), 8, 0x04) },
        { "JPEG sem SOF antes dos dados", Jpeg(Jfif) },
        { "JPEG com segmento de tamanho inválido", Bytes(0xFF, 0xD8, 0xFF, 0xE0, U16BE(1), 0, 0, 0, 0) },
        { "JPEG com dimensão zero", Jpeg(StartOfFrame(0xC0, 0, 480)) },
        { "PNG cortado", Bytes(0x89, "PNG", 0x0D, 0x0A, 0x1A, 0x0A, U32BE(13), "IHDR", U32BE(1024)) },
        { "PNG sem IHDR", Bytes(0x89, "PNG", 0x0D, 0x0A, 0x1A, 0x0A, U32BE(13), "IDAT", U32BE(10), U32BE(10), new byte[9]) },
        { "WebP cortado", Bytes("RIFF", U32LE(30), "WEBP", "VP8 ", U32LE(18), 0x10, 0x02) },
        { "WebP com chunk desconhecido", Bytes("RIFF", U32LE(30), "WEBP", "ABCD", U32LE(10), new byte[10]) },
        { "RIFF que não é WebP", Bytes("RIFF", U32LE(30), "WAVE", "fmt ", U32LE(16), new byte[16]) },
    };

    [Theory]
    [MemberData(nameof(NotImages))]
    public void Anything_else_is_not_an_image(string _, byte[] file)
    {
        Assert.Null(_inspector.Identify(file));
    }
}
