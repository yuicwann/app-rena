import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  StyleProp,
  View,
} from 'react-native';
import { tokens } from '@/shared/theme/tokens';

const DEFAULT_HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 } as const;
const DEFAULT_PRESS_RETENTION_OFFSET = {
  top: 80,
  bottom: 80,
  left: 60,
  right: 60,
} as const;

export interface DuoButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'green' | 'white' | 'blue' | 'accent' | 'outline' | 'danger';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  cancelable?: boolean;
  blockNativeResponder?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
}

export function DuoButton({
  label,
  onPress,
  variant = 'green',
  size = 'large',
  disabled = false,
  loading = false,
  cancelable,
  blockNativeResponder,
  style,
  textStyle,
  icon,
  accessibilityLabel,
}: DuoButtonProps) {
  const isInteractive = !disabled && !loading;

  return (
    <Pressable
      onPress={isInteractive ? onPress : undefined}
      disabled={!isInteractive}
      hitSlop={DEFAULT_HIT_SLOP}
      pressRetentionOffset={DEFAULT_PRESS_RETENTION_OFFSET}
      cancelable={cancelable}
      blockNativeResponder={blockNativeResponder}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        styles[size],
        pressed && isInteractive && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {({ pressed }) =>
        loading ? (
          <ActivityIndicator
            color={
              variant === 'white' || variant === 'outline'
                ? '#2B6C00'
                : variant === 'accent'
                ? '#3A2E00'
                : '#FFFFFF'
            }
          />
        ) : (
          <View
            style={[
              styles.contentRow,
              pressed && isInteractive && styles.contentPressed,
            ]}
          >
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            <Text
              style={[
                styles.baseText,
                styles[`${variant}Text` as keyof typeof styles],
                styles[`${size}Text` as keyof typeof styles],
                disabled && styles.disabledText,
                textStyle,
              ]}
            >
              {label}
            </Text>
          </View>
        )
      }
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: tokens.radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacing.xs,
  },
  contentPressed: {
    transform: [{ translateY: 1 }],
  },
  iconContainer: {
    marginRight: 2,
  },
  // Variants
  green: {
    backgroundColor: tokens.colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: tokens.colors.primaryDark,
  },
  white: {
    backgroundColor: tokens.colors.surface,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: tokens.colors.borderDark,
  },
  blue: {
    backgroundColor: tokens.colors.secondary,
    borderBottomWidth: 4,
    borderBottomColor: tokens.colors.secondaryDark,
  },
  accent: {
    backgroundColor: tokens.colors.accent,
    borderBottomWidth: 4,
    borderBottomColor: tokens.colors.accentDark,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: tokens.colors.primary,
    borderBottomWidth: 2,
  },
  danger: {
    backgroundColor: tokens.colors.error,
    borderBottomWidth: 4,
    borderBottomColor: '#8E1313',
  },
  // Sizes
  small: {
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: tokens.spacing.md,
  },
  medium: {
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: tokens.spacing.lg,
  },
  large: {
    minHeight: 50,
    paddingVertical: 12,
    paddingHorizontal: tokens.spacing.xl,
  },
  // Press States
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    backgroundColor: '#E5E7EB',
    borderColor: '#D1D5DB',
    borderBottomWidth: 2,
  },
  // Typography
  baseText: {
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  greenText: {
    color: '#FFFFFF',
  },
  whiteText: {
    color: tokens.colors.textSecondary,
  },
  blueText: {
    color: '#FFFFFF',
  },
  accentText: {
    color: '#3A2E00',
  },
  outlineText: {
    color: '#2B6C00',
  },
  dangerText: {
    color: '#FFFFFF',
  },
  smallText: {
    fontSize: tokens.typography.caption.fontSize,
  },
  mediumText: {
    fontSize: tokens.typography.bodySmall.fontSize,
  },
  largeText: {
    fontSize: tokens.typography.body.fontSize,
  },
  disabledText: {
    color: tokens.colors.textMuted,
  },
});
