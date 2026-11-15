import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
export const colors = {
  bg: "#f7f6f2",
  ink: "#242823",
  muted: "#69705f",
  accent: "#b74627",
  pale: "#fbede5",
  border: "#e1e3d9",
};
export function Button({
  title,
  onPress,
  disabled,
  quiet = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  quiet?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        quiet && s.quiet,
        (disabled || pressed) && { opacity: 0.55 },
      ]}
    >
      <Text style={[s.buttonText, quiet && { color: colors.accent }]}>
        {title}
      </Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#858b80"
        {...props}
        style={[s.input, props.style]}
      />
    </View>
  );
}
export function Chips({
  items,
  value,
  onChange,
}: {
  items: readonly (readonly [string, string])[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={s.chips}>
      {items.map(([id, label]) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityState={{ selected: value === id }}
          onPress={() => onChange(id)}
          style={[s.chip, value === id && s.selected]}
        >
          <Text style={[s.chipText, value === id && { color: colors.accent }]}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <View accessibilityRole="progressbar" style={s.loading}>
      <ActivityIndicator color={colors.accent} />
      <Text style={s.body}>{label}</Text>
    </View>
  );
}
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: {
    padding: 22,
    gap: 18,
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    paddingBottom: 36,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.7,
    color: colors.muted,
  },
  title: {
    fontSize: 36,
    lineHeight: 40,
    fontWeight: "800",
    letterSpacing: -1.5,
    color: colors.ink,
  },
  accent: { color: colors.accent },
  h2: {
    fontSize: 23,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: colors.ink,
  },
  h3: { fontSize: 18, fontWeight: "700", color: colors.ink },
  body: { fontSize: 14, lineHeight: 22, color: colors.muted },
  small: { fontSize: 11, lineHeight: 17, color: colors.muted },
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  button: {
    backgroundColor: colors.accent,
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 17,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  quiet: { backgroundColor: colors.pale },
  label: { fontSize: 12, fontWeight: "700", color: colors.ink },
  input: {
    backgroundColor: "#fafbf8",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    padding: 13,
    minHeight: 48,
    fontSize: 15,
    color: colors.ink,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  selected: { backgroundColor: colors.pale, borderColor: colors.accent },
  chipText: { fontSize: 12, color: colors.muted, fontWeight: "600" },
  notice: { backgroundColor: colors.pale, borderRadius: 12, padding: 14 },
  error: { backgroundColor: "#fff1ef", borderColor: "#e4bbb1", borderWidth: 1 },
  loading: { flexDirection: "row", gap: 12, padding: 18, alignItems: "center" },
  line: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 13,
    gap: 5,
  },
  monogram: {
    backgroundColor: colors.pale,
    color: colors.accent,
    fontSize: 23,
    fontWeight: "700",
    padding: 13,
    borderRadius: 12,
    overflow: "hidden",
  },
});
