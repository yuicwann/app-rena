import { useCallback, useEffect, useRef } from 'react';
import { Image, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useSettingsStore } from '@/store/settingsStore';

const WRONG_BUZZER_SFX = require('@/assets/sfx/freesound_community-wrong-buzzer-6268.mp3');
const CORRECT_CHIME_SFX = require('@/assets/sfx/dragon-studio-correct-472358.mp3');

function resolveNativeFallbackUri(sourceModule: number | string): string | null {
  try {
    if (
      Platform.OS !== 'web' &&
      typeof sourceModule === 'number' &&
      typeof Image?.resolveAssetSource === 'function'
    ) {
      return Image.resolveAssetSource(sourceModule)?.uri ?? null;
    }
  } catch {
    // Ignore asset resolution errors in test or unsupported environments
  }
  return null;
}

async function downloadAssetUri(
  asset: Asset,
  sourceModule: number | string
): Promise<string | null> {
  try {
    const downloaded = await asset.downloadAsync();
    return downloaded.localUri ?? downloaded.uri ?? null;
  } catch {
    return resolveNativeFallbackUri(sourceModule);
  }
}

function useSfxPlayer(sourceModule: number | string) {
  const player = useAudioPlayer(sourceModule);
  const readyUriRef = useRef<string | null>(null);
  const loadPromiseRef = useRef<Promise<string | null> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    readyUriRef.current = null;
    loadPromiseRef.current = null;
    let cancelled = false;

    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    }).catch(() => undefined);

    if (Platform.OS === 'web') {
      return () => {
        cancelled = true;
        isMountedRef.current = false;
      };
    }

    let asset: Asset | null = null;
    try {
      asset = Asset.fromModule(sourceModule);
    } catch {
      asset = null;
    }

    if (asset?.localUri) {
      readyUriRef.current = asset.localUri;
      try {
        // Pass { uri } without assetId so expo-audio does not overwrite it with asset.uri.
        player.replace({ uri: asset.localUri });
      } catch {
        // Ignore playback setup errors on unsupported environments
      }
    } else if (asset) {
      loadPromiseRef.current = downloadAssetUri(asset, sourceModule)
        .then((uri) => {
          if (cancelled || !uri) return null;
          readyUriRef.current = uri;
          try {
            player.replace({ uri });
          } catch {
            // Ignore playback setup errors on unsupported environments
          }
          return uri;
        })
        .catch(() => null);
    } else {
      readyUriRef.current = resolveNativeFallbackUri(sourceModule);
    }

    return () => {
      cancelled = true;
      isMountedRef.current = false;
    };
  }, [player, sourceModule]);

  const playFromStart = useCallback(() => {
    if (!isMountedRef.current) return;
    try {
      const needsSeek = player.playing || (player.currentTime ?? 0) > 0;
      if (Platform.OS === 'web' || !needsSeek) {
        if (needsSeek) {
          void Promise.resolve(player.seekTo(0)).catch(() => undefined);
        }
        player.play();
        return;
      }
      void Promise.resolve(player.seekTo(0))
        .catch(() => undefined)
        .finally(() => {
          if (!isMountedRef.current) return;
          try {
            player.play();
          } catch {
            // Ignore playback errors on unsupported environments
          }
        });
    } catch {
      // Ignore playback errors on unsupported environments
    }
  }, [player]);

  return useCallback(() => {
    if (useSettingsStore.getState().sound === false) return;
    if (Platform.OS !== 'web' && !readyUriRef.current && loadPromiseRef.current) {
      void loadPromiseRef.current
        .then((uri) => {
          if (!isMountedRef.current) return;
          if (uri && !readyUriRef.current) {
            readyUriRef.current = uri;
            player.replace({ uri });
          }
          playFromStart();
        })
        .catch(() => {
          playFromStart();
        });
      return;
    }
    playFromStart();
  }, [playFromStart, player]);
}

/**
 * Returns a callback that plays the wrong-answer buzzer SFX when sound is enabled.
 */
export function useWrongAnswerSfx() {
  return useSfxPlayer(WRONG_BUZZER_SFX);
}

/**
 * Returns a callback that plays the correct-answer chime SFX when sound is enabled.
 */
export function useCorrectAnswerSfx() {
  return useSfxPlayer(CORRECT_CHIME_SFX);
}
