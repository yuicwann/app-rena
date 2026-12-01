import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { DuoCard } from '@/shared/ui/DuoCard';
import { DuoButton } from '@/shared/ui/DuoButton';
import { DuoBadge } from '@/shared/ui/DuoBadge';
import { RADIO_BLOCKS, RadioBlockId } from '@/shared/ui/RadioBlockDiagram';
import { useCorrectAnswerSfx, useWrongAnswerSfx } from '@/shared/lib/useWrongAnswerSfx';
import { exitToModuleList as exitToModulesTab } from '@/shared/lib/navigation';
import { useProgressStore } from '@/store/progressStore';
import { useAuthStore } from '@/store/authStore';
import { TroubleshootCase, TroubleshootContentSchema } from '@/shared/content/schema';
import troubleshootContent from '@/content/troubleshoot.json';
import { TroubleshootRadioStage } from './components/TroubleshootRadioStage';
import { TroubleshootRiveMascot } from './components/TroubleshootRiveMascot';
import {
  TroubleshootBlockGrid,
  TroubleshootPhase,
} from './components/TroubleshootBlockGrid';
import { TroubleshootSummaryCard } from './components/TroubleshootSummaryCard';
import { TroubleshootConfettiLottie } from './components/TroubleshootConfettiLottie';
import { TroubleshootProbeModal } from './components/TroubleshootProbeModal';
import {
  getComparisonSummary,
  getMascotDialogue,
  isAbnormalStatus,
  triggerTroubleshootHaptic,
} from './troubleshootHelpers';

const parsed = TroubleshootContentSchema.safeParse(troubleshootContent);
const cases = parsed.success ? parsed.data.cases : [];
const MAX_LAB_HEARTS = 3;
const MIN_MEASUREMENTS = 2;

export function TroubleshootListScreen() {
  const userId = useAuthStore((state) => state.user?.id);
  return <TroubleshootSession key={userId || 'guest'} />;
}

