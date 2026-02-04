import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Image,
  Share,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

import { getProgress, addCoins } from '../data/progress';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { QuizQuestion, QuizLevel, QuizState } from '../data/fisherQuizContent';
import { buildLevels } from '../data/fisherQuizContent';

type Props = NativeStackScreenProps<RootStackParamList, 'FisherQuiz'>;

const BG = require('../assets/background.png');
const BG_WIN = require('../assets/background2.png');
const BTN_BLUE = require('../assets/btn_blue.png');
const CHEST = require('../assets/chest.png');
const CIRCLE = require('../assets/circle_frame.png');
const QUIZ_STATE_KEY = 'icechill_fisher_quiz_state_v4';

type Phase = 'levels' | 'quiz' | 'result';

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

async function readQuizState(): Promise<QuizState> {
  try {
    const raw = await AsyncStorage.getItem(QUIZ_STATE_KEY);
    if (!raw) return { unlockedMax: 1, lastLevel: 1 };
    const parsed = JSON.parse(raw) as Partial<QuizState>;

    const unlockedMax = typeof parsed.unlockedMax === 'number' ? parsed.unlockedMax : 1;
    const lastLevel = typeof parsed.lastLevel === 'number' ? parsed.lastLevel : 1;

    return {
      unlockedMax: Math.max(1, Math.floor(unlockedMax)),
      lastLevel: Math.max(1, Math.floor(lastLevel)),
    };
  } catch {
    return { unlockedMax: 1, lastLevel: 1 };
  }
}

async function writeQuizState(next: QuizState) {
  await AsyncStorage.setItem(QUIZ_STATE_KEY, JSON.stringify(next));
}

function shuffle3(
  options: [string, string, string],
  correct: 0 | 1 | 2
): { options: [string, string, string]; correct: 0 | 1 | 2 } {
  const items = [
    { text: options[0], isCorrect: correct === 0 },
    { text: options[1], isCorrect: correct === 1 },
    { text: options[2], isCorrect: correct === 2 },
  ];

  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }

  const newOptions = [items[0].text, items[1].text, items[2].text] as [string, string, string];
  const newCorrect = items.findIndex((x) => x.isCorrect) as 0 | 1 | 2;

  return { options: newOptions, correct: newCorrect };
}

