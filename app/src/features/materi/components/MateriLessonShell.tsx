import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from './lessonStyles';

const TOTAL_STEPS = 5;
const BOTTOM_THRESHOLD = 32;

export interface MateriLessonShellProps {
  step: 1 | 2 | 3 | 4 | 5;
  breadcrumb: string;
  mainTitle?: string;
  scrollRef?: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  contentStyle?: StyleProp<ViewStyle>;
  prevLabel: string;
  prevAccessibilityLabel: string;
  onPrev: () => void;
  nextLabel: string;
  nextAccessibilityLabel: string;
  onNext: () => void;
  nextIconName?: 'arrow-forward' | 'checkmark';
  isSubmitting?: boolean;
  submittingLabel?: string;
  footerError?: string;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
  children: React.ReactNode;
}

export function MateriLessonShell({
  step,
  breadcrumb,
  mainTitle = 'Teori Penerima Radio',
  scrollRef,
  contentStyle,
  prevLabel,
  prevAccessibilityLabel,
  onPrev,
  nextLabel,
  nextAccessibilityLabel,
  onNext,
  nextIconName = 'arrow-forward',
  isSubmitting = false,
  submittingLabel,
  footerError,
  keyboardShouldPersistTaps,
  children,
}: MateriLessonShellProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [hasReachedBottom, setHasReachedBottom] = useState(false);
  const layoutHeightRef = useRef(0);
  const contentHeightRef = useRef(0);
  const scrollOffsetYRef = useRef(0);
  const bottomPadding =
    Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 8) + 12;

  const evaluateBottomReached = useCallback(() => {
    if (
      layoutHeightRef.current <= 0 ||
      contentHeightRef.current <= 0
    ) {
      return;
    }
    if (
      scrollOffsetYRef.current + layoutHeightRef.current >=
      contentHeightRef.current - BOTTOM_THRESHOLD
    ) {
      setHasReachedBottom(true);
    }
  }, []);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      layoutHeightRef.current = event.nativeEvent.layout.height;
      evaluateBottomReached();
    },
    [evaluateBottomReached]
  );

  const handleContentSizeChange = useCallback(
    (_width: number, height: number) => {
      contentHeightRef.current = height;
      evaluateBottomReached();
    },
    [evaluateBottomReached]
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
      scrollOffsetYRef.current = contentOffset.y;
      if (layoutMeasurement?.height > 0) {
        layoutHeightRef.current = layoutMeasurement.height;
      }
      if (contentSize?.height > 0) {
        contentHeightRef.current = contentSize.height;
      }
      evaluateBottomReached();
    },
    [evaluateBottomReached]
  );

  const isScrollLocked = !hasReachedBottom;
  const isNextDisabled = isSubmitting || isScrollLocked;
  const nextContentColor = isScrollLocked && !isSubmitting ? '#475569' : '#ffffff';

  return (
    <SafeAreaView style={lessonStyles.safeArea} edges={['top']}>
      <View style={lessonStyles.topAppBar}>
        <View style={lessonStyles.topRow}>
          <Pressable
            onPress={() => router.dismissTo('/(tabs)/materi')}
            style={({ pressed }) => [
              lessonStyles.backButton,
              pressed && lessonStyles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Keluar ke Daftar Modul"
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color={tokens.colors.text}
              accessible={false}
            />
          </Pressable>
          <View style={lessonStyles.headerTitleCol}>
            <Text style={lessonStyles.breadcrumb}>{breadcrumb}</Text>
            <Text style={lessonStyles.mainTitle}>{mainTitle}</Text>
          </View>
        </View>

        <View style={lessonStyles.segmentedBar}>
          {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
            <View
              key={idx}
              style={[
                lessonStyles.segment,
                idx < step && lessonStyles.segmentActive,
              ]}
            />
          ))}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        testID="materi-lesson-scroll"
        style={lessonStyles.scrollView}
        contentContainerStyle={[lessonStyles.content, contentStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        scrollEventThrottle={16}
        onLayout={handleLayout}
        onContentSizeChange={handleContentSizeChange}
        onScroll={handleScroll}
      >
        {children}
      </ScrollView>

      <View
        style={[
          lessonStyles.bottomControlBar,
          { paddingBottom: bottomPadding },
        ]}
      >
        {!!footerError ? (
          <View style={styles.footerNotice} accessibilityLiveRegion="polite">
            <Text color={tokens.colors.error} style={styles.errorText}>
              {footerError}
            </Text>
          </View>
        ) : (
          isScrollLocked && (
            <View style={styles.scrollHintRow}>
              <Ionicons
                name="arrow-down-circle-outline"
                size={15}
                color="#526049"
                accessible={false}
              />
              <Text style={styles.scrollHintText}>
                Gulir ke bawah untuk melanjutkan
              </Text>
            </View>
          )
        )}

        <View style={lessonStyles.bottomControlContent}>
          <Pressable
            onPress={onPrev}
            style={({ pressed }) => [
              lessonStyles.prevButton,
              pressed && lessonStyles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={prevAccessibilityLabel}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={tokens.colors.textSecondary}
              accessible={false}
            />
            <Text style={lessonStyles.prevButtonText}>{prevLabel}</Text>
          </Pressable>

          <Pressable
            onPress={onNext}
            disabled={isNextDisabled}
            style={({ pressed }) => [
              lessonStyles.nextStepButton,
              isScrollLocked && styles.nextStepButtonLocked,
              isSubmitting && lessonStyles.buttonDisabled,
              pressed && !isNextDisabled && lessonStyles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={nextAccessibilityLabel}
            accessibilityState={{ disabled: isNextDisabled, busy: isSubmitting }}
          >
            {isSubmitting ? (
              submittingLabel ? (
                <>
                  <ActivityIndicator color="#ffffff" />
                  <Text style={lessonStyles.nextStepButtonText}>
                    {submittingLabel}
                  </Text>
                </>
              ) : (
                <ActivityIndicator color="#ffffff" />
              )
            ) : (
              <>
                {nextIconName === 'checkmark' && (
                  <Ionicons
                    name="checkmark"
                    size={22}
                    color={nextContentColor}
                    accessible={false}
                  />
                )}
                <Text
                  style={[
                    lessonStyles.nextStepButtonText,
                    isScrollLocked && styles.nextStepButtonTextLocked,
                  ]}
                >
                  {nextLabel}
                </Text>
                {nextIconName === 'arrow-forward' && (
                  <Ionicons
                    name="arrow-forward"
                    size={24}
                    color={nextContentColor}
                    accessible={false}
                  />
                )}
              </>
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  footerNotice: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingBottom: 12,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
  },
  scrollHintRow: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingBottom: 8,
  },
  scrollHintText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: '#526049',
  },
  nextStepButtonLocked: {
    backgroundColor: '#E2E8F0',
    borderBottomColor: '#CBD5E1',
  },
  nextStepButtonTextLocked: {
    color: '#475569',
  },
});
