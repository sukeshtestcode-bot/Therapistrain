package com.therapistrain.app.ui

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.therapistrain.app.data.AppConfig
import com.therapistrain.app.data.TSColors
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * Signature TherapiStrain wordmark with tight kerning around dotless "ı"
 * (so "p" and "S" sit naturally close) while the almond eye floats, rolls 360°,
 * and blinks smoothly overhead.
 */
@Composable
fun TherapiStrainLogo(
    animateEye: Boolean = true,
    showSubtitle: Boolean = true,
    modifier: Modifier = Modifier
) {
    val transition = rememberInfiniteTransition(label = "logoEye")
    val phase by transition.animateFloat(
        initialValue = 0f,
        targetValue = (2.0 * PI * 3.0).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 10200, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "eyePhase"
    )

    val floatY = if (animateEye) (sin(phase * 1.15) * 2.5).toFloat() else 0f
    val pupilX = if (animateEye) (cos(phase) * 0.20).toFloat() else 0f
    val pupilY = if (animateEye) (sin(phase) * 0.14).toFloat() else 0f
    val blinkCycle = if (animateEye) (phase % (2.0 * PI).toFloat()) / (2.0 * PI).toFloat() else 0f
    val openness = when {
        !animateEye -> 1f
        blinkCycle in 0.90f..0.94f -> (1f - (blinkCycle - 0.90f) / 0.04f).coerceIn(0.08f, 1f)
        blinkCycle in 0.94f..0.98f -> ((blinkCycle - 0.94f) / 0.04f).coerceIn(0.08f, 1f)
        else -> 1f
    }

    val primaryBrush = Brush.horizontalGradient(listOf(TSColors.Emerald, TSColors.Teal, TSColors.Cyan))

    Column(modifier = modifier) {
        Row(
            verticalAlignment = Alignment.Bottom,
            modifier = Modifier.padding(top = 11.dp)
        ) {
            Text(
                text = "Therap",
                color = Color.White,
                fontSize = 24.sp,
                fontWeight = FontWeight.Black,
                letterSpacing = (-0.5).sp
            )

            // Dotless "ı" with tight horizontal footprint; animated almond eye floats overhead
            Box(contentAlignment = Alignment.TopCenter) {
                Text(
                    text = "ı",
                    style = TextStyle(
                        brush = primaryBrush,
                        fontSize = 24.sp,
                        fontWeight = FontWeight.Black
                    ),
                    modifier = Modifier.padding(horizontal = 1.dp)
                )
                VectorEyeCanvas(
                    openness = openness,
                    pupilOffsetXFraction = pupilX,
                    pupilOffsetYFraction = pupilY,
                    width = 22.dp,
                    height = 13.dp,
                    modifier = Modifier.offset(y = (-9.5f + floatY).dp)
                )
            }

            Text(
                text = "Strain",
                style = TextStyle(
                    brush = primaryBrush,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = (-0.5).sp
                )
            )
        }

        if (showSubtitle) {
            Text(
                text = AppConfig.TAGLINE.uppercase(),
                color = TSColors.Teal.copy(alpha = 0.9f),
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 1.5.sp
            )
        }
    }
}

/**
 * Crisp anti-aliased vector almond eye rendered with Jetpack Compose Canvas.
 */
@Composable
fun VectorEyeCanvas(
    openness: Float = 1f,
    pupilOffsetXFraction: Float = 0f,
    pupilOffsetYFraction: Float = 0f,
    width: Dp = 24.dp,
    height: Dp = 14.dp,
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier.size(width = width, height = height)) {
        val w = size.width
        val h = size.height
        val midY = h * 0.5f
        val halfH = (h * 0.5f) * openness.coerceIn(0.08f, 1f)

        val almond = Path().apply {
            moveTo(0f, midY)
            cubicTo(w * 0.26f, midY - halfH * 1.42f, w * 0.74f, midY - halfH * 1.42f, w, midY)
            cubicTo(w * 0.74f, midY + halfH * 1.42f, w * 0.26f, midY + halfH * 1.42f, 0f, midY)
            close()
        }

        drawPath(
            path = almond,
            brush = Brush.radialGradient(
                colors = listOf(Color.White, Color(0xFFDCFDF6), Color(0xFFB4F0EA)),
                center = Offset(w * 0.5f, midY),
                radius = w * 0.58f
            )
        )

        if (openness > 0.18f) {
            clipPath(almond) {
                val irisR = h * 0.35f
                val cx = w * 0.5f + w * pupilOffsetXFraction
                val cy = midY + h * pupilOffsetYFraction

                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(TSColors.Cyan, TSColors.Teal, Color(0xFF0A5C6B)),
                        center = Offset(cx, cy),
                        radius = irisR
                    ),
                    radius = irisR,
                    center = Offset(cx, cy)
                )
                drawCircle(
                    color = Color(0xFF030814),
                    radius = irisR * 0.48f,
                    center = Offset(cx, cy)
                )
                drawCircle(
                    color = Color.White.copy(alpha = 0.95f),
                    radius = irisR * 0.22f,
                    center = Offset(cx - irisR * 0.24f, cy - irisR * 0.24f)
                )
            }
        }

        drawPath(
            path = almond,
            brush = Brush.horizontalGradient(listOf(TSColors.Emerald, TSColors.Cyan)),
            style = Stroke(width = 1.6.dp.toPx(), cap = StrokeCap.Round)
        )
    }
}
