import { Text, TextInput, TextInputProps, View } from 'react-native';

/** Champ de formulaire avec son libellé au-dessus. */
export default function FormField({ label, ...inputProps }: { label: string } & TextInputProps) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-base-content/70">{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        className="rounded-xl border-2 border-base-content/20 bg-base-100 px-4 py-3 text-lg text-base-content"
        autoCorrect={false}
        maxLength={255}
      />
    </View>
  );
}
