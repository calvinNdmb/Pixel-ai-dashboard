package com.mopi.pixelnative

import android.app.AlarmManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.AlarmClock
import android.os.Build
import android.provider.MediaStore
import android.app.Activity
import expo.modules.kotlin.Promise
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.functions.Coroutine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import java.util.Calendar

// Use the system photo picker or ACTION_OPEN_DOCUMENT on older phones.
// No photo library permission, no persisted URI grant. Only the chosen image is opened.
private class PickAgendaPhoto : AppContextActivityResultContract<String, Uri?> {
  override fun createIntent(context: Context, input: String): Intent =
    if (Build.VERSION.SDK_INT >= 33) Intent(MediaStore.ACTION_PICK_IMAGES).setType(input)
    else Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(input)

  override fun parseResult(input: String, resultCode: Int, intent: Intent?): Uri? =
    if (resultCode == Activity.RESULT_OK) intent?.data else null
}

/** The Clock, single-image picker and Pi address are available in both builds. */
abstract class PixelNativeBase : Module() {
  private lateinit var selectImage: AppContextActivityResultLauncher<String, Uri?>
  protected val ctx: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  // Only from a visible Pixel activity. Success means the Clock app opened, not that an alarm was saved.
  private fun openClock(intent: Intent): Boolean {
    val activity = appContext.currentActivity ?: return false
    return try {
      activity.startActivity(intent)
      true
    } catch (e: ActivityNotFoundException) {
      false
    } catch (e: SecurityException) {
      false
    }
  }

  protected open fun stopRelay() {}
  protected open fun ModuleDefinitionBuilder.registerNotifications() {}

  final override fun definition() = ModuleDefinition {
    Name("PixelNative")
    registerNotifications()

    RegisterActivityContracts {
      selectImage = registerForActivityResult(PickAgendaPhoto())
    }

    AsyncFunction("pickAgendaPhoto") Coroutine { ->
      val uri = withContext(Dispatchers.Main) { selectImage.launch("image/*") }
      if (uri == null) null else withContext(Dispatchers.IO) { agendaJpeg(ctx, uri) }
    }

    // Let the device's Clock app ring even when Pixel is closed. No Pixel background service or exact-alarm permission.
    AsyncFunction("nextAlarmAt") {
      ctx.getSystemService(AlarmManager::class.java)?.nextAlarmClock?.triggerTime?.toDouble() ?: 0.0
    }

    AsyncFunction("showAlarms") {
      openClock(Intent(AlarmClock.ACTION_SHOW_ALARMS))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("setAlarm") { hour: Int, minute: Int, days: List<Int> ->
      if (hour !in 0..23 || minute !in 0..59 || days.any { it !in Calendar.SUNDAY..Calendar.SATURDAY }) {
        return@AsyncFunction false
      }
      val intent = Intent(AlarmClock.ACTION_SET_ALARM)
        .putExtra(AlarmClock.EXTRA_HOUR, hour)
        .putExtra(AlarmClock.EXTRA_MINUTES, minute)
        .putExtra(AlarmClock.EXTRA_MESSAGE, "Pixel")
        .putExtra(AlarmClock.EXTRA_SKIP_UI, false)
      // Omitting EXTRA_DAYS requests a single occurrence.
      if (days.isNotEmpty()) intent.putIntegerArrayListExtra(AlarmClock.EXTRA_DAYS, ArrayList(days.distinct()))
      openClock(intent)
    }.runOnQueue(Queues.MAIN)

    // Pixel's own Wi-Fi, and his NFC tag (PixelWifi.kt, PixelTag.kt)
    AsyncFunction("joinWifi") { ssid: String, key: String, promise: Promise ->
      PixelWifi.join(ctx, ssid, key) { promise.resolve(it) }
    }

    AsyncFunction("leaveWifi") { PixelWifi.leave(ctx) }

    AsyncFunction("canWriteTag") {
      appContext.currentActivity?.let { PixelTag.possible(it) } ?: false
    }

    AsyncFunction("writeTag") { url: String, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) promise.resolve("rate") else PixelTag.write(activity, url) { promise.resolve(it) }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("stopTag") {
      appContext.currentActivity?.let { PixelTag.stop(it) }
      Unit
    }.runOnQueue(Queues.MAIN)

    Constant("version") {
      try {
        ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: ""
      } catch (e: Exception) {
        ""
      }
    }

    AsyncFunction("setPixel") { url: String? ->
      val u = url?.trim()?.takeIf { it.isNotEmpty() }
      val before = PixelStore.get(ctx)
      val now = PixelStore.update(ctx) {
        val same = it.url == u                                     // another Pixel: his limit is not known yet
        // a Pi linked where there was none: notifications switched on for the phone's Pixel alone never start going
        // out to him by themselves; sending them to the Pi is a choice of its own
        it.copy(url = u, castMaxMb = if (same) it.castMaxMb else 0.0, castOkMb = if (same) it.castOkMb else 0.0,
          notifOn = it.notifOn && !(it.url == null && u != null))
      }
      if (before.notifOn && !now.notifOn) stopRelay()
      Unit
    }
  }
}
