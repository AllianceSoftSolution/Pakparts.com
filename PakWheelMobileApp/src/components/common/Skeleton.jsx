import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet } from "react-native";

// Soft pulsing placeholder block (shared Animated value per block, native driver).
export default function Skeleton({ width, height, radius = 12, style }) {
  const pulse = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return <Animated.View style={[styles.base, { width, height, borderRadius: radius, opacity: pulse }, style]} />;
}

const styles = StyleSheet.create({
  base: { backgroundColor: "#D9E2DC" },
});
