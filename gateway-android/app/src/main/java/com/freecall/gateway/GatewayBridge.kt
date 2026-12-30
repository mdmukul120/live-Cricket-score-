package com.freecall.gateway

import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.telecom.TelecomManager
import android.webkit.JavascriptInterface

/**
 * ওয়েবসাইট (FreeCall Gateway Mode) থেকে ডাকা হয়।
 * window.AndroidGateway.dial(number) / .setSpeaker(true) / .hangup()
 */
class GatewayBridge(private val context: Context) {

    private val mainHandler = Handler(Looper.getMainLooper())

    @JavascriptInterface
    fun dial(number: String) {
        mainHandler.post {
            try {
                val intent = Intent(Intent.ACTION_CALL, Uri.parse("tel:$number"))
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    @JavascriptInterface
    fun setSpeaker(on: Boolean) {
        mainHandler.post {
            try {
                val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
                @Suppress("DEPRECATION") am.isSpeakerphoneOn = on
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    @JavascriptInterface
    fun hangup() {
        mainHandler.post {
            try {
                val tm = context.getSystemService(Context.TELECOM_SERVICE) as TelecomManager
                @Suppress("DEPRECATION") tm.endCall()
            } catch (e: Exception) {
                // অনেক ফোনে endCall()-এর জন্য বাড়তি permission লাগে —
                // সেক্ষেত্রে gateway ফোনে ম্যানুয়ালি লাল বোতাম চেপে কাটতে হবে।
                e.printStackTrace()
            }
        }
    }
}
