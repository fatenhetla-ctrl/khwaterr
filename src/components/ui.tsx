import React, { ReactNode } from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View, ViewStyle, TextInputProps,
} from 'react-native';
import { Colors } from '../theme/colors';

export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <Text style={styles.heading}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field({
  label, ...props
}: TextInputProps & { label: string }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={Colors.muted}
        textAlign="right"
        style={[styles.input, props.multiline && styles.multiline, props.style]}
      />
    </View>
  );
}

export function ActionButton({
  title, onPress, loading, secondary, disabled,
}: {
  title: string; onPress: () => void; loading?: boolean;
  secondary?: boolean; disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={loading || disabled}
      onPress={onPress}
      style={[styles.button, secondary && styles.secondary, (loading || disabled) && styles.disabled]}
    >
      {loading
        ? <ActivityIndicator color={secondary ? Colors.primary : '#fff'} />
        : <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text>}
    </TouchableOpacity>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <Text style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 18, paddingBottom: 40, gap: 14 },
  heading: { color: Colors.dark, fontSize: 25, fontWeight: '800', textAlign: 'right' },
  card: {
    backgroundColor: Colors.surface, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: Colors.border, gap: 10,
  },
  fieldWrap: { gap: 7 },
  label: { color: Colors.text, fontSize: 14, fontWeight: '700', textAlign: 'right' },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: Colors.border,
    borderRadius: 12, paddingHorizontal: 13, paddingVertical: 13,
    color: Colors.text, fontSize: 15, minHeight: 48,
  },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  button: {
    backgroundColor: Colors.primary, minHeight: 49, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16,
  },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  secondary: { backgroundColor: Colors.light },
  secondaryText: { color: Colors.primary },
  disabled: { opacity: 0.55 },
  muted: { color: Colors.muted, textAlign: 'right', lineHeight: 22 },
  error: { color: Colors.danger, textAlign: 'right', lineHeight: 22 },
});
