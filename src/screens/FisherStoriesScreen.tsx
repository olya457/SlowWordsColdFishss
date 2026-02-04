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
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { getProgress } from '../data/progress';

type Props = NativeStackScreenProps<RootStackParamList, 'FisherStories'>;

const BG = require('../assets/background.png');
const BTN_BLUE = require('../assets/btn_blue.png');
const CIRCLE = require('../assets/circle_frame.png');
const GUY = require('../assets/guy.png');

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

type Story = { title: string; body: string };
type FlakeCfg = { x: number; size: number; opacity: number; duration: number; delay: number; drift: number };

function SnowOverlay({ enabled }: { enabled: boolean }) {
  const { width, height } = useWindowDimensions();

  const cfgs = useMemo<FlakeCfg[]>(() => {
    const count = 56;
    const arr: FlakeCfg[] = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * width,
        size: 2 + Math.random() * 4.6,
        opacity: 0.18 + Math.random() * 0.62,
        duration: 4500 + Math.floor(Math.random() * 3800),
        delay: Math.floor(Math.random() * 1100),
        drift: (Math.random() - 0.5) * 120,
      });
    }
    return arr;
  }, [width]);

  const ys = useRef<Animated.Value[]>([]);
  const xs = useRef<Animated.Value[]>([]);

  if (ys.current.length !== cfgs.length) {
    ys.current = cfgs.map(() => new Animated.Value(-60));
    xs.current = cfgs.map((c) => new Animated.Value(c.x));
  }

  useEffect(() => {
    if (!enabled) return;

    const running: Animated.CompositeAnimation[] = [];

    cfgs.forEach((c, i) => {
      ys.current[i].setValue(-60);

      const fall = Animated.loop(
        Animated.sequence([
          Animated.delay(c.delay),
          Animated.timing(ys.current[i], {
            toValue: height + 90,
            duration: c.duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(ys.current[i], {
            toValue: -60,
            duration: 0,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ])
      );

      const drift = Animated.loop(
        Animated.sequence([
          Animated.timing(xs.current[i], {
            toValue: c.x + c.drift,
            duration: 2400 + i * 18,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(xs.current[i], {
            toValue: c.x - c.drift,
            duration: 2400 + i * 18,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );

      running.push(fall, drift);
      fall.start();
      drift.start();
    });

    return () => running.forEach((a) => a.stop());
  }, [enabled, cfgs, height]);

  if (!enabled) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {cfgs.map((c, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            width: c.size,
            height: c.size,
            borderRadius: c.size / 2,
            backgroundColor: `rgba(255,255,255,${c.opacity})`,
            transform: [{ translateX: xs.current[i] }, { translateY: ys.current[i] }],
          }}
        />
      ))}
    </View>
  );
}

const AnimPressable = Animated.createAnimatedComponent(Pressable);

export default function FisherStoriesScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTinyH = height <= 640;
  const isSmallH = height <= 700;

  const topPad = insets.top + (isTinyH ? 4 : 10);
  const bottomPad = insets.bottom + (isTinyH ? 8 : 14);

  const [coins, setCoins] = useState<number>(0);

  const reloadCoins = useCallback(async () => {
    try {
      const p = await getProgress();
      setCoins(p.coins ?? 0);
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      reloadCoins();
    }, [reloadCoins])
  );

  const stories: Story[] = useMemo(
    () => [
      {
        title: 'First Mark',
        body:
          "Before I begin,\nI leave a small mark on the ice.\nNot for luck.\nJust a quiet note\nof where it started.",
      },
      {
        title: 'Quiet Minutes',
        body:
          "A lake is never truly silent.\nIt simply becomes softer.\nSlow down a little,\nand the details appear.",
      },
      {
        title: 'Cold Light',
        body:
          "Sometimes the best part\nis watching the light shift.\nNo rush.\nNo finish line.\nOnly the present moment.",
      },
      {
        title: 'Patience',
        body:
          "Waiting is a skill.\nNot because something must happen,\nbut because you can stay steady\nwhile nothing happens yet.",
      },
      {
        title: 'Footprints',
        body:
          "Snow keeps stories on the surface.\nIce keeps them below.\nThat’s why it feels new\nwhenever you return.",
      },
      {
        title: 'Empty Hands',
        body:
          "Some days bring no catch.\nStill, the time counts.\nNot everything is a result.\nSome things are simply a reset.",
      },
      {
        title: 'Leaving',
        body:
          "I leave slowly.\nNot to claim the place,\nbut to let it remain\nexactly as it was.",
      },
    ],
    []
  );

  const [index, setIndex] = useState(0);
  const story = stories[index];

  const fade = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const ringPulse = useRef(new Animated.Value(0)).current;
  const guyBob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    ringPulse.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ringPulse, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(ringPulse, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [ringPulse]);

  useEffect(() => {
    guyBob.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(guyBob, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(guyBob, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [guyBob]);

  const animateStoryIn = useCallback(() => {
    fade.setValue(0);
    slide.setValue(0.18);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [fade, slide]);

  const animateStoryOutIn = useCallback(
    (direction: -1 | 1, then: () => void) => {
      Animated.parallel([
        Animated.timing(fade, { toValue: 0, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(slide, { toValue: direction * -0.18, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]).start(() => {
        then();
        animateStoryIn();
      });
    },
    [animateStoryIn, fade, slide]
  );

  useEffect(() => {
    animateStoryIn();
  }, []);

  const goPrev = () => animateStoryOutIn(-1, () => setIndex((i) => (i - 1 + stories.length) % stories.length));
  const goNext = () => animateStoryOutIn(1, () => setIndex((i) => (i + 1) % stories.length));

  const onShare = async () => {
    try {
      const msg = `Fisher Stories — ${story.title}\n\n${story.body.replace(/\n/g, ' ')}`;
      await Share.share({ message: msg });
    } catch {}
  };

  const titleFont = isTinyH ? 18 : isSmallH ? 20 : 22;

  const circleSize = clamp(Math.round(width * (isTinyH ? 0.84 : 0.90)), isTinyH ? 285 : 312, 402);
  const circleTopShift = isTinyH ? 2 : 6;

  const innerW = Math.round(circleSize * 0.82);

  const textTitleSize = isTinyH ? 13 : 14;
  const textBodySize = isTinyH ? 11 : 12;
  const lineH = isTinyH ? 16 : 18;

  const btnSmallW = clamp(Math.round(circleSize * 0.28), 92, 122);
  const btnSmallH = isTinyH ? 30 : 34;

  const guyW = clamp(Math.round(width * (isTinyH ? 0.28 : 0.30)), 105, 164);
  const guyH = Math.round(guyW * 2.05);
  const guyBottom = isTinyH ? 6 : 10;

  const innerTop = isTinyH ? '33%' : '34%';
  const innerTranslateY = isTinyH ? -18 : -22;

  const ringScale = ringPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.018] });
  const ringOpacity = ringPulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });

  const guyTranslate = guyBob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  const ExitButton = ({ onPress }: { onPress: () => void }) => (
    <Pressable onPress={onPress} hitSlop={10} style={styles.exitWrap}>
      <Image source={BTN_BLUE} resizeMode="contain" style={styles.exitImg} />
      <Text style={styles.exitText}>Exit</Text>
    </Pressable>
  );

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <SnowOverlay enabled />

      <SafeAreaView style={styles.safe}>
        <View style={[styles.topBar, { paddingTop: topPad }]}>
          <ExitButton onPress={() => navigation.goBack()} />

          <Text style={[styles.topTitle, { fontSize: titleFont }]} numberOfLines={1}>
            Fisher Stories
          </Text>

          <View style={styles.coinStub}>
            <Text style={styles.coinText}>{coins}</Text>
          </View>
        </View>

        <View style={[styles.center, { paddingBottom: bottomPad }]}>
          <View style={{ width: circleSize, height: circleSize, marginTop: circleTopShift }}>
            <Animated.View style={{ transform: [{ scale: ringScale }], opacity: ringOpacity }}>
              <Image source={CIRCLE} resizeMode="contain" style={{ width: circleSize, height: circleSize }} />
            </Animated.View>

            <AnimPressable
              onLongPress={onShare}
              delayLongPress={180}
              style={[
                styles.circleInner,
                {
                  width: innerW,
                  top: innerTop,
                  transform: [
                    { translateY: innerTranslateY },
                    {
                      translateX: slide.interpolate({
                        inputRange: [-1, 0, 1],
                        outputRange: [-18, 0, 18],
                      }),
                    },
                  ],
                  opacity: fade,
                },
              ]}
            >
              <Text style={[styles.storyTitle, { fontSize: textTitleSize }]}>{story.title}</Text>

              <Text style={[styles.storyBody, { fontSize: textBodySize, lineHeight: lineH }]}>{story.body}</Text>

              <View style={[styles.circleBtns, { marginTop: isTinyH ? 10 : 12 }]}>
                <Pressable onPress={goPrev} style={[styles.smallBtn, { width: btnSmallW, height: btnSmallH }]} hitSlop={8}>
                  <Text style={styles.smallBtnText}>Back</Text>
                </Pressable>

                <Pressable onPress={goNext} style={[styles.smallBtn, { width: btnSmallW, height: btnSmallH }]} hitSlop={8}>
                  <Text style={styles.smallBtnText}>Next</Text>
                </Pressable>
              </View>

              <Pressable onPress={onShare} hitSlop={10} style={styles.shareMini}>
                <Text style={styles.shareMiniText}>Share</Text>
              </Pressable>
            </AnimPressable>
          </View>

          <Animated.Image
            source={GUY}
            resizeMode="contain"
            style={[
              styles.guy,
              {
                width: guyW,
                height: guyH,
                bottom: guyBottom,
                right: isTinyH ? 12 : 18,
                transform: [{ translateY: guyTranslate }],
              },
            ]}
          />

          <Text style={[styles.pageHint, { bottom: (isTinyH ? 4 : 6) + bottomPad }]}>
            {index + 1} / {stories.length}
          </Text>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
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
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    maxWidth: 240,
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

  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  circleInner: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
  },

  storyTitle: {
    color: 'rgba(255,255,255,0.92)',
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },

  storyBody: {
    color: 'rgba(255,255,255,0.88)',
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 7,
  },

  circleBtns: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
  },

  smallBtn: {
    borderRadius: 10,
    backgroundColor: 'rgba(205,235,255,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnText: { color: '#0b1b2a', fontWeight: '900', fontSize: 12 },

  shareMini: {
    marginTop: 10,
    paddingHorizontal: 12,
    height: 26,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareMiniText: { color: 'rgba(255,255,255,0.92)', fontWeight: '900', fontSize: 11 },

  guy: { position: 'absolute' },

  pageHint: {
    position: 'absolute',
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '900',
    fontSize: 11,
  },
});
