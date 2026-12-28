package com.ultron.phone

import android.Manifest
import android.app.Activity
import android.provider.CalendarContract
import app.tauri.PermissionState
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.util.concurrent.Executors
import org.json.JSONArray
import org.json.JSONObject

@InvokeArg
class UpcomingArgs {
    var days: Int = 7
    var limit: Int = 12
}

/**
 * What is coming up in the phone's own calendars (CalendarPlugin on the JS side:
 * frontend/src/lib/calendar.ts). Read only: nothing here writes to a calendar.
 * Android asks for READ_CALENDAR the first time the app needs it; without it every
 * call refuses and the app carries on as if there were no calendar at all.
 */
@TauriPlugin(
    permissions = [Permission(strings = [Manifest.permission.READ_CALENDAR], alias = "calendar")]
)
class CalendarPlugin(private val activity: Activity) : Plugin(activity) {
    private val work = Executors.newSingleThreadExecutor()

    @Command
    fun state(invoke: Invoke) = invoke.resolve(JSObject().apply {
        put("granted", getPermissionState("calendar") == PermissionState.GRANTED)
    })

    /** Android's own question, once: the answer comes back to calendarAnswered. */
    @Command
    fun ask(invoke: Invoke) {
        if (getPermissionState("calendar") == PermissionState.GRANTED) return invoke.resolve(JSObject().apply { put("granted", true) })
        requestPermissionForAlias("calendar", invoke, "calendarAnswered")
    }

    @PermissionCallback
    private fun calendarAnswered(invoke: Invoke) {
        invoke.resolve(JSObject().apply { put("granted", getPermissionState("calendar") == PermissionState.GRANTED) })
    }

    /** The next events, soonest first. An all-day event starts at midnight. */
    @Command
    fun upcoming(invoke: Invoke) {
        if (getPermissionState("calendar") != PermissionState.GRANTED) return invoke.reject("no permission")
        val a = invoke.parseArgs(UpcomingArgs::class.java)
        work.execute {
            try {
                val now = System.currentTimeMillis()
                val until = now + a.days.coerceIn(1, 60) * 86_400_000L
                val uri = CalendarContract.Instances.CONTENT_URI.buildUpon()
                    .appendPath(now.toString())
                    .appendPath(until.toString())
                    .build()
                val cols = arrayOf(
                    CalendarContract.Instances.EVENT_ID,
                    CalendarContract.Instances.TITLE,
                    CalendarContract.Instances.BEGIN,
                    CalendarContract.Instances.END,
                    CalendarContract.Instances.ALL_DAY,
                    CalendarContract.Instances.EVENT_LOCATION,
                    CalendarContract.Instances.CALENDAR_DISPLAY_NAME,
                )
                val events = JSONArray()
                activity.contentResolver.query(uri, cols, null, null, CalendarContract.Instances.BEGIN + " ASC")?.use { c ->
                    while (c.moveToNext() && events.length() < a.limit.coerceIn(1, 40)) {
                        events.put(
                            JSONObject().apply {
                                put("id", c.getLong(0))
                                put("title", c.getString(1) ?: "")
                                put("begin", c.getLong(2))
                                put("end", c.getLong(3))
                                put("allDay", c.getInt(4) == 1)
                                put("where", c.getString(5) ?: "")
                                put("calendar", c.getString(6) ?: "")
                            }
                        )
                    }
                }
                invoke.resolve(JSObject().apply { put("events", events) })
            } catch (_: SecurityException) {
                invoke.reject("no permission")
            } catch (e: Exception) {
                invoke.reject("calendar: ${e.message}")
            }
        }
    }
}
