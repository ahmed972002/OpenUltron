package com.ultron.phone

import android.Manifest
import android.app.Activity
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationCompat
import app.tauri.PermissionState
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import org.json.JSONArray
import org.json.JSONObject

@InvokeArg
class RemindAtArgs {
    var id: String = ""
    var at: Double = 0.0
    var title: String = ""
    var text: String = ""
}

@InvokeArg
class RemindIdArgs {
    var id: String = ""
}

/**
 * Reminders that ring while the app is closed (frontend/src/lib/reminders.ts).
 *
 * Android's AlarmManager wakes the phone at the minute he asked for and
 * RemindReceiver posts a notification, whether or not Ultron is open. Exact
 * alarms need Android's permission on 12 and up; when it is missing the alarm is
 * set inexactly (Android may then be late by a few minutes, and says so here in
 * "exact": false). Realme's own battery saver can hold alarms back until the app
 * is opened again: the settings row in Reminders opens that page.
 */
@TauriPlugin(
    permissions = [Permission(strings = [Manifest.permission.POST_NOTIFICATIONS], alias = "notifications")]
)
class RemindPlugin(private val activity: Activity) : Plugin(activity) {

    @Command
    fun state(invoke: Invoke) = invoke.resolve(
        JSObject().apply {
            put("granted", Reminders.allowed(activity))
            put("exact", Reminders.exactAllowed(activity))
        }
    )

    /** Android's notification question, once. */
    @Command
    fun ask(invoke: Invoke) {
        if (Reminders.allowed(activity)) return invoke.resolve(JSObject().apply { put("granted", true) })
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return invoke.resolve(JSObject().apply { put("granted", true) })
        requestPermissionForAlias("notifications", invoke, "notificationsAnswered")
    }

    @PermissionCallback
    private fun notificationsAnswered(invoke: Invoke) {
        invoke.resolve(JSObject().apply { put("granted", Reminders.allowed(activity)) })
    }

    /** Sets the alarm now; it survives a restart, since BootReceiver sets them all again. */
    @Command
    fun schedule(invoke: Invoke) {
        val a = invoke.parseArgs(RemindAtArgs::class.java)
        val id = a.id.ifBlank { "r" + System.currentTimeMillis() }
        val at = a.at.toLong()
        if (at < System.currentTimeMillis() - 1000) return invoke.reject("past")
        Reminders.channel(activity)
        val exact = Reminders.arm(activity, id, at)
        Reminders.put(
            activity,
            JSONObject().apply {
                put("id", id)
                put("at", at)
                put("title", a.title.take(120))
                put("text", a.text.take(400))
            }
        )
        invoke.resolve(JSObject().apply { put("id", id); put("exact", exact); put("granted", Reminders.allowed(activity)) })
    }

    @Command
    fun cancel(invoke: Invoke) {
        val id = invoke.parseArgs(RemindIdArgs::class.java).id
        Reminders.disarm(activity, id)
        Reminders.remove(activity, id)
        invoke.resolve()
    }

    @Command
    fun list(invoke: Invoke) {
        Reminders.channel(activity)
        val now = System.currentTimeMillis()
        val out = JSONArray()
        val all = Reminders.all(activity)
        for (i in 0 until all.length()) {
            val r = all.optJSONObject(i) ?: continue
            if (r.optLong("at", 0) > now - 60_000) out.put(r)
        }
        invoke.resolve(JSObject().apply { put("reminders", out) })
    }

    /** Where Android keeps the switches that decide whether a reminder may ring: notifications, and battery. */
    @Command
    fun settings(invoke: Invoke) {
        val which = invoke.parseArgs(RemindIdArgs::class.java).id
        val intent = if (which == "battery") {
            Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
        } else {
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName)
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            activity.startActivity(intent)
        } catch (_: Exception) {
            activity.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        invoke.resolve()
    }
}

/** Everything the plugin and the two receivers share: where reminders live, and how they ring. */
internal object Reminders {
    private const val FILE = "ultron_reminders"
    private const val KEY = "all"
    const val CHANNEL = "ultron-reminders"

