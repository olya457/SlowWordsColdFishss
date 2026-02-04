import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  useWindowDimensions,
  Platform,
  Animated,
  Easing,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboard'>;

const BG1 = require('../assets/onboard_1.png');
const BG2 = require('../assets/onboard_2.png');
const BG3 = require('../assets/onboard_3.png');
const BG4 = require('../assets/onboard_4.png');

const BTN = require('../assets/btn_blue.png');
const GUY = require('../assets/guy.png');

type Page = {
  key: string;
  bg: any;
  showGuy?: boolean;
};

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

export default function OnboardScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);

  const [index, setIndex] = useState(0);

  const fade = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  const pages: Page[] = useMemo(
    () => [
      { key: 'p1', bg: BG1 },
      { key: 'p2', bg: BG2 },
      { key: 'p3', bg: BG3, showGuy: true },
      { key: 'p4', bg: BG4 },
    ],
    []
  );

  const isSmallH = height <= 700;
  const isTinyH = height <= 640;

  const safeBottom = Platform.OS === 'ios' ? 26 : 18;
  const bottomOffset = safeBottom + (isTinyH ? 14 : 22);

  const btnW = Math.min(280, Math.max(208, Math.round(width * 0.68)));
  const btnH = isTinyH ? 46 : isSmallH ? 50 : 54;

  const btnTextSize = isTinyH ? 15 : 16;
  const skipTextSize = isTinyH ? 12 : 13;

  const guyHeight = Math.min(Math.round(height * 0.48), isTinyH ? 300 : isSmallH ? 360 : 420);
  const guyWidth = Math.round(guyHeight * 0.62);

  const dotsY = isTinyH ? 8 : 10;

  const buttonText = index === pages.length - 1 ? 'Start' : 'Continue';

  const animateIn = () => {
    fade.setValue(0);
    lift.setValue(10);

    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(lift, { toValue: 0, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    animateIn();

    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();

    return () => loop.stop();
  }, []);

  useEffect(() => {
    animateIn();
  }, [index]);

  const goNext = () => {
    if (index < pages.length - 1) {
      const next = index + 1;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next);
    } else {
      navigation.replace('Home');
    }
  };

  const goPrev = () => {
    if (index > 0) {
      const prev = index - 1;
      scrollRef.current?.scrollTo({ x: prev * width, animated: true });
      setIndex(prev);
    }
  };

  const skip = () => navigation.replace('Home');

  const shimmerOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.16] });
  const shimmerScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.02] });

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
      >
        {pages.map((p) => (
          <View key={p.key} style={{ width, height }}>
            <ImageBackground source={p.bg} style={styles.bg} resizeMode="cover">
              {p.showGuy ? (
                <Animated.Image
                  source={GUY}
                  resizeMode="contain"
                  style={[
                    styles.guy,
                    {
                      width: guyWidth,
                      height: guyHeight,
                      right: isTinyH ? 4 : 10,
                      bottom: bottomOffset - 8,
                      transform: [{ translateY: lift }, { scale: shimmerScale }],
                      opacity: fade,
                    },
                  ]}
                />
              ) : null}

              <View style={[styles.bottomArea, { bottom: bottomOffset }]}>
                <View style={[styles.dotsRow, { marginBottom: dotsY }]}>
                  {pages.map((_, i) => {
                    const active = i === index;
                    return (
                      <View
                        key={`d_${i}`}
                        style={[
                          styles.dot,
                          active && styles.dotActive,
                          i < index && styles.dotDone,
                        ]}
                      />
                    );
                  })}
                </View>

                <Pressable onPress={goNext} style={[styles.btnPress, { width: btnW, height: btnH }]} hitSlop={10}>
                  <Image source={BTN} style={[styles.btnImg, { width: btnW, height: btnH }]} resizeMode="contain" />
                  <Animated.View style={[styles.btnGloss, { opacity: shimmerOpacity }]} pointerEvents="none" />
                  <Text style={[styles.btnText, { fontSize: btnTextSize }]}>{buttonText}</Text>
                </Pressable>

                <View style={styles.miniRow}>
                  <Pressable
                    onPress={goPrev}
                    hitSlop={10}
                    style={[styles.miniPress, { opacity: index === 0 ? 0.35 : 1 }]}
                    disabled={index === 0}
                  >
                    <Text style={[styles.miniText, { fontSize: skipTextSize }]}>Back</Text>
                  </Pressable>

                  <Pressable onPress={skip} hitSlop={10} style={styles.miniPress}>
                    <Text style={[styles.miniText, { fontSize: skipTextSize }]}>Skip</Text>
                  </Pressable>
                </View>
              </View>
            </ImageBackground>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  bg: { flex: 1 },

  bottomArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },

  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  dotActive: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(120,210,255,0.95)',
    borderColor: 'rgba(0,0,0,0.12)',
  },
  dotDone: {
    backgroundColor: 'rgba(255,255,255,0.40)',
  },

  btnPress: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnImg: { position: 'absolute' },
  btnGloss: {
    position: 'absolute',
    left: 14,
    right: 14,
    top: 6,
    height: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  btnText: {
    color: '#fff',
    fontWeight: '900',
    letterSpacing: 0.2,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },

  miniRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  miniPress: { paddingHorizontal: 10, paddingVertical: 6 },
  miniText: {
    color: 'rgba(255,255,255,0.58)',
    fontWeight: '800',
  },

  guy: {
    position: 'absolute',
  },
});
