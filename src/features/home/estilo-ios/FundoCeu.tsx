import React from "react";
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const CORES = ["#0B1226", "#14224A", "#23396B"] as const;

export function FundoCeu() {
  return (
    <LinearGradient
      colors={CORES}
      locations={[0, 0.55, 1]}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  );
}
