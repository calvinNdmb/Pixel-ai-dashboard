package com.mopi.pixelnative

import android.content.ContentResolver
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.Paint
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import android.util.Base64
import java.io.ByteArrayOutputStream
import java.io.IOException
import kotlin.math.roundToInt

private const val MAX_SIDE = 2048
private const val MAX_BYTES = 4 * 1024 * 1024

private fun scaleFor(width: Int, height: Int): Float {
  if (width !in 1..32768 || height !in 1..32768 || width.toLong() * height > 220_000_000L) {
    throw IOException("Dimensions d’image non prises en charge.")
  }
  return minOf(1f, MAX_SIDE.toFloat() / maxOf(width, height))
}

/** Only the item granted by the system picker. Run off the UI thread, never write the original or a copy to disk. */
internal fun agendaJpeg(context: Context, uri: Uri): String {
  if (uri.scheme != ContentResolver.SCHEME_CONTENT) throw IOException("Sélectionne une image dans la galerie.")
  val resolver = context.contentResolver
  try {
    var orientation = ExifInterface.ORIENTATION_NORMAL
    val source = if (Build.VERSION.SDK_INT >= 28) {
      // ImageDecoder applies EXIF itself, including mirrored images and HEIF.
      ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri)) { decoder, info, _ ->
        decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        val w = info.size.width
        val h = info.size.height
        val scale = scaleFor(w, h)
        if (scale < 1f) decoder.setTargetSize(maxOf(1, (w * scale).roundToInt()), maxOf(1, (h * scale).roundToInt()))
      }
    } else {
      fun open() = resolver.openInputStream(uri) ?: throw IOException("Image inaccessible.")
      val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      open().use { BitmapFactory.decodeStream(it, null, options) }
      scaleFor(options.outWidth, options.outHeight)
      // Some old platform EXIF readers reject screenshots without metadata.
      try {
        orientation = open().use { ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, orientation) }
      } catch (_: IOException) { /* default orientation */ }
      options.inJustDecodeBounds = false
      options.inSampleSize = 1
      while (maxOf(options.outWidth, options.outHeight) / options.inSampleSize > 3072) options.inSampleSize *= 2
      open().use { BitmapFactory.decodeStream(it, null, options) } ?: throw IOException("Image illisible.")
    }
    return encodeAgenda(source, orientation)
  } catch (e: OutOfMemoryError) {
    throw IOException("Image trop volumineuse. Essaie une capture d’écran de la grille.", e)
  } catch (e: Exception) {
    throw IOException("Impossible de lire la photo de l’emploi du temps.", e)
  }
}

private fun encodeAgenda(source: Bitmap, orientation: Int): String {
  try {
    val rotation = when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90, ExifInterface.ORIENTATION_TRANSPOSE -> 90f
      ExifInterface.ORIENTATION_ROTATE_270, ExifInterface.ORIENTATION_TRANSVERSE -> -90f
      ExifInterface.ORIENTATION_ROTATE_180 -> 180f
      else -> 0f
    }
    val swap = rotation == 90f || rotation == -90f
    val scale = scaleFor(source.width, source.height)
    val w = maxOf(1, (source.width * scale).roundToInt())
    val h = maxOf(1, (source.height * scale).roundToInt())
    val image = Bitmap.createBitmap(if (swap) h else w, if (swap) w else h, Bitmap.Config.ARGB_8888)
    try {
      // A fresh white bitmap flattens transparency and carries no source metadata.
      Canvas(image).apply {
        drawColor(Color.WHITE)
        translate(image.width / 2f, image.height / 2f)
        when (orientation) {
          ExifInterface.ORIENTATION_FLIP_HORIZONTAL, ExifInterface.ORIENTATION_TRANSPOSE,
          ExifInterface.ORIENTATION_TRANSVERSE -> scale(-1f, 1f)
          ExifInterface.ORIENTATION_FLIP_VERTICAL -> scale(1f, -1f)
        }
        rotate(rotation)
        scale(w.toFloat() / source.width, h.toFloat() / source.height)
        drawBitmap(source, -source.width / 2f, -source.height / 2f, Paint(Paint.FILTER_BITMAP_FLAG))
      }
      val out = ByteArrayOutputStream()
      for (quality in intArrayOf(90, 78, 64)) {
        out.reset()
        if (image.compress(Bitmap.CompressFormat.JPEG, quality, out) && out.size() in 1..MAX_BYTES) {
          return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        }
      }
      throw IOException("Photo trop lourde après compression.")
    } finally {
      image.recycle()
    }
  } finally {
    source.recycle()
  }
}
