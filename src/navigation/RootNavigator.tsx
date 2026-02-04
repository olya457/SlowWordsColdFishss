import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { RootStackParamList } from './types';

import LoaderScreen from '../screens/LoaderScreen';
import OnboardScreen from '../screens/OnboardScreen';
import HomeScreen from '../screens/HomeScreen';
import FrozenWordsScreen from '../screens/FrozenWordsScreen';
import IceAquariumScreen from '../screens/IceAquariumScreen';
import FisherQuizScreen from '../screens/FisherQuizScreen';
import FisherStoriesScreen from '../screens/FisherStoriesScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Loader" component={LoaderScreen} />
        <Stack.Screen name="Onboard" component={OnboardScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />

        <Stack.Screen name="FrozenWords" component={FrozenWordsScreen} />
        <Stack.Screen name="IceAquarium" component={IceAquariumScreen} />
        <Stack.Screen name="FisherQuiz" component={FisherQuizScreen} />
        <Stack.Screen name="FisherStories" component={FisherStoriesScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
