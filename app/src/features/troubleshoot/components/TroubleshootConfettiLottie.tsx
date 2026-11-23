import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import CONFETTI_LOTTIE_ASSET from '@/assets/lottie/Conffetti(1).lottie';

export const CONFETTI_LOTTIE_SPEC = {
  assetPath: 'assets/lottie/Conffetti(1).lottie',
  asset: CONFETTI_LOTTIE_ASSET,
  animationId: '12345',
  frameRate: 60,
  durationFrames: 300,
  cannons: ['left', 'right', 'top'] as const,
  shapes: ['streamer', 'circle', 'star', 'rect', 'square'] as const,
  palette: ['#1560C5', '#1CB0F6', '#FF9740', '#FFC800', '#58CC02', '#EF4444'] as const,
} as const;

type CannonOrigin = 'center' | 'left' | 'right' | 'top';
type ConfettiShape = (typeof CONFETTI_LOTTIE_SPEC.shapes)[number];

interface ConfettiPieceSpec {
  id: string;
  origin: CannonOrigin;
  originXFraction?: number;
  shape: ConfettiShape;
  color: string;
  dx: number;
  dyPeak: number;
  dyEnd: number;
  rotateDeg: number;
  size: number;
  delay: number;
}

const CONFETTI_PIECES: readonly ConfettiPieceSpec[] = [
  // Center-top burst directly over modal header (10 pieces)
  { id: 'c1', origin: 'center', shape: 'streamer', color: '#FFC800', dx: -155, dyPeak: -120, dyEnd: 170, rotateDeg: -320, size: 17, delay: 0.01 },
  { id: 'c2', origin: 'center', shape: 'star', color: '#1560C5', dx: 155, dyPeak: -125, dyEnd: 185, rotateDeg: 360, size: 15, delay: 0.01 },
  { id: 'c3', origin: 'center', shape: 'rect', color: '#58CC02', dx: -95, dyPeak: -140, dyEnd: 245, rotateDeg: 280, size: 14, delay: 0.02 },
  { id: 'c4', origin: 'center', shape: 'circle', color: '#EF4444', dx: 105, dyPeak: -135, dyEnd: 265, rotateDeg: -220, size: 12, delay: 0.02 },
  { id: 'c5', origin: 'center', shape: 'square', color: '#1CB0F6', dx: -40, dyPeak: -115, dyEnd: 310, rotateDeg: 340, size: 13, delay: 0.03 },
  { id: 'c6', origin: 'center', shape: 'streamer', color: '#FF9740', dx: 48, dyPeak: -110, dyEnd: 320, rotateDeg: -360, size: 18, delay: 0.03 },
  { id: 'c7', origin: 'center', shape: 'star', color: '#58CC02', dx: -170, dyPeak: -70, dyEnd: 215, rotateDeg: 400, size: 15, delay: 0.04 },
  { id: 'c8', origin: 'center', shape: 'rect', color: '#EF4444', dx: 170, dyPeak: -65, dyEnd: 230, rotateDeg: -300, size: 14, delay: 0.04 },
  { id: 'c9', origin: 'center', shape: 'circle', color: '#FFC800', dx: -125, dyPeak: -45, dyEnd: 150, rotateDeg: 210, size: 11, delay: 0.05 },
  { id: 'c10', origin: 'center', shape: 'square', color: '#1560C5', dx: 125, dyPeak: -50, dyEnd: 295, rotateDeg: -290, size: 13, delay: 0.05 },

  // Left cannon burst (10 pieces)
  { id: 'l1', origin: 'left', shape: 'streamer', color: '#1560C5', dx: 118, dyPeak: -230, dyEnd: 145, rotateDeg: 310, size: 17, delay: 0.01 },
  { id: 'l2', origin: 'left', shape: 'star', color: '#FFC800', dx: 185, dyPeak: -295, dyEnd: 135, rotateDeg: 420, size: 15, delay: 0.02 },
  { id: 'l3', origin: 'left', shape: 'rect', color: '#FF9740', dx: 96, dyPeak: -210, dyEnd: 195, rotateDeg: -260, size: 14, delay: 0.03 },
  { id: 'l4', origin: 'left', shape: 'circle', color: '#58CC02', dx: 225, dyPeak: -265, dyEnd: 175, rotateDeg: 220, size: 12, delay: 0.04 },
  { id: 'l5', origin: 'left', shape: 'square', color: '#EF4444', dx: 150, dyPeak: -325, dyEnd: 165, rotateDeg: -340, size: 13, delay: 0.05 },
  { id: 'l6', origin: 'left', shape: 'streamer', color: '#1CB0F6', dx: 255, dyPeak: -250, dyEnd: 220, rotateDeg: 380, size: 18, delay: 0.06 },
  { id: 'l7', origin: 'left', shape: 'rect', color: '#58CC02', dx: 132, dyPeak: -280, dyEnd: 240, rotateDeg: 290, size: 15, delay: 0.08 },
  { id: 'l8', origin: 'left', shape: 'star', color: '#EF4444', dx: 270, dyPeak: -340, dyEnd: 150, rotateDeg: -410, size: 14, delay: 0.09 },
  { id: 'l9', origin: 'left', shape: 'circle', color: '#FFC800', dx: 90, dyPeak: -245, dyEnd: 250, rotateDeg: 200, size: 11, delay: 0.11 },
  { id: 'l10', origin: 'left', shape: 'square', color: '#1560C5', dx: 205, dyPeak: -310, dyEnd: 210, rotateDeg: 350, size: 13, delay: 0.12 },

  // Right cannon burst (10 pieces)
  { id: 'r1', origin: 'right', shape: 'streamer', color: '#FFC800', dx: -118, dyPeak: -235, dyEnd: 145, rotateDeg: -310, size: 17, delay: 0.01 },
  { id: 'r2', origin: 'right', shape: 'star', color: '#1560C5', dx: -185, dyPeak: -295, dyEnd: 130, rotateDeg: -420, size: 15, delay: 0.02 },
  { id: 'r3', origin: 'right', shape: 'rect', color: '#58CC02', dx: -96, dyPeak: -210, dyEnd: 190, rotateDeg: 260, size: 14, delay: 0.03 },
  { id: 'r4', origin: 'right', shape: 'circle', color: '#FF9740', dx: -225, dyPeak: -265, dyEnd: 175, rotateDeg: -220, size: 12, delay: 0.04 },
  { id: 'r5', origin: 'right', shape: 'square', color: '#EF4444', dx: -150, dyPeak: -325, dyEnd: 165, rotateDeg: 340, size: 13, delay: 0.05 },
  { id: 'r6', origin: 'right', shape: 'streamer', color: '#1CB0F6', dx: -255, dyPeak: -250, dyEnd: 225, rotateDeg: -380, size: 18, delay: 0.06 },
  { id: 'r7', origin: 'right', shape: 'rect', color: '#FFC800', dx: -132, dyPeak: -280, dyEnd: 245, rotateDeg: -290, size: 15, delay: 0.08 },
  { id: 'r8', origin: 'right', shape: 'star', color: '#58CC02', dx: -270, dyPeak: -340, dyEnd: 155, rotateDeg: 410, size: 14, delay: 0.09 },
  { id: 'r9', origin: 'right', shape: 'circle', color: '#EF4444', dx: -90, dyPeak: -245, dyEnd: 250, rotateDeg: -200, size: 11, delay: 0.11 },
  { id: 'r10', origin: 'right', shape: 'square', color: '#FF9740', dx: -205, dyPeak: -310, dyEnd: 210, rotateDeg: -350, size: 13, delay: 0.12 },

  // Top cannon shower (12 pieces across 0.08..0.92)
  { id: 't1', origin: 'top', originXFraction: 0.08, shape: 'rect', color: '#1560C5', dx: 24, dyPeak: 175, dyEnd: 560, rotateDeg: 320, size: 14, delay: 0.03 },
  { id: 't2', origin: 'top', originXFraction: 0.16, shape: 'star', color: '#FFC800', dx: -20, dyPeak: 205, dyEnd: 620, rotateDeg: -280, size: 15, delay: 0.07 },
  { id: 't3', origin: 'top', originXFraction: 0.24, shape: 'streamer', color: '#58CC02', dx: 30, dyPeak: 165, dyEnd: 540, rotateDeg: 260, size: 17, delay: 0.14 },
  { id: 't4', origin: 'top', originXFraction: 0.32, shape: 'circle', color: '#EF4444', dx: -22, dyPeak: 230, dyEnd: 690, rotateDeg: 210, size: 12, delay: 0.05 },
  { id: 't5', origin: 'top', originXFraction: 0.4, shape: 'square', color: '#1CB0F6', dx: 18, dyPeak: 190, dyEnd: 595, rotateDeg: -310, size: 13, delay: 0.18 },
  { id: 't6', origin: 'top', originXFraction: 0.48, shape: 'streamer', color: '#FF9740', dx: -32, dyPeak: 240, dyEnd: 730, rotateDeg: 350, size: 18, delay: 0.1 },
  { id: 't7', origin: 'top', originXFraction: 0.56, shape: 'rect', color: '#58CC02', dx: 28, dyPeak: 200, dyEnd: 650, rotateDeg: -260, size: 14, delay: 0.21 },
  { id: 't8', origin: 'top', originXFraction: 0.64, shape: 'star', color: '#EF4444', dx: -16, dyPeak: 180, dyEnd: 575, rotateDeg: 390, size: 16, delay: 0.04 },
  { id: 't9', origin: 'top', originXFraction: 0.72, shape: 'circle', color: '#FFC800', dx: 34, dyPeak: 235, dyEnd: 710, rotateDeg: -220, size: 12, delay: 0.16 },
  { id: 't10', origin: 'top', originXFraction: 0.8, shape: 'streamer', color: '#1560C5', dx: -26, dyPeak: 170, dyEnd: 525, rotateDeg: 300, size: 17, delay: 0.09 },
  { id: 't11', origin: 'top', originXFraction: 0.86, shape: 'square', color: '#58CC02', dx: 20, dyPeak: 220, dyEnd: 675, rotateDeg: -340, size: 13, delay: 0.24 },
  { id: 't12', origin: 'top', originXFraction: 0.92, shape: 'rect', color: '#FF9740', dx: -30, dyPeak: 195, dyEnd: 640, rotateDeg: 280, size: 15, delay: 0.13 },
];

