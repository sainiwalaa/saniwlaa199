package com.example

import com.example.image.HeifAvifDecoder
import okio.Buffer
import org.junit.Assert.*
import org.junit.Test

/**
 * Example local unit test, which will execute on the development machine (host).
 *
 * See [testing documentation](http://d.android.com/tools/testing).
 */
class ExampleUnitTest {
  @Test
  fun addition_isCorrect() {
    assertEquals(4, 2 + 2)
  }

  @Test
  fun detectsAvifAndHeicHeadersWhileIgnoringJpeg() {
    val avifBuffer = Buffer().write(
      byteArrayOf(
        0x00, 0x00, 0x00, 0x1c,
        'f'.code.toByte(), 't'.code.toByte(), 'y'.code.toByte(), 'p'.code.toByte(),
        'a'.code.toByte(), 'v'.code.toByte(), 'i'.code.toByte(), 'f'.code.toByte()
      )
    )
    assertTrue(HeifAvifDecoder.isHeifOrAvif("image/jpeg", avifBuffer))

    val heicBuffer = Buffer().write(
      byteArrayOf(
        0x00, 0x00, 0x00, 0x18,
        'f'.code.toByte(), 't'.code.toByte(), 'y'.code.toByte(), 'p'.code.toByte(),
        'h'.code.toByte(), 'e'.code.toByte(), 'i'.code.toByte(), 'c'.code.toByte()
      )
    )
    assertTrue(HeifAvifDecoder.isHeifOrAvif(null, heicBuffer))

    val jpegBuffer = Buffer().write(
      byteArrayOf(
        0xFF.toByte(), 0xD8.toByte(), 0xFF.toByte(), 0xE0.toByte(),
        0x00, 0x10, 'J'.code.toByte(), 'F'.code.toByte(),
        'I'.code.toByte(), 'F'.code.toByte(), 0x00, 0x01
      )
    )
    assertFalse(HeifAvifDecoder.isHeifOrAvif("image/jpeg", jpegBuffer))
  }
}
