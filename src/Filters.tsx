import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from "react-native";
export type Filters = {
  sizes: string[];
  coats: string[];
  allergy: string[];
  traits: string[];
};
export const emptyFilters: Filters = {
  sizes: [],
  coats: [],
  allergy: [],
  traits: [],
};
const rows: { key: keyof Filters; label: string; options: string[] }[] = [
  {
    key: "sizes",
    label: "Size",
    options: ["Small", "Medium", "Large", "Giant"],
  },
  {
    key: "coats",
    label: "Coat",
    options: ["short", "medium", "long", "wire"],
  },
  { key: "allergy", label: "Hypoallergenic", options: ["Yes", "No"] },
  {
    key: "traits",
    label: "At least 4 / 5",
    options: ["children", "dogs", "strangers"],
  },
];
export function FilterControls({
  value,
  onChange,
}: {
  value: Filters;
  onChange: (value: Filters) => void;
}) {
  const dark = useColorScheme() === 'dark';
  return (
    <View>
      {rows.map((row) => (
        <View key={row.key} style={s.row}>
          <Text style={[s.label, dark && {color:'#c4cbd7'}]}>{row.label}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {row.options.map((option) => {
              const active = value[row.key].includes(option);
              return (
                <Pressable
                  key={option}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() =>
                    onChange({
                      ...value,
                      [row.key]: active
                        ? value[row.key].filter((v) => v !== option)
                        : [...value[row.key], option],
                    })
                  }
                  style={[s.chip, dark && {backgroundColor:'#303a4d'}, active && s.active]}
                >
                  <Text style={{color:dark && !active ? '#f4f5f8' : '#17223b'}}>{option}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", height: 40 },
  label: { width: 110, fontSize: 12, color: "#445168" },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#e9ebf0",
    borderRadius: 15,
    marginRight: 6,
  },
  active: { backgroundColor: "#b9caff" },
});
