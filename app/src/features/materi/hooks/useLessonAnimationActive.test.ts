import { act, renderHook } from '@testing-library/react-native';
import { AppState, AppStateStatus } from 'react-native';
import { useLessonAnimationActive } from './useLessonAnimationActive';

const mockListeners = new Map<string, () => void>();
let mockFocused = true;
const mockNavigation = {
  isFocused: () => mockFocused,
  addListener: (event: string, callback: () => void) => {
    mockListeners.set(event, callback);
    return () => mockListeners.delete(event);
  },
};

jest.mock('expo-router', () => ({ useNavigation: () => mockNavigation }));

let changeAppState: (state: AppStateStatus) => void;
const removeAppListener = jest.fn();
const originalAppState = AppState.currentState;

beforeEach(() => {
  mockFocused = true;
  mockListeners.clear();
  removeAppListener.mockClear();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    changeAppState = listener;
    return { remove: removeAppListener };
  });
});

afterEach(() => {
  AppState.currentState = originalAppState;
  jest.restoreAllMocks();
});

it('pauses during transitions and while hidden, then resumes on return', async () => {
  const { result, unmount } = await renderHook(useLessonAnimationActive);
  expect(result.current).toBe(true);
  await act(() => mockListeners.get('transitionStart')!());
  expect(result.current).toBe(false);
  await act(() => mockListeners.get('transitionEnd')!());
  expect(result.current).toBe(true);

  await act(() => {
    mockFocused = false;
    mockListeners.get('blur')!();
  });
  expect(result.current).toBe(false);
  await act(() => mockListeners.get('transitionEnd')!());
  expect(result.current).toBe(false);
  await act(() => {
    mockFocused = true;
    mockListeners.get('focus')!();
  });
  expect(result.current).toBe(true);
  await unmount();
  expect(mockListeners.size).toBe(0);
  expect(removeAppListener).toHaveBeenCalledTimes(1);
});

it('stays paused in background even if a transition ends', async () => {
  const { result } = await renderHook(useLessonAnimationActive);
  await act(() => changeAppState('background'));
  expect(result.current).toBe(false);
  await act(() => mockListeners.get('transitionEnd')!());
  expect(result.current).toBe(false);
  await act(() => changeAppState('active'));
  expect(result.current).toBe(true);
});
