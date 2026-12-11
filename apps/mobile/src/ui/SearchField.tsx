import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useTheme } from '../theme';

/**
 * A text field that suggests matches as you type (a country, an airport); a tap picks one. The
 * chosen one shows as text; typing again searches again.
 */
export function SearchField<T>({
  label,
  placeholder,
  chosen,
  search,
  keyOf,
  labelOf,
  onChoose,
}: {
  label: string;
  placeholder: string;
  /** The chosen item's name, if any. */
  chosen: string | undefined;
  search: (query: string) => readonly T[];
  keyOf: (item: T) => string;
  labelOf: (item: T) => string;
  onChoose: (item: T) => void;
}) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const results = query.trim() ? search(query).slice(0, 6) : [];
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={chosen ?? placeholder}
        placeholderTextColor={chosen ? colors.text : colors.textPlaceholder}
        accessibilityLabel={chosen ? `${label}: ${chosen}` : label}
        autoCorrect={false}
        style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
      />
      {results.map((item) => (
        <Pressable
          key={keyOf(item)}
          accessibilityRole="button"
          onPress={() => {
            onChoose(item);
            setQuery('');
          }}
          style={[styles.option, { borderColor: colors.border }]}
        >
          <Text style={[styles.body, { color: colors.text }]}>{labelOf(item)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: nativeSpacing.xs },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  option: {
    minHeight: nativeMinTapSize,
    justifyContent: 'center',
    paddingHorizontal: nativeSpacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  // The same small muted label as the add sheets' fields (2026-12-11).
  label: nativeTextStyles.labelSm,
  body: nativeTextStyles.bodyMd,
});
