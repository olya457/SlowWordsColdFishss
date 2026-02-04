import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Image,
  Modal,
  useWindowDimensions,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { getProgress, unlockDecoration, type DecorationId } from '../data/progress';

type Props = NativeStackScreenProps<RootStackParamList, 'IceAquarium'>;

const BG = require('../assets/background.png');
const AQUARIUM = require('../assets/aquarium.png');
const BTN_BLUE = require('../assets/btn_blue.png');

const PLUS = require('../assets/plus.png');
const PENGUIN = require('../assets/penguin.png');
const SNOWMAN = require('../assets/snowman.png');
const ROD = require('../assets/rod.png');

const FISH = [
  require('../assets/fish_1.png'),
  require('../assets/fish_2.png'),
  require('../assets/fish_3.png'),
  require('../assets/fish_4.png'),
  require('../assets/fish_5.png'),
  require('../assets/fish_6.png'),
];

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

type FishSpawn = {
  key: string;
  img: any;
  left: number;
  top: number;
  size: number;
  flip: boolean;
};

export default function IceAquariumScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [fishCount, setFishCount] = useState(0);
  const [coins, setCoins] = useState(0);
  const [decor, setDecor] = useState<Record<DecorationId, boolean>>({
    penguin: false,
    snowman: false,
    rod: false,
  });

  const [buyOpen, setBuyOpen] = useState(false);
  const [buyId, setBuyId] = useState<DecorationId>('penguin');
  const [buyErr, setBuyErr] = useState<string>('');

  const isSmallH = height <= 700;
  const isTinyH = height <= 640;

  const topPad = insets.top + (isTinyH ? 6 : 10);
  const bottomPad = insets.bottom + (isTinyH ? 10 : 16);

  const titleFont = isTinyH ? 18 : isSmallH ? 20 : 22;

  const baseTankW = Math.min(430, Math.round(width * 0.94));
  const baseTankH = Math.round(baseTankW * 0.74);

  const tankW = clamp(baseTankW + 26, 260, Math.round(width * 0.98));
  const tankH = clamp(baseTankH + 26, 220, Math.round(height * (isTinyH ? 0.46 : 0.52)));

  const innerPad = Math.round(tankW * 0.075);
  const innerW = tankW - innerPad * 2;
  const innerH = tankH - innerPad * 2;

  const glassInset = clamp(Math.round(tankW * 0.03), 10, 16);
  const safeW = Math.max(10, innerW - glassInset * 2);
  const safeH = Math.max(10, innerH - glassInset * 2);

  const plusSize = clamp(Math.round(tankW * 0.072), isTinyH ? 22 : 24, 34);
  const decorSize = clamp(Math.round(tankW * 0.112), isTinyH ? 34 : 40, 60);

  const plusLiftPx = isTinyH ? 26 : 30;

  const modalW = clamp(Math.round(width * 0.74), 250, 310);
  const screenIn = useRef(new Animated.Value(0)).current; 
  const water = useRef(new Animated.Value(0)).current; 
  const coinPulse = useRef(new Animated.Value(0)).current; 
  const wiggle = useRef(new Animated.Value(0)).current; 

  useEffect(() => {
    screenIn.setValue(0);
    Animated.timing(screenIn, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    water.setValue(0);
    const waterLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(water, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(water, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    waterLoop.start();

    coinPulse.setValue(0);
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(coinPulse, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(coinPulse, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    pulseLoop.start();

    return () => {
      waterLoop.stop();
      pulseLoop.stop();
    };
  }, [screenIn, water, coinPulse]);

  const tankOpacity = screenIn;
  const tankY = screenIn.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });

  const waveY = water.interpolate({ inputRange: [0, 1], outputRange: [-3, 3] });
  const waveOpacity = water.interpolate({ inputRange: [0, 1], outputRange: [0.16, 0.22] });

  const coinScale = coinPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });
  const coinGlow = coinPulse.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.30] });

  const decorImage = (id: DecorationId) => {
    if (id === 'penguin') return PENGUIN;
    if (id === 'snowman') return SNOWMAN;
    return ROD;
  };

  const openBuy = (id: DecorationId) => {
    setBuyErr('');
    setBuyId(id);
    setBuyOpen(true);
    wiggle.setValue(0);
  };

  const confirmBuy = async () => {
    setBuyErr('');
    const res = await unlockDecoration(buyId, 50);
    if (!res.ok) {
      setBuyErr('Not enough coins');
      wiggle.setValue(0);
      Animated.sequence([
        Animated.timing(wiggle, { toValue: 1, duration: 80, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(wiggle, { toValue: 0, duration: 80, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(wiggle, { toValue: 1, duration: 80, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(wiggle, { toValue: 0, duration: 80, easing: Easing.linear, useNativeDriver: true }),
      ]).start();
      return;
    }
    setCoins(res.progress.coins);
    setDecor(res.progress.decorations);
    setBuyOpen(false);
  };

  const load = useCallback(async () => {
    const p = await getProgress();
    setFishCount(p.fishCount ?? 0);
    setCoins(p.coins ?? 0);
    setDecor(p.decorations ?? { penguin: false, snowman: false, rod: false });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const fishSeeds = useMemo(() => {
    const base = [
      { x: 0.12, y: 0.22, s: 0.16 },
      { x: 0.30, y: 0.38, s: 0.14 },
      { x: 0.54, y: 0.26, s: 0.15 },
      { x: 0.78, y: 0.40, s: 0.14 },

      { x: 0.18, y: 0.56, s: 0.15 },
      { x: 0.40, y: 0.60, s: 0.13 },
      { x: 0.62, y: 0.54, s: 0.15 },
      { x: 0.82, y: 0.66, s: 0.12 },

      { x: 0.10, y: 0.72, s: 0.12 },
      { x: 0.32, y: 0.76, s: 0.12 },
      { x: 0.55, y: 0.74, s: 0.12 },
      { x: 0.76, y: 0.78, s: 0.12 },
    ];
    return base;
  }, []);

  const fishToRender = useMemo<FishSpawn[]>(() => {
    const count = Math.max(0, fishCount);
    const arr: FishSpawn[] = [];

    for (let i = 0; i < count; i++) {
      const img = FISH[i % FISH.length];
      const seed = fishSeeds[i % fishSeeds.length];

      const size = Math.round(safeW * seed.s);
      const baseLeft = Math.round(safeW * seed.x) - size / 2;
      const baseTop = Math.round(safeH * seed.y) - size / 2;
      const dx = ((i * 17) % 9) - 4; 
      const dy = ((i * 13) % 7) - 3; 

      arr.push({
        key: `fish_${i}`,
        img,
        size,
        left: baseLeft + dx,
        top: baseTop + dy,
        flip: i % 2 === 1,
      });
    }
    return arr;
  }, [fishCount, fishSeeds, safeW, safeH]);

  const plusSlots = useMemo(() => {
    const y = 0.92;
    return [
      { id: 'penguin' as const, x: 0.12, y },
      { id: 'snowman' as const, x: 0.50, y },
      { id: 'rod' as const, x: 0.88, y },
    ];
  }, []);

  const ExitButton = ({ onPress }: { onPress: () => void }) => (
    <Pressable onPress={onPress} hitSlop={10} style={styles.exitWrap}>
      <Image source={BTN_BLUE} resizeMode="contain" style={styles.exitImg} />
      <Text style={styles.exitText}>Exit</Text>
    </Pressable>
  );

  const wiggleX = wiggle.interpolate({ inputRange: [0, 1], outputRange: [0, 6] });

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <SafeAreaView style={styles.safe}>
        <View style={[styles.topBar, { paddingTop: topPad }]}>
          <ExitButton onPress={() => navigation.goBack()} />

          <Text style={[styles.topTitle, { fontSize: titleFont }]} numberOfLines={1}>
            Ice Aquarium
          </Text>

          <Animated.View style={[styles.coinStub, { transform: [{ scale: coinScale }] }]}>
            <Animated.View style={[styles.coinGlow, { opacity: coinGlow }]} />
            <Text style={styles.coinText}>{coins}</Text>
          </Animated.View>
        </View>

        <View style={styles.center}>
          <Animated.View style={{ width: tankW, height: tankH, opacity: tankOpacity, transform: [{ translateY: tankY }] }}>
            <Image source={AQUARIUM} style={{ width: tankW, height: tankH }} resizeMode="contain" />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.waterOverlay,
                {
                  left: innerPad + glassInset,
                  top: innerPad + glassInset,
                  width: safeW,
                  height: safeH,
                  opacity: waveOpacity,
                  transform: [{ translateY: waveY }],
                },
              ]}
            />

            <View
              style={[
                styles.innerLayer,
                {
                  left: innerPad,
                  top: innerPad,
                  width: innerW,
                  height: innerH,
                },
              ]}
            >
              <View
                style={{
                  position: 'absolute',
                  left: glassInset,
                  top: glassInset,
                  width: safeW,
                  height: safeH,
                }}
              >
                {fishToRender.map((f) => (
                  <Animated.Image
                    key={f.key}
                    source={f.img}
                    resizeMode="contain"
                    style={[
                      styles.fish,
                      {
                        width: f.size,
                        height: f.size,
                        left: f.left,
                        top: f.top,
                        transform: [
                          { scaleX: f.flip ? -1 : 1 },
                          { translateY: waveY }, 
                        ],
                      },
                    ]}
                  />
                ))}

                {plusSlots.map((s, idx) => {
                  const cx = Math.round(safeW * s.x);
                  const cyBase = Math.round(safeH * s.y);
                  const cy = cyBase - plusLiftPx;

                  if (decor[s.id]) {
                    return (
                      <Animated.Image
                        key={s.id}
                        source={decorImage(s.id)}
                        resizeMode="contain"
                        style={{
                          position: 'absolute',
                          width: decorSize,
                          height: decorSize,
                          left: cx - decorSize / 2,
                          top: cy - decorSize / 2,
                          opacity: 0.98,
                          transform: [{ translateY: waveY }],
                        }}
                      />
                    );
                  }

                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => openBuy(s.id)}
                      style={{
                        position: 'absolute',
                        width: plusSize,
                        height: plusSize,
                        left: cx - plusSize / 2,
                        top: cy - plusSize / 2,
                      }}
                      hitSlop={12}
                    >
                      <Image source={PLUS} resizeMode="contain" style={{ width: plusSize, height: plusSize }} />
                      <View style={[styles.plusHint, { top: plusSize + 2 }]}>
                        <Text style={styles.plusHintText}>{idx === 0 ? 'Add' : idx === 1 ? 'Add' : 'Add'}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Animated.View>

          <Text style={[styles.sub, { marginTop: isTinyH ? 8 : 10 }]}>
            {fishCount === 0 ? 'The aquarium is empty.' : `Fish collected: ${fishCount}`}
          </Text>
          <Text style={[styles.sub2, { marginTop: 4 }]}>Decorations can be unlocked with coins.</Text>
        </View>

        <Modal visible={buyOpen} transparent animationType="fade" onRequestClose={() => setBuyOpen(false)}>
          <View style={styles.modalOverlay}>
            <Animated.View style={[styles.modalCard, { width: modalW, transform: [{ translateX: wiggleX }] }]}>
              <Text style={styles.modalTitle}>Unlock decoration</Text>

              <View style={styles.modalPreviewRow}>
                <Image source={decorImage(buyId)} resizeMode="contain" style={styles.modalPreviewImg} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalLine}>Cost</Text>
                  <Text style={styles.modalCost}>50 coins</Text>
                </View>
              </View>

              {buyErr ? <Text style={styles.modalErr}>{buyErr}</Text> : null}

              <View style={styles.modalBtns}>
                <Pressable style={[styles.modalBtn, styles.modalBtnNo]} onPress={() => setBuyOpen(false)}>
                  <Text style={styles.modalBtnText}>Later</Text>
                </Pressable>

                <Pressable style={[styles.modalBtn, styles.modalBtnYes]} onPress={confirmBuy}>
                  <Text style={[styles.modalBtnText, { color: '#062033' }]}>Unlock</Text>
                </Pressable>
              </View>
            </Animated.View>
          </View>
        </Modal>

        <View style={{ paddingBottom: bottomPad }} />
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },

  topBar: {
    paddingHorizontal: 16,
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

  topTitle: { color: '#fff', fontWeight: '900', letterSpacing: 0.2, maxWidth: 240 },

  coinStub: {
    minWidth: 54,
    paddingHorizontal: 10,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  coinGlow: {
    position: 'absolute',
    left: -10,
    right: -10,
    top: 3,
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  coinText: { color: '#fff', fontWeight: '900', fontSize: 12 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },

  innerLayer: { position: 'absolute' },

  waterOverlay: {
    position: 'absolute',
    borderRadius: 10,
    backgroundColor: 'rgba(120,210,255,0.35)',
  },

  fish: {
    position: 'absolute',
    opacity: 0.98,
  },

  plusHint: {
    position: 'absolute',
    left: -16,
    right: -16,
    height: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusHintText: { color: 'rgba(255,255,255,0.88)', fontWeight: '900', fontSize: 9 },

  sub: { color: 'rgba(255,255,255,0.82)', fontWeight: '900', fontSize: 12 },
  sub2: { color: 'rgba(255,255,255,0.62)', fontWeight: '800', fontSize: 11, textAlign: 'center' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  modalCard: {
    borderRadius: 14,
    backgroundColor: 'rgba(200,235,255,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.18)',
    padding: 14,
  },
  modalTitle: { textAlign: 'center', fontWeight: '900', color: '#0b1b2a', fontSize: 13 },

  modalPreviewRow: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  modalPreviewImg: { width: 46, height: 46 },

  modalLine: { color: 'rgba(11,27,42,0.70)', fontWeight: '900', fontSize: 11 },
  modalCost: { color: '#0b1b2a', fontWeight: '900', fontSize: 13, marginTop: 2 },

  modalErr: { marginTop: 10, textAlign: 'center', color: '#7a1b1b', fontWeight: '900', fontSize: 12 },

  modalBtns: { marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  modalBtn: { flex: 1, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modalBtnNo: { backgroundColor: 'rgba(255,255,255,0.65)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' },
  modalBtnYes: { backgroundColor: 'rgba(120,255,120,0.88)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' },
  modalBtnText: { fontWeight: '900', color: '#0b1b2a', fontSize: 12 },
});
