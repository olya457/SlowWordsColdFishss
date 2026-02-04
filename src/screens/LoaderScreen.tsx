import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ImageBackground, Image, Platform, Animated, Easing } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { WebView } from 'react-native-webview';

type Props = NativeStackScreenProps<RootStackParamList, 'Loader'>;

const BG = require('../assets/background.png');
const LOGO = require('../assets/logo.png');

type Phase = 'web' | 'logo';

export default function LoaderScreen({ navigation }: Props) {
  const [phase, setPhase] = useState<Phase>('web');
  const wrapIn = useRef(new Animated.Value(0)).current; 
  const textIn = useRef(new Animated.Value(0)).current; 
  const logoIn = useRef(new Animated.Value(0)).current; 
  const shimmer = useRef(new Animated.Value(0)).current; 

  const html = useMemo(() => {
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    html, body {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      background: transparent;
      overflow: hidden;
      -webkit-user-select: none;
      user-select: none;
    }
    .root {
      width: 100%;
      height: 100%;
      display:flex;
      align-items:center;
      justify-content:center;
      background: transparent;
    }
    .wrap {
      position: relative;
      width: 180px;
      height: 180px;
      transform: translateZ(0);
    }
    .ring {
      position:absolute;
      inset: 0;
      border-radius: 999px;
      border: 10px solid rgba(255,255,255,0.10);
      box-sizing: border-box;
      filter: blur(0px);
    }
    .ring::after{
      content:"";
      position:absolute;
      inset:-10px;
      border-radius:999px;
      border: 10px solid transparent;
      border-top-color: rgba(120,210,255,0.85);
      border-right-color: rgba(120,210,255,0.22);
      box-sizing:border-box;
      transform-origin: center;
      animation: spin 1.35s linear infinite;
    }
    .ring2{
      position:absolute;
      inset: 18px;
      border-radius: 999px;
      border: 8px solid rgba(255,255,255,0.08);
      box-sizing: border-box;
    }
    .ring2::after{
      content:"";
      position:absolute;
      inset:-8px;
      border-radius:999px;
      border: 8px solid transparent;
      border-bottom-color: rgba(180,235,255,0.70);
      border-left-color: rgba(180,235,255,0.18);
      box-sizing:border-box;
      transform-origin: center;
      animation: spin2 1.75s linear infinite;
    }

    .dots{
      position:absolute;
      inset: 0;
      display:flex;
      align-items:center;
      justify-content:center;
      gap: 10px;
    }
    .dot{
      width: 10px;
      height: 10px;
      border-radius: 999px;
      background: rgba(255,255,255,0.82);
      opacity: 0.35;
      animation: bounce 1.1s ease-in-out infinite;
    }
    .dot:nth-child(2){ animation-delay: 0.12s; }
    .dot:nth-child(3){ animation-delay: 0.24s; }

    @keyframes spin { from{ transform: rotate(0deg);} to{ transform: rotate(360deg);} }
    @keyframes spin2 { from{ transform: rotate(360deg);} to{ transform: rotate(0deg);} }

    @keyframes bounce{
      0%,100%{ transform: translateY(0px) scale(0.92); opacity: 0.35; }
      50%{ transform: translateY(-8px) scale(1.05); opacity: 0.95; }
    }
  </style>
</head>
<body>
  <div class="root">
    <div class="wrap">
      <div class="ring"></div>
      <div class="ring2"></div>
      <div class="dots">
        <div class="dot"></div>
        <div class="dot"></div>
        <div class="dot"></div>
      </div>
    </div>
  </div>
</body>
</html>`;
  }, []);

  useEffect(() => {
    wrapIn.setValue(0);
    textIn.setValue(0);
    logoIn.setValue(0);

    Animated.parallel([
      Animated.timing(wrapIn, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(textIn, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();

    shimmer.setValue(0);
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    shimmerLoop.start();

    const t1 = setTimeout(() => {
      setPhase('logo');
      Animated.timing(logoIn, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, 2600);

    const t2 = setTimeout(() => {
      navigation.replace('Onboard');
    }, 5200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      shimmerLoop.stop();
    };
  }, [navigation, wrapIn, textIn, logoIn, shimmer]);

  const wrapScale = wrapIn.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });
  const wrapY = wrapIn.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });

  const textOpacity = textIn;
  const textY = textIn.interpolate({ inputRange: [0, 1], outputRange: [6, 0] });

  const logoScale = logoIn.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });
  const logoY = logoIn.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });

  const glowOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.10, 0.18] });

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.center}>
        {phase === 'web' ? (
          <>
            <Animated.View style={[styles.webWrap, { transform: [{ translateY: wrapY }, { scale: wrapScale }] }]}>
              <Animated.View pointerEvents="none" style={[styles.softGlow, { opacity: glowOpacity }]} />
              <WebView
                originWhitelist={['*']}
                source={{ html }}
                style={styles.web}
                containerStyle={styles.webContainer}
                javaScriptEnabled
                domStorageEnabled
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
                showsHorizontalScrollIndicator={false}
                automaticallyAdjustContentInsets={false}
                injectedJavaScript={`
                  document.documentElement.style.background='transparent';
                  document.body.style.background='transparent';
                  true;
                `}
              />
            </Animated.View>

            <Animated.View style={{ alignItems: 'center', opacity: textOpacity, transform: [{ translateY: textY }] }}>
              <Text style={styles.title}>Starting…</Text>
              <Text style={styles.sub}>Loading resources</Text>
            </Animated.View>
          </>
        ) : (
          <Animated.View style={{ transform: [{ translateY: logoY }, { scale: logoScale }] }}>
            <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          </Animated.View>
        )}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },

  webWrap: {
    width: 230,
    height: 230,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  softGlow: {
    position: 'absolute',
    left: 14,
    right: 14,
    top: 14,
    height: 46,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },

  webContainer: { backgroundColor: 'transparent' },
  web: {
    width: 230,
    height: 230,
    backgroundColor: 'transparent',
    opacity: 0.98,
  },

  title: {
    marginTop: 18,
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0.25,
  },

  sub: {
    color: 'rgba(255,255,255,0.72)',
    marginTop: 8,
    fontSize: 13,
    fontWeight: '700',
  },

  logo: {
    width: 228,
    height: 228,
    ...(Platform.OS === 'ios'
      ? { shadowColor: '#000', shadowOpacity: 0.32, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } }
      : { elevation: 6 }),
  },
});
