package com.example.image

import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.graphics.drawable.BitmapDrawable
import android.os.Build
import coil.ImageLoader
import coil.decode.DecodeResult
import coil.decode.DecodeUtils
import coil.decode.Decoder
import coil.decode.ImageSource
import coil.fetch.SourceResult
import coil.request.Options
import coil.size.Dimension
import coil.size.pxOrElse
import kotlinx.coroutines.runInterruptible
import okio.BufferedSource
import okio.ByteString.Companion.encodeUtf8
import java.io.IOException
import kotlin.math.roundToInt

/**
 * Decodes HEIF / HEIC / AVIF images using [ImageDecoder.createSource(java.io.File)] on API 28+.
 *
 * Coil's default BitmapFactoryDecoder passes a streaming InputStream to BitmapFactory.decodeStream,
 * which lacks length support (SkStream::hasLength() == false) and triggers
 * `E/HeifDecoderImpl: getSize: not supported!` in Android's native HEIF/AVIF decoder.
 * Decoding from a seekable File via ImageDecoder provides file size metadata cleanly.
 */
class HeifAvifDecoder(
    private val source: ImageSource,
    private val options: Options
) : Decoder {

    override suspend fun decode(): DecodeResult = runInterruptible {
        source.use { imageSource ->
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
                throw IOException("HEIF/AVIF decoding requires Android 9 (API 28) or higher.")
            }

            val file = imageSource.file().toFile()
            var isSampled = false

            val decoderSource = ImageDecoder.createSource(file)
            val bitmap = ImageDecoder.decodeBitmap(decoderSource) { decoder, info, _ ->
                val srcWidth = info.size.width
                val srcHeight = info.size.height

                val dstWidth = options.size.width.pxOrElse { srcWidth }
                val dstHeight = options.size.height.pxOrElse { srcHeight }

                if (srcWidth > 0 && srcHeight > 0 &&
                    (options.size.width is Dimension.Pixels || options.size.height is Dimension.Pixels)
                ) {
                    val multiplier = DecodeUtils.computeSizeMultiplier(
                        srcWidth = srcWidth,
                        srcHeight = srcHeight,
                        dstWidth = dstWidth,
                        dstHeight = dstHeight,
                        scale = options.scale
                    )
                    isSampled = multiplier < 1.0
                    if (isSampled || !options.allowInexactSize) {
                        val targetWidth = (multiplier * srcWidth).roundToInt().coerceAtLeast(1)
                        val targetHeight = (multiplier * srcHeight).roundToInt().coerceAtLeast(1)
                        decoder.setTargetSize(targetWidth, targetHeight)
                    }
                }

                decoder.allocator = if (
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
                    options.config == Bitmap.Config.HARDWARE
                ) {
                    ImageDecoder.ALLOCATOR_HARDWARE
                } else {
                    ImageDecoder.ALLOCATOR_SOFTWARE
                }

                if (options.colorSpace != null) {
                    decoder.setTargetColorSpace(options.colorSpace)
                }

                decoder.isUnpremultipliedRequired = !options.premultipliedAlpha
            }

            DecodeResult(
                drawable = BitmapDrawable(options.context.resources, bitmap),
                isSampled = isSampled
            )
        }
    }

    class Factory : Decoder.Factory {
        override fun create(
            result: SourceResult,
            options: Options,
            imageLoader: ImageLoader
        ): Decoder? {
            if (!isHeifOrAvif(result.mimeType, result.source.source())) {
                return null
            }
            return HeifAvifDecoder(result.source, options)
        }

        override fun equals(other: Any?) = other is Factory
        override fun hashCode() = javaClass.hashCode()
    }

    companion object {
        private val FTYP = "ftyp".encodeUtf8()
        private val SUPPORTED_BRANDS = setOf(
            "avif", "avis",
            "heic", "heix", "hevc", "hevx",
            "mif1", "msf1"
        )

        private val SUPPORTED_MIME_TYPES = setOf(
            "image/avif",
            "image/avif-sequence",
            "image/heic",
            "image/heic-sequence",
            "image/heif",
            "image/heif-sequence"
        )

        fun isHeifOrAvif(mimeType: String?, source: BufferedSource): Boolean {
            if (mimeType != null && mimeType.lowercase() in SUPPORTED_MIME_TYPES) {
                return true
            }
            return try {
                val peek = source.peek()
                if (!peek.request(12)) return false
                val hasFtyp = peek.rangeEquals(4, FTYP)
                if (!hasFtyp) return false
                peek.skip(8)
                val brand = peek.readUtf8(4).lowercase()
                brand in SUPPORTED_BRANDS
            } catch (_: Exception) {
                false
            }
        }
    }
}
