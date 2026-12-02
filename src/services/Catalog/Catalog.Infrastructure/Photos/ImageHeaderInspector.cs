using System.Buffers.Binary;
using Catalog.Application.Abstractions;

namespace Catalog.Infrastructure.Photos;

/// <summary>
/// Formato e dimensões lidos só do cabeçalho de JPEG, PNG e WebP (ADR-009), sem decodificar a imagem e sem
/// biblioteca de terceiros. Os tamanhos que vêm do arquivo só servem para pular trechos, sempre conferidos contra o
/// tamanho do próprio arquivo: nada é alocado nem lido fora dele. Qualquer outra coisa não é imagem (null).
/// </summary>
public sealed class ImageHeaderInspector : IImageInspector
{
    /// <summary>Maior lado aceito pelos formatos (JPEG/WebP cabem em 16 bits; PNG pode mais, mas nenhuma foto real).</summary>
    public const int MaxDimension = 65_535;

    public ImageInfo? Identify(byte[] image)
    {
        var info = ReadJpeg(image) ?? ReadPng(image) ?? ReadWebp(image);
        return info is { Width: > 0 and <= MaxDimension, Height: > 0 and <= MaxDimension } ? info : null;
    }

    private static ImageInfo? ReadJpeg(ReadOnlySpan<byte> data)
    {
        if (data.Length < 4 || data[0] != 0xFF || data[1] != 0xD8)
        {
            return null;
        }

        var position = 2;
        while (position + 1 < data.Length)
        {
            if (data[position] != 0xFF)
            {
                return null; // fora de um marcador: arquivo corrompido
            }
            var marker = data[position + 1];
            if (marker == 0xFF)
            {
                position++; // bytes de preenchimento entre segmentos
                continue;
            }
            position += 2;
            if (marker is 0x01 or (>= 0xD0 and <= 0xD7))
            {
                continue; // marcadores sem tamanho
            }
            if (marker is 0xD9 or 0xDA)
            {
                return null; // fim da imagem ou início dos dados antes do SOF
            }
            if (position + 2 > data.Length)
            {
                return null;
            }
            var length = BinaryPrimitives.ReadUInt16BigEndian(data[position..]);
            if (length < 2 || position + length > data.Length)
            {
                return null;
            }
            if (IsStartOfFrame(marker))
            {
                // precisão (1), altura (2), largura (2)
                if (length < 7)
                {
                    return null;
                }
                var height = BinaryPrimitives.ReadUInt16BigEndian(data[(position + 3)..]);
                var width = BinaryPrimitives.ReadUInt16BigEndian(data[(position + 5)..]);
                return new ImageInfo(width, height, "jpg");
            }
            position += length;
        }
        return null;
    }

    /// <summary>SOF0–SOF15, menos DHT (C4), JPG (C8) e DAC (CC), que usam números da mesma faixa.</summary>
    private static bool IsStartOfFrame(byte marker) => marker is >= 0xC0 and <= 0xCF and not (0xC4 or 0xC8 or 0xCC);

    private static ReadOnlySpan<byte> PngSignature => [0x89, (byte)'P', (byte)'N', (byte)'G', 0x0D, 0x0A, 0x1A, 0x0A];

    private static ImageInfo? ReadPng(ReadOnlySpan<byte> data)
    {
        // Assinatura (8) + tamanho do chunk (4) + "IHDR" (4) + largura (4) + altura (4); o IHDR é sempre o primeiro.
        if (data.Length < 24 || !data[..8].SequenceEqual(PngSignature) || !data.Slice(12, 4).SequenceEqual("IHDR"u8))
        {
            return null;
        }
        var width = BinaryPrimitives.ReadUInt32BigEndian(data[16..]);
        var height = BinaryPrimitives.ReadUInt32BigEndian(data[20..]);
        return width > MaxDimension || height > MaxDimension ? null : new ImageInfo((int)width, (int)height, "png");
    }

    private static ImageInfo? ReadWebp(ReadOnlySpan<byte> data)
    {
        // "RIFF" (4) + tamanho (4) + "WEBP" (4) + primeiro chunk: FourCC (4) + tamanho (4) + dados.
        if (data.Length < 20 || !data[..4].SequenceEqual("RIFF"u8) || !data.Slice(8, 4).SequenceEqual("WEBP"u8))
        {
            return null;
        }
        var chunk = data.Slice(12, 4);
        var payload = data[20..];

        if (chunk.SequenceEqual("VP8 "u8))
        {
            // 3 bytes do quadro, código de início 9D 01 2A, largura e altura em 14 bits (little-endian).
            if (payload.Length < 10 || payload[3] != 0x9D || payload[4] != 0x01 || payload[5] != 0x2A)
            {
                return null;
            }
            var width = BinaryPrimitives.ReadUInt16LittleEndian(payload[6..]) & 0x3FFF;
            var height = BinaryPrimitives.ReadUInt16LittleEndian(payload[8..]) & 0x3FFF;
            return new ImageInfo(width, height, "webp");
        }
        if (chunk.SequenceEqual("VP8L"u8))
        {
            // Assinatura 0x2F e depois largura-1 e altura-1, 14 bits cada.
            if (payload.Length < 5 || payload[0] != 0x2F)
            {
                return null;
            }
            var bits = BinaryPrimitives.ReadUInt32LittleEndian(payload[1..]);
            return new ImageInfo((int)(bits & 0x3FFF) + 1, (int)((bits >> 14) & 0x3FFF) + 1, "webp");
        }
        if (chunk.SequenceEqual("VP8X"u8))
        {
            // Flags (1) + reservados (3), depois largura-1 e altura-1 da tela, 24 bits cada.
            if (payload.Length < 10)
            {
                return null;
            }
            var width = (payload[4] | (payload[5] << 8) | (payload[6] << 16)) + 1;
            var height = (payload[7] | (payload[8] << 8) | (payload[9] << 16)) + 1;
            return new ImageInfo(width, height, "webp");
        }
        return null;
    }
}