function TroubleshootSession() {
  const router = useRouter();
  const auth = useAuthStore();
  const progress = useProgressStore();
  const [current, setCurrent] = useState<TroubleshootCase | null>(null);
  const [phase, setPhase] = useState<TroubleshootPhase>('measure');
  const [activeProbe, setActiveProbe] = useState<RadioBlockId | null>(null);
  const [probeModalOpen, setProbeModalOpen] = useState(false);
  const [suspect, setSuspect] = useState<RadioBlockId | null>(null);
  const [probedInDiagnose, setProbedInDiagnose] = useState<RadioBlockId | null>(null);
  const [measured, setMeasured] = useState<RadioBlockId[]>([]);
  const [wrongBlocks, setWrongBlocks] = useState<RadioBlockId[]>([]);
  const [wrong, setWrong] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [solved, setSolved] = useState(false);
  const [hintCount, setHintCount] = useState(0);
  const [hearts, setHearts] = useState(MAX_LAB_HEARTS);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [solvedInSession, setSolvedInSession] = useState<string[]>([]);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [confettiReplayKey, setConfettiReplayKey] = useState(0);
  const resolved = useRef(false);
  const submittingRef = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { height: windowHeight } = useWindowDimensions();
  const isCompactViewport = windowHeight < 700;
  const modalBunnySize = isCompactViewport ? 76 : 88;
  const useNativeDriver = Platform.OS !== 'web';
  const isTestEnv = process.env.JEST_WORKER_ID !== undefined;
  const [modalBackdropOpacity] = useState(() => new Animated.Value(1));
  const [errorBunnyScale] = useState(() => new Animated.Value(1));
  const [errorBunnyTranslateY] = useState(() => new Animated.Value(0));
  const [errorBunnyShake] = useState(() => new Animated.Value(0));
  const [modalOpacity] = useState(() => new Animated.Value(1));
  const [modalScale] = useState(() => new Animated.Value(0.95));
  const [modalTranslateY] = useState(() => new Animated.Value(8));
  const [errorCardReady, setErrorCardReady] = useState(isTestEnv);
  const [heartBreakScale] = useState(() => new Animated.Value(1));
  const [heartBreakShake] = useState(() => new Animated.Value(0));
  const [heartBreakOpacity] = useState(() => new Animated.Value(1));
  const [minusOneProgress] = useState(() => new Animated.Value(0));
  const [successBackdropOpacity] = useState(() => new Animated.Value(1));
  const [successBunnyScale] = useState(() => new Animated.Value(1));
  const [successBunnyTranslateY] = useState(() => new Animated.Value(0));
  const [successBunnyWiggle] = useState(() => new Animated.Value(0));
  const [successOpacity] = useState(() => new Animated.Value(1));
  const [successScale] = useState(() => new Animated.Value(0.95));
  const [successTranslateY] = useState(() => new Animated.Value(8));
  const [successCardReady, setSuccessCardReady] = useState(isTestEnv);
  const [starPopScale] = useState(() => new Animated.Value(0.5));
  const playWrongSfx = useWrongAnswerSfx();
  const playCorrectSfx = useCorrectAnswerSfx();
  const isErrorModalOpen = !!feedback && !solved;
  const isSuccessModalOpen = !!current && solved && !summaryOpen;

  const {
    heartBreakRotate,
    minusOneTranslateY,
    minusOneOpacity,
    errorBunnyRotate,
    successBunnyRotate,
  } = useMemo(
    () => ({
      heartBreakRotate: heartBreakShake.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: ['-16deg', '0deg', '16deg'],
      }),
      minusOneTranslateY: minusOneProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [4, -14],
      }),
      minusOneOpacity: minusOneProgress.interpolate({
        inputRange: [0, 0.2, 0.75, 1],
        outputRange: [0, 1, 1, 0],
      }),
      errorBunnyRotate: errorBunnyShake.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: ['-10deg', '0deg', '10deg'],
      }),
      successBunnyRotate: successBunnyWiggle.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: ['-10deg', '0deg', '10deg'],
      }),
    }),
    [heartBreakShake, minusOneProgress, errorBunnyShake, successBunnyWiggle]
  );

  useEffect(() => {
    if (!isErrorModalOpen) return;
    if (isTestEnv) {
      modalBackdropOpacity.setValue(1);
      errorBunnyScale.setValue(1);
      errorBunnyTranslateY.setValue(0);
      errorBunnyShake.setValue(0);
      modalOpacity.setValue(1);
      modalScale.setValue(1);
      modalTranslateY.setValue(0);
      heartBreakScale.setValue(0.88);
      heartBreakShake.setValue(0);
      heartBreakOpacity.setValue(0.45);
      minusOneProgress.setValue(1);
      return;
    }

    modalBackdropOpacity.stopAnimation();
    errorBunnyScale.stopAnimation();
    errorBunnyTranslateY.stopAnimation();
    errorBunnyShake.stopAnimation();
    modalOpacity.stopAnimation();
    modalScale.stopAnimation();
    modalTranslateY.stopAnimation();
    heartBreakScale.stopAnimation();
    heartBreakShake.stopAnimation();
    heartBreakOpacity.stopAnimation();
    minusOneProgress.stopAnimation();

    const startTranslateY = isCompactViewport ? 115 : 135;
    const slumpTranslateY = isCompactViewport ? 123 : 145;

    modalBackdropOpacity.setValue(0);
    errorBunnyScale.setValue(0.4);
    errorBunnyTranslateY.setValue(startTranslateY);
    errorBunnyShake.setValue(0);
    modalOpacity.setValue(0);
    modalScale.setValue(0.9);
    modalTranslateY.setValue(28);
    heartBreakScale.setValue(1);
    heartBreakShake.setValue(0);
    heartBreakOpacity.setValue(1);
    minusOneProgress.setValue(0);

    let cancelled = false;
    let stage2: Animated.CompositeAnimation | null = null;

    const stage1 = Animated.parallel([
      Animated.timing(modalBackdropOpacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver,
      }),
      Animated.sequence([
        Animated.timing(errorBunnyScale, {
          toValue: 1.9,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver,
        }),
        Animated.timing(errorBunnyScale, {
          toValue: 1.78,
          duration: 160,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
      ]),
      Animated.sequence([
        Animated.delay(200),
        Animated.timing(errorBunnyTranslateY, {
          toValue: slumpTranslateY,
          duration: 220,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
      ]),
      Animated.sequence([
        Animated.delay(160),
        Animated.timing(errorBunnyShake, {
          toValue: -0.9,
          duration: 85,
          useNativeDriver,
        }),
        Animated.timing(errorBunnyShake, {
          toValue: 0.8,
          duration: 95,
          useNativeDriver,
        }),
        Animated.timing(errorBunnyShake, {
          toValue: -0.5,
          duration: 85,
          useNativeDriver,
        }),
        Animated.timing(errorBunnyShake, {
          toValue: 0.3,
          duration: 80,
          useNativeDriver,
        }),
        Animated.timing(errorBunnyShake, {
          toValue: 0,
          duration: 80,
          useNativeDriver,
        }),
      ]),
    ]);

    stage1.start(({ finished }) => {
      if (cancelled || !finished) return;
      setErrorCardReady(true);
      stage2 = Animated.parallel([
        Animated.spring(errorBunnyScale, {
          toValue: 1,
          damping: 18,
          stiffness: 210,
          mass: 0.8,
          useNativeDriver,
        }),
        Animated.spring(errorBunnyTranslateY, {
          toValue: 0,
          damping: 18,
          stiffness: 210,
          mass: 0.8,
          useNativeDriver,
        }),
        Animated.timing(modalOpacity, {
          toValue: 1,
          duration: 250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver,
        }),
        Animated.spring(modalScale, {
          toValue: 1,
          damping: 20,
          stiffness: 260,
          mass: 0.75,
          useNativeDriver,
        }),
        Animated.spring(modalTranslateY, {
          toValue: 0,
          damping: 20,
          stiffness: 260,
          mass: 0.75,
          useNativeDriver,
        }),
        Animated.sequence([
          Animated.delay(100),
          Animated.timing(heartBreakScale, {
            toValue: 1.35,
            duration: 150,
            easing: Easing.out(Easing.quad),
            useNativeDriver,
          }),
          Animated.timing(heartBreakScale, {
            toValue: 1.15,
            duration: 180,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver,
          }),
          Animated.spring(heartBreakScale, {
            toValue: 0.88,
            damping: 14,
            stiffness: 200,
            useNativeDriver,
          }),
        ]),
        Animated.sequence([
          Animated.delay(100),
          Animated.timing(heartBreakShake, {
            toValue: -1,
            duration: 70,
            useNativeDriver,
          }),
          Animated.timing(heartBreakShake, {
            toValue: 1,
            duration: 70,
            useNativeDriver,
          }),
          Animated.timing(heartBreakShake, {
            toValue: -0.7,
            duration: 70,
            useNativeDriver,
          }),
          Animated.timing(heartBreakShake, {
            toValue: 0.7,
            duration: 70,
            useNativeDriver,
          }),
          Animated.timing(heartBreakShake, {
            toValue: 0,
            duration: 70,
            useNativeDriver,
          }),
        ]),
        Animated.sequence([
          Animated.delay(360),
          Animated.timing(heartBreakOpacity, {
            toValue: 0.45,
            duration: 240,
            useNativeDriver,
          }),
        ]),
        Animated.sequence([
          Animated.delay(100),
          Animated.timing(minusOneProgress, {
            toValue: 1,
            duration: 620,
            easing: Easing.out(Easing.cubic),
            useNativeDriver,
          }),
        ]),
      ]);
      stage2.start();
    });

    return () => {
      cancelled = true;
      stage1.stop();
      stage2?.stop();
    };
  }, [
    isErrorModalOpen,
    isTestEnv,
    isCompactViewport,
    useNativeDriver,
    modalBackdropOpacity,
    errorBunnyScale,
    errorBunnyTranslateY,
    errorBunnyShake,
    modalOpacity,
    modalScale,
    modalTranslateY,
    heartBreakScale,
    heartBreakShake,
    heartBreakOpacity,
    minusOneProgress,
  ]);

  useEffect(() => {
    if (!isSuccessModalOpen) return;
    if (isTestEnv) {
      successBackdropOpacity.setValue(1);
      successBunnyScale.setValue(1);
      successBunnyTranslateY.setValue(0);
      successBunnyWiggle.setValue(0);
      successOpacity.setValue(1);
      successScale.setValue(1);
      successTranslateY.setValue(0);
      starPopScale.setValue(1);
      return;
    }

    successBackdropOpacity.stopAnimation();
    successBunnyScale.stopAnimation();
    successBunnyTranslateY.stopAnimation();
    successBunnyWiggle.stopAnimation();
    successOpacity.stopAnimation();
    successScale.stopAnimation();
    successTranslateY.stopAnimation();
    starPopScale.stopAnimation();

    const startTranslateY = isCompactViewport ? 145 : 175;

    successBackdropOpacity.setValue(0);
    successBunnyScale.setValue(0.35);
    successBunnyTranslateY.setValue(startTranslateY);
    successBunnyWiggle.setValue(0);
    successOpacity.setValue(0);
    successScale.setValue(0.9);
    successTranslateY.setValue(28);
    starPopScale.setValue(0.4);

    let cancelled = false;
    let stage2: Animated.CompositeAnimation | null = null;

    const stage1 = Animated.parallel([
      Animated.timing(successBackdropOpacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver,
      }),
      Animated.sequence([
        Animated.timing(successBunnyScale, {
          toValue: 2.02,
          duration: 190,
          easing: Easing.out(Easing.cubic),
          useNativeDriver,
        }),
        Animated.timing(successBunnyScale, {
          toValue: 1.86,
          duration: 110,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(successBunnyScale, {
          toValue: 1.94,
          duration: 150,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(successBunnyScale, {
          toValue: 1.86,
          duration: 150,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
      ]),
      Animated.sequence([
        Animated.delay(150),
        Animated.timing(successBunnyWiggle, {
          toValue: -1,
          duration: 100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(successBunnyWiggle, {
          toValue: 1,
          duration: 120,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(successBunnyWiggle, {
          toValue: -0.6,
          duration: 105,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(successBunnyWiggle, {
          toValue: 0,
          duration: 105,
          easing: Easing.out(Easing.quad),
          useNativeDriver,
        }),
      ]),
    ]);

    stage1.start(({ finished }) => {
      if (cancelled || !finished) return;
      setSuccessCardReady(true);
      stage2 = Animated.parallel([
        Animated.spring(successBunnyScale, {
          toValue: 1,
          damping: 18,
          stiffness: 210,
          mass: 0.8,
          useNativeDriver,
        }),
        Animated.spring(successBunnyTranslateY, {
          toValue: 0,
          damping: 18,
          stiffness: 210,
          mass: 0.8,
          useNativeDriver,
        }),
        Animated.timing(successOpacity, {
          toValue: 1,
          duration: 250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver,
        }),
        Animated.spring(successScale, {
          toValue: 1,
          damping: 20,
          stiffness: 260,
          mass: 0.75,
          useNativeDriver,
        }),
        Animated.spring(successTranslateY, {
          toValue: 0,
          damping: 20,
          stiffness: 260,
          mass: 0.75,
          useNativeDriver,
        }),
        Animated.sequence([
          Animated.delay(120),
          Animated.timing(starPopScale, {
            toValue: 1.22,
            duration: 160,
            easing: Easing.out(Easing.quad),
            useNativeDriver,
          }),
          Animated.spring(starPopScale, {
            toValue: 1,
            damping: 14,
            stiffness: 210,
            useNativeDriver,
          }),
        ]),
      ]);
      stage2.start();
    });

    return () => {
      cancelled = true;
      stage1.stop();
      stage2?.stop();
    };
  }, [
    isSuccessModalOpen,
    isTestEnv,
    isCompactViewport,
    useNativeDriver,
    successBackdropOpacity,
    successBunnyScale,
    successBunnyTranslateY,
    successBunnyWiggle,
    successOpacity,
    successScale,
    successTranslateY,
    starPopScale,
  ]);

  const owned = !auth.isGuest && !!auth.user?.id && auth.user.id === progress.userId;
  const reading = activeProbe && current?.readings[activeProbe];
  const suspectBlock = RADIO_BLOCKS.find((block) => block.id === suspect);
  const caseIndex = current ? Math.max(0, cases.findIndex((item) => item.id === current.id)) : 0;
  const stars = Math.max(1, 3 - wrong) as 1 | 2 | 3;

  const isAmMode = current?.mode === 'AM';
  const measurableIds = useMemo(
    () =>
      RADIO_BLOCKS.map((block) => block.id).filter(
        (id) => !(id === 'LIM' && isAmMode)
      ),
    [isAmMode]
  );
  const activeMeasured = useMemo(
    () => measured.filter((id) => !(id === 'LIM' && isAmMode)),
    [measured, isAmMode]
  );
  const selectableCandidates = useMemo(
    () => activeMeasured.filter((id) => !wrongBlocks.includes(id)),
    [activeMeasured, wrongBlocks]
  );
  const hasAbnormalMeasured = useMemo(
    () =>
      activeMeasured.some((id) => {
        const status = current?.readings[id]?.status;
        return !!status && isAbnormalStatus(status);
      }),
    [activeMeasured, current]
  );
  const canProceedToDiagnose =
    activeMeasured.length >= MIN_MEASUREMENTS && selectableCandidates.length >= 1;

  const mascotDialogue = useMemo(
    () =>
      getMascotDialogue({
        phase,
        activeProbe,
        suspect,
        measured,
        activeMeasuredCount: activeMeasured.length,
        minMeasurements: MIN_MEASUREMENTS,
        mode: current?.mode ?? 'FM',
        readings: current?.readings ?? {},
        solved,
        hasFeedback: !!feedback,
        probedInDiagnose,
      }),
    [
      phase,
      activeProbe,
      suspect,
      measured,
      activeMeasured.length,
      current,
      solved,
      feedback,
      probedInDiagnose,
    ]
  );

  const comparison = useMemo(() => {
    if (!current || !activeProbe) return null;
    return getComparisonSummary({
      activeProbe,
      mode: current.mode,
      measured,
      readings: current.readings,
    });
  }, [current, activeProbe, measured]);

  const solvedStoredCount = cases.filter(
    (item) => owned && !!progress.troubleshoot[item.id]?.solved
  ).length;

  const start = (item: TroubleshootCase, resetSession: boolean = true) => {
    if (resetSession) {
      setHearts(MAX_LAB_HEARTS);
      setTotalAttempts(0);
      setSolvedInSession([]);
    }
    setCurrent(item);
    setSummaryOpen(false);
    setPhase('measure');
    setActiveProbe(null);
    setProbeModalOpen(false);
    setSuspect(null);
    setProbedInDiagnose(null);
    setMeasured([]);
    setWrongBlocks([]);
    setWrong(0);
    setFeedback('');
    setSolved(false);
    setHintCount(0);
    setErrorCardReady(isTestEnv);
    setSuccessCardReady(isTestEnv);
    resolved.current = false;
    submittingRef.current = false;
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const handleBlockPress = useCallback(
    (id: RadioBlockId) => {
      if (solved || !current || hearts === 0 || !!feedback) return;
      submittingRef.current = false;
      if (phase === 'measure') {
        const status = current.readings[id]?.status;
        triggerTroubleshootHaptic(
          status && isAbnormalStatus(status) ? 'probeFault' : 'probeNormal'
        );
        setProbedInDiagnose(null);
        setActiveProbe(id);
        setMeasured((items) => (items.includes(id) ? items : [...items, id]));
        setProbeModalOpen(true);
        return;
      }
      const isBypassed = id === 'LIM' && current.mode === 'AM';
      if (isBypassed || wrongBlocks.includes(id)) {
        return;
      }
      if (!measured.includes(id)) {
        const status = current.readings[id]?.status;
        triggerTroubleshootHaptic(
          status && isAbnormalStatus(status) ? 'probeFault' : 'probeNormal'
        );
        setMeasured((items) => (items.includes(id) ? items : [...items, id]));
        setActiveProbe(id);
        setSuspect(null);
        setProbedInDiagnose(id);
        setProbeModalOpen(true);
        return;
      }
      triggerTroubleshootHaptic('select');
      setProbedInDiagnose(null);
      setSuspect(id);
      setActiveProbe(id);
      setProbeModalOpen(false);
    },
    [solved, current, hearts, feedback, phase, measured, wrongBlocks]
  );

  const handleProceedToDiagnose = useCallback(() => {
    if (!canProceedToDiagnose || solved || !!feedback || hearts === 0) return;
    submittingRef.current = false;
    triggerTroubleshootHaptic('step');
    setProbedInDiagnose(null);
    setSuspect(null);
    setProbeModalOpen(false);
    setPhase('diagnose');
  }, [canProceedToDiagnose, solved, feedback, hearts]);

  const handleBackToMeasure = useCallback(() => {
    if (solved || !!feedback || hearts === 0) return;
    submittingRef.current = false;
    triggerTroubleshootHaptic('step');
    setProbedInDiagnose(null);
    setSuspect(null);
    setPhase('measure');
  }, [solved, feedback, hearts]);

  const diagnose = useCallback(() => {
    if (
      !current ||
      phase !== 'diagnose' ||
      !suspect ||
      !canProceedToDiagnose ||
      !measured.includes(suspect) ||
      wrongBlocks.includes(suspect) ||
      (suspect === 'LIM' && current.mode === 'AM') ||
      resolved.current ||
      submittingRef.current ||
      !!feedback ||
      hearts === 0
    ) {
      return;
    }
    submittingRef.current = true;
    setProbeModalOpen(false);
    const caseId = current.id;
    const correct = suspect === current.culprit;
    const resultPayload = {
      solved: correct,
      stars: correct ? stars : (0 as const),
      measurements: measured.length,
      wrong: correct ? wrong : wrong + 1,
      suspectBlock: suspect,
    };

    setTotalAttempts((prev) => prev + 1);
    if (correct) {
      setSuccessCardReady(isTestEnv);
      triggerTroubleshootHaptic('success');
      playCorrectSfx();
      resolved.current = true;
      setSolvedInSession((prev) =>
        prev.includes(caseId) ? prev : [...prev, caseId]
      );
      setSolved(true);
      setFeedback('');
    } else {
      setErrorCardReady(isTestEnv);
      triggerTroubleshootHaptic('error');
      playWrongSfx();
      const nextHearts = Math.max(0, hearts - 1);
      setHearts(nextHearts);
      setWrong(wrong + 1);
      setWrongBlocks((prev) =>
        prev.includes(suspect) ? prev : [...prev, suspect]
      );
      setFeedback(
        current.explanation.wrongBlocksNote?.[suspect] ||
          current.hints[0] ||
          'Belum tepat. Bandingkan sinyal masuk dengan keluarannya; gangguan bisa berasal dari blok sebelumnya.'
      );
    }

    if (process.env.JEST_WORKER_ID !== undefined) {
      progress.recordTroubleshootResult(caseId, resultPayload);
    } else {
      setTimeout(() => {
        progress.recordTroubleshootResult(caseId, resultPayload);
      }, 0);
    }
  }, [
    current,
    phase,
    suspect,
    canProceedToDiagnose,
    measured,
    wrongBlocks,
    stars,
    wrong,
    feedback,
    hearts,
    isTestEnv,
    playCorrectSfx,
    playWrongSfx,
    progress,
  ]);

  const handleDismissFeedback = () => {
    submittingRef.current = false;
    setErrorCardReady(isTestEnv);
    if (hearts === 0) {
      setFeedback('');
      setSummaryOpen(true);
    } else {
      const hasUnmeasuredBlocks = measurableIds.some(
        (id) => !measured.includes(id)
      );
      setProbedInDiagnose(null);
      setSuspect(null);
      setActiveProbe(null);
      setProbeModalOpen(false);
      setFeedback('');
      setPhase(hasUnmeasuredBlocks ? 'measure' : 'diagnose');
    }
  };

  const progressRatio = current
    ? Math.min(
        100,
        Math.round(((caseIndex + (solved ? 1 : 0.25)) / Math.max(1, cases.length)) * 100)
      )
    : 0;
  const accuracy =
    totalAttempts > 0
      ? Math.min(100, Math.round((solvedInSession.length / totalAttempts) * 100))
      : 100;
  const firstUnsolved =
    cases.find((item) => !(owned && progress.troubleshoot[item.id]?.solved)) || cases[0];
  const allCasesSolved = cases.length > 0 && solvedStoredCount === cases.length;
  const listProgressPct =
    cases.length > 0 ? Math.round((solvedStoredCount / cases.length) * 100) : 0;
  const primaryStartTarget = allCasesSolved ? cases[0] : firstUnsolved;
  const primaryStartLabel = allCasesSolved
    ? 'Ulangi dari Kasus 1'
    : solvedStoredCount > 0 && firstUnsolved
    ? `Lanjut ke ${firstUnsolved.title}`
    : firstUnsolved
    ? `Mulai dari ${firstUnsolved.title}`
    : 'Mulai Praktikum';
  const exitToModuleList = () => exitToModulesTab(router);

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <View style={styles.topAppBar}>
        <View style={styles.topRow}>
          <Pressable
            onPress={exitToModuleList}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Keluar ke Daftar Modul"
          >
            <Ionicons name="arrow-back" size={20} color={tokens.colors.text} />
          </Pressable>
          <View style={styles.headerTitleCol}>
            <Text style={styles.breadcrumb}>Modul 1 / Tahap 3</Text>
            <Text style={styles.mainTitle}>Studi Kasus Troubleshooting Radio</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scroll}
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!current && !summaryOpen && (
          <>
            <View style={styles.introSection}>
              <Text style={styles.title}>Lab Troubleshooting Radio</Text>
              <Text style={styles.body}>
                Ukur sinyal tiap blok radio seperti teknisi SMK, lalu tentukan blok biang kerok kerusakannya.
              </Text>
            </View>

            {cases.length > 0 && (
              <View style={styles.progressBlock}>
                <View style={styles.progressHeaderRow}>
                  <Text style={styles.progressLabel}>Progres Praktikum</Text>
                  <Text style={styles.progressCount}>
                    {solvedStoredCount}/{cases.length} selesai
                  </Text>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[styles.progressFill, { width: `${listProgressPct}%` }]}
                  />
                </View>

                {primaryStartTarget && (
                  <DuoButton
                    label={primaryStartLabel}
                    variant="green"
                    size="medium"
                    icon={
                      <Ionicons
                        name={allCasesSolved ? 'refresh' : 'play'}
                        size={18}
                        color="#FFFFFF"
                      />
                    }
                    onPress={() => start(primaryStartTarget, true)}
                  />
                )}
              </View>
            )}

            <View style={styles.casesSection}>
              {cases.length > 0 && (
                <View style={styles.listSectionHeader}>
                  <Text style={styles.listSectionTitle}>Daftar Kasus</Text>
                  <Text style={styles.listSectionHint}>
                    Atau ketuk langsung kasus mana saja:
                  </Text>
                </View>
              )}

              <View style={styles.casesList}>
                {!cases.length && (
                  <DuoCard variant="default">
                    <Text style={styles.errorText}>
                      Kasus belum tersedia. Coba simulasi alur sinyal terlebih dahulu.
                    </Text>
                  </DuoCard>
                )}

                {cases.map((item, idx) => {
                  const caseProg = owned ? progress.troubleshoot[item.id] : undefined;
                  const isCaseSolved = !!caseProg?.solved;
                  const isNextCase = !isCaseSolved && firstUnsolved?.id === item.id;
                  const isAmCase = item.mode === 'AM';
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => start(item, true)}
                      accessibilityRole="button"
                      accessibilityLabel={`Mulai ${item.title}`}
                      style={({ pressed }) => [
                        styles.caseRow,
                        isNextCase && styles.caseRowNext,
                        isCaseSolved && styles.caseRowSolved,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View
                        style={[
                          styles.caseIndexBox,
                          isCaseSolved
                            ? styles.caseIndexBoxSolved
                            : isNextCase
                            ? styles.caseIndexBoxNext
                            : styles.caseIndexBoxDefault,
                        ]}
                      >
                        {isCaseSolved ? (
                          <Ionicons name="checkmark" size={20} color="#1E5000" />
                        ) : (
                          <Text
                            style={[
                              styles.caseIndexText,
                              isNextCase && styles.caseIndexTextNext,
                            ]}
                          >
                            {idx + 1}
                          </Text>
                        )}
                      </View>

                      <View style={styles.caseRowBody}>
                        <View style={styles.caseRowMeta}>
                          <Text style={styles.caseRowTitle}>{item.title}</Text>
                          <View
                            style={[
                              styles.modeTag,
                              isAmCase ? styles.modeTagAm : styles.modeTagFm,
                            ]}
                          >
                            <Text
                              style={[
                                styles.modeTagText,
                                isAmCase ? styles.modeTagTextAm : styles.modeTagTextFm,
                              ]}
                            >
                              Radio {item.mode}
                            </Text>
                          </View>

                          {isCaseSolved ? (
                            <View style={styles.caseStarTag}>
                              <Ionicons name="star" size={11} color="#1E5000" />
                              <Text style={styles.caseStarTagText}>
                                {caseProg!.bestStars}/3
                              </Text>
                            </View>
                          ) : (
                            isNextCase &&
                            solvedStoredCount > 0 && (
                              <View style={styles.caseNextTag}>
                                <Text style={styles.caseNextTagText}>Berikutnya</Text>
                              </View>
                            )
                          )}
                        </View>

                        <Text style={styles.caseRowSymptom}>{item.symptom}</Text>
                      </View>

                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={isNextCase ? '#2B6C00' : '#526049'}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </>
        )}

        {current && summaryOpen && (
          <TroubleshootSummaryCard
            outOfHearts={hearts === 0}
            hearts={hearts}
            maxHearts={MAX_LAB_HEARTS}
            accuracy={accuracy}
            solvedCount={solvedInSession.length}
            totalCases={cases.length}
            onEvaluate={() => router.push('/(tabs)/evaluasi')}
            onRestart={() => {
              if (cases[0]) start(cases[0], true);
            }}
            onBackToList={() => {
              setSummaryOpen(false);
              setCurrent(null);
              scroll.current?.scrollTo({ y: 0, animated: false });
            }}
          />
        )}

        {current && !summaryOpen && (
          <View style={styles.workspace}>
            <View style={styles.hudBar}>
              <Pressable
                onPress={() => {
                  setCurrent(null);
                  scroll.current?.scrollTo({ y: 0, animated: false });
                }}
                accessibilityRole="button"
                accessibilityLabel="Kembali ke Daftar Kasus"
                style={({ pressed }) => [styles.hudCloseBtn, pressed && styles.pressed]}
              >
                <Ionicons name="close" size={22} color="#526049" />
              </Pressable>

              <View style={styles.hudProgressTrack}>
                <View style={[styles.hudProgressFill, { width: `${progressRatio}%` }]} />
              </View>

              <View
                style={styles.hudHeartsPill}
                accessible
                accessibilityLabel={`Sisa darah ${hearts} dari ${MAX_LAB_HEARTS}`}
              >
                {Array.from({ length: MAX_LAB_HEARTS }).map((_, idx) => (
                  <Ionicons
                    key={idx}
                    name={idx < hearts ? 'heart' : 'heart-outline'}
                    size={15}
                    color="#BA1A1A"
                  />
                ))}
                <Text style={styles.hudHeartsText}>
                  {hearts}/{MAX_LAB_HEARTS}
                </Text>
              </View>
            </View>

            <View style={styles.caseHeaderRow}>
              <DuoBadge
                label={`KASUS ${caseIndex + 1} DARI ${cases.length} : RADIO ${current.mode}`}
                variant="amber"
              />
              {!solved && hintCount < current.hints.length && (
                <Pressable
                  onPress={() => setHintCount(hintCount + 1)}
                  accessibilityRole="button"
                  accessibilityLabel="Lihat petunjuk"
                  style={({ pressed }) => [styles.hintChip, pressed && styles.pressed]}
                >
                  <Ionicons name="bulb-outline" size={15} color="#755B00" />
                  <Text style={styles.hintChipText}>
                    Petunjuk ({hintCount}/{current.hints.length})
                  </Text>
                </Pressable>
              )}
            </View>

            <TroubleshootRadioStage
              current={current}
              selected={activeProbe}
              reading={reading || undefined}
              solved={solved}
              mascotMood={solved ? 'happy' : feedback ? 'oops' : 'thinking'}
              paused={isErrorModalOpen || isSuccessModalOpen || probeModalOpen || solved}
              phase={phase}
              measured={measured}
              suspect={suspect}
              wrongBlocks={wrongBlocks}
              dialogue={mascotDialogue}
            />

            <TroubleshootProbeModal
              visible={probeModalOpen && !!reading && !!activeProbe && !isErrorModalOpen && !isSuccessModalOpen}
              onClose={() => setProbeModalOpen(false)}
              activeProbe={activeProbe}
              mode={current.mode}
              reading={reading || undefined}
              comparison={comparison}
              canMeasureUpstream={!solved && !feedback && hearts > 0}
              onMeasureUpstream={(upstreamId) => handleBlockPress(upstreamId)}
            />

            {!solved && hintCount > 0 && (
              <View style={styles.hintsSection}>
                {current.hints.slice(0, hintCount).map((hint) => (
                  <DuoCard key={hint} variant="subtle" style={styles.hintCard}>
                    <Text style={styles.hintText}>{hint}</Text>
                  </DuoCard>
                ))}
              </View>
            )}

            <TroubleshootBlockGrid
              phase={phase}
              onBackToMeasure={handleBackToMeasure}
              onProceedToDiagnose={handleProceedToDiagnose}
              activeProbe={activeProbe}
              suspect={suspect}
              measured={measured}
              activeMeasuredCount={activeMeasured.length}
              measurableTotal={measurableIds.length}
              canProceedToDiagnose={canProceedToDiagnose}
              disabledAll={solved || !!feedback || hearts === 0}
              wrongBlocks={wrongBlocks}
              activeWrongBlock={!solved && feedback ? suspect : null}
              solvedBlock={solved ? current.culprit : null}
              mode={current.mode}
              readings={current.readings}
              onBlockPress={handleBlockPress}
            />
          </View>
        )}

        {auth.isGuest && (
          <View style={styles.guestNotice}>
            <Text style={styles.guestNoticeText}>
              Mode tamu: hasil latihan tidak disimpan ke akun.
            </Text>
          </View>
        )}
      </ScrollView>

      {current && !summaryOpen && !solved && hearts > 0 && (
        <View style={[styles.stickyFooter, !!feedback && styles.stickyFooterError]}>
          <View style={styles.stickyFooterInner}>
            {phase === 'measure' ? (
              <>
                <View style={styles.footerMetaRow}>
                  <Text style={styles.stepBarTagMeasure}>LANGKAH 1 DARI 2</Text>
                  <Text style={styles.stepBarCounter}>
                    {activeMeasured.length}/{measurableIds.length} Blok Diukur
                  </Text>
                </View>

                <Text style={styles.footerHintText} numberOfLines={2}>
                  {activeMeasured.length < MIN_MEASUREMENTS
                    ? `Ukur minimal ${MIN_MEASUREMENTS} blok dulu untuk membandingkan sinyal.`
                    : selectableCandidates.length === 0
                    ? 'Semua blok terukur salah. Ukur blok lainnya dulu.'
                    : !hasAbnormalMeasured
                    ? 'Blok terukur masih normal semua. Ukur blok lain sampai menemukan titik gangguan.'
                    : `${activeMeasured.length} blok diukur. Siap pilih biang kerok, atau lanjut ukur blok lain.`}
                </Text>

                <DuoButton
                  label="LANJUT PILIH BIANG KEROK"
                  accessibilityLabel="Lanjut pilih biang kerok"
                  variant="green"
                  size="large"
                  cancelable={false}
                  blockNativeResponder={true}
                  disabled={!canProceedToDiagnose || solved || !!feedback}
                  icon={
                    <Ionicons
                      name="arrow-forward"
                      size={18}
                      color={
                        canProceedToDiagnose && !solved && !feedback
                          ? '#FFFFFF'
                          : tokens.colors.textMuted
                      }
                    />
                  }
                  onPress={handleProceedToDiagnose}
                />
              </>
            ) : (
              <>
                <View style={styles.footerMetaRow}>
                  <View style={styles.footerDiagnoseInfo}>
                    <Text style={styles.stepBarTagDiagnose}>LANGKAH 2 DARI 2</Text>
                    <Text style={styles.footerSuspectLine} numberOfLines={1}>
                      {'Biang Kerok: '}
                      <Text
                        style={[
                          styles.suspectSummaryValue,
                          !!feedback && !solved && styles.suspectSummaryValueError,
                        ]}
                      >
                        {suspectBlock ? suspectBlock.label : 'Belum dipilih'}
                      </Text>
                    </Text>
                  </View>

                  <Pressable
                    onPress={handleBackToMeasure}
                    disabled={solved || !!feedback}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel="Kembali ke tahap ukur blok"
                    accessibilityState={{ disabled: solved || !!feedback }}
                    style={({ pressed }) => [
                      styles.backToMeasureBtn,
                      pressed && !solved && !feedback && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name="arrow-back"
                      size={16}
                      color={tokens.colors.textSecondary}
                    />
                    <Text style={styles.backToMeasureBtnText}>Ukur Lagi</Text>
                  </Pressable>
                </View>

                <DuoButton
                  label="PERIKSA JAWABAN"
                  accessibilityLabel="Pilih blok ini sebagai sumber kerusakan"
                  variant="green"
                  size="large"
                  cancelable={false}
                  blockNativeResponder={true}
                  disabled={!suspect || !canProceedToDiagnose || solved || !!feedback}
                  icon={
                    <Ionicons
                      name="checkmark-done"
                      size={18}
                      color={
                        suspect && canProceedToDiagnose && !solved && !feedback
                          ? '#FFFFFF'
                          : tokens.colors.textMuted
                      }
                    />
                  }
                  onPress={diagnose}
                />
              </>
            )}
          </View>
        </View>
      )}

      <TroubleshootConfettiLottie visible={!!current && summaryOpen && hearts > 0} />

      <Modal
        visible={isErrorModalOpen || isSuccessModalOpen}
        transparent
        statusBarTranslucent
        animationType="none"
        onShow={() => {
          if (isSuccessModalOpen) {
            setConfettiReplayKey((prev) => prev + 1);
          }
        }}
        onRequestClose={() => {
          if (isErrorModalOpen) {
            handleDismissFeedback();
          } else {
            submittingRef.current = false;
            setSolved(false);
            setCurrent(null);
          }
        }}
      >
        <View style={styles.errorModalOverlay}>
          {isErrorModalOpen && (
            <>
              <Animated.View
                style={[StyleSheet.absoluteFill, styles.modalBackdropLayer, { opacity: modalBackdropOpacity }]}
                pointerEvents="none"
                accessible={false}
              >
                <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <Defs>
                    <RadialGradient
                      id="wrongAnswerVignette"
                      cx="50%"
                      cy="50%"
                      rx="58%"
                      ry="58%"
                      fx="50%"
                      fy="50%"
                    >
                      <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
                      <Stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.72" />
                      <Stop offset="74%" stopColor="#FCA5A5" stopOpacity="0.62" />
                      <Stop offset="100%" stopColor="#DC2626" stopOpacity="0.78" />
                    </RadialGradient>
                  </Defs>
                  <Rect x="0" y="0" width="100" height="100" fill="url(#wrongAnswerVignette)" />
                </Svg>
              </Animated.View>

              <View style={styles.modalStageColumn}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.modalBunnyHero,
                    isCompactViewport && styles.modalBunnyHeroCompact,
                    {
                      transform: [
                        { translateY: errorBunnyTranslateY },
                        { scale: errorBunnyScale },
                        { rotate: errorBunnyRotate },
                      ],
                    },
                  ]}
                >
                  <TroubleshootRiveMascot
                    mascotMood="oops"
                    solved={false}
                    size={modalBunnySize}
                    animateSelf
                    accessibilityLabel="Maskot kelinci sedih"
                    testID="error-modal-bunny"
                  />
                </Animated.View>

                <Animated.View
                  pointerEvents={isTestEnv || errorCardReady ? 'auto' : 'none'}
                  style={[
                    styles.errorModalCard,
                    isCompactViewport && styles.errorModalCardCompact,
                    {
                      opacity: modalOpacity,
                      transform: [{ translateY: modalTranslateY }, { scale: modalScale }],
                    },
                  ]}
                >
                  <View style={styles.feedbackHeader} accessibilityLiveRegion="polite">
                    <View
                      style={styles.modalHeartsRow}
                      accessible
                      accessibilityLabel={`Nyawa berkurang menjadi ${hearts} dari ${MAX_LAB_HEARTS}`}
                    >
                      {Array.from({ length: MAX_LAB_HEARTS }).map((_, idx) => {
                        const isIntact = idx < hearts;
                        const isJustBroken = idx === hearts;

                        if (isJustBroken) {
                          return (
                            <View key={idx} style={styles.heartSlot}>
                              <Animated.View
                                style={[
                                  styles.heartCircle,
                                  styles.heartCircleBroken,
                                  {
                                    opacity: heartBreakOpacity,
                                    transform: [
                                      { scale: heartBreakScale },
                                      { rotate: heartBreakRotate },
                                    ],
                                  },
                                ]}
                              >
                                <Ionicons name="heart-dislike" size={24} color="#BA1A1A" />
                              </Animated.View>
                              <Animated.View
                                pointerEvents="none"
                                style={[
                                  styles.minusOneBadge,
                                  {
                                    opacity: minusOneOpacity,
                                    transform: [{ translateY: minusOneTranslateY }],
                                  },
                                ]}
                              >
                                <Text style={styles.minusOneText}>-1</Text>
                              </Animated.View>
                            </View>
                          );
                        }

                        if (isIntact) {
                          return (
                            <View key={idx} style={styles.heartSlot}>
                              <View style={[styles.heartCircle, styles.heartCircleIntact]}>
                                <Ionicons name="heart" size={24} color="#DC2626" />
                              </View>
                            </View>
                          );
                        }

                        return (
                          <View key={idx} style={styles.heartSlot}>
                            <View style={[styles.heartCircle, styles.heartCircleLost]}>
                              <Ionicons name="heart-outline" size={22} color="#94A3B8" />
                            </View>
                          </View>
                        );
                      })}
                    </View>
                    <Text style={styles.errorTitle}>Belum tepat</Text>
                    {suspectBlock && (
                      <Text style={styles.errorSub}>
                        {hearts > 0
                          ? `Bukan ${suspectBlock.label}!`
                          : 'Nyawa habis pada sesi ini.'}
                      </Text>
                    )}
                  </View>

                  <Text style={styles.errorBody}>{feedback}</Text>

                  <DuoButton
                    label={hearts > 0 ? 'Coba Ukur & Tebak Lagi' : 'Lihat Hasil & Ulangi'}
                    variant="danger"
                    size="medium"
                    style={styles.modalActionBtn}
                    onPress={handleDismissFeedback}
                  />
                </Animated.View>
              </View>
            </>
          )}

          {isSuccessModalOpen && (
            <>
              <Animated.View
                style={[StyleSheet.absoluteFill, styles.modalBackdropLayer, { opacity: successBackdropOpacity }]}
                pointerEvents="none"
                accessible={false}
              >
                <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <Defs>
                    <RadialGradient
                      id="correctAnswerVignette"
                      cx="50%"
                      cy="50%"
                      rx="58%"
                      ry="58%"
                      fx="50%"
                      fy="50%"
                    >
                      <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
                      <Stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.72" />
                      <Stop offset="74%" stopColor="#86EFAC" stopOpacity="0.62" />
                      <Stop offset="100%" stopColor="#16A34A" stopOpacity="0.78" />
                    </RadialGradient>
                  </Defs>
                  <Rect x="0" y="0" width="100" height="100" fill="url(#correctAnswerVignette)" />
                </Svg>
              </Animated.View>

              <View style={styles.modalStageColumn}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.modalBunnyHero,
                    isCompactViewport && styles.modalBunnyHeroCompact,
                    {
                      transform: [
                        { translateY: successBunnyTranslateY },
                        { scale: successBunnyScale },
                        { rotate: successBunnyRotate },
                      ],
                    },
                  ]}
                >
                  <TroubleshootRiveMascot
                    mascotMood="happy"
                    solved
                    size={modalBunnySize}
                    animateSelf
                    accessibilityLabel="Maskot kelinci senang"
                    testID="success-modal-bunny"
                  />
                </Animated.View>

                <Animated.View
                  pointerEvents={isTestEnv || successCardReady ? 'auto' : 'none'}
                  style={[
                    styles.successModalCard,
                    isCompactViewport && styles.successModalCardCompact,
                    {
                      opacity: successOpacity,
                      transform: [{ translateY: successTranslateY }, { scale: successScale }],
                    },
                  ]}
                >
                  <View style={styles.successModalHeader} accessibilityLiveRegion="polite">
                    <View
                      style={styles.modalStarsRow}
                      accessible
                      accessibilityLabel={`Nilai ${stars} dari 3 bintang`}
                    >
                      {[0, 1, 2].map((idx) => {
                        const earned = idx < stars;
                        return (
                          <Animated.View
                            key={idx}
                            style={[
                              styles.starCircle,
                              earned ? styles.starCircleEarned : styles.starCircleEmpty,
                              earned && { transform: [{ scale: starPopScale }] },
                            ]}
                          >
                            <Ionicons
                              name={earned ? 'star' : 'star-outline'}
                              size={22}
                              color={earned ? '#D97706' : '#94A3B8'}
                            />
                          </Animated.View>
                        );
                      })}
                    </View>
                    <DuoBadge label={`${stars}/3 Bintang`} variant="greenPill" />
                    <Text style={styles.successBannerTitle}>Analisis Tepat!</Text>
                    <Text style={styles.successTitle}>
                      Diagnosis benar / {stars} dari 3 bintang
                    </Text>
                  </View>

                  {current && (
                    <>
                      <Text style={styles.successBody}>{current.explanation.why}</Text>
                      <Text style={styles.ruleText}>{current.explanation.rule}</Text>
                    </>
                  )}

                  <View style={styles.successActions}>
                    {caseIndex < cases.length - 1 ? (
                      <DuoButton
                        label="Lanjut ke Kasus Berikutnya"
                        variant="green"
                        size="medium"
                        style={styles.modalActionBtn}
                        icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
                        onPress={() => start(cases[caseIndex + 1]!, false)}
                      />
                    ) : (
                      <DuoButton
                        label="Lihat Ringkasan Praktikum"
                        variant="green"
                        size="medium"
                        style={styles.modalActionBtn}
                        icon={<Ionicons name="trophy" size={18} color="#FFFFFF" />}
                        onPress={() => setSummaryOpen(true)}
                      />
                    )}
                    <DuoButton
                      label="Lanjut ke Evaluasi"
                      variant="blue"
                      size="medium"
                      style={styles.modalActionBtn}
                      icon={<Ionicons name="ribbon" size={18} color="#FFFFFF" />}
                      onPress={() => {
                        setSummaryOpen(false);
                        setCurrent(null);
                        setSolved(false);
                        router.push('/(tabs)/evaluasi');
                      }}
                    />
                    <DuoButton
                      label="Ulangi Kasus"
                      variant="white"
                      size="medium"
                      style={styles.modalActionBtn}
                      onPress={() => {
                        if (current) start(current, false);
                      }}
                    />
                  </View>
                </Animated.View>
              </View>

              <TroubleshootConfettiLottie
                visible={isSuccessModalOpen}
                replayKey={confettiReplayKey}
              />
            </>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: tokens.colors.background,
  },
  topAppBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1.5,
    borderBottomColor: tokens.colors.border,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F5F3F3',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: tokens.colors.borderDark,
  },
  headerTitleCol: {
    flex: 1,
  },
  breadcrumb: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: '#526049',
  },
  mainTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.md,
    paddingBottom: 28,
    gap: 16,
  },
  introSection: {
    gap: 6,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  heading: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: tokens.colors.textSecondary,
  },
  progressBlock: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    padding: 16,
    gap: 12,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  progressLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  progressCount: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2B6C00',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#2B6C00',
  },
  casesSection: {
    gap: 10,
  },
  listSectionHeader: {
    gap: 2,
    paddingHorizontal: 2,
  },
  listSectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  listSectionHint: {
    fontSize: 13,
    color: '#475569',
  },
  casesList: {
    gap: 10,
  },
  caseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: tokens.colors.borderDark,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  caseRowNext: {
    borderColor: '#58CC02',
    borderBottomColor: '#46A302',
    backgroundColor: '#F7FEE7',
  },
  caseRowSolved: {
    backgroundColor: '#FAFAF9',
  },
  caseIndexBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caseIndexBoxDefault: {
    backgroundColor: '#F1F5F9',
  },
  caseIndexBoxNext: {
    backgroundColor: '#2B6C00',
  },
  caseIndexBoxSolved: {
    backgroundColor: '#D7FFB8',
  },
  caseIndexText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#475569',
  },
  caseIndexTextNext: {
    color: '#FFFFFF',
  },
  caseRowBody: {
    flex: 1,
    gap: 4,
  },
  caseRowMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  caseRowTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  modeTag: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  modeTagFm: {
    backgroundColor: '#E0F2FE',
  },
  modeTagAm: {
    backgroundColor: '#FEF3C7',
  },
  modeTagText: {
    fontSize: 11,
    fontWeight: '800',
  },
  modeTagTextFm: {
    color: '#006590',
  },
  modeTagTextAm: {
    color: '#92400E',
  },
  caseStarTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#D7FFB8',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  caseStarTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E5000',
  },
  caseNextTag: {
    backgroundColor: '#D7FFB8',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  caseNextTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E5000',
  },
  caseRowSymptom: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
    flexShrink: 1,
  },
  caseHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  workspace: {
    gap: 14,
  },
  hudBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 4,
  },
  hudCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: tokens.colors.surface,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: tokens.colors.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hudProgressTrack: {
    flex: 1,
    height: 14,
    borderRadius: 9999,
    backgroundColor: tokens.colors.border,
    overflow: 'hidden',
  },
  hudProgressFill: {
    height: '100%',
    borderRadius: 9999,
    backgroundColor: tokens.colors.primary,
  },
  hudHeartsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFDAD6',
    borderWidth: 2,
    borderColor: '#FCA5A5',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  hudHeartsText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#93000A',
    marginLeft: 2,
  },
  hintChip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFBEA',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  hintChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#755B00',
  },
  readingCard: {
    gap: 8,
  },
  readingHeader: {
    gap: 4,
  },
  readingTag: {
    fontSize: 11,
    fontWeight: '900',
    color: tokens.colors.primaryDarkText,
    letterSpacing: 0.4,
  },
  readingStatusText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
    color: tokens.colors.textSecondary,
  },
  readingVoltage: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  comparisonBox: {
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: tokens.colors.border,
  },
  comparisonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  comparisonCell: {
    flex: 1,
    minWidth: 120,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    padding: 10,
    gap: 5,
    alignItems: 'flex-start',
  },
  comparisonCellLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#526049',
    letterSpacing: 0.3,
  },
  comparisonRfText: {
    fontSize: 12,
    fontWeight: '700',
    color: tokens.colors.text,
  },
  comparisonPill: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  comparisonPillText: {
    fontSize: 10,
    fontWeight: '900',
  },
  comparisonVoltage: {
    fontSize: 12,
    fontWeight: '700',
    color: tokens.colors.textSecondary,
  },
  comparisonMissingCol: {
    width: '100%',
    gap: 6,
  },
  comparisonPendingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#526049',
  },
  upstreamShortcutBtn: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#006590',
    borderBottomWidth: 3,
    borderBottomColor: '#004666',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  upstreamShortcutText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  comparisonNoteBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  comparisonNoteSuspicious: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  comparisonNoteText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: '#334155',
  },
  comparisonNoteTextSuspicious: {
    color: '#92400E',
  },
  hintsSection: {
    gap: 8,
  },
  hintCard: {
    backgroundColor: '#FFFBEA',
    borderColor: '#FDE68A',
    padding: 12,
  },
  hintText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#78350F',
    fontWeight: '600',
  },
  stickyFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 2,
    borderTopColor: tokens.colors.border,
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: 10,
    paddingBottom: 12,
  },
  stickyFooterError: {
    backgroundColor: '#FFF1F2',
    borderTopColor: '#FCA5A5',
  },
  stickyFooterInner: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    gap: 8,
  },
  footerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  footerHintText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    color: '#526049',
  },
  footerDiagnoseInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  footerSuspectLine: {
    fontSize: 13,
    fontWeight: '700',
    color: '#526049',
  },
  backToMeasureBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F5F3F3',
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: tokens.colors.borderDark,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  backToMeasureBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: tokens.colors.textSecondary,
  },
  stepBarTagMeasure: {
    fontSize: 11,
    fontWeight: '900',
    color: '#006590',
    letterSpacing: 0.4,
  },
  stepBarCounter: {
    fontSize: 12,
    fontWeight: '800',
    color: '#526049',
  },
  stepBarTagDiagnose: {
    fontSize: 11,
    fontWeight: '900',
    color: '#92400E',
    letterSpacing: 0.4,
  },
  suspectSummaryValue: {
    fontSize: 14,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  suspectSummaryValueError: {
    color: '#93000A',
  },
  errorModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    position: 'relative',
  },
  modalBackdropLayer: {
    zIndex: 0,
    elevation: 0,
  },
  modalStageColumn: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    zIndex: 2,
    elevation: 2,
  },
  modalBunnyHero: {
    marginBottom: 10,
    zIndex: 4,
    elevation: 4,
  },
  modalBunnyHeroCompact: {
    marginBottom: 6,
  },
  errorModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#BA1A1A',
    borderBottomWidth: 4,
    borderBottomColor: '#93000A',
    paddingVertical: 20,
    paddingHorizontal: 20,
    gap: 12,
    alignItems: 'center',
    zIndex: 2,
    elevation: 2,
  },
  errorModalCardCompact: {
    paddingVertical: 16,
    gap: 10,
  },
  feedbackHeader: {
    alignItems: 'center',
    gap: 6,
  },
  modalHeartsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 4,
  },
  heartSlot: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  heartCircleIntact: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FCA5A5',
  },
  heartCircleBroken: {
    backgroundColor: '#FFDAD6',
    borderColor: '#BA1A1A',
  },
  heartCircleLost: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  minusOneBadge: {
    position: 'absolute',
    top: -10,
    right: -8,
    backgroundColor: '#93000A',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  minusOneText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#93000A',
    textAlign: 'center',
  },
  errorSub: {
    fontSize: 14,
    fontWeight: '800',
    color: '#93000A',
    textAlign: 'center',
  },
  errorBody: {
    fontSize: 14,
    lineHeight: 21,
    color: '#410002',
    fontWeight: '600',
    textAlign: 'center',
  },
  modalActionBtn: {
    width: '100%',
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#93000A',
    fontWeight: '700',
  },
  successModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#58CC02',
    borderBottomWidth: 4,
    borderBottomColor: '#46A302',
    paddingVertical: 18,
    paddingHorizontal: 20,
    gap: 10,
    alignItems: 'center',
    zIndex: 2,
    elevation: 2,
  },
  successModalCardCompact: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    gap: 8,
  },
  successModalHeader: {
    alignItems: 'center',
    gap: 8,
  },
  modalStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 2,
  },
  starCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  starCircleEarned: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  starCircleEmpty: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  successBannerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1E5000',
    textAlign: 'center',
  },
  successTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#246303',
    textAlign: 'center',
  },
  successBody: {
    fontSize: 14,
    lineHeight: 21,
    color: '#1E5000',
    fontWeight: '600',
    textAlign: 'center',
  },
  ruleText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: '#246303',
    textAlign: 'center',
  },
  successActions: {
    width: '100%',
    gap: 8,
    marginTop: 2,
  },
  guestNotice: {
    padding: 12,
    borderRadius: tokens.radii.md,
    backgroundColor: '#FFFBEA',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  guestNoticeText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: '#92400E',
  },
  pressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.9,
  },
});
