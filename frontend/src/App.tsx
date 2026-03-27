import React from 'react';
import { useGameStore } from './store/gameStore';
import { NicknameScreen } from './screens/NicknameScreen';
import { MatchmakingScreen } from './screens/MatchmakingScreen';
import { GameScreen } from './screens/GameScreen';
import { ResultScreen } from './screens/ResultScreen';

export default function App() {
  const screen = useGameStore(s => s.screen);

  return (
    <>
      {screen === 'nickname'    && <NicknameScreen />}
      {screen === 'matchmaking' && <MatchmakingScreen />}
      {screen === 'game'        && <GameScreen />}
      {screen === 'result'      && <ResultScreen />}
    </>
  );
}