    private fun prefs(c: Context) = c.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    fun allowed(c: Context): Boolean =
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) true
        else c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED

    fun exactAllowed(c: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return try {
            am.canScheduleExactAlarms()
        } catch (_: Exception) {
            false
        }
    }

    fun all(c: Context): JSONArray = try {
        JSONArray(prefs(c).getString(KEY, "[]") ?: "[]")
    } catch (_: Exception) {
        JSONArray()
    }

    private fun save(c: Context, a: JSONArray) {
        prefs(c).edit().putString(KEY, a.toString()).apply()
    }

    fun put(c: Context, r: JSONObject) {
        val id = r.optString("id")
        val next = JSONArray()
        val old = all(c)
        for (i in 0 until old.length()) {
            val o = old.optJSONObject(i) ?: continue
            if (o.optString("id") != id) next.put(o)
        }
        next.put(r)
        save(c, next)
    }

    fun remove(c: Context, id: String) {
        val next = JSONArray()
        val old = all(c)
        for (i in 0 until old.length()) {
            val o = old.optJSONObject(i) ?: continue
            if (o.optString("id") != id) next.put(o)
        }
        save(c, next)
    }

    fun find(c: Context, id: String): JSONObject? {
        val old = all(c)
        for (i in 0 until old.length()) {
            val o = old.optJSONObject(i) ?: continue
            if (o.optString("id") == id) return o
        }
        return null
    }

    private fun pending(c: Context, id: String): PendingIntent {
        val intent = Intent(c, RemindReceiver::class.java).setAction("com.ultron.phone.REMIND").putExtra("id", id)
        return PendingIntent.getBroadcast(
            c,
            id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    /** Arms one reminder. True when Android will ring at the exact minute. */
    fun arm(c: Context, id: String, at: Long): Boolean {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pi = pending(c, id)
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            am.set(AlarmManager.RTC_WAKEUP, at, pi)
            return false
        }
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
                false
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
                true
            }
        } catch (_: SecurityException) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
            false
        }
    }

    fun disarm(c: Context, id: String) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        am.cancel(pending(c, id))
    }

    /** After a restart every alarm is gone: set them all again. Past ones are dropped. */
    fun rearmAll(c: Context) {
        val now = System.currentTimeMillis()
        val keep = JSONArray()
        val old = all(c)
        for (i in 0 until old.length()) {
            val o = old.optJSONObject(i) ?: continue
            val at = o.optLong("at", 0)
            if (at <= now) continue
            arm(c, o.optString("id"), at)
            keep.put(o)
        }
        save(c, keep)
    }

    fun channel(c: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (nm.getNotificationChannel(CHANNEL) != null) return
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "The reminders you asked Ultron for, even when the app is closed"
                enableVibration(true)
            }
        )
    }

    /** Rings now, and forgets it: a reminder is for one moment. */
    fun fire(c: Context, id: String) {
        val r = find(c, id) ?: return
        channel(c)
        val open = PendingIntent.getActivity(
            c,
            0,
            Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val note = NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(r.optString("title").ifBlank { "Reminder" })
            .setContentText(r.optString("text"))
            .setStyle(NotificationCompat.BigTextStyle().bigText(r.optString("text")))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setContentIntent(open)
            .build()
        try {
            val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.notify(id.hashCode(), note)
        } catch (_: Exception) {
            // No notification permission: nothing to show, and nothing to crash.
        }
        remove(c, id)
    }
}

/** The alarm itself: Android wakes this, and it rings even when Ultron is closed. */
class RemindReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getStringExtra("id") ?: return
        Reminders.fire(context, id)
    }
}

/** A restart clears every alarm: set the ones still to come again. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == "android.intent.action.QUICKBOOT_POWERON") {
            try {
                Reminders.rearmAll(context)
            } catch (_: Exception) {
                // A phone that refuses this loses its pending reminders, not the app.
            }
        }
    }
}
