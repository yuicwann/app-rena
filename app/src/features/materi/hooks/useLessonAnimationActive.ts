import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useNavigation } from 'expo-router';
import type { NativeStackNavigationProp } from 'expo-router/native-stack';

export function useLessonAnimationActive() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, undefined>>>();
  const [active, setActive] = useState(() => AppState.currentState === 'active');

  useEffect(() => {
    let transitioning = false;
    let foreground = AppState.currentState === 'active';
    const update = () => setActive(navigation.isFocused() && foreground && !transitioning);
    const unsubscribeFocus = navigation.addListener('focus', update);
    const unsubscribeBlur = navigation.addListener('blur', () => setActive(false));
    const unsubscribeStart = navigation.addListener('transitionStart', () => {
      transitioning = true;
      update();
    });
    const unsubscribeEnd = navigation.addListener('transitionEnd', () => {
      transitioning = false;
      update();
    });
    const subscription = AppState.addEventListener('change', (state) => {
      foreground = state === 'active';
      update();
    });
    update();

    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
      unsubscribeStart();
      unsubscribeEnd();
      subscription.remove();
    };
  }, [navigation]);

  return active;
}
