import React from "react";
import { useLocalSearchParams } from "expo-router";
import { PreparacaoChecklist } from "@/src/features/checklist/PreparacaoChecklist";
export default function PreparacaoVoo() {
 const {id} = useLocalSearchParams<{id:string}>();
 return <PreparacaoChecklist key={id} id={id || ""}/>;
}
