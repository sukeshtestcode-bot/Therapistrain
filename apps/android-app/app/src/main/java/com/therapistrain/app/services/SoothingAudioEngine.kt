package com.therapistrain.app.services

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.speech.tts.TextToSpeech
import com.therapistrain.app.data.GameCategory
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.util.Locale
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

/**
 * Native Android calm Voice Coach (TextToSpeech) + generative ambient spa pad
 * and soft pentatonic chime synthesized via AudioTrack — zero bundled MP3 bloat.
 */
class SoothingAudioEngine(context: Context) {
    var voiceEnabled: Boolean = true
    var musicEnabled: Boolean = true

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var ambientJob: Job? = null
    private val scope = CoroutineScope(Dispatchers.Default)

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                tts?.language = Locale.US
                tts?.setSpeechRate(0.88f)
                tts?.setPitch(0.95f)
                ttsReady = true
            }
        }
    }

    fun speakCalm(text: String) {
        if (!voiceEnabled || !ttsReady) return
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ts_voice_${System.currentTimeMillis()}")
    }

    fun stopVoice() {
        tts?.stop()
    }

    fun startAmbient(category: GameCategory) {
        stopAmbient()
        if (!musicEnabled) return

        val baseFreq = when (category) {
            GameCategory.ERGONOMICS -> 174.61 // Warm calming F3 spa drone
            GameCategory.COLOR_VISION -> 220.0 // Serene A3 drone
            GameCategory.VISUAL_GAME -> 196.0 // Crisp G3 focus pad
        }

        ambientJob = scope.launch {
            val sampleRate = 22050
            val chunkSamples = 4096
            val minBuf = AudioTrack.getMinBufferSize(
                sampleRate,
                AudioFormat.CHANNEL_OUT_MONO,
                AudioFormat.ENCODING_PCM_16BIT
            )
            val track = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setBufferSizeInBytes(maxOf(minBuf, chunkSamples * 2))
                .setTransferMode(AudioTrack.MODE_STREAM)
                .build()

            val buffer = ShortArray(chunkSamples)
            var phase = 0L
            try {
                track.play()
                while (isActive && musicEnabled) {
                    for (i in 0 until chunkSamples) {
                        val t = (phase + i).toDouble() / sampleRate.toDouble()
                        val breath = 0.65 + 0.35 * sin(2.0 * PI * 0.12 * t)
                        val wave = (
                            sin(2.0 * PI * baseFreq * t) * 0.55 +
                            sin(2.0 * PI * (baseFreq * 1.5) * t) * 0.25 +
                            sin(2.0 * PI * (baseFreq * 2.0) * t) * 0.12
                        ) * breath * 0.09
                        buffer[i] = (wave * Short.MAX_VALUE).toInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
                    }
                    phase += chunkSamples
                    track.write(buffer, 0, chunkSamples)
                }
            } catch (_: Throwable) {
            } finally {
                runCatching { track.stop() }
                runCatching { track.release() }
            }
        }
    }

    fun stopAmbient() {
        ambientJob?.cancel()
        ambientJob = null
    }

    fun playSoftChime() {
        if (!musicEnabled) return
        scope.launch {
            val sampleRate = 22050
            val count = (sampleRate * 0.24).toInt()
            val samples = ShortArray(count)
            val freq = 528.0 // Soothing pentatonic chime
            for (i in 0 until count) {
                val t = i.toDouble() / sampleRate.toDouble()
                val env = exp(-t * 11.0)
                val v = (sin(2.0 * PI * freq * t) * 0.7 + sin(2.0 * PI * freq * 2.0 * t) * 0.25) * env * 0.22
                samples[i] = (v * Short.MAX_VALUE).toInt().toShort()
            }
            val track = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setBufferSizeInBytes(samples.size * 2)
                .setTransferMode(AudioTrack.MODE_STATIC)
                .build()
            try {
                track.write(samples, 0, samples.size)
                track.play()
                kotlinx.coroutines.delay(260)
            } catch (_: Throwable) {
            } finally {
                runCatching { track.stop() }
                runCatching { track.release() }
            }
        }
    }

    fun shutdown() {
        stopAmbient()
        stopVoice()
        tts?.shutdown()
    }
}