export default function FisherQuizScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTinyH = height <= 640;
  const isSmallH = height <= 700;
  const isNarrow = width <= 360;

  const topPad = insets.top + (isTinyH ? 4 : 10);
  const bottomPad = insets.bottom + (isTinyH ? 8 : 14);

  const [coins, setCoins] = useState(0);

  const [unlockedMax, setUnlockedMax] = useState(1);
  const [selectedLevelId, setSelectedLevelId] = useState(1);

  const levels = useMemo<QuizLevel[]>(() => buildLevels(), []);

  const reloadAll = useCallback(async () => {
    try {
      const p = await getProgress();
      setCoins(p.coins ?? 0);
    } catch {
      setCoins(0);
    }

    const qs = await readQuizState();
    setUnlockedMax(qs.unlockedMax);
    const safeSelected = Math.min(Math.max(qs.lastLevel, 1), qs.unlockedMax);
    setSelectedLevelId(safeSelected);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reloadAll();
    }, [reloadAll])
  );

  const currentLevelBase = useMemo(
    () => levels.find((l) => l.id === selectedLevelId) ?? levels[0],
    [levels, selectedLevelId]
  );

  const [runQuestions, setRunQuestions] = useState<QuizQuestion[]>(currentLevelBase.questions);

  const [phase, setPhase] = useState<Phase>('levels');
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<0 | 1 | 2 | null>(null);
  const [lockedPick, setLockedPick] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [resultWin, setResultWin] = useState(false);

  const delayRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearDelay = () => {
    if (delayRef.current) clearTimeout(delayRef.current);
    delayRef.current = null;
  };

  const headerTitleFont = isTinyH ? 18 : isSmallH ? 20 : 22;

  const cardW = clamp(Math.round(width * (isNarrow ? 0.92 : 0.84)), 260, 380);
  const cardPad = isTinyH ? 10 : 14;

  const qFont = isTinyH ? 12 : 13;
  const qLine = isTinyH ? 16 : 18;

  const optH = isTinyH ? 30 : 34;
  const optFont = isTinyH ? 11 : 12;

  const btnW = clamp(Math.round(width * (isNarrow ? 0.86 : 0.7)), 220, 300);
  const btnH = isTinyH ? 38 : 44;

  const chestSize = clamp(Math.round(width * 0.22), 78, 108);

  const saveState = useCallback(async (next: Partial<QuizState>) => {
    const cur = await readQuizState();
    const merged: QuizState = {
      unlockedMax: typeof next.unlockedMax === 'number' ? next.unlockedMax : cur.unlockedMax,
      lastLevel: typeof next.lastLevel === 'number' ? next.lastLevel : cur.lastLevel,
    };
    await writeQuizState(merged);
  }, []);

  const startLevel = async () => {
    clearDelay();
    setQIndex(0);
    setPicked(null);
    setLockedPick(false);
    setCorrectCount(0);
    setResultWin(false);

    const shuffled = currentLevelBase.questions.map((qq) => {
      const res = shuffle3(qq.options, qq.correct);
      return { ...qq, options: res.options, correct: res.correct };
    });
    setRunQuestions(shuffled);

    await saveState({ lastLevel: selectedLevelId });
    setPhase('quiz');
  };

  const finishRound = async (win: boolean) => {
    setResultWin(win);

    if (win) {
      try {
        await addCoins(10);
      } catch {}

      try {
        const p = await getProgress();
        setCoins(p.coins ?? coins);
      } catch {}

      const nextUnlocked = Math.max(unlockedMax, Math.min(selectedLevelId + 1, levels.length));
      const nextLevel = Math.min(selectedLevelId + 1, levels.length);

      setUnlockedMax(nextUnlocked);
      setSelectedLevelId(nextLevel);

      await writeQuizState({ unlockedMax: nextUnlocked, lastLevel: nextLevel });
    } else {
      await saveState({ lastLevel: selectedLevelId });
    }

    setPhase('result');
  };

  const goNextQuestionOrFinish = async (wasCorrect: boolean) => {
    const last = qIndex >= runQuestions.length - 1;

    if (last) {
      const finalCorrect = correctCount + (wasCorrect ? 1 : 0);
      const win = finalCorrect === runQuestions.length;
      await finishRound(win);
      return;
    }

    setQIndex((v) => v + 1);
    setPicked(null);
    setLockedPick(false);
  };

  const onPick = (idx: 0 | 1 | 2) => {
    if (lockedPick) return;

    const correct = runQuestions[qIndex].correct;
    const isCorrect = idx === correct;

    setPicked(idx);
    setLockedPick(true);
    if (isCorrect) setCorrectCount((v) => v + 1);

    clearDelay();
    delayRef.current = setTimeout(() => {
      goNextQuestionOrFinish(isCorrect);
    }, 620);
  };

  const onShare = async () => {
    try {
      const msg = resultWin
        ? `I completed ${currentLevelBase.title} Fisher Quiz! (+10 coins)`
        : `I tried ${currentLevelBase.title} Fisher Quiz. I will try again!`;
      await Share.share({ message: msg });
    } catch {}
  };

  const onBackToLevels = async () => {
    await saveState({ lastLevel: selectedLevelId });
    setPhase('levels');
  };

  const onContinueFromWin = async () => {
    await saveState({ lastLevel: selectedLevelId });
    await startLevel();
  };

  const ExitButton = ({ onPress }: { onPress: () => void }) => (
    <Pressable onPress={onPress} hitSlop={10} style={styles.exitWrap}>
      <Image source={BTN_BLUE} resizeMode="contain" style={styles.exitImg} />
      <Text style={styles.exitText}>Exit</Text>
    </Pressable>
  );

  const renderTopBar = (centerTitle: string, onExit: () => void) => (
    <View style={[styles.topBar, { paddingTop: topPad }]}>
      <ExitButton onPress={onExit} />
      <Text style={[styles.topTitle, { fontSize: headerTitleFont }]} numberOfLines={1}>
        {centerTitle}
      </Text>
      <View style={styles.coinStub}>
        <Text style={styles.coinText}>{coins}</Text>
      </View>
    </View>
  );

  const GlossyButton = ({ title, onPress }: { title: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.glossBtn, { width: btnW, height: btnH }]} hitSlop={8}>
      <View style={styles.glossInner} />
      <Text style={styles.glossText}>{title}</Text>
    </Pressable>
  );

  const renderLevels = () => (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <SafeAreaView style={styles.safe}>
        {renderTopBar('Fisher Quiz', () => navigation.goBack())}

        <View style={styles.centerAreaNoGrid}>
          <View style={styles.circleWrap}>
            <Image source={CIRCLE} resizeMode="contain" style={styles.circleImg} />
            <View style={styles.circleTextWrap}>
              <Text style={styles.circleTitle}>Fisher Quiz</Text>
              <Text style={styles.circleSub}>Ice & Calm Wisdom</Text>
            </View>
          </View>

          <Text style={styles.levelTiny}>{`Level ${selectedLevelId} / ${levels.length}`}</Text>
        </View>

        <View style={[styles.bottomArea, { paddingBottom: bottomPad }]}>
          <Pressable
            onPress={startLevel}
            style={[
              styles.startBtn,
              { width: btnW, height: btnH, opacity: selectedLevelId <= unlockedMax ? 1 : 0.55 },
            ]}
            disabled={selectedLevelId > unlockedMax}
          >
            <Text style={styles.startBtnText}>Start</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );

  const renderQuiz = () => {
    const item = runQuestions[qIndex];
    const correct = item.correct;

    const maxCardH = clamp(Math.round(height * (isTinyH ? 0.56 : 0.6)), 260, 460);

    return (
      <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
        <SafeAreaView style={styles.safe}>
          {renderTopBar(currentLevelBase.title, onBackToLevels)}

          <Text style={styles.levelIndicator}>{`Level ${selectedLevelId} / ${levels.length}`}</Text>

          <View style={[styles.quizCenter, { marginTop: 40 }]}>
            <View
              style={[
                styles.qaContainer,
                {
                  width: cardW,
                  padding: cardPad,
                  maxHeight: maxCardH,
                },
              ]}
            >
              <Text style={[styles.quizHeader, { fontSize: isTinyH ? 12 : 13 }]}>Fisher Quiz</Text>

              <Text style={[styles.quizQuestion, { fontSize: qFont, lineHeight: qLine }]} numberOfLines={4}>
                {item.q}
              </Text>

              <View style={{ height: isTinyH ? 8 : 12 }} />

              <View style={styles.answersWrap}>
                {item.options.map((t, idx) => {
                  const i = idx as 0 | 1 | 2;

                  const showResult = picked !== null;
                  const isPicked = picked === i;
                  const isCorrect = i === correct;

                  let bgc = 'rgba(255,255,255,0.22)';
                  let border = 'rgba(255,255,255,0.28)';

                  if (showResult) {
                    if (isCorrect) {
                      bgc = 'rgba(120,255,120,0.75)';
                      border = 'rgba(0,0,0,0.12)';
                    } else if (isPicked && !isCorrect) {
                      bgc = 'rgba(255,120,120,0.70)';
                      border = 'rgba(0,0,0,0.12)';
                    } else {
                      bgc = 'rgba(255,255,255,0.18)';
                      border = 'rgba(255,255,255,0.22)';
                    }
                  }

                  return (
                    <Pressable
                      key={idx}
                      disabled={lockedPick}
                      onPress={() => onPick(i)}
                      style={[
                        styles.optBtn,
                        {
                          height: optH,
                          backgroundColor: bgc,
                          borderColor: border,
                        },
                      ]}
                    >
                      <Text style={[styles.optText, { fontSize: optFont }]} numberOfLines={2}>
                        {t}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.quizStep, { marginTop: isTinyH ? 8 : 10 }]}>
                {`${qIndex + 1} / ${runQuestions.length}`}
              </Text>
            </View>
          </View>

          <View style={{ paddingBottom: bottomPad }} />
        </SafeAreaView>
      </ImageBackground>
    );
  };

  const renderResult = () => {
    const bg = resultWin ? BG_WIN : BG;

    return (
      <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
        <SafeAreaView style={styles.safe}>
          {renderTopBar(resultWin ? 'Quiz Complete' : 'Game Over', onBackToLevels)}

          <View style={styles.resultCenter}>
            <Text style={[styles.resultTitle, { fontSize: isTinyH ? 20 : 22 }]}>
              {resultWin ? 'Quiz Complete' : 'Game Over'}
            </Text>

            <Text style={[styles.resultSub, { marginTop: isTinyH ? 4 : 6, marginBottom: isTinyH ? 8 : 10 }]}>
              {resultWin ? 'Cold keeps what matters.' : 'The ice stays quiet.'}
            </Text>

            {resultWin ? (
              <>
                <Text style={[styles.rewardText, { marginBottom: 4 }]}>+10</Text>
                <Image source={CHEST} resizeMode="contain" style={{ width: chestSize, height: chestSize }} />
              </>
            ) : (
              <View style={{ height: chestSize }} />
            )}

            <View style={{ height: isTinyH ? 12 : 18 }} />

            {resultWin ? (
              <>
                <GlossyButton title="Continue" onPress={onContinueFromWin} />
                <View style={{ height: 10 }} />
                <GlossyButton title="Share" onPress={onShare} />
                <View style={{ height: 10 }} />
                <GlossyButton title="Back to Menu" onPress={onBackToLevels} />
              </>
            ) : (
              <>
                <GlossyButton title="Try Again" onPress={startLevel} />
                <View style={{ height: 10 }} />
                <GlossyButton title="Share" onPress={onShare} />
                <View style={{ height: 10 }} />
                <GlossyButton title="Back to Menu" onPress={onBackToLevels} />
              </>
            )}
          </View>

          <View style={{ paddingBottom: bottomPad }} />
        </SafeAreaView>
      </ImageBackground>
    );
  };

  useEffect(() => {
    return () => {
      if (delayRef.current) clearTimeout(delayRef.current);
    };
  }, []);

  if (phase === 'levels') return renderLevels();
  if (phase === 'quiz') return renderQuiz();
  return renderResult();
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },

  topBar: {
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  exitWrap: { width: 58, height: 28, alignItems: 'center', justifyContent: 'center' },
  exitImg: { position: 'absolute', width: 58, height: 28 },
  exitText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 12,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },

  topTitle: {
    color: '#fff',
    fontWeight: '900',
    letterSpacing: 0.2,
    textAlign: 'center',
    maxWidth: 220,
  },

  coinStub: {
    minWidth: 44,
    paddingHorizontal: 10,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinText: { color: '#fff', fontWeight: '900', fontSize: 12 },

  centerAreaNoGrid: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18 },
  circleWrap: { width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  circleImg: { width: '100%', height: '100%' },
  circleTextWrap: { position: 'absolute', alignItems: 'center' },
  circleTitle: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 24,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  circleSub: { marginTop: 6, color: 'rgba(255,255,255,0.88)', fontWeight: '800', fontSize: 14 },
  levelTiny: { marginTop: 10, color: 'rgba(255,255,255,0.75)', fontWeight: '900', fontSize: 12 },

  bottomArea: { paddingHorizontal: 18, paddingTop: 10 },
  startBtn: {
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: 'rgba(45,140,255,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.30)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 13,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },

  levelIndicator: {
    textAlign: 'center',
    marginTop: 8,
    color: 'rgba(255,255,255,0.86)',
    fontWeight: '900',
    fontSize: 12,
  },
  quizCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  qaContainer: {
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.26)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },

  quizHeader: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.95)',
    fontWeight: '900',
    marginBottom: 8,
  },
  quizQuestion: { color: 'rgba(255,255,255,0.92)', fontWeight: '900', textAlign: 'center' },

  answersWrap: {
    width: '100%',
  },

  optBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  optText: { fontWeight: '900', textAlign: 'center', color: '#0b1b2a' },

  quizStep: { textAlign: 'center', color: 'rgba(255,255,255,0.85)', fontWeight: '900', fontSize: 11 },

  resultCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  resultTitle: { color: '#fff', fontWeight: '900' },
  resultSub: { color: 'rgba(255,255,255,0.75)', fontWeight: '800', textAlign: 'center' },
  rewardText: { color: '#fff', fontWeight: '900', fontSize: 14 },

  glossBtn: {
    borderRadius: 999,
    backgroundColor: 'rgba(45,140,255,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.30)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glossInner: {
    position: 'absolute',
    top: 3,
    left: 10,
    right: 10,
    height: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  glossText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 13,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
});
