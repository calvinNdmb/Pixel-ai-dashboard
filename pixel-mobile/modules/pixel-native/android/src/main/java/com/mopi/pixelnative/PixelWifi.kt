package com.mopi.pixelnative

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.wifi.WifiNetworkSpecifier
import android.os.Build

/**
 * Pixel's own Wi-Fi (pixel-app, pixel/borne.py): the network he makes when he is on none, for this phone to give him the
 * house's. Android asks the user, then only this app is on it: the phone keeps its own network for everything else.
 * No location permission: the app never sees the networks around, it names the one it wants.
 */
object PixelWifi {
  private const val WAIT_MS = 60_000                    // Android looks for it, and the user says yes
  private var callback: ConnectivityManager.NetworkCallback? = null

  private fun manager(ctx: Context) = ctx.applicationContext.getSystemService(ConnectivityManager::class.java)

  /** done, once: "ok" (this app is on it), "rate" (not found, refused, Wi-Fi off) or "vieux" (before Android 10). */
  @Synchronized
  fun join(ctx: Context, ssid: String, key: String, done: (String) -> Unit) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return done("vieux")
    leave(ctx)
    val cm = manager(ctx) ?: return done("rate")
    val mine = object : ConnectivityManager.NetworkCallback() {
      private var said = false
      private fun say(what: String) { if (!said) { said = true; done(what) } }

      override fun onAvailable(network: Network) {
        val on = synchronized(PixelWifi) { callback === this && cm.bindProcessToNetwork(network) }
        if (!on) release(cm, this)
        say(if (on) "ok" else "rate")
      }

      override fun onUnavailable() {
        release(cm, this)
        say("rate")
      }

      override fun onLost(network: Network) {           // Pixel left for the house's Wi-Fi: this app is back on the phone's network
        release(cm, this)
        say("rate")
      }
    }
    callback = mine
    try {
      val wifi = WifiNetworkSpecifier.Builder().setSsid(ssid).setWpa2Passphrase(key).build()
      cm.requestNetwork(
        NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
          .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).setNetworkSpecifier(wifi).build(),
        mine, WAIT_MS,
      )
    } catch (e: RuntimeException) {                     // a name or a password Android does not take, too many requests
      callback = null
      done("rate")
    }
  }

  @Synchronized
  private fun release(cm: ConnectivityManager, which: ConnectivityManager.NetworkCallback) {
    if (callback !== which) return
    callback = null
    cm.bindProcessToNetwork(null)
    try {
      cm.unregisterNetworkCallback(which)
    } catch (e: IllegalArgumentException) {
      // already gone
    }
  }

  /** Back on the phone's own network. */
  fun leave(ctx: Context) {
    val cm = manager(ctx) ?: return
    synchronized(this) { callback }?.let { release(cm, it) }
  }
}