interface TroubleshootConfettiLottieProps {
  visible: boolean;
  replayKey?: number;
}

function getPieceBoxStyle(piece: ConfettiPieceSpec): {
  width: number;
  height: number;
  borderRadius: number;
} {
  if (piece.shape === 'star') {
    const side = Math.round(piece.size * 0.85);
    return { width: side, height: side, borderRadius: 2 };
  }
  if (piece.shape === 'streamer') {
    return {
      width: Math.max(5, Math.round(piece.size * 0.36)),
      height: piece.size + 6,
      borderRadius: 3,
    };
  }
  if (piece.shape === 'circle') {
    return {
      width: piece.size,
      height: piece.size,
      borderRadius: piece.size / 2,
    };
  }
  if (piece.shape === 'rect') {
    return {
      width: piece.size,
      height: Math.round(piece.size * 0.56),
      borderRadius: 2,
    };
  }
  return {
    width: piece.size,
    height: piece.size,
    borderRadius: 2,
  };
}

/**
 * Full-screen confetti cannon celebration aligned with Conffetti(1).lottie.
 */
export function TroubleshootConfettiLottie({
  visible,
  replayKey = 0,
}: TroubleshootConfettiLottieProps) {
  const { width, height } = useWindowDimensions();
  const safeWidth = width > 0 ? width : 360;
  const safeHeight = height > 0 ? height : 760;
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    if (process.env.JEST_WORKER_ID !== undefined) {
      progress.setValue(1);
      return;
    }

    let burst: Animated.CompositeAnimation | null = null;
    const timer = setTimeout(
      () => {
        progress.stopAnimation();
        progress.setValue(0);
        burst = Animated.timing(progress, {
          toValue: 1,
          duration: 2800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        });
        burst.start();
      },
      replayKey ? 16 : 80
    );

    return () => {
      clearTimeout(timer);
      burst?.stop();
    };
  }, [visible, replayKey, progress]);

  const animatedPieces = useMemo(
    () =>
      CONFETTI_PIECES.map((piece) => {
        const start = Math.max(0.01, piece.delay);
        const appear = Number((start + 0.04).toFixed(3));
        const mid = Number(Math.min(0.62, start + 0.32).toFixed(3));
        const fadeOutStart = 0.8;
        const endY =
          piece.origin === 'top'
            ? Math.max(piece.dyEnd, Math.round(safeHeight * 0.88))
            : piece.dyEnd;
        const rotateOutputRange =
          piece.shape === 'star'
            ? ['45deg', '45deg', `${45 + piece.rotateDeg}deg`]
            : ['0deg', '0deg', `${piece.rotateDeg}deg`];

        return {
          piece,
          boxStyle: getPieceBoxStyle(piece),
          translateX: progress.interpolate({
            inputRange: [0, start, mid, 1],
            outputRange: [0, 0, piece.dx * 0.65, piece.dx],
          }),
          translateY: progress.interpolate({
            inputRange: [0, start, mid, 1],
            outputRange: [0, 0, piece.dyPeak, endY],
          }),
          rotate: progress.interpolate({
            inputRange: [0, start, 1],
            outputRange: rotateOutputRange,
          }),
          scale: progress.interpolate({
            inputRange: [0, start, appear, mid, 1],
            outputRange: [0.25, 0.25, 1.15, 1, 0.8],
          }),
          opacity: progress.interpolate({
            inputRange: [0, start, appear, fadeOutStart, 1],
            outputRange: [0, 0, 1, 0.95, 0],
          }),
        };
      }),
    [progress, safeHeight]
  );

  if (!visible) {
    return null;
  }

  return (
    <View
      testID="troubleshoot-confetti"
      collapsable={false}
      style={[StyleSheet.absoluteFill, styles.container]}
      pointerEvents="none"
      accessible={false}
    >
      {animatedPieces.map(
        ({ piece, boxStyle, translateX, translateY, rotate, scale, opacity }) => {
          const anchorStyle =
            piece.origin === 'center'
              ? { left: Math.round(safeWidth * 0.5), top: Math.round(safeHeight * 0.28) }
              : piece.origin === 'left'
              ? { left: 10, top: Math.round(safeHeight * 0.62) }
              : piece.origin === 'right'
              ? {
                  left: Math.max(10, Math.round(safeWidth - 24)),
                  top: Math.round(safeHeight * 0.62),
                }
              : {
                  left: Math.round(safeWidth * (piece.originXFraction ?? 0.5)),
                  top: 12,
                };

          return (
            <Animated.View
              key={piece.id}
              pointerEvents="none"
              style={[
                styles.pieceWrapper,
                anchorStyle,
                boxStyle,
                {
                  backgroundColor: piece.color,
                  opacity,
                  transform: [{ translateX }, { translateY }, { rotate }, { scale }],
                },
              ]}
            />
          );
        }
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 100,
    elevation: 100,
    backgroundColor: 'transparent',
  },
  pieceWrapper: {
    position: 'absolute',
  },
});
