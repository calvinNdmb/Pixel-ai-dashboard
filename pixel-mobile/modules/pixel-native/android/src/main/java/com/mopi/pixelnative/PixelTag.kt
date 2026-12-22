package com.mopi.pixelnative

import android.app.Activity
import android.nfc.FormatException
import android.nfc.NdefMessage
import android.nfc.NdefRecord
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.TagLostException
import android.nfc.tech.Ndef
import android.nfc.tech.NdefFormatable
import android.os.Handler
import android.os.Looper
import java.io.IOException

/** Writes Pixel's address on an NFC tag held against the phone. Only while the app asks for it: no tag is read otherwise. */
object PixelTag {
  private const val FLAGS = NfcAdapter.FLAG_READER_NFC_A or NfcAdapter.FLAG_READER_NFC_B or
    NfcAdapter.FLAG_READER_NFC_F or NfcAdapter.FLAG_READER_NFC_V
  private val main = Handler(Looper.getMainLooper())
  private var waiting: ((String) -> Unit)? = null

  fun possible(activity: Activity) = NfcAdapter.getDefaultAdapter(activity) != null

  /**
   * On the main thread. done, once: "ok", "absent" (no NFC here), "eteint" (NFC is off), "protege" (the tag is locked),
   * "petit" (it holds too little), "autre" (a tag of another kind), "rate" (it moved: try again) or "annule".
   */
  fun write(activity: Activity, url: String, done: (String) -> Unit) {
    val nfc = NfcAdapter.getDefaultAdapter(activity) ?: return done("absent")
    if (!nfc.isEnabled) return done("eteint")
    stop(activity)
    waiting = done
    nfc.enableReaderMode(activity, { tag ->
      val result = put(tag, url)
      // the tag is still against the phone: without this, Android would read it at once and open the app again
      nfc.ignore(tag, 1000, null, null)
      main.post { if (waiting === done) { waiting = null; end(activity); done(result) } }
    }, FLAGS, null)
  }

  /** On the main thread. */
  fun stop(activity: Activity) {
    val done = waiting ?: return
    waiting = null
    end(activity)
    done("annule")
  }

  private fun end(activity: Activity) {
    if (!activity.isDestroyed) NfcAdapter.getDefaultAdapter(activity)?.disableReaderMode(activity)
  }

  private fun put(tag: Tag, url: String): String {
    val message = NdefMessage(NdefRecord.createUri(url))
    return try {
      val ndef = Ndef.get(tag)
      if (ndef != null) ndef.use {
        it.connect()
        if (!it.isWritable) return "protege"
        if (it.maxSize < message.byteArrayLength) return "petit"
        it.writeNdefMessage(message)
      } else (NdefFormatable.get(tag) ?: return "autre").use {
        it.connect()
        it.format(message)
      }
      "ok"
    } catch (e: TagLostException) {
      "rate"
    } catch (e: IOException) {
      "rate"
    } catch (e: FormatException) {
      "autre"
    } catch (e: RuntimeException) {                     // SecurityException: the tag was taken away and put back (Android 12+)
      "rate"
    }
  }
}
